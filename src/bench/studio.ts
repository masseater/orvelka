import type { Mesh, PerspectiveCamera, Texture, WebGPURenderer } from "three/webgpu";
import type { Effects } from "#/effects/index.ts";
import type { Actor } from "#/motion/index.ts";
import {
  NEUTRAL,
  ST,
  bySlot,
  stepWorld,
  type Shot,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { createStudioArena, type StudioArena } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { STAGES, type ShotSpec, type Stage } from "#/tuning/index.ts";
import type { EffectEntry, ShotEntry } from "./catalog-discovery.ts";

export const DARK_PAPER = "#141923";
export const GROUND_LOOKS = new Set([
  "pool",
  "fog",
  "blaze",
  "surf",
  "mine",
  "wall",
  "pulse",
  "star",
]);

const BLADE_WORD = parse("5B")[0]!;

const EFFECT_EVENTS: Partial<Record<EffectEntry["kind"], SimEvent>> = {
  burst: { t: "burst", a: 0, b: 0, x: 0, y: 9, z: 0, v: 0, s: "" },
  hit: { t: "hit", a: 2, b: 0, x: 0, y: 9, z: 18, v: 90, s: "halyard.main" },
  blast: { t: "blast", a: 0, b: 0, x: 0, y: 6, z: 0, v: 14, s: "shell" },
  guard: { t: "guard", a: 0, b: 2, x: 0, y: 9, z: 5, v: 0, s: "" },
  parry: { t: "deflect", a: 0, b: 2, x: 0, y: 9, z: 5, v: 0, s: "" },
  clash: { t: "clash", a: 0, b: 2, x: 0, y: 9, z: 11, v: 0, s: "" },
  demise: { t: "kill", a: 0, b: 2, x: 0, y: 9, z: 0, v: 0, s: "halyard" },
};

const SINGLE_ACTOR_EFFECTS = new Set<EffectEntry["kind"]>([
  "burst",
  "jets",
  "blade",
  "guard",
  "parry",
  "demise",
]);

export function makeShot(
  spec: ShotSpec,
  cardId: string,
  owner: number,
  team: number,
  id: number,
): Shot {
  const grounded = GROUND_LOOKS.has(spec.look);
  const y = grounded ? (spec.look === "wall" ? 0 : 1.5) : 10;
  const speed = Math.max(0.01, spec.speed);
  const isLaser = spec.look === "laser";
  const moving = !grounded && !isLaser && spec.look !== "ray";
  const z = moving ? -24 : isLaser ? -32 : 0;
  const vz = isLaser || spec.look === "ray" ? 1 : moving ? speed : 0;
  return {
    id,
    spec,
    owner,
    team,
    target: 2,
    tracking: 1,
    lostFor: 0,
    x: 0,
    y,
    z,
    prevX: 0,
    prevY: y,
    prevZ: z,
    vx: 0,
    vy: 0,
    vz,
    age: 0,
    dead: 0,
    hitMask: 0,
    hits: 0,
    hp: spec.hp ?? 100,
    damageRate: 1,
    length: isLaser || spec.look === "ray" ? 110 : 0,
    source: cardId,
    spawnIndex: 0,
    mirroredLength: 0,
    fuse: 0,
    bearer: -1,
  };
}

export function stepShot(
  shot: Shot,
  entry: ShotEntry,
  w: World,
  actors: Actor[],
  effects: Effects,
  tick: number,
): void {
  w.frame++;
  shot.age = tick + 1;
  shot.prevX = shot.x;
  shot.prevY = shot.y;
  shot.prevZ = shot.z;
  if (
    !GROUND_LOOKS.has(entry.spec.look) &&
    entry.spec.look !== "laser" &&
    entry.spec.look !== "ray"
  ) {
    const pace = Math.min(4.2, Math.max(0.8, entry.spec.speed));
    shot.z += pace;
    shot.vz = pace;
  }
  w.events =
    tick === 0
      ? [
          {
            t: "shoot",
            a: 0,
            b: shot.id,
            x: shot.x,
            y: shot.y,
            z: shot.z,
            v: 0,
            s: `${entry.cardId}|${entry.look}`,
          },
        ]
      : [];
  effects.tick(w, actors);
}

export function createDarkArena(
  renderer: WebGPURenderer,
  base: Stage = STAGES[0]!,
  shadow = 1024,
  envTexture?: Texture,
): { arena: StudioArena; flat: Stage; floor: Mesh } {
  return createStudioArena(renderer, base, shadow, envTexture, 0x141923);
}

export function resetEffectScene(
  entry: EffectEntry,
  w: World,
  actors: Actor[],
  effects: Effects,
): void {
  effects.clear();
  const [me, foe] = w.fighters as [World["fighters"][0], World["fighters"][0]];
  Object.assign(me, {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    hp: me.hpMax,
    boost: 100,
    state: ST.ground,
    stateFrame: 0,
    action: null,
    moveFrame: 0,
    meleeKey: "",
    meleeStage: 0,
    meleePhase: 0,
    burstLeft: entry.kind === "burst" ? 60 : 0,
    burstType: entry.kind === "burst" ? (entry.burst ?? 0) : 0,
  });
  Object.assign(foe, {
    x: 0,
    y: 0,
    z: 22,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    hp: foe.hpMax,
    boost: 100,
    state: ST.ground,
    stateFrame: 0,
    action: null,
    moveFrame: 0,
    meleeKey: "",
    meleeStage: 0,
    meleePhase: 0,
  });
  const single = SINGLE_ACTOR_EFFECTS.has(entry.kind);
  for (const a of actors) {
    a.rig.mesh.visible = single ? a.slot === 0 : true;
    a.snap(bySlot(w, a.slot)!);
  }
  w.shots = [];
  w.events = [];
}

export function stepEffectScene(
  entry: EffectEntry,
  tick: number,
  w: World,
  actors: Actor[],
  effects: Effects,
): void {
  const me = w.fighters[0]!;
  w.frame++;
  const evt = EFFECT_EVENTS[entry.kind];
  w.events = tick === 0 && evt ? [evt] : [];
  if (entry.kind === "jets") {
    me.state = ST.dash;
    me.vz = 3;
    me.boost = 80;
  }
  if (entry.kind === "blade") {
    stepWorld(w, [tick === 2 ? BLADE_WORD : NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
  }
  for (const a of actors) a.tick(w, bySlot(w, a.slot)!);
  effects.tick(w, actors);
}

const GROUND_DIST_OVERRIDES: Partial<Record<ShotEntry["spec"]["look"], [number, number]>> = {
  mine: [16, 1.8],
  star: [20, 2],
  wall: [40, 8],
};

const HEAD_LOOKS = new Set(["lens", "drone", "barnacle", "blade", "dart", "net", "buoy", "stone"]);
const COMPACT_RADIUS_LOOKS = new Set(["lens", "barnacle", "stone"]);

export function cameraForShot(
  camera: PerspectiveCamera,
  entry: ShotEntry,
  shot: Shot,
): [number, number, number] {
  const r = Math.max(2, entry.spec.radius);
  if (entry.spec.look === "laser" || entry.spec.look === "ray") {
    camera.position.set(Math.max(46, r * 4.5), Math.max(24, r * 2), 62);
    camera.lookAt(0, 10, 16);
    return [0, 10, 16];
  }
  if (GROUND_LOOKS.has(entry.spec.look)) {
    const [dist, y] = GROUND_DIST_OVERRIDES[entry.spec.look] ?? [Math.max(32, r * 3.2), 2];
    camera.position.set(dist * 0.65, dist * 0.72, dist * 0.78);
    camera.lookAt(0, y, 0);
    return [0, y, 0];
  }
  if (HEAD_LOOKS.has(entry.spec.look)) {
    const vr = COMPACT_RADIUS_LOOKS.has(entry.spec.look) ? Math.min(r, 3.6) : r;
    const span = Math.max(16, vr * 4.2);
    camera.position.set(-span * 0.72, span * 0.38 + 3, shot.z + span * 0.78);
    camera.lookAt(0, shot.y, shot.z);
    return [0, shot.y, shot.z];
  }
  const focusZ = -24 * 0.25 + shot.z * 0.75;
  const span = Math.max(32, Math.abs(shot.z - -24) * 0.85, r * 6.4);
  camera.position.set(-span * 0.78, span * 0.38 + 5, focusZ + span * 0.72);
  camera.lookAt(0, shot.y + (entry.spec.look === "boat" ? 2 : 0), focusZ + 1);
  return [0, shot.y + (entry.spec.look === "boat" ? 2 : 0), focusZ + 1];
}

export function cameraForEffect(
  camera: PerspectiveCamera,
  entry: EffectEntry,
): [number, number, number] {
  const lookZ = entry.kind === "hit" || entry.kind === "clash" || entry.kind === "blade" ? 11 : 0;
  camera.position.set(entry.kind === "demise" || entry.kind === "blast" ? 42 : 30, 18, lookZ + 38);
  camera.lookAt(0, 9, lookZ);
  return [0, 9, lookZ];
}

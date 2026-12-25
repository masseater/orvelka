import { uniform } from "three/tsl";
import { InstancedMesh, Matrix4, Quaternion, Vector3, type Group } from "three/webgpu";
import { ROUNDS, munition, roundOf } from "#/mech/index.ts";
import { barges, mechMaterial, type Actor } from "#/motion/index.ts";
import { GUEST, HAZY, Marks, lin, pierce, stamped, type F1, type V } from "#/render/index.ts";
import { bySlot, groundAt, radiusOf, type Shot, type World } from "#/sim/index.ts";
import { MOVES } from "#/stage/index.ts";
import { CARDS, isMelee, type Look, type ShotSpec } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";
import { SHAFT } from "./beams.ts";
import { chain, slack } from "./chains.ts";
import { eager, guard, halo, loose, plates, shroud, strain } from "./cling.ts";
import { ablaze, bonfire, smoke, smoulder } from "./fire.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { Mirage } from "./mirage.ts";
import { massive } from "./omen.ts";
import { dusted, orrery } from "./orrery.ts";
import { BOOK } from "./plume.ts";
import { Pools, brim } from "./pools.ts";
import { Shells } from "./pulse.ts";
import { lingers, reach, thread } from "./ray.ts";
import { loops, peal, pour } from "./torrent.ts";
import { breaker, spray } from "./wave.ts";

export const JET: V = [1.0, 0.24, 0.02];
const DULL: V = lin(0x8d857b);
const SMOKE: V = [0.62, 0.58, 0.53];
const ASHEN: V = [0.12, 0.1, 0.09];

const MOST = 96;
const STILL = 0.05;
const SURGE = 2;
const KEEP: Partial<Record<Look, number>> = {
  missile: 26,
  claw: 18,
  flare: 30,
  torpedo: 26,
  lob: 20,
  tracer: 6,
  lance: 14,
  lamp: 34,
  star: 16,
};
const LONG: Partial<Record<Look, number>> = {
  beam: 24,
  lance: 44,
  tracer: 12,
  shell: 13,
  bolt: 20,
  needle: 10,
  spear: 16,
};

type Trace = readonly [root: number, tip: number, floor: number, alpha: number];
const TRACE: Partial<Record<Look, Trace>> = {
  needle: [0, 0.34, 0.8, 0.85],
  spear: [0, 0.6, 0.8, 0.85],
  missile: [0.18, 0.5, 0, 0.4],
  claw: [0.3, 0.7, 0, 0.5],
  flare: [0, 0.6, 0.7, 0.8],
  torpedo: [0.18, 0.5, 0, 0.4],
  stone: [0, 0.7, 0.7, 0.6],
  beam: [0.05, 0.62, 0.7, 0.8],
  lance: [0.1, 1.1, 0.7, 0.85],
  tracer: [0, 0.24, 0.7, 0.75],
  shell: [0.15, 0.6, 0.8, 0.8],
  bolt: [0.15, 0.9, 0.8, 0.8],
  fin: [0.1, 0.55, 0.8, 0.75],
  lob: [0.1, 0.6, 0.8, 0.75],
  lamp: [0.15, 1.5, 0.7, 0.62],
  star: [0, 2.3, 0.7, 0.6],
};

const FADING = 9;
const RUSH = { trace: [0.12, 1.15, 1, 0.92] as Trace, keep: 13 };

interface Track {
  id: number;
  look: Look;
  body: string | undefined;
  spec: ShotSpec;
  owner: number;
  target: number;
  team: number;
  live: boolean;
  age: number;
  hp: number;
  length: number;
  after: number;
  turn: Vector3;
  v: Vector3;
  pts: { x: number; y: number; z: number }[];
  off: Vector3;
  roll: number;
  dying: number;
  homing: number;
  prev: Vector3;
  now: Vector3;
  dir: Vector3;
  gear: Gear | null;
  step: Vector3;
  jolt: { at: number; k: number };
  boards: number[];
  keen: number;
  on: number;
  staged: boolean;
}
export type Flight = Readonly<
  Pick<Track, "id" | "prev" | "now" | "off" | "dir" | "v" | "age" | "live" | "team">
>;

interface Gear {
  name: "swim" | "wait" | "rush";
  since: number;
  left: number;
}

function gearOf({ phases }: ShotSpec, age: number): Gear | null {
  const i = phases?.findLastIndex((p) => p.from <= age) ?? -1;
  if (i < 0) return null;
  const [last, now, next] = [phases![i - 1], phases![i]!, phases![i + 1]];
  return {
    name:
      next && next.speed > now.speed * SURGE
        ? "wait"
        : last && now.speed > last.speed * SURGE
          ? "rush"
          : "swim",
    since: age - now.from,
    left: next ? next.from - age : Infinity,
  };
}

type Aged = Pick<Shot, "spec" | "age">;
const burning = ({ spec, age }: Aged): number =>
  Math.max(0.01, Math.min(1, age / 10, (spec.life - age) / 26));
const shone = ({ spec, age }: Aged): number =>
  Math.max(0.05, Math.min(1, 0.3 + age / 9, (spec.life - age) / 8));
const cladding = ({ spec, on }: Pick<Track, "spec" | "on">): boolean =>
  on >= 0 && spec.kind === "wall";
const lures = (id: string): boolean =>
  [...CARDS.values()].some(
    ({ id: card, def }) =>
      card.startsWith(`${id}.`) && !isMelee(def) && def.spawns?.some((s) => s.shot.lure),
  );

export class Volleys {
  private readonly kit: Kit;
  private readonly tracks = new Map<number, Track>();
  private readonly solids: Record<string, InstancedMesh> = {};
  private readonly codes = [uniform(1), uniform(1)];
  private readonly pools: Pools;
  private readonly shells: Shells;
  private readonly mirages = new Map<number, Mirage>();
  fresh = false;
  private readonly props: { name: string; at: Vector3; q: Quaternion; size: number }[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly turn = new Quaternion();
  private readonly s = new Vector3();
  private readonly z = new Vector3(0, 0, 1);

  constructor(group: Group, kit: Kit, actors: readonly Actor[]) {
    this.kit = kit;
    this.pools = new Pools(kit.air, kit.sides, 3);
    this.shells = new Shells(kit.air, kit.sides, 5);
    group.add(this.pools.mesh, this.shells.mesh);
    for (const a of actors)
      if (lures(a.rig.model.id)) {
        const m = new Mirage(a.rig, kit.sides);
        this.mirages.set(a.slot, m);
        group.add(m.mesh);
      }
    this.codes.forEach((code, team) => {
      const { material, uniforms } = mechMaterial(null, 1, true);
      material.mrtNode = stamped(code as unknown as F1);
      pierce(material, HAZY);
      uniforms.dust.value = 0;
      uniforms.heat.value = 1;
      for (const name of ROUNDS) {
        const mesh = new InstancedMesh(munition(name), material, MOST);
        mesh.count = 0;
        mesh.visible = false;
        mesh.castShadow = true;
        mesh.layers.enable(MOVES);
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.solids[`${name}${team}`] = mesh;
        group.add(mesh);
      }
    });
  }

  face(team: number): void {
    this.codes.forEach((code, t) => (code.value = Marks.code(GUEST + (t === team ? 0 : 1))));
  }

  present(run: (at: Vector3, r: number, team: number) => void): void {
    for (const t of this.tracks.values())
      if (t.live && t.body) run(t.now, t.look === "wall" ? 16 : t.look === "drone" ? 9 : 4, t.team);
  }

  clad(slot: number): boolean {
    return [...this.tracks.values()].some((t) => t.live && t.on === slot && cladding(t));
  }

  launch(s: Shot, off: Vector3): void {
    this.tracks.set(s.id, this.track(s, off));
  }

  stage(id: number, staged: boolean): Flight | undefined {
    const t = this.tracks.get(id);
    if (t) t.staged = staged;
    return t;
  }

  hold(id: number, off: Vector3): void {
    this.tracks.get(id)?.off.copy(off);
  }

  clear(): void {
    this.tracks.clear();
    this.pools.clear();
  }

  private track(s: Shot, off = new Vector3()): Track {
    const p = new Vector3(s.x, s.y, s.z);
    return {
      id: s.id,
      look: s.spec.look,
      body: roundOf(s.source, s.spec.look),
      spec: s.spec,
      owner: s.owner,
      target: s.target,
      team: s.team,
      live: true,
      age: s.age,
      hp: s.hp,
      length: s.length,
      after: s.mirroredLength,
      turn: new Vector3(s.prevX, s.prevY, s.prevZ),
      v: new Vector3(s.vx, s.vy, s.vz),
      pts: [],
      off,
      roll: 0,
      dying: 0,
      homing: s.tracking ? 1 : 0,
      prev: p.clone(),
      now: p,
      dir: new Vector3(s.vx, s.vy, s.vz).normalize(),
      gear: gearOf(s.spec, s.age),
      step: new Vector3(),
      jolt: { at: 0, k: 0 },
      boards: [],
      keen: 0,
      on: s.bearer,
      staged: false,
    };
  }

  tick(w: World): void {
    const { kit } = this;
    this.fresh = true;
    this.pools.tick(w);
    const live = new Set<number>();
    for (const s of [...w.shots, ...barges(w)]) {
      live.add(s.id);
      let t = this.tracks.get(s.id);
      if (!t) {
        this.tracks.set(s.id, (t = this.track(s)));
        if ((t.body === "weight" || t.body === "grapnel") && s.spec.kind === "drone" && s.age < 12)
          this.thump(w, s);
        for (const q of this.tracks.values())
          if (q.keen > 0 && q.spec.child === s.spec && q.now.distanceTo(t.now) < 12) {
            loose(kit, w, s);
            break;
          }
      }
      t.prev.copy(t.now);
      t.now.set(s.x, s.y, s.z);
      t.step.subVectors(t.now, t.prev);
      if (cladding(t))
        guard(
          kit,
          w,
          t,
          s.hp,
          w.events.find((e) => e.t === "deflect" && e.a === s.bearer),
        );
      if (s.spec.relay || s.spec.wary) {
        t.keen = eager(w, s);
        if (t.keen > 0) strain(kit, w, s, t.keen);
      }
      t.v.set(s.vx, s.vy, s.vz);
      Object.assign(t, {
        spec: s.spec,
        age: s.age,
        hp: s.hp,
        length: s.length,
        after: s.mirroredLength,
        target: s.target,
        live: true,
        dying: 0,
      });
      t.turn.set(s.prevX, s.prevY, s.prevZ);
      if (s.spec.kind !== "laser") t.off.multiplyScalar(0.8);
      if (t.v.lengthSq() > 0) t.dir.copy(t.v).normalize();
      t.roll +=
        t.look === "blade"
          ? 0.52
          : s.spec.kind === "lob"
            ? 0.16
            : t.look === "buoy"
              ? 0.12
              : t.look === "stone"
                ? 0.42
                : 0.03;
      t.homing += ((s.tracking ? 1 : 0) - t.homing) * 0.3;
      const gear = gearOf(s.spec, s.age);
      if (gear?.name === "rush" && t.gear?.name !== "rush") this.kindle(t);
      t.gear = gear;
      t.pts.push({ x: s.x + t.off.x, y: s.y + t.off.y, z: s.z + t.off.z });
      while (t.pts.length > (gear?.name === "rush" ? RUSH.keep : (KEEP[t.look] ?? 11)))
        t.pts.shift();
      if (!t.staged) this.shed(w, s, t);
    }
    for (const [id, t] of this.tracks) {
      if (live.has(id)) continue;
      if (t.live && cladding(t) && t.age < t.spec.life - 1)
        guard(
          kit,
          w,
          t,
          0,
          w.events.find((e) => e.t === "deflect" && e.a === t.on),
        );
      if (t.live && t.look === "ray") reach(w, t);
      t.live = false;
      t.dying++;
      t.pts.shift();
      if (
        t.look === "ray"
          ? !lingers(t)
          : t.dying > (t.look === "pulse" ? FADING : 6) && t.pts.length < 2
      )
        this.tracks.delete(id);
    }
  }

  private kindle(t: Track): void {
    const { kit } = this;
    const { dir, now, team } = t;
    const tail = now.clone().addScaledVector(dir, -2.4);
    const back = xyz(dir.clone().negate());
    kit.glows.add(GLOW.star, {
      at: xyz(tail),
      size: 8,
      color: [9, 6.6, 3.4],
      life: 6,
      hold: 0.6,
      front: 3,
    });
    kit.glows.add(GLOW.disc, {
      at: xyz(tail),
      normal: xyz(dir),
      size: 2,
      grow: 1.25,
      color: kit.sides.tone(team, 1.2),
      alpha: 1,
      life: 13,
      hold: 0.95,
      spin: 0,
    });
    kit.sparks(xyz(tail), 6, 1.8, { way: back, spread: 0.4, life: 13, size: 0.13 });
    for (let i = 0; i < 3; i++)
      kit.clouds.add({
        at: xyz(tail),
        vel: [
          back[0] * kit.r(0.9, 0.3) + kit.r(0.12),
          back[1] * kit.r(0.9, 0.3) + kit.r(0.12),
          back[2] * kit.r(0.9, 0.3) + kit.r(0.12),
        ],
        size: 1.3,
        grow: 0.12,
        life: 30,
        tint: SMOKE,
        alpha: 0.6,
        from: 3,
        drag: 0.88,
      });
  }

  private aim(t: Track, p: Vector3, { since, left }: Gear): void {
    const { trails, glows, sides } = this.kit;
    const k = left / (since + left);
    const tone = sides.tone(t.team, 1.3);
    if (this.fresh)
      glows.add(GLOW.ring, {
        at: xyz(p),
        size: 2.4 + 8.5 * k ** 1.3,
        color: tone,
        life: 1,
        alpha: Math.min(1, 0.35 + since * 0.13),
        hold: 0.95,
        spin: 0,
      });
    const far = 5 + 17 * (1 - k);
    trails.add(
      [2, far].map((d) => ({ x: p.x + t.dir.x * d, y: p.y + t.dir.y * d, z: p.z + t.dir.z * d })),
      () => 0.34,
      tone,
      (u) => (1 - u) * 0.9,
    );
  }

  private thump(w: World, s: Shot): void {
    const { kit } = this;
    const at: V = [s.x, groundAt(w.stage, s.x, s.z, s.y + 4), s.z];
    kit.skirt(at, 6.5, { stage: w.stage, tall: 1.5, alpha: 0.72, life: 30 });
    kit.puffs(at, 5, {
      stage: w.stage,
      size: 1.3,
      speed: 0.34,
      alpha: 0.6,
      life: 38,
      up: 0.12,
      ring: 1,
    });
    kit.debris(at, 5, 0.42, at[1], { clod: 1, size: 0.34 });
    if (!kit.wet(at))
      kit.marks.scar({ at, size: 3, color: [0.05, 0.04, 0.035], alpha: 0.55, life: 420 });
    kit.quake(...at, 0.5);
  }

  private shed(w: World, s: Shot, t: Track): void {
    const { kit } = this;
    const { glows, clouds, sides } = kit;
    const at = xyz(s);
    switch (t.look) {
      case "flare": {
        const hot = kit.r(1.25, 0.75);
        const tip: V = [s.x + t.dir.x * 1.5, s.y + t.dir.y * 1.5, s.z + t.dir.z * 1.5];
        if (s.age % 2 === 0) {
          glows.add(GLOW.orb, {
            at: tip,
            size: 2.5 * hot,
            color: sides.tone(s.team, 2.6, 0.35),
            life: 3,
            alpha: 0.9,
            hold: 0.8,
          });
          glows.add(GLOW.star, {
            at: tip,
            size: 3.6 * hot,
            color: sides.tone(s.team, 4, 0.7),
            life: 2,
            hold: 0.6,
          });
        }
        if (s.age % 3 === 0)
          kit.sparks(tip, 1, 0.5, { life: 22, size: 0.1, color: sides.tone(s.team, 4, 0.4) });
        if (s.age % 6 === 0)
          clouds.add({
            at: [tip[0], tip[1] + 0.6, tip[2]],
            size: 0.8,
            grow: 0.05,
            life: 52,
            tint: [0.72, 0.6, 0.57],
            alpha: 0.42,
            vel: [kit.r(0.03), 0.13, kit.r(0.03)],
            lift: 0.002,
            from: 5,
          });
        return;
      }
      case "claw": {
        const tail: V = [s.x - t.dir.x * 3, s.y - t.dir.y * 3, s.z - t.dir.z * 3];
        glows.add(GLOW.orb, {
          at: tail,
          size: 2.4,
          color: sides.tone(s.team, 2.8, 0.4),
          life: 3,
          alpha: 0.9,
          hold: 0.8,
        });
        glows.add(GLOW.streak, {
          at: tail,
          vel: [-t.dir.x * 0.8, -t.dir.y * 0.8, -t.dir.z * 0.8],
          size: 0.3,
          color: sides.tone(s.team, 2.2, 0.3),
          alpha: 0.8,
          life: 8,
          drag: 0.94,
          stretch: 9,
        });
        if (s.age % 3 === 0)
          clouds.add({
            at: tail,
            size: 0.9,
            grow: 0.06,
            life: 26,
            tint: SMOKE,
            alpha: 0.4,
            from: 4,
            drag: 0.9,
          });
        return;
      }
      case "missile":
      case "torpedo": {
        if (s.age % 2 === 0)
          clouds.add({
            at: [s.x - t.dir.x * 2, s.y - t.dir.y * 2, s.z - t.dir.z * 2],
            size: 0.95,
            grow: 0.05,
            life: 34,
            tint: SMOKE,
            alpha: 0.55,
            from: 4,
            drag: 0.9,
          });
        const g = t.look === "torpedo" && s.age % 4 === 0 ? groundAt(w.stage, s.x, s.z, s.y) : -999;
        if (s.y - g < 8)
          kit.puffs([s.x - t.dir.x * 3, g, s.z - t.dir.z * 3], 2, {
            stage: w.stage,
            size: 1.2,
            speed: 0.4,
            alpha: 0.5,
            life: 26,
            up: 0.03,
            ring: 0.7,
          });
        return;
      }
      case "surf":
        spray(kit, w.stage, s, t.dir);
        return;
      case "stone":
        if (s.spec.radius > 4 && s.age % 2 === 0)
          kit.puffs([s.x - t.dir.x * 4, groundAt(w.stage, s.x, s.z, s.y), s.z - t.dir.z * 4], 3, {
            stage: w.stage,
            size: 2,
            speed: 0.55,
            alpha: 0.55,
            life: 32,
            up: 0.05,
            ring: 1.2,
          });
        return;
      case "blaze":
        smoulder(kit, w.stage, s, burning(s));
        return;
      case "boat":
        smoke(kit, s, t.dir, this.sized(t));
        if (s.age % 2 === 0)
          kit.puffs([s.x - t.dir.x * 5, groundAt(w.stage, s.x, s.z, s.y), s.z - t.dir.z * 5], 2, {
            stage: w.stage,
            size: 1.4,
            speed: 0.4,
            alpha: 0.4,
            life: 26,
            up: 0.03,
            ring: 1.4,
          });
        return;
      case "star":
        dusted(kit, s, t.dir, shone(s));
        return;
      case "lamp": {
        const k = Math.min(1, s.age / 8, (s.spec.life - s.age) / 10);
        kit.lamps.flash([s.x, s.y + 1, s.z], [1, 0.72, 0.4], 120 * k, 2);
        if (s.age % 3 === 0)
          kit.sparks([s.x - t.dir.x * 2, s.y - 1, s.z - t.dir.z * 2], 1, 0.3, {
            life: 36,
            size: 0.12,
            color: [6, 3.4, 1.2],
            fall: 0.012,
          });
        return;
      }
      case "lob":
        if (s.spec.kind !== "drone" || s.age % 40 !== 24) return;
        kit.marks.ring({
          at: [s.x, groundAt(w.stage, s.x, s.z, s.y + 2), s.z],
          size: 3,
          grow: 0.34,
          color: sides.tone(s.team, 1.1),
          alpha: 0.9,
          life: 26,
          hold: 0.95,
        });
        return;
      case "barnacle":
        if (s.spec.wary && s.age % 48 === 0)
          kit.marks.ring({
            at: [s.x, groundAt(w.stage, s.x, s.z, s.y + 2), s.z],
            size: 3,
            grow: 0.6,
            color: sides.tone(s.team, 1.1),
            alpha: 0.9,
            life: 30,
            hold: 0.95,
          });
        return;
      case "mine":
        if (s.age > 24 && s.age % 40 === 0)
          glows.add(GLOW.ring, {
            at,
            size: 2,
            grow: 0.42,
            color: sides.tone(s.team, 1.05),
            alpha: 0.9,
            life: 22,
            spin: 0,
            hold: 0.95,
          });
        return;
      case "pulse":
        if (s.age % 2 === 0) kit.lamps.flash(at, sides.rgb(s.team), 900, 5);
        return;
      case "wave": {
        const r = radiusOf(s);
        const n: V = s.spec.speed < STILL ? [0, 1, 0] : xyz(t.dir);
        const k = Math.min(1, (s.spec.life - s.age) / 12 + 0.15);
        if (s.age % 2 === 0)
          glows.add(GLOW.disc, {
            at,
            size: r * 1.15,
            grow: 0.05,
            color: sides.tone(s.team, 1.15, 0.05),
            alpha: k,
            life: 9,
            normal: n,
            spin: 0,
            hold: 1,
          });
        if (s.age % 3 === 0)
          glows.add(GLOW.disc, {
            at,
            size: r * 0.62,
            grow: 0.09,
            color: [2.6, 2.2, 1.6],
            alpha: 0.6 * k,
            life: 7,
            normal: n,
            spin: 0,
            hold: 0.7,
          });
        const g = groundAt(w.stage, s.x, s.z, s.y);
        if (s.y - g < r + 10 && s.age % 2 === 0)
          kit.puffs([s.x, g, s.z], 3, {
            stage: w.stage,
            size: 1.6 + r * 0.3,
            speed: 0.6,
            alpha: 0.5,
            life: 30,
            up: 0.05,
          });
        return;
      }
      case "fog": {
        if (s.bearer >= 0) {
          if (s.age % 2 === 0) shroud(kit, w, s, t.step);
          return;
        }
        if (s.age % 3) return;
        const out = Math.min(1, s.age / 30) * Math.min(1, (s.spec.life - s.age) / 60);
        for (let i = 0; i < 3; i++) {
          const a = kit.r(Math.PI);
          const d = s.spec.radius * Math.sqrt(kit.r(1, 0)) * out;
          const x = s.x + Math.cos(a) * d;
          const z = s.z + Math.sin(a) * d;
          clouds.add({
            at: [x, groundAt(w.stage, x, z, s.y + 8) + kit.r(16, 3), z],
            vel: [kit.r(0.05), 0.02, kit.r(0.05)],
            size: kit.r(12, 8),
            grow: 0.02,
            tint: [0.78, 0.83, 0.86],
            alpha: 0.34 * out,
            life: 84,
            drag: 0.99,
            from: 18,
            tilt: 3,
          });
        }
        return;
      }
      case "laser":
        this.scorch(w, s, t);
        return;
      default:
    }
  }

  private thread(
    w: World,
    actors: readonly Actor[],
    t: Track,
    p: Vector3,
    floor: number,
    k: number,
  ): void {
    const o = actors.find((a) => a.slot === t.owner);
    if (!o?.rig.model.muzzles["palm"]) return;
    const { sides, trails } = this.kit;
    const h = o.point("palm");
    const sag = Math.min(7, h.distanceTo(p) * 0.07);
    const line = Array.from({ length: 15 }, (_, i) => {
      const u = i / 14;
      const [x, z] = [h.x + (p.x - h.x) * u, h.z + (p.z - h.z) * u];
      return {
        x,
        y: Math.max(
          groundAt(w.stage, x, z, h.y) + 0.4,
          h.y + (p.y - h.y) * u - Math.sin(u * Math.PI) * sag,
        ),
        z,
      };
    });
    trails.add(
      line,
      () => Math.max(0.09, floor * 0.3),
      sides.tone(t.team, 1.5, 0.3),
      () => 0.7 * Math.max(0, k),
    );
  }

  private scorch(w: World, s: Shot, t: Track): void {
    const { kit } = this;
    const r = s.spec.radius;
    const from = t.now.clone().add(t.off);
    const face = kit.sides.rgb(s.team);
    const power = Math.min(1, s.age / 4) * Math.min(1, (s.spec.life - s.age) / 8 + 0.15);
    if (massive(s.spec)) pour(kit, w.stage, s, xyz(from), xyz(t.dir));
    else if (s.age % 2 === 0) {
      const mouth: V = [
        from.x + t.dir.x * r * 0.6,
        from.y + t.dir.y * r * 0.6,
        from.z + t.dir.z * r * 0.6,
      ];
      kit.glows.add(GLOW.orb, {
        at: mouth,
        size: (3 + r * 2.6) * power,
        color: kit.sides.tone(s.team, 3.4, 0.35),
        life: 5,
        alpha: 0.9,
        hold: 0.5,
      });
      kit.glows.add(GLOW.star, {
        at: mouth,
        size: (2.4 + r * 1.7) * power,
        color: kit.sides.tone(s.team, 4.6, 0.5),
        life: 3,
        alpha: 0.8,
        hold: 0.35,
      });
    }
    kit.lamps.flash(xyz(from), face, 560 * power, 2);
    if (s.length >= 425) return;
    const e: V = [s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length];
    if (s.length > s.spec.speed * s.age - 1) {
      kit.glows.add(GLOW.star, {
        at: e,
        size: 3 + r * 1.4,
        color: kit.sides.tone(s.team, 3.4, 0.6),
        life: 2,
        hold: 0.45,
        front: r,
      });
      return;
    }
    const back: V = [-t.dir.x, -t.dir.y + 0.35, -t.dir.z];
    kit.lamps.flash(
      [e[0] + back[0] * 5, e[1] + back[1] * 5, e[2] + back[2] * 5],
      [1, 0.6, 0.3],
      1300 * power,
      2,
    );
    kit.glows.add(GLOW.star, {
      at: e,
      size: 5 + r * 2.6,
      color: [6, 4.6, 2.8],
      life: 3,
      hold: 0.4,
    });
    kit.sparks(e, 4, 1.7, { way: back, spread: 0.85, life: 20, size: 0.16 });
    if (s.age % 3 === 0)
      kit.clouds.add({
        at: e,
        book: BOOK.blast,
        size: 2.6 + r,
        life: 26,
        tint: ASHEN,
        alpha: 0.7,
        fire: 0.9,
        vel: [back[0] * 0.3 + kit.r(0.12), back[1] * 0.3 + 0.1, back[2] * 0.3 + kit.r(0.12)],
        rush: 1.6,
        tilt: 3,
      });
    if (s.age % 4 === 0)
      kit.debris(e, 1, 0.8, groundAt(w.stage, e[0], e[2], e[1] + 3), {
        size: 0.4,
        hot: 1,
        way: back,
      });
    const g = groundAt(w.stage, e[0], e[2], e[1] + 3);
    if (s.age % 5 || e[1] - g >= 4) return;
    const sod: V = [e[0], g, e[2]];
    if (kit.wet(sod))
      kit.spume(sod, 4, {
        stage: w.stage,
        way: [back[0] * 0.3, 1, back[2] * 0.3],
        speed: 1.1,
        size: 1.6 + r * 0.6,
        life: 36,
      });
    else
      kit.marks.scar({
        at: sod,
        size: 2.4 + r * 1.3,
        color: [0.03, 0.024, 0.022],
        alpha: 0.7,
        life: 420,
      });
  }

  frame(w: World, actors: readonly Actor[], alpha: number, eye: Vector3): void {
    const counts: Record<string, number> = {};
    this.pools.frame(w.frame + alpha);
    this.shells.begin();
    for (const t of this.tracks.values())
      if (!t.staged) this.draw(w, actors, t, alpha, eye, counts);
    for (const { name, at, q, size } of this.props) this.put(counts, name, at, q, size);
    this.props.length = 0;
    this.shells.end();
    this.fresh = false;
    for (const m of this.mirages.values()) if (!this.tracks.get(m.id)?.live) m.snuff();
    for (const [name, mesh] of Object.entries(this.solids)) {
      mesh.count = counts[name] ?? 0;
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private draw(
    w: World,
    actors: readonly Actor[],
    t: Track,
    alpha: number,
    eye: Vector3,
    counts: Record<string, number>,
  ): void {
    const { beams, trails, sides } = this.kit;
    const { look, spec, dir } = t;
    const p = new Vector3().lerpVectors(t.prev, t.now, alpha).add(t.off);
    const floor = p.distanceTo(eye) * 0.0052;
    const r = spec.radius;
    const fade = t.live ? 1 : Math.max(0, 1 - t.dying / 7);
    const speed = t.v.length();
    const trace = t.gear?.name === "rush" ? RUSH.trace : TRACE[look];
    if (trace && t.pts.length > 1 && speed > STILL) {
      const pts = t.live ? [...t.pts.slice(0, -1), p] : t.pts;
      const wide = Math.max(trace[1], floor * trace[2]);
      const side = sides.rgb(t.team);
      const tail: V =
        t.homing > 0.95
          ? sides.tone(t.team)
          : [
              DULL[0] + (side[0] - DULL[0]) * t.homing,
              DULL[1] + (side[1] - DULL[1]) * t.homing,
              DULL[2] + (side[2] - DULL[2]) * t.homing,
            ];
      trails.add(
        pts,
        (k) => trace[0] + k * wide,
        tail,
        (k) => k * trace[3] * fade,
      );
    }
    if (look === "pulse") return this.swell(w, t, floor, alpha);
    if (look === "ray") return thread(this.kit, t, p, eye, this.fresh);
    if (look === "wave")
      return peal(
        this.kit,
        t,
        xyz(p),
        xyz(dir),
        radiusOf({ spec, age: t.age + alpha }),
        fade * Math.min(1, (spec.life - t.age) / 10),
        floor,
      );
    if (!t.live) return;
    const long = Math.min(LONG[look] ?? 0, t.age * speed);
    const tail: V = [p.x - dir.x * long, p.y - dir.y * long, p.z - dir.z * long];
    if (look === "beam" || look === "lance" || look === "tracer") {
      const wide = Math.max(
        look === "lance" ? Math.max(1.7, r * 0.95) : look === "tracer" ? 0.44 : 1.3,
        floor * (look === "tracer" ? 0.6 : 1.1),
      );
      beams.put(
        tail,
        [p.x + dir.x, p.y + dir.y, p.z + dir.z],
        wide,
        sides.tone(t.team, 1.15),
        SHAFT.bolt,
        1,
        t.id * 0.137,
      );
      return;
    }
    if (look === "laser") {
      const k = Math.min(1, t.age / 4) * Math.min(1, (spec.life - t.age) / 8 + 0.12);
      const e = new Vector3().copy(t.now).addScaledVector(t.v, t.length);
      const shaft = (a: V, b: V): void =>
        beams.put(
          a,
          b,
          (r * 1.12 + 0.25) * (0.3 + 0.7 * k),
          sides.tone(t.team, 1.2),
          SHAFT.pillar,
          0.4 + 0.75 * k,
          t.id * 0.137,
        );
      shaft(xyz(p), xyz(e));
      if (massive(spec)) loops(this.kit, t, xyz(p), xyz(dir), alpha, eye);
      if (t.after > 0)
        shaft(xyz(t.turn), [
          t.turn.x + t.v.x * t.after,
          t.turn.y - t.v.y * t.after,
          t.turn.z + t.v.z * t.after,
        ]);
      return;
    }
    if (look === "surf") return breaker(this.kit, w.stage, t, p, alpha, eye);
    if (look === "star")
      return orrery(this.kit, t.team, p, r, shone(t), w.frame + alpha + t.id, eye, this.fresh);
    if (cladding(t)) return this.board(w, t, p, alpha, counts);
    if (look === "net") return this.web(t, p, floor, alpha);
    if (look === "fog")
      this.rim(w, t, floor, 0.3 + 0.7 * Math.min(1, t.age / 30, (spec.life - t.age) / 60), 0.8);
    if (look === "pool") this.rim(w, t, floor, brim(t), 1);
    if (look === "blaze") {
      this.rim(w, t, floor, Math.min(1, 0.4 + t.age / 10, (spec.life - t.age) / 20), 1);
      bonfire(this.kit, w.stage, xyz(t.now), r, burning(t), w.frame + alpha, t.id % 7);
    }
    const mirage = spec.lure && this.mirages.get(t.owner);
    if (mirage) return this.stand(mirage, t, p, alpha, w.frame);
    if (!t.body) return;
    if (LONG[look] && speed > STILL) {
      const wide =
        look === "spear"
          ? Math.max(0.55, floor * 0.75)
          : look === "needle"
            ? Math.max(0.38, floor * 0.75)
            : Math.max(look === "bolt" ? 0.68 : 0.46, floor * 0.8);
      beams.put(tail, xyz(p), wide, sides.tone(t.team, 1.1), SHAFT.bolt, 1, t.id * 0.137);
    }
    const scale = this.pose(w, actors, t, alpha, p, floor, r);
    this.put(counts, `${t.body}${t.team}`, p, this.q, scale);
  }

  prop(name: string, team: number, at: Vector3, q: Quaternion, size: number): void {
    this.props.push({ name: `${name}${team}`, at, q, size });
  }

  private put(
    counts: Record<string, number>,
    name: string,
    at: Vector3,
    q: Quaternion,
    size: number,
  ): void {
    const i = counts[name] ?? 0;
    if (i >= MOST) return;
    counts[name] = i + 1;
    this.solids[name]!.setMatrixAt(i, this.m.compose(at, q, this.s.setScalar(size)));
  }

  private board(
    w: World,
    t: Track,
    p: Vector3,
    alpha: number,
    counts: Record<string, number>,
  ): void {
    halo(this.kit, t, alpha, p);
    for (const { at, yaw, lean, size } of plates(t, w.frame, alpha, p)) {
      this.upright(yaw);
      this.q.multiply(this.turn.setFromAxisAngle(this.s.set(1, 0, 0), lean));
      this.put(counts, `${t.body}${t.team}`, at, this.q, size);
    }
  }

  private lead(t: Track, actors: readonly Actor[], alpha: number): Vector3 | undefined {
    let best: Track | undefined;
    for (const q of this.tracks.values())
      if (q.live && q.spec.rope && q.owner === t.owner && q.id < t.id && (!best || q.id > best.id))
        best = q;
    return best
      ? new Vector3().lerpVectors(best.prev, best.now, alpha)
      : actors.find((a) => a.slot === t.owner)?.point("@pelvis");
  }

  private stand(m: Mirage, t: Track, p: Vector3, alpha: number, frame: number): void {
    const { glows, sides } = this.kit;
    const left = t.spec.life - t.age;
    if (m.id !== t.id) m.cast(t.id, t.team, t.hp);
    m.place(p, t.age + alpha, left - alpha, t.hp, frame + alpha);
    if (!this.fresh) return;
    const k = Math.min(1, t.age / 10, Math.max(0, left / 12));
    const beat = 1 + 0.12 * Math.sin((frame + alpha) * 0.21);
    glows.add(GLOW.orb, {
      at: xyz(p),
      size: 3.4 * k * beat,
      color: [2.4, 1.8, 1],
      life: 1,
      alpha: 0.9,
      hold: 0.8,
      spin: 0,
    });
    glows.add(GLOW.star, {
      at: xyz(p),
      size: 6.5 * k * beat,
      color: sides.tone(t.team, 2.2, 0.55),
      life: 1,
      alpha: 0.7,
      hold: 0.5,
      spin: 0,
    });
    glows.add(GLOW.ring, {
      at: xyz(p),
      size: 2.7 * k,
      color: sides.tone(t.team, 1.3, 0.3),
      life: 1,
      alpha: 0.9,
      hold: 0.95,
      spin: 0,
    });
  }

  private web(t: Track, p: Vector3, floor: number, alpha: number): void {
    const { trails, sides } = this.kit;
    const { dir, spec, id } = t;
    const age = t.age + alpha;
    const wide = spec.radius * Math.min(1, 0.22 + age / 9);
    const [side, turn] = [new Vector3(dir.z, 0, -dir.x).normalize(), age * 0.045 + id];
    const up = new Vector3().crossVectors(dir, side);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const knot = (u: number, v: number): { x: number; y: number; z: number } => {
      const [a, b] = [u * Math.sqrt(1 - (v * v) / 2) * wide, v * Math.sqrt(1 - (u * u) / 2) * wide];
      const ahead =
        ((a * a + b * b) / (wide * wide) - 0.55) * 1.9 + 0.35 * Math.sin(age * 0.5 + u * 3 + v * 2);
      const q = p
        .clone()
        .addScaledVector(side, a * c - b * s)
        .addScaledVector(up, a * s + b * c)
        .addScaledVector(dir, ahead);
      return { x: q.x, y: q.y, z: q.z };
    };
    const rope = (list: { x: number; y: number; z: number }[], thick: number): void =>
      trails.add(
        list,
        () => Math.max(thick, floor * thick * 1.7),
        sides.tone(t.team, 1.1),
        () => 0.95,
      );
    const steps = Array.from({ length: 9 }, (_, i) => i / 4 - 1);
    for (const q of [-0.6, -0.2, 0.2, 0.6]) {
      rope(
        steps.map((u) => knot(u, q)),
        0.24,
      );
      rope(
        steps.map((v) => knot(q, v)),
        0.24,
      );
    }
    rope(
      Array.from({ length: 33 }, (_, i) => {
        const a = (i / 16) * Math.PI;
        const q = p
          .clone()
          .addScaledVector(side, Math.cos(a) * wide)
          .addScaledVector(up, Math.sin(a) * wide)
          .addScaledVector(dir, 0.9);
        return { x: q.x, y: q.y, z: q.z };
      }),
      0.46,
    );
  }

  private rim(w: World, t: Track, floor: number, k: number, alpha: number): void {
    this.kit.hoop(
      w.stage,
      xyz(t.now),
      t.spec.radius * k,
      Math.max(0.3, floor * 0.55),
      this.kit.sides.tone(t.team, 1.1),
      alpha * Math.min(1, k * 2),
    );
  }

  private swell(w: World, t: Track, floor: number, alpha: number): void {
    const { kit } = this;
    const { spec, team, id } = t;
    const age = Math.min(t.age + (t.live ? alpha : t.dying + alpha), spec.life + FADING);
    const spent = Math.max(0, age - spec.life) / FADING;
    const r = radiusOf({ spec, age: Math.min(age, spec.life) }) + 1.4 * spent;
    const k = Math.min(1, 0.5 + age / 5) * (1 - spent ** 1.6);
    const tone = kit.sides.tone(team, 1.25);
    this.shells.put(xyz(t.now), r, tone, k, age, spent * 1.1 - 0.12, (id * 0.37) % 7);
    const drop = t.now.y - groundAt(w.stage, t.now.x, t.now.z, t.now.y);
    if (drop < r)
      kit.hoop(
        w.stage,
        xyz(t.now),
        Math.sqrt(r * r - drop * drop),
        Math.max(1.5, floor * 1.2),
        tone,
        k,
      );
  }

  private sized({ spec, age }: Track): number {
    return (spec.radius / 2.6) * Math.min(1, 0.3 + age / 12);
  }

  private upright(yaw: number): void {
    this.q.setFromAxisAngle(this.s.set(0, 1, 0), yaw);
  }

  private pose(
    w: World,
    actors: readonly Actor[],
    t: Track,
    alpha: number,
    p: Vector3,
    floor: number,
    r: number,
  ): number {
    const { beams, glows, sides, trails } = this.kit;
    const { look, spec, dir, age } = t;
    const now = w.frame + alpha;
    const left = spec.life - age;
    const blink = (at: V, size: number): void => {
      if (this.fresh) glows.add(GLOW.orb, { at, size, color: sides.tone(t.team, 4, 0.4), life: 2 });
    };
    switch (look) {
      case "wall": {
        this.upright(t.length);
        p.y -= (1 - Math.min(1, age / 12, left / 14) ** 0.6) * 21;
        return 1;
      }
      case "lens": {
        const mark = bySlot(w, t.target);
        this.upright(mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : t.length);
        p.y += Math.sin(now * 0.05 + t.id) * 0.5;
        const fresh =
          this.fresh &&
          w.shots.some(
            (o) =>
              o.age < 6 &&
              o.id !== t.id &&
              Math.abs(o.x - o.vx * o.age - t.now.x) + Math.abs(o.z - o.vz * o.age - t.now.z) < 1,
          );
        if (fresh)
          glows.add(GLOW.star, { at: xyz(p), size: 6, color: sides.tone(t.team, 4, 0.3), life: 3 });
        beams.jet(new Vector3(p.x, p.y - 2.9, p.z), new Vector3(0, -1, 0), 0.3, 1.8, JET, t.id);
        return 0.8 * Math.min(1, age / 14, Math.max(0.01, left / 14));
      }
      case "dart": {
        const mark = bySlot(w, t.target);
        const to = mark
          ? new Vector3(mark.x - p.x, mark.y + 9 - p.y, mark.z - p.z).normalize()
          : dir.clone();
        this.q.setFromUnitVectors(this.z, to);
        beams.jet(
          p.clone().addScaledVector(to, -1.9),
          to.clone().negate(),
          0.3,
          1.6 + t.v.length() * 1.4,
          JET,
          t.id,
        );
        return 1.5 * Math.min(1, 0.3 + age / 8, Math.max(0.01, left / 10));
      }
      case "barnacle": {
        const fixed = spec.kind === "drone";
        const step = Math.hypot(t.v.x, t.v.z);
        this.upright(
          fixed
            ? t.length + 0.3 * t.keen * Math.sin(now * 0.8)
            : step > 0.05
              ? Math.atan2(t.v.x, t.v.z)
              : t.id,
        );
        if (fixed)
          p.y =
            groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) +
            1.1 * t.keen * Math.abs(Math.sin(now * 0.4 + t.id));
        else if (spec.kind === "mine") p.y += Math.abs(Math.sin(now * 0.4 + t.id)) * step * 0.7 - 1;
        const scale =
          (fixed ? r * 0.73 : 1.05) * Math.min(1, 0.2 + age / 12, Math.max(0.01, left / 10));
        if ((w.frame + t.id * 7) % (step > 0.3 ? 10 : 40) < 4)
          blink([p.x, p.y + 2.4 * scale, p.z], 1.3);
        return scale;
      }
      case "drone": {
        this.upright(t.length || bySlot(w, t.owner)!.yaw);
        p.y += Math.sin(now * 0.07 + t.id) * 0.5;
        beams.jet(new Vector3(p.x, p.y - 0.6, p.z), new Vector3(0, -1, 0), 0.4, 2.4, JET, t.id);
        return Math.min(1, age / 10, left / 8 + 0.01);
      }
      case "mine": {
        this.upright(now * 0.012 + t.id);
        p.y += Math.sin(now * 0.05 + t.id) * 0.35;
        const from = spec.rope && this.lead(t, actors, alpha);
        if (from)
          trails.add(
            Array.from({ length: 9 }, (_, i) => ({
              x: from.x + (p.x - from.x) * (i / 8),
              y: from.y + (p.y - from.y) * (i / 8) - Math.sin((i / 8) * Math.PI) * 0.9,
              z: from.z + (p.z - from.z) * (i / 8),
            })),
            () => Math.max(0.24, floor * 0.7),
            sides.tone(t.team, 1.1),
            () => 0.9,
          );
        if ((w.frame + t.id * 7) % (age > 24 ? 18 : 60) < 5) blink([p.x, p.y + 2.7, p.z], 1.5);
        return Math.min(1, 0.3 + age / 14);
      }
      case "lob": {
        if (t.body !== "weight") break;
        if (spec.kind !== "drone") {
          this.q.setFromUnitVectors(this.z, dir);
          if (r < 3.5)
            this.q.multiply(
              this.turn.setFromAxisAngle(this.s.set(1, 0, 0), t.roll * 1.7 + alpha * 0.27),
            );
          return Math.max(r < 3.5 ? Math.min(3.6, Math.max(1.4, r * 0.9)) : r * 1.35, floor * 1.6);
        }
        const drop = Math.min(1, age / 7);
        this.upright(t.id * 2.4);
        this.q
          .multiply(
            this.turn.setFromAxisAngle(
              this.s.set(1, 0, 0),
              Math.PI / 2 + 0.24 * Math.cos(t.id * 1.7),
            ),
          )
          .multiply(this.turn.setFromAxisAngle(this.s.set(0, 1, 0), 0.2 * Math.sin(t.id * 2.9)));
        p.y =
          groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) +
          1.15 +
          (1 - drop) * 0.8 +
          t.keen * (2.4 * t.keen + 0.3 * Math.sin(now * 2.1 + t.id));
        if ((w.frame + t.id * 7) % (left < 90 ? 12 : 26) < 5) blink([p.x, p.y + 2.1, p.z], 1.4);
        return 1.8 * Math.min(1, Math.max(0.01, left / 8));
      }
      case "buoy":
        if (spec.kind === "drone") {
          const mark = bySlot(w, t.target);
          const yaw = mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : t.length;
          this.upright(yaw);
          this.q
            .multiply(
              this.turn.setFromAxisAngle(
                this.s.set(1, 0, 0),
                Math.PI / 2 + 0.07 * Math.sin(now * 0.06 + t.id),
              ),
            )
            .multiply(this.turn.setFromAxisAngle(this.s.set(0, 1, 0), t.keen * now * 0.9));
          p.set(
            p.x - 2.4 * t.keen * Math.sin(yaw),
            p.y + Math.sin(now * 0.05 + t.id) * 0.5,
            p.z - 2.4 * t.keen * Math.cos(yaw),
          );
          return (r / 1.9) * Math.min(1, 0.3 + age / 12, Math.max(0.01, left / 10));
        }
        this.upright(t.roll * 2 + alpha * 0.24 + t.id);
        this.q.premultiply(
          this.turn.setFromAxisAngle(this.s.set(dir.z, 0, -dir.x).normalize(), 0.22),
        );
        return Math.max(r / 1.9, floor);
      case "lamp": {
        const k = Math.min(1, 0.4 + age / 10, Math.max(0.01, left / 10));
        p.y += Math.sin(now * 0.09 + t.id) * 0.45;
        this.upright(now * 0.03 + t.id);
        this.q.premultiply(
          this.turn.setFromAxisAngle(
            this.s.set(dir.z, 0, -dir.x).normalize(),
            -0.3 + Math.sin(now * 0.13 + t.id) * 0.14,
          ),
        );
        if (this.fresh) {
          glows.add(GLOW.orb, {
            at: xyz(p),
            size: 7.4 * k,
            color: [2.3, 1.45, 0.6],
            life: 1,
            alpha: 0.6,
            hold: 0.25,
            spin: 0,
          });
          glows.add(GLOW.ring, {
            at: xyz(p),
            size: 3.5 * k * (1 + 0.05 * Math.sin(now * 0.3)),
            color: sides.tone(t.team, 1.3),
            life: 1,
            alpha: 0.95,
            hold: 0.95,
            spin: 0,
          });
        }
        return Math.max((r / 1.6) * k * 1.1, floor);
      }
      case "hook": {
        if (spec.kind !== "drone") break;
        const sway = t.keen * Math.sin(now * 1.7);
        this.q.setFromUnitVectors(
          this.z,
          this.s
            .set(
              Math.sin(t.length) * 0.55 + 0.16 * sway,
              -1 + 0.7 * t.keen ** 2,
              Math.cos(t.length) * 0.55 - 0.16 * sway,
            )
            .normalize(),
        );
        p.y = groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) + 2.2 + 3 * t.keen ** 2;
        if ((w.frame + t.id * 7) % (left < 90 ? 14 : 34) < 5) blink([p.x, p.y + 4.2, p.z], 1.6);
        return 1.7 * Math.min(1, Math.max(0.01, left / 10));
      }
      case "needle":
      case "spear": {
        if (spec.kind !== "drone") break;
        const size = look === "needle" ? 1.5 : 0.62 + r * 0.24;
        const shiver = 0.16 * Math.max(0, 1 - age / 26) * Math.sin(age * 1.9);
        this.q.setFromUnitVectors(
          this.z,
          this.s.set(Math.sin(t.length) * 0.5 + shiver, -1, Math.cos(t.length) * 0.5).normalize(),
        );
        p.y = groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) + size * 3.4;
        if ((w.frame + t.id * 7) % (left < 90 ? 14 : 34) < 5)
          blink(
            [
              p.x - Math.sin(t.length) * size * 2.2,
              p.y + size * 4.4,
              p.z - Math.cos(t.length) * size * 2.2,
            ],
            1.6,
          );
        if (look === "needle")
          this.thread(w, actors, t, p, floor, Math.min(1, age / 10, left / 20));
        return size * Math.min(1, Math.max(0.01, left / 10));
      }
      case "boat": {
        const size = this.sized(t);
        this.upright(Math.atan2(dir.x, dir.z));
        p.y += Math.sin(now * 0.11 + t.id) * 0.5 - 3 * size;
        this.q.premultiply(
          this.turn.setFromAxisAngle(
            this.s.set(dir.x, 0, dir.z).normalize(),
            0.09 * Math.sin(now * 0.07 + t.id),
          ),
        );
        ablaze(this.kit, p, dir, size, now, t.id % 7);
        return size;
      }
      case "stone":
        this.upright(t.roll + alpha * 0.42);
        this.q.premultiply(
          this.turn.setFromAxisAngle(this.s.set(dir.z, 0, -dir.x).normalize(), -0.2),
        );
        return Math.max(r / 1.7, floor);
      default:
    }
    this.q.setFromUnitVectors(this.z, dir);
    if (look === "blade") {
      this.q
        .multiply(this.turn.setFromAxisAngle(this.s.set(1, 0, 0), t.roll + alpha * 0.52))
        .premultiply(this.turn.setFromAxisAngle(dir, 1.35));
      return 1;
    }
    this.q.multiply(
      this.turn.setFromAxisAngle(spec.kind === "lob" ? this.s.set(1, 0, 0) : this.z, t.roll),
    );
    if (look === "missile" || look === "fin" || look === "torpedo") {
      const { name, since } = t.gear ?? { name: "", since: 0 };
      const thrust =
        name === "swim"
          ? 0.55
          : name === "wait"
            ? 0.55 * Math.max(0, 1 - since / 5)
            : name === "rush"
              ? Math.min(2.4, 1 + since * 0.35)
              : 1;
      beams.jet(
        p.clone().addScaledVector(dir, -1.8),
        dir.clone().negate(),
        0.34 * thrust ** 0.6,
        3.6 * thrust,
        JET,
        t.id,
      );
      if (name === "wait") this.aim(t, p, t.gear!);
    }
    if (look === "hook" && spec.kind === "lob") {
      trails.add(
        t.pts.slice(-9),
        (u) => 0.3 + 0.5 * u,
        [0.1, 0.07, 0.09],
        (u) => u,
      );
      trails.add(
        t.pts.slice(-9),
        (u) => (Math.floor(u * 16) % 2 ? 0.62 : 0.3),
        [1.1, 0.95, 0.7],
        (u) => u,
      );
      return 1.6 * (r / 2.6);
    }
    if (look === "hook") {
      const o = actors.find((a) => a.slot === t.owner);
      if (o) {
        chain(this.kit, slack(o.point(o.rig.model.muzzles["palm"] ? "palm" : "@grapple"), p));
      }
      return 1.6;
    }
    if (look === "spear") return Math.max(0.62 + r * 0.24, floor * 1.7);
    if (look === "needle") return Math.max(1.5, floor * 1.7);
    const own =
      look === "fin"
        ? 1.7
        : look === "shell"
          ? 1.35
          : look === "missile" || look === "torpedo"
            ? 1.25
            : 1;
    return Math.max(own, floor * (look === "bolt" ? 1.5 : 1.9));
  }
}

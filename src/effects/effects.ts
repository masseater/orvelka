import { Group, Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { share } from "#/mech/index.ts";
import {
  BURST_TINT,
  FUSE,
  REVERSE,
  actOf,
  burning,
  charged,
  fired,
  mix,
  throb,
  type Actor,
  type BladeRow,
  type Floats,
} from "#/motion/index.ts";
import { lin, type V } from "#/render/index.ts";
import {
  ST,
  UKEMI,
  aimedAt,
  alive,
  armored,
  bySlot,
  groundAt,
  heartOf,
  helpless,
  isStray,
  legsOf,
  limp,
  meleeOf,
  spec,
  stageOf,
  weigh,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import type { Arena, StageLook, Thud } from "#/stage/index.ts";
import {
  CARDS,
  SYSTEM,
  actionsOf,
  bladed,
  isMelee,
  type Look,
  type ShotSpec,
} from "#/tuning/index.ts";
import { SHAFT } from "./beams.ts";
import { bite } from "./bite.ts";
import { chain, slack, whip } from "./chains.ts";
import { scorched, singe } from "./fire.ts";
import { GLOW } from "./glows.ts";
import { ASH, BEHIND, Kit, SOOT, SPARK, type Shake } from "./kit.ts";
import { Afterimage, Mantle } from "./mirage.ts";
import { aimOf, brew, foretell, massive, omenOf } from "./omen.ts";
import { BOOK } from "./plume.ts";
import { pound } from "./pulse.ts";
import { beadOf, crack, gauge, sight } from "./ray.ts";
import { Rubble } from "./rubble.ts";
import { Sand, type Keel } from "./sand.ts";
import { HUES, Seams, mark } from "./seams.ts";
import { CASE } from "./shards.ts";
import { crackle, shock } from "./shock.ts";
import { ARC, spaced, type Edge } from "./trails.ts";
import { JET, Volleys } from "./volleys.ts";

export const PAINT: Record<string, V> = {
  halyard: [0.72, 0.68, 0.6],
  cutwater: [0.24, 0.05, 0.2],
  bollard: [0.7, 0.36, 0.06],
  kedge: [0.05, 0.3, 0.25],
  fresnel: [0.05, 0.08, 0.22],
  fid: [0.4, 0.62, 0.72],
  sextant: [0.7, 0.68, 0.62],
  harpoon: [0.32, 0.02, 0.05],
  fender: [0.75, 0.13, 0.01],
  foghorn: [0.26, 0.31, 0.34],
  limpet: [0.1, 0.12, 0.03],
  semaphore: [0.6, 0.58, 0.55],
  ballast: [0.15, 0.1, 0.3],
  skipjack: [0.47, 0.56, 0.63],
  outrigger: [0.02, 0.3, 0.28],
  capstan: [0.07, 0.08, 0.1],
  davit: [0.5, 0.05, 0.18],
};
const SEA: V = lin(0x63c7a6);

const MUZZLES: Record<string, string[]> = {
  "halyard.main": ["gun"],
  "halyard.main.sail": ["gun"],
  "halyard.spshot": ["gun"],
  "halyard.cs": ["gun"],
  "halyard.super": ["gun"],
  "cutwater.main": ["palm"],
  "cutwater.sub": ["palm"],
  "cutwater.cs": ["palm"],
  "bollard.main": ["cannonL", "cannonR"],
  "bollard.super": ["cannonL", "cannonR"],
  "bollard.cs": ["cannonL", "cannonR"],
  "bollard.sub": ["podL", "podR"],
  "bollard.spshot": ["cannonL", "cannonR"],
  "bollard.spshot.side": ["mortar"],
  "bollard.spshot.back": ["mortar"],
  "bollard.brace": ["cannonL", "cannonR"],
  "kedge.main.a": ["gun"],
  "kedge.main.b": ["gunLong"],
  "kedge.sub.b": ["gunLong"],
  "kedge.sub.a": ["packL", "packR"],
  "fresnel.main": ["gun"],
  "fresnel.spshot": ["gun"],
  "fresnel.cs": ["gun"],
  "fresnel.super": ["lens"],
  "fid.main": ["palm"],
  "fid.sub": ["palm"],
  "fid.spshot": ["packL", "packR"],
  "fid.cs": ["blade"],
  "sextant.main": ["gun"],
  "sextant.spshot": ["gun"],
  "sextant.cs": ["gun"],
  "sextant.sub": ["packL", "packR"],
  "sextant.super": ["packL", "packR"],
  "harpoon.main.a": ["palm"],
  "harpoon.main.b": ["hand"],
  "harpoon.spshot": ["blade"],
  "harpoon.cs": ["lance1", "lance2", "lance3", "lance4", "lance5"],
  "fender.main": ["palm"],
  "fender.super": ["palm", "fistR"],
  "fender.sub": ["palm", "fistR"],
  "foghorn.main": ["gun"],
  "foghorn.spshot": ["bugle"],
  "foghorn.cs": ["bugle"],
  "foghorn.super": ["bugle"],
  "limpet.main": ["gunR", "gunL"],
  "limpet.mouth": ["mouth"],
  "limpet.spshot": ["top"],
  "limpet.sub": ["packL", "packR"],
  "semaphore.main": ["gun"],
  "semaphore.spshot": ["palm"],
  "ballast.main": ["gunR", "gunL"],
  "ballast.sub": ["gunR", "gunL"],
  "ballast.fly.main": ["gunR", "gunL"],
  "skipjack.main": ["lamp"],
  "skipjack.cs": ["lamp"],
  "skipjack.spshot.side": ["lamp"],
  "skipjack.fly.main": ["lamp"],
  "outrigger.main": ["gunR", "gunL"],
  "outrigger.sub": ["tubeR", "tubeL"],
  "outrigger.spshot.fore": ["gunR", "gunL"],
  "outrigger.cs": ["gunR", "gunL"],
  "outrigger.super": ["gunR", "gunL", "chest"],
  "outrigger.fly.main": ["gunR", "gunL"],
  "outrigger.fly.sub": ["tubeR", "tubeL"],
  "davit.main": ["clawR", "clawL"],
  "davit.sub": ["clawR", "clawL"],
  "davit.spshot": ["clawR", "clawL"],
  "davit.spshot.back": ["clawR"],
  "davit.cs": ["clawL", "clawR", "palmL", "palmR"],
  "davit.shot": ["clawR", "clawL"],
  "capstan.main": ["gun"],
  "capstan.cs": ["gun"],
  "capstan.super": ["gun"],
  "capstan.fly.main": ["gun"],
  "capstan.spshot": ["@grapple"],
};
const center = (list: readonly V[]): V => {
  const sum = list.reduce<V>((q, p) => [q[0] + p[0], q[1] + p[1], q[2] + p[2]], [0, 0, 0]);
  return gain(sum, 1 / list.length);
};
const holed = (a: Actor, name: string): boolean =>
  name.startsWith("@") || !!a.rig.model.muzzles[name];
const muzzlesOf = (source: string): readonly string[] | undefined => {
  for (let id = source; id.includes("."); id = id.slice(0, id.lastIndexOf(".")))
    if (MUZZLES[id]) return MUZZLES[id];
  return MUZZLES[CARDS.get(source)?.base ?? ""];
};
const QUIET = new Set<Look>([
  "drone",
  "wall",
  "mine",
  "lens",
  "dart",
  "fog",
  "barnacle",
  "pool",
  "net",
]);
const FOAM: V = [1.9, 1.95, 1.9];
const STEAM: V = [0.95, 0.92, 0.88];
const MIRE: V = lin(0xf2a900);
const SLIP: V = lin(0x18b39a);
const ARMOUR: V = [1.6, 0.98, 0.2];
const BLAZE = new Set<Look>([
  "shell",
  "bolt",
  "lob",
  "missile",
  "flare",
  "torpedo",
  "boat",
  "claw",
]);
const SPENT = 0.24;
const SLATE: V = lin(0x33415a);
const BOULDER = 4;
const DIAL = [
  [74, 5.3],
  [54, 6.8],
  [33, 5.9],
  [12, 7.4],
].flatMap(([turn, far]) =>
  [1, -1].map((s): [number, number, number] => [
    s * Math.sin((turn! * Math.PI) / 180) * far!,
    Math.cos((turn! * Math.PI) / 180) * far!,
    0,
  ]),
);
const BORE: Partial<Record<Look, number>> = {
  laser: 2.4,
  lance: 1.9,
  ray: 1.5,
  bolt: 1.6,
  tracer: 0.6,
  missile: 0.8,
  claw: 1.5,
  lob: 1.4,
  lamp: 1.5,
  boat: 1.5,
  star: 1.6,
};
const pierced = (f: Fighter): boolean => ["through", "over"].includes(stageOf(f)?.path?.way ?? "");
const LIMBS = ["@head", "@chest", "@elbowL", "@elbowR", "@kneeL", "@kneeR", "@toeL", "@toeR"];
const IMPACT: Partial<Record<Fighter["reaction"], number>> = {
  slam: 1.6,
  bounce: 1.35,
  dust: 1.2,
  spin: 1,
  forced: 1,
};
const POLES = [
  "@head",
  "@chest",
  "@elbowL",
  "@elbowR",
  "@wristL",
  "@wristR",
  "@waist",
  "@kneeL",
  "@kneeR",
];
const WAKE = 13;
const EBB = 0.8;
const ASTRAY = 9;
const COIL = { from: 2.9, gap: 1.9, wide: 1 } as const;
const RIBBON = 26;
const SHINE = 20;
const HOMEWARD = 14;
const GLANCE = 0.35;
const HEAVE = 1.7;
const AFTERGLOW = 0.5;
const SKIN = 3.4;

type Point = { x: number; y: number; z: number };
interface Wake {
  sides: Point[][];
  tips: Point[][];
  boat: boolean;
  glow: number;
}

const gain = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];
const aft = (f: Fighter, up: number): V => {
  const v = Math.max(0.01, Math.hypot(f.vx, f.vz));
  return gain([-f.vx / v, -up, -f.vz / v], 1 / Math.hypot(1, up));
};
const xyz = (p: { x: number; y: number; z: number }): V => [p.x, p.y, p.z];
const pace = (f: Fighter): number => Math.hypot(f.vx, f.vy, f.vz);
const under = (w: World, f: Fighter): number => groundAt(w.stage, f.x, f.z, f.y + 2);
const charging = (f: Fighter): boolean =>
  f.meleeKey !== "" && f.meleePhase === 0 && f.moveFrame > (meleeOf(f)!.brace ?? 0);
const lunging = (f: Fighter): boolean =>
  f.state === ST.act && f.hitstop === 0 && pace(f) > (charging(f) ? 1.4 : 2.6);
const sliding = (f: Fighter): boolean =>
  f.state === ST.act && f.meleeKey === "" && f.action?.move === "stop" && !f.action.dive;
const soaring = (f: Fighter): boolean =>
  (f.state === ST.rise || f.state === ST.fall) && Math.hypot(f.vx, f.vz) > 1.6;
const flareOf = (f: Fighter): number => {
  const { stateFrame } = f;
  if (f.state === ST.act && f.action?.dive) return f.vy > 0.6 ? 2.3 : f.vy < -2 ? 1.6 : 1;
  const popped =
    f.state === ST.ukemi
      ? stateFrame
      : f.state === ST.getUp && f.rainbow === 1
        ? stateFrame - SYSTEM.react.popUp.from
        : -1;
  if (popped >= 0) return mix(2.4, 1, clamp((popped - 8) / 9, 0, 1));
  if (charging(f))
    return mix(2.3, clamp(0.5 + 0.45 * pace(f), 1, 2), clamp((f.moveFrame - 4) / 10, 0, 1));
  if (sliding(f)) return clamp(0.6 + 0.5 * pace(f), 1, 1.9);
  if (f.state === ST.dash) return stateFrame < 4 ? 0.6 : clamp(0.35 + 0.5 * pace(f), 0.9, 2.6);
  if (f.state === ST.morph) return stateFrame < 6 ? 0.6 : stateFrame < 22 ? 2.4 : 1.6;
  if (f.state !== ST.rise) return 1;
  return f.hop > 0 ? (stateFrame < 14 ? 2 : 1.3) : clamp(0.55 + 0.75 * f.vy, 0.75, 1.75);
};
const brawn = (f: Fighter): number => (f.state === ST.rise ? clamp(1.5 - 0.5 * f.vy, 0.9, 1.3) : 1);
const plunging = (f: Fighter): boolean =>
  (f.state === ST.rise && f.vy > 1.2) || (f.state === ST.fall && f.vy < -1.6);
const boulder = (id: string): boolean => {
  const def = CARDS.get(id)?.def;
  return (
    !!def &&
    !isMelee(def) &&
    !!def.spawns?.some(({ shot }) => shot.look === "stone" && shot.radius > BOULDER)
  );
};
const skin = (f: Fighter, [x, y, z]: V): V => {
  const k = Math.min(1, SKIN / Math.max(0.01, Math.hypot(x - f.x, z - f.z)));
  const heart = f.y + heartOf(f);
  return [f.x + (x - f.x) * k, clamp(y, heart - SKIN, heart + SKIN), f.z + (z - f.z) * k];
};
const caught = (f: Fighter): boolean =>
  (f.state === ST.ukemi || f.state === ST.land) && f.ukemi >= UKEMI.slide && f.grounded === 1;

export class Effects {
  readonly group = new Group();
  readonly kit: Kit;
  private readonly volleys: Volleys;
  private readonly wakes = new Map<number, Wake>();
  private readonly thrusts = new Set<number>();
  private readonly bolted = new Set<number>();
  private readonly sand: Sand;
  private readonly counter = new Map<number, number>();
  private readonly filled = new Map<number, number>();
  private readonly dodges = new Set<number>();
  private pillars: { at: V; tall: number; team: number; t: number }[] = [];
  private readonly echoes: Map<number, { actor: Actor; image: Afterimage }>;
  private readonly mantles: Map<number, Mantle>;
  private readonly seams = new Seams();
  private readonly rubble: Rubble;

  constructor(
    { scene, lamps, field }: Pick<Arena, "scene" | "lamps" | "field">,
    look: StageLook,
    actors: readonly Actor[] = [],
  ) {
    this.kit = new Kit(this.group, look, lamps);
    this.sand = new Sand(this.kit);
    this.rubble = new Rubble(this.kit, field);
    this.volleys = new Volleys(this.group, this.kit, actors);
    this.echoes = new Map(
      actors.map((actor) => [
        actor.slot,
        { actor, image: new Afterimage(actor.rig, this.kit.sides) },
      ]),
    );
    for (const { image } of this.echoes.values()) this.group.add(image.mesh);
    this.mantles = new Map(actors.map((a) => [a.slot, new Mantle(a.rig)]));
    scene.add(this.group);
  }

  get shakes(): Shake[] {
    return this.kit.shakes;
  }

  face(team: number): void {
    this.kit.sides.face(team);
    this.volleys.face(team);
  }

  peek(at: Vector3 | null): void {
    this.kit.peek.at(at);
  }

  present(run: (at: Vector3, r: number, team: number) => void): void {
    this.volleys.present(run);
  }

  clear(): void {
    this.kit.clear();
    this.volleys.clear();
    this.wakes.clear();
    this.thrusts.clear();
    this.bolted.clear();
    this.sand.clear();
    this.dodges.clear();
    this.pillars.length = 0;
    for (const { image } of this.echoes.values()) image.clear();
    for (const m of this.mantles.values()) m.clear();
    this.seams.clear();
    this.rubble.clear();
  }

  thud(w: World, { x, y, z }: { x: number; y: number; z: number }): void {
    const { kit } = this;
    for (const s of [-9, 0, 9])
      kit.skirt([x + s * 0.4, y, z + s * 0.2], 21, {
        stage: w.stage,
        from: 4,
        tall: 6,
        alpha: 0.85,
        life: 66,
      });
    kit.debris([x, y + 0.6, z], 16, 0.8, y, { paint: kit.dust, size: 0.45 });
    kit.marks.add(GLOW.disc, {
      at: [x, y + 0.35, z],
      size: 8,
      grow: 2,
      color: [1.5, 1.35, 1.1],
      alpha: 0.45,
      life: 18,
      spin: 0,
    });
    kit.quake(x, y, z, 2.6);
  }

  graze(at: V, way: V, speed: number): void {
    const k = clamp(speed / 3, 0, 1);
    if (k > 0.25)
      this.kit.sparks(at, Math.round(8 + 18 * k), 0.5 + 0.8 * k, {
        color: [2.7, 0.95, 0.35],
        way,
        spread: 1.6,
        size: 0.17,
        life: 22,
      });
  }

  private cutOf(by: Actor | undefined, dx: number, dz: number): V {
    const rows = by?.blade;
    if (rows && rows.length > 8) {
      const p = rows[rows.length - 1]!.b;
      const q = rows[rows.length - 7]!.b;
      const v = [p[0] - q[0], p[1] - q[1], p[2] - q[2]] as const;
      const n = Math.hypot(...v);
      if (n > 0.5) return [v[0] / n + dx * 0.5, v[1] / n, v[2] / n + dz * 0.5];
    }
    return [dx, 0.25, dz];
  }

  private demise(w: World, at: V, paint: V, team: number): void {
    const { kit } = this;
    const { stage } = w;
    const [x, y, z] = at;
    const floor = groundAt(stage, x, z, y + 4);
    const boom = (
      wait: number,
      dx: number,
      dy: number,
      dz: number,
      R: number,
      lumps: number,
      force: number,
    ): void =>
      kit.after(wait, () =>
        kit.boom([x + dx, y + dy, z + dz], R, {
          stage,
          paint,
          lumps,
          long: 0.9,
          force,
          scar: R > 10,
        }),
      );
    kit.boom([x + kit.r(1.5), y - 2, z + kit.r(1.5)], 5.5, {
      stage,
      paint,
      lumps: 3,
      long: 0.8,
      scar: false,
    });
    boom(4, kit.r(3), 4, kit.r(3), 5, 2, 0.5);
    kit.after(FUSE, () => {
      kit.glows.add(GLOW.orb, {
        at,
        size: 32,
        color: kit.sides.tone(team, 1.5, 0.2),
        alpha: 0.5,
        life: 10,
        hold: 0.1,
      });
      kit.boom([x, y + 1, z], 15, { stage, paint, lumps: 16, long: 1.05 });
      kit.sparks(at, 44, 4.2, { size: 0.12, life: 46, floor });
      kit.quake(x, y, z, 2.9);
    });
    boom(FUSE + 7, kit.r(9, 5), 7, kit.r(6), 6, 2, 0.4);
    boom(FUSE + 14, -kit.r(9, 5), 10, kit.r(6), 5, 2, 0.4);
    kit.quake(x, y, z, 1.6);
  }

  private wreckage(w: World, a: Actor): void {
    const { kit } = this;
    const { stage } = w;
    const { loose, pieces } = a.wreck;
    if (loose < 0) {
      if (a.wreck.t % 2 === 0)
        kit.sparks(xyz(a.point(LIMBS[Math.floor(kit.r(LIMBS.length - 0.01, 0))]!)), 4, 1.5, {
          life: 18,
          size: 0.1,
        });
      return;
    }
    pieces.forEach((p, i) => {
      const at = xyz(p.at);
      if (p.bump > 0.2) {
        const floor = groundAt(stage, p.at.x, p.at.z, p.at.y + 1);
        kit.puffs([p.at.x, floor, p.at.z], Math.round(3 + 4 * p.bump), {
          stage,
          size: 1.4 + 1.5 * p.bump,
          speed: 0.3 + 0.5 * p.bump,
          alpha: 0.6,
          life: 34,
          ring: 0.8,
        });
        kit.sparks([p.at.x, floor + 0.3, p.at.z], 3, 0.9, { life: 14, size: 0.09, floor });
        kit.quake(p.at.x, floor, p.at.z, 0.3 * p.bump);
      }
      if (!p.smoky || p.rest || loose > 54) return;
      const k = 1 - loose / 60;
      if ((loose + i) % 2 === 0)
        kit.clouds.add({
          at,
          size: (0.8 + p.girth * 0.7) * (0.6 + 0.5 * k),
          grow: 0.06,
          life: 34,
          tint: SOOT,
          alpha: 0.7 * k,
          lift: 0.004,
          vel: gain(xyz(p.v), 0.16),
          from: 10,
          rush: 1.6,
          tilt: 3,
        });
      if (loose < 26 && (loose + i) % 2)
        kit.glows.add(GLOW.orb, {
          at,
          size: (1.5 + p.girth) * k,
          color: [3.4, 1.05, 0.16],
          alpha: 0.75,
          life: 8,
          vel: gain(xyz(p.v), 0.4),
          hold: 0.25,
        });
      if ((loose + i) % 5 === 0) kit.sparks(at, 2, 0.7, { life: 16, size: 0.09 });
    });
  }

  private fire(w: World, e: SimEvent, f: Fighter | undefined, actor: Actor | undefined): void {
    const { kit } = this;
    const [source, look] = e.s.split("|") as [string, Look];
    const shot = w.shots.find((s) => s.id === e.b);
    const n = this.counter.get(e.a) ?? 0;
    this.counter.set(e.a, n + 1);
    const team = f?.team ?? shot?.team ?? 0;
    const at = new Vector3(e.x, e.y, e.z);
    const own = !!f && fired(e, f);
    const afar = !own && !!actor?.motion.floats?.away;
    const pos =
      f && actor && (own || afar)
        ? this.outlet(w, f, actor, source, {
            at,
            spec: shot?.spec,
            far: own ? Infinity : ASTRAY,
            n,
          })
        : at.clone();
    if (shot) this.volleys.launch(shot, pos.clone().sub(at));
    if (e.v && f && actor) {
      for (const m of ["gun", "gunL"])
        if (actor.rig.model.muzzles[m])
          kit.glows.add(GLOW.star, {
            at: xyz(actor.point(m)),
            size: 2.6,
            color: kit.sides.tone(team, 3, 0.2),
            life: 6,
          });
      const g = groundAt(w.stage, e.x, e.z, (bySlot(w, aimedAt(f))?.y ?? 0) + 6);
      for (let i = 0; i < 2; i++)
        kit.marks.add(GLOW.disc, {
          at: [e.x, g + 0.5, e.z],
          size: 9 - i * 4,
          grow: -0.12,
          color: kit.sides.tone(team, 1.2),
          alpha: 0.95,
          life: 26,
          spin: 0.02,
          hold: 0.95,
        });
      return;
    }
    if (look === "pulse" && shot) return pound(kit, w.stage, shot);
    if (look === "pool" && shot)
      this.splash(w, shot.x, shot.z, shot.y, shot.spec.radius / 16, team);
    if (QUIET.has(look)) return;
    const volley = w.events.filter((q) => q.t === "shoot" && q.a === e.a && q.v === 0);
    const big =
      ((BORE[look] ?? 1) *
        (look === "lance" && shot ? Math.max(1, shot.spec.radius / 1.5) ** 0.7 : 1)) /
      volley.length ** 0.3;
    const lead = volley[0] === e ? 1 : 0;
    const p = xyz(pos);
    const way: V = shot
      ? xyz(new Vector3(shot.vx, shot.vy, shot.vz).normalize())
      : f
        ? [Math.sin(f.yaw), 0, Math.cos(f.yaw)]
        : [0, 1, 0];
    if (look === "surf")
      return kit.spume(p, 8, {
        stage: w.stage,
        way: [way[0], 0.5, way[2]],
        speed: 1.3,
        size: 1.7,
        life: 28,
      });
    const jab = own && !!f?.action && !!actOf(f.action.id, f.action.weapon).jab;
    const mouths = muzzlesOf(source)?.length ?? 1;
    if (look === "tracer") {
      const hot = kit.r(1.2, 0.8) * (volley.length > 2 ? 0.8 : 1);
      const tip: V = [p[0] + way[0] * 0.8, p[1] + way[1] * 0.8, p[2] + way[2] * 0.8];
      if (lead && !jab) kit.lamps.flash(tip, [1, 0.66, 0.36], 150, 4);
      kit.glows.add(GLOW.star, {
        at: tip,
        size: 3.7 * hot,
        color: [8, 5.6, 2.6],
        life: 3,
        hold: 0.55,
        front: 2,
      });
      kit.glows.add(GLOW.orb, {
        at: tip,
        size: 2.4 * hot,
        color: kit.sides.tone(team, 2.4, 0.3),
        life: 5,
        alpha: 0.8,
        hold: 0.5,
      });
      kit.sparks(tip, 2, 2.6, { way, spread: 0.16, life: 7, size: 0.2, stretch: 2.6 });
      if (own) this.casing(w, f, p, way);
    } else if (BLAZE.has(look)) {
      if (lead && !jab) kit.lamps.flash(p, [1, 0.6, 0.3], 300 * big * big, 6);
      kit.glows.add(GLOW.star, {
        at: p,
        size: 2.7 * big,
        color: [8, 5.6, 2.8],
        life: 4,
        hold: 0.5,
      });
      kit.clouds.add({
        at: p,
        book: BOOK.blast,
        size: 1.7 * big,
        life: 15,
        to: 44,
        tint: ASH,
        alpha: 0.85,
        fire: 1.2,
        vel: gain(way, 0.5 * big),
        drag: 0.84,
        tilt: 3,
        rush: 1.4,
      });
      const lit = kit.lit(w.stage, ...p);
      for (let i = 0; i < Math.round(3 * big); i++)
        kit.clouds.add({
          at: p,
          size: kit.r(1.7, 1.1) * big,
          grow: 0.05,
          life: kit.r(44, 30),
          tint: [0.55, 0.5, 0.45],
          alpha: 0.5,
          vel: [
            way[0] * kit.r(0.9, 0.2) + kit.r(0.14),
            way[1] * 0.5 + kit.r(0.12, 0),
            way[2] * kit.r(0.9, 0.2) + kit.r(0.14),
          ],
          drag: 0.86,
          lit,
          from: 4,
          lift: 0.002,
        });
      kit.sparks(p, Math.round(5 * big), 1.5, { way, spread: 0.45, life: 12, size: 0.1 });
    } else if (look === "ray") return crack(kit, w.stage, p, way, team, own && f.grounded === 1);
    else {
      if (lead && !jab) kit.lamps.flash(p, kit.sides.rgb(team), 190 * big * big, 6);
      kit.glows.add(GLOW.star, {
        at: p,
        size: 2.5 * big,
        color: kit.sides.tone(team, 5, 0.45),
        life: 4,
        hold: 0.4,
      });
      kit.glows.add(GLOW.orb, {
        at: p,
        size: 3.6 * big,
        color: kit.sides.tone(team, 2.2, 0.1),
        life: 7,
        alpha: 0.7,
        hold: 0.2,
      });
      kit.sparks(p, Math.round(4 * big), 1.4, {
        way,
        spread: 0.5,
        life: 10,
        size: 0.09,
        color: kit.sides.tone(team, 5, 0.5),
      });
    }
    if (jab && volley.indexOf(e) < mouths)
      this.muzzled(
        w,
        p,
        way,
        big *
          Math.max(1, volley.length / mouths) ** 0.3 *
          (f!.moveFrame > f!.action!.start + 1 ? 0.6 : 1),
        team,
        BLAZE.has(look) || look === "tracer",
      );
    if (own && big > 1.2 && f.y - groundAt(w.stage, f.x, f.z, f.y) < 2)
      kit.skirt([f.x, f.y, f.z], 6 + 5 * big, {
        stage: w.stage,
        from: 3,
        tall: 2.2,
        alpha: 0.55,
        life: 34,
      });
    if (big > 1.2) kit.quake(at.x, at.y, at.z, 0.35 * big, e.a);
  }

  private outlet(
    w: World,
    f: Fighter,
    actor: Actor,
    source: string,
    { at, spec, far, n }: { at: Vector3; spec: ShotSpec | undefined; far: number; n: number },
  ): Vector3 {
    const holes = (muzzlesOf(source) ?? []).filter((q) => holed(actor, q));
    if (!holes.length) return at.clone();
    actor.place(w, f, 1);
    const spots = holes.map((q) => actor.point(q).clone());
    if (spec && massive(spec)) return new Vector3(...center(spots.map(xyz)));
    const gaps = spots.map((q) => q.distanceTo(at));
    const near = Math.min(...gaps);
    const close = spots.filter((_, i) => gaps[i]! < near + 1.5);
    return near < far ? close[n % close.length]! : at.clone();
  }

  private holdBeams(w: World, actors: readonly Actor[]): void {
    for (const s of w.shots) {
      const f = s.spec.kind === "laser" && !s.dead ? bySlot(w, s.owner) : undefined;
      const actor =
        f && f.action?.id === s.source ? actors.find((a) => a.slot === s.owner) : undefined;
      if (!f || !actor) continue;
      const at = new Vector3(s.x, s.y, s.z);
      this.volleys.hold(
        s.id,
        this.outlet(w, f, actor, s.source, { at, spec: s.spec, far: ASTRAY, n: 0 }).sub(at),
      );
    }
  }

  private casing(w: World, f: Fighter, p: V, way: V): void {
    const { kit } = this;
    const flat = Math.hypot(way[0], way[2]) || 1;
    const [ox, oz] = [way[2] / flat, -way[0] / flat];
    const side = (p[0] - f.x) * ox + (p[2] - f.z) * oz > 0 ? 1 : -1;
    const at: V = [
      p[0] - way[0] * 4 + ox * side * 0.7,
      p[1] - way[1] * 4 + 0.4,
      p[2] - way[2] * 4 + oz * side * 0.7,
    ];
    const out = kit.r(0.5, 0.26) * side;
    kit.shards.add({
      at,
      vel: [
        f.vx * 0.7 + ox * out - way[0] * 0.12,
        f.vy * 0.7 + kit.r(0.66, 0.42),
        f.vz * 0.7 + oz * out - way[2] * 0.12,
      ],
      size: 0.34,
      color: [0.95, 0.6, 0.2],
      life: kit.r(80, 56),
      floor: groundAt(w.stage, at[0], at[2], f.y + 3),
      kind: CASE,
    });
  }

  private holes(a: Actor, id: string): V[] {
    const names = (muzzlesOf(id) ?? []).filter((q) => holed(a, q));
    return names.length ? names.map((q) => xyz(a.point(q))) : [xyz(a.point("@chest"))];
  }

  private breeches(w: World, f: Fighter, a: Actor, id: string): { at: V; way: V }[] {
    a.place(w, f, 1);
    return (muzzlesOf(id) ?? ["gun"]).map((name) => {
      const root = a.point(`@${a.rig.model.muzzles[name]!.bone}`);
      return { at: xyz(root), way: xyz(a.point(name).sub(root).normalize()) };
    });
  }

  private refill(w: World, f: Fighter, a: Actor): void {
    const { kit } = this;
    const def = f.loading ? actionsOf(spec(f))[f.loading - 1] : undefined;
    const now = def?.ammo ? f.reload[f.loading - 1]! / def.ammo.reload : 0;
    const was = this.filled.get(f.slot) ?? 0;
    this.filled.set(f.slot, now);
    if (!def || was >= SPENT || now < SPENT) return;
    for (const { at, way } of this.breeches(w, f, a, def.id)) {
      for (let i = 0; i < 2; i++)
        this.casing(w, f, [at[0] + way[0] * 4, at[1] + way[1] * 4, at[2] + way[2] * 4], way);
      for (let i = 0; i < 4; i++)
        kit.clouds.add({
          at,
          vel: [
            f.vx * 0.8 - way[0] * kit.r(0.5, 0.2) + kit.r(0.1),
            f.vy * 0.8 + kit.r(0.3, 0.1),
            f.vz * 0.8 - way[2] * kit.r(0.5, 0.2) + kit.r(0.1),
          ],
          size: kit.r(1, 0.6),
          grow: 0.05,
          life: kit.r(34, 24),
          tint: STEAM,
          alpha: 0.55,
          drag: 0.9,
          from: 2,
          lift: 0.003,
        });
    }
  }

  private rammed(w: World, f: Fighter, a: Actor, id: string): void {
    const { kit } = this;
    for (const { at } of this.breeches(w, f, a, id)) {
      kit.glows.add(GLOW.star, {
        at,
        size: 4.4,
        color: [6, 4.6, 2.4],
        life: 5,
        hold: 0.4,
        front: 5,
      });
      kit.sparks(at, 7, 1.1, { life: 14, size: 0.11 });
    }
    a.motion.kick("chestX", 3.5);
  }

  private muzzled(w: World, p: V, way: V, big: number, team: number, hot: boolean): void {
    const { kit } = this;
    const { stage } = w;
    const k = clamp(big, 0.6, 1.8);
    const tone: V = hot ? [8, 5.4, 2.6] : kit.sides.tone(team, 5, 0.5);
    kit.glows.add(GLOW.star, { at: p, size: 6.8 * k, color: tone, life: 5, hold: 0.55, front: 5 });
    kit.glows.add(GLOW.disc, {
      at: p,
      normal: way,
      size: 2 * k,
      grow: 1.5 * k,
      color: hot ? [2.4, 1.9, 1.25] : kit.sides.tone(team, 1.6, 0.4),
      alpha: 0.8,
      life: 9,
      spin: 0,
      hold: 0.6,
    });
    for (const s of [-1, 1])
      for (let i = 0; i < Math.round(3 * k); i++) {
        const v = kit.r(1.5, 0.7) * s;
        kit.clouds.add({
          at: p,
          vel: [way[2] * v - way[0] * 0.25, kit.r(0.26, 0), -way[0] * v - way[2] * 0.25],
          size: kit.r(1.5, 0.9) * k,
          grow: 0.07,
          life: kit.r(32, 22),
          tint: [0.64, 0.58, 0.5],
          alpha: 0.5,
          drag: 0.84,
          from: 3,
        });
      }
    kit.sparks(p, Math.round(13 * k), 2.5, {
      way,
      spread: 0.32,
      life: 17,
      size: 0.16,
      stretch: 3.2,
      ...(hot ? {} : { color: tone }),
    });
    kit.lamps.flash(
      [p[0] - way[0] * 4, p[1] + 5, p[2] - way[2] * 4],
      hot ? [1, 0.66, 0.36] : kit.sides.rgb(team),
      (hot ? 520 : 170) * k ** 0.5,
      8,
    );
    const g = groundAt(stage, p[0], p[2], p[1]);
    if (p[1] - g < 14)
      kit.skirt([p[0], g, p[2]], 13 * k, { stage, tall: 2.6 * k, alpha: 0.55, life: 34 });
    kit.quake(p[0], p[1], p[2], 0.7 * k);
  }

  private fell(w: World, f: Fighter, slot: number): void {
    const { kit } = this;
    const { stage } = w;
    const at: V = [f.x, f.y, f.z];
    const kind = f.state === ST.knock ? "bounce" : f.reaction;
    const k = IMPACT[kind];
    if (k) this.crash(w, at, k, slot);
    else {
      kit.skirt(at, 16, { stage, from: 4.5, tall: 4, alpha: 0.75, life: 54 });
      kit.debris([f.x, f.y + 1, f.z], 7, 0.6, f.y, { paint: gain(kit.dust, 0.75), size: 0.4 });
      kit.quake(f.x, f.y, f.z, 0.9, slot);
    }
    if (kind === "slam" || kind === "bounce") {
      kit.debris([f.x, f.y + 1, f.z], 16, 1.25, f.y, { paint: gain(kit.dust, 0.62), size: 0.95 });
      kit.skirt(at, 34, { stage, from: 9, tall: 2.4, alpha: 0.5, life: 34, drag: 0.92 });
    }
    if (kind === "dust")
      kit.puffs(at, 9, {
        stage,
        size: 3.6,
        speed: 0.3,
        up: 0.46,
        alpha: 0.6,
        life: 88,
        ring: 2.6,
        drag: 0.95,
      });
  }

  private crash(w: World, [x, y, z]: V, k: number, slot: number): void {
    const { kit } = this;
    const { stage } = w;
    kit.skirt([x, y, z], 23 * k, { stage, from: 4 * k, tall: 5 * k, alpha: 0.8, life: 52 });
    kit.puffs([x, y, z], 6, {
      stage,
      size: 2.6 * k,
      speed: 0.5,
      alpha: 0.6,
      life: 58,
      ring: 2,
      up: 0.16,
    });
    kit.debris([x, y + 0.5, z], Math.round(13 * k), 0.95 * k ** 0.5, y, {
      paint: gain(kit.dust, 0.7),
      size: 0.5,
    });
    kit.sparks([x, y + 0.6, z], Math.round(12 * k), 2, { life: 20, size: 0.13, floor: y });
    kit.marks.add(GLOW.disc, {
      at: [x, y + 0.35, z],
      size: 4 * k,
      grow: 2.3 * k,
      color: [1.7, 1.55, 1.25],
      alpha: 0.6,
      life: 14,
      spin: 0,
      hold: 0.5,
    });
    kit.marks.add(GLOW.scar, {
      at: [x, y + 0.24, z],
      size: 5.4 * k,
      color: [0.06, 0.05, 0.045],
      alpha: 0.6,
      life: 300,
      spin: 0,
    });
    kit.lamps.flash([x, y + 3, z], [1, 0.8, 0.55], 420 * k, 8);
    kit.quake(x, y, z, 1.5 * k, slot);
  }

  private hurt(
    w: World,
    e: SimEvent,
    actors: readonly Actor[],
    f: Fighter | undefined,
    actor: Actor | undefined,
  ): void {
    const { kit } = this;
    const { stage } = w;
    const by = bySlot(w, e.b);
    const striker = actors.find((q) => q.slot === e.b);
    const { might, heft, shot } = weigh(w, e);
    const melee = bladed(e.s) && !shot;
    const heavy = heft === "heavy";
    const k = isStray(w, e) ? GLANCE : clamp(might / 75, 0.5, 1.5);
    const at: [number, number, number] = [e.x, e.y, e.z];
    const paint = actor ? PAINT[actor.rig.model.id] : undefined;
    const floor = f ? groundAt(stage, f.x, f.z, f.y + 3) : -999;
    const [dx, dz] = by ? [e.x - by.x, e.z - by.z] : [0, 1];
    const l = Math.hypot(dx, dz) || 1;
    const [nx, nz] = [dx / l, dz / l];
    const touch = melee ? striker?.touch(at) : null;
    if (e.s === "fresnel.lift") {
      const g = groundAt(stage, e.x, e.z, e.y);
      this.pillars.push({ at: [e.x, g, e.z], tall: e.y - g + 34, team: by?.team ?? 0, t: 0 });
      kit.skirt([e.x, g, e.z], 18, { stage, tall: 3.4, alpha: 0.65, life: 40 });
    }
    if (touch) at.splice(0, 3, ...touch);
    else if (melee && by) {
      at[0] -= nx * 2.4;
      at[2] -= nz * 2.4;
    } else if (f) at.splice(0, 3, ...skin(f, at));
    kit.lamps.flash(
      [at[0] - nx * 5, at[1] + 3, at[2] - nz * 5],
      [1, 0.72, 0.42],
      (melee ? 240 : 200) * Math.min(1, k) ** 0.6,
      5,
    );
    kit.glows.add(GLOW.star, {
      at,
      size: (melee ? 7.4 : 5.4) * Math.min(1, k) ** 0.7,
      color: [7, 5.7, 3.6],
      life: 3,
      hold: melee ? 0.3 : 0.7,
      front: melee ? 16 : 7,
    });
    kit.sparks(at, Math.round((melee ? 16 : 12) * k), melee ? 2.2 : 1.6, {
      life: 22,
      size: 0.15,
      floor,
    });
    if (heavy) this.clinch(at, k, floor);
    if (melee && by) {
      const cut = this.cutOf(striker, nx, nz);
      const [cx, cy, cz] = cut;
      const n = Math.hypot(cx, cy, cz) || 1;
      kit.glows.add(GLOW.orb, {
        at,
        size: 8 * Math.min(1, k) ** 0.8,
        color: [1.6, 0.55, 0.11],
        alpha: 0.75,
        life: 5,
        hold: 0.45,
        front: -BEHIND,
      });
      kit.glows.add(GLOW.streak, {
        at: [at[0] + (cx / n) * 9 * k, at[1] + (cy / n) * 9 * k, at[2] + (cz / n) * 9 * k],
        vel: [(cx / n) * 0.9 * k, (cy / n) * 0.9 * k, (cz / n) * 0.9 * k],
        size: 0.75 * k,
        color: [9, 8, 6],
        life: 7,
        drag: 0.8,
        stretch: 11,
      });
      kit.sparks(at, Math.round(18 * k), 2.9, {
        way: [cx / n, cy / n + 0.12, cz / n],
        spread: 0.36,
        size: 0.2,
        life: 24,
        stretch: 3.4,
        floor,
      });
      kit.debris(at, k > 0.9 ? 6 : 4, 0.85, floor, {
        ...(paint ? { paint } : {}),
        size: 0.55,
        hot: 1,
        way: [(cx / n) * 0.9, 0.8, (cz / n) * 0.9],
        smoky: k > 1 ? 1 : 0,
      });
      kit.puffs(at, 2, {
        stage,
        size: 2.2 * k,
        speed: 0.2,
        alpha: 0.45,
        life: 26,
        tint: ASH,
        up: 0.06,
      });
      if (f && k > 0.95 && f.y - floor < 9)
        kit.skirt([f.x, floor, f.z], 14 * k, { stage, tall: 2.7 * k, alpha: 0.6, life: 34 });
    } else {
      bite(kit, shot?.look ?? "beam", {
        stage,
        at,
        way: [nx, 0, nz],
        k,
        floor,
        team: by?.team ?? 0,
        paint,
      });
      if (boulder(e.s)) {
        kit.debris(at, 14, 1.25, floor, {
          paint: SLATE,
          size: 1.15,
          way: [-nx * 0.5, 0.8, -nz * 0.5],
        });
        kit.puffs(at, 7, { stage, size: 3, speed: 0.75, alpha: 0.6, life: 46, up: 0.1, ring: 2 });
        if (e.y - floor < 14)
          kit.skirt([e.x, floor, e.z], 22, { stage, from: 3, tall: 4.4, alpha: 0.75, life: 44 });
        kit.quake(e.x, e.y, e.z, 1.3);
      }
    }
    if (f && armored(f)) {
      this.mantles.get(f.slot)?.strike();
      kit.glows.add(GLOW.ring, {
        at,
        size: 2.6,
        grow: 1.3,
        color: ARMOUR,
        life: 12,
        spin: 0,
        hold: 0.95,
        front: 6,
      });
      kit.sparks(at, 14, 2.6, {
        color: gain(ARMOUR, 4),
        way: [-nx, 0.4, -nz],
        spread: 0.9,
        life: 20,
        size: 0.2,
        stretch: 3,
        floor,
      });
    }
    if (actor && by && f) {
      const [tx, tz] = [f.x - by.x, f.z - by.z];
      const far = Math.hypot(tx, tz) || 1;
      actor.hit(tx / far, tz / far, 0.7 * k, at);
      const { ahead, across } = actor.motion.blow;
      let lean = across;
      if (melee) {
        const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
        const cut = this.cutOf(striker, tx / far, tz / far);
        lean = Math.max(-1, Math.min(1, (cut[0] * c - cut[2] * s) * 1.5));
        striker?.motion.kick("chestY", -5 * lean);
        striker?.motion.kick("pitch", -2.4 * k);
        striker?.motion.kick("pz", -16 * k);
      }
      actor.motion.struck(ahead, lean, k, melee);
      actor.motion.kick("chestX", 7 * k * ahead);
      actor.motion.kick("headX", 9 * k);
      actor.motion.kick("chestY", -9 * k * lean);
      actor.motion.kick("roll", -4 * k * lean);
    }
    if (by && melee && pierced(by)) this.flash(at, by);
    kit.quake(e.x, e.y, e.z, (melee ? 1.1 : 0.8) * k * (heavy ? HEAVE : 1), e.a);
    kit.quake(e.x, e.y, e.z, (melee ? 0.6 * k : 0.12) * (heavy ? HEAVE : 1), e.b);
  }

  private clinch(at: V, k: number, floor: number): void {
    const { kit } = this;
    kit.glows.add(GLOW.ring, {
      at,
      size: 3 * k,
      grow: 2.3 * k,
      color: [5, 3.4, 1.6],
      life: 8,
      alpha: 0.75,
      spin: 0,
      hold: 0.6,
      front: 6,
    });
    kit.glows.add(GLOW.star, {
      at,
      size: 15 * k ** 0.5,
      color: [3.6, 2.9, 1.8],
      life: 6,
      hold: 0.5,
      front: -BEHIND,
    });
    kit.sparks(at, Math.round(26 * k), 3.6, { life: 30, size: 0.21, stretch: 3, floor });
  }

  private flash(at: V, { vx, vy, vz, team }: Fighter): void {
    const v = Math.hypot(vx, vy, vz) || 1;
    const [x, y, z] = [vx / v, vy / v, vz / v];
    const line = (long: number, size: number, color: V, life: number, hold: number): void =>
      this.kit.glows.add(GLOW.streak, {
        at: [at[0] + x * long, at[1] + y * long, at[2] + z * long],
        vel: [x * 0.4, y * 0.4, z * 0.4],
        size,
        color,
        life,
        drag: 0.9,
        stretch: long / 0.4,
        hold,
        front: 6,
      });
    line(26, 0.95, this.kit.sides.tone(team, 1.3, 0.1), 12, 0.85);
    line(21, 0.3, [7, 6.6, 5.8], 9, 0.6);
  }

  private onEvent(w: World, e: SimEvent, actors: readonly Actor[]): void {
    const { kit } = this;
    const { stage } = w;
    const f = e.a >= 0 ? bySlot(w, e.a) : undefined;
    const actor = actors.find((a) => a.slot === e.a);
    const at: V = [e.x, e.y, e.z];
    switch (e.t) {
      case "shoot":
        this.fire(w, e, f, actor);
        break;
      case "seek":
        kit.glows.add(GLOW.star, {
          at,
          size: 6,
          color: kit.sides.tone(f?.team ?? 0, 5, 0.45),
          life: 7,
          hold: 0.4,
        });
        kit.sparks(at, 6, 1.2, {
          size: 0.12,
          life: 14,
          color: kit.sides.tone(f?.team ?? 0, 5, 0.5),
        });
        break;
      case "load":
        if (f && actor && e.v) this.rammed(w, f, actor, e.s);
        break;
      case "hit":
        this.hurt(w, e, actors, f, actor);
        break;
      case "guard":
      case "deflect":
        if (this.volleys.clad(e.a)) {
          kit.glows.add(GLOW.star, {
            at,
            size: 6,
            color: [8, 5.6, 2.6],
            life: 5,
            hold: 0.5,
            front: 4,
          });
          kit.sparks(at, 14, 1.7, { life: 18, size: 0.13 });
          kit.lamps.flash(at, [1, 0.72, 0.4], 420, 6);
          kit.quake(e.x, e.y, e.z, 0.25, e.a);
          break;
        }
        kit.glows.add(GLOW.ring, {
          at,
          size: 2.4,
          grow: 1.1,
          color: gain(SEA, 5),
          life: 11,
          spin: 0,
        });
        kit.glows.add(GLOW.star, { at, size: 5, color: [4, 7, 6], life: 6 });
        kit.sparks(at, 16, 1.9, { color: [3, 7, 5.8], size: 0.13, life: 18 });
        kit.lamps.flash(at, [0.5, 1, 0.85], 700, 8);
        kit.quake(e.x, e.y, e.z, 0.5, e.a);
        actor?.motion.kick("pz", -13);
        actor?.motion.kick("chestX", -4);
        break;
      case "blast":
        kit.boom(at, Math.max(3.4, e.v * 0.92), { stage });
        kit.quake(e.x, e.y, e.z, 0.6);
        break;
      case "wall":
        if (e.v) {
          const heavy = w.shots.some(
            (s) => s.owner === e.b && s.spec.look === "stone" && s.spec.radius > BOULDER,
          );
          this.skim(w, at, heavy ? 2.3 : 0.8);
          if (heavy)
            kit.debris(at, 7, 0.95, groundAt(stage, e.x, e.z, e.y + 2), {
              paint: gain(kit.dust, 0.75),
              size: 0.5,
            });
          break;
        }
        kit.glows.add(GLOW.star, { at, size: 3.4, color: [7, 5, 2.8], life: 4 });
        kit.sparks(at, 9, 1.3, { life: 16, size: 0.11 });
        kit.puffs(at, 4, { stage, size: 2, speed: 0.32, alpha: 0.6, life: 34, up: 0.08 });
        kit.debris(at, 2, 0.5, groundAt(stage, e.x, e.z, e.y + 2), { size: 0.35 });
        break;
      case "fizzle": {
        const g = groundAt(stage, e.x, e.z, e.y + 2);
        kit.debris(at, 18, 0.9, g, { size: 0.7 });
        kit.puffs(at, 9, { stage, size: 3.6, speed: 0.5, alpha: 0.65, life: 40 });
        break;
      }
      case "recall": {
        const team = f?.team ?? 0;
        kit.glows.add(GLOW.star, {
          at,
          size: 3,
          color: kit.sides.tone(team, 3, 0.4),
          life: 5,
          hold: 0.5,
        });
        if (e.v && f)
          kit.glows.add(GLOW.streak, {
            at,
            vel: [
              (f.x - e.x) / HOMEWARD,
              (f.y + SYSTEM.body.center - e.y) / HOMEWARD,
              (f.z - e.z) / HOMEWARD,
            ],
            size: 0.5,
            color: kit.sides.tone(team, 2.6, 0.3),
            life: HOMEWARD,
            stretch: 4,
            hold: 0.95,
          });
        else kit.puffs(at, 6, { stage, size: 2.6, speed: 0.34, alpha: 0.55, life: 30, up: 0.06 });
        break;
      }
      case "dash":
        if (f) this.kickoff(w, f, legsOf(spec(f), f.mode).dash / 3.6);
        break;
      case "step":
        if (f) this.sidestep(w, f, e.v > 0);
        break;
      case "jump":
        if (f) {
          const g = under(w, f);
          if (f.y - g < 5)
            kit.skirt([f.x, g, f.z], 11, { stage, tall: 2.7, alpha: 0.62, life: 36 });
          if (e.v) this.spring(w, f, e.v === 1 ? 1 : 0.7);
        }
        break;
      case "ukemi":
        if (f) this.recover(w, f);
        break;
      case "charge":
        if (f?.action?.dive && f.action.glide?.lift) this.vault(w, f);
        break;
      case "skip":
        if (f && !spec(f).skip) this.crash(w, [f.x, f.y, f.z], 0.72, e.a);
        else if (f) this.skim(w, [f.x, f.y, f.z], 2.1);
        break;
      case "morph":
        if (f) this.refit(w, f, e.v > 0);
        break;
      case "land":
        if (f?.action?.dive) this.crash(w, [f.x, f.y, f.z], 1, e.a);
        else if (f?.state === ST.ukemi) this.scuff(w, f);
        else if (f) {
          const hard = e.v ? 1.5 : 1.1;
          kit.skirt([f.x, f.y, f.z], 14 * hard, {
            stage,
            from: 3,
            tall: 3.2 * hard,
            alpha: 0.78,
            life: 40 * hard,
          });
          kit.debris([f.x, f.y + 0.4, f.z], Math.round(5 * hard), 0.55, f.y, {
            paint: gain(kit.dust, 0.75),
            size: 0.34,
          });
          kit.marks.add(GLOW.disc, {
            at: [f.x, f.y + 0.3, f.z],
            size: 3,
            grow: 1.1 * hard,
            color: [1.5, 1.35, 1.1],
            alpha: 0.42,
            life: 14,
            spin: 0,
          });
        }
        break;
      case "down":
        if (f) this.fell(w, f, e.a);
        break;
      case "kill":
        if (f && actor && f.state === ST.dead) actor.perish(w, f, w.frame + e.a);
        this.demise(w, at, (actor && PAINT[actor.rig.model.id]) || [0.4, 0.36, 0.32], f?.team ?? 0);
        break;
      case "burst": {
        const c = BURST_TINT[f?.burstType ?? 0]!;
        kit.glows.add(GLOW.star, { at, size: 13, color: gain(c, 5), life: 7 });
        kit.glows.add(GLOW.orb, {
          at,
          size: 20,
          color: gain(c, 1.8),
          life: 16,
          alpha: 0.8,
          hold: 0.2,
        });
        kit.glows.add(GLOW.ring, { at, size: 5, grow: 3.2, color: gain(c, 3), life: 12, spin: 0 });
        kit.sparks(at, 34, 2.8, { color: gain(c, 7), size: 0.2, life: 32, fall: -0.012 });
        kit.lamps.flash(at, c, 5200, 24);
        if (f) {
          const g = under(w, f);
          if (f.y - g < 8)
            kit.skirt([f.x, g, f.z], 25, { stage, from: 5, tall: 4.4, alpha: 0.75, life: 46 });
        }
        if (f)
          for (const v of w.fighters)
            if (v.team !== f.team && v.lastHitBy === f.slot && limp(v)) this.heave(w, v, c);
        kit.quake(e.x, e.y, e.z, 0.9, e.a);
        break;
      }
      case "counter":
      case "clash":
        kit.glows.add(GLOW.ring, {
          at,
          size: 2.4,
          grow: 1.1,
          color: [5, 5, 3],
          life: 9,
          alpha: 0.8,
          spin: 0,
        });
        kit.glows.add(GLOW.star, { at, size: 5.5, color: [9, 8, 5], life: 4 });
        kit.sparks(at, 22, 2.4, { color: SPARK, size: 0.17, life: 20 });
        kit.lamps.flash(at, [1, 0.9, 0.6], 1100, 8);
        break;
      case "mode":
        if (f && actor?.motion.winch) return this.wound(w, f, actor, e.v);
        kit.glows.add(GLOW.ring, {
          at,
          size: 2,
          grow: 0.7,
          color: gain(SEA, 3),
          life: 16,
          spin: 0,
        });
        break;
      case "tow":
        if (e.v === 2) {
          const m = bySlot(w, e.b);
          if (m)
            for (let i = 0; i < 14; i++)
              kit.glows.add(GLOW.streak, {
                at: [m.x + kit.r(4), m.y + kit.r(9, 0), m.z + kit.r(4)],
                vel: [0, kit.r(0.9, 0.4), 0],
                size: 0.2,
                color: gain(SEA, 5),
                life: 26,
                drag: 0.98,
                stretch: 5,
              });
        }
        kit.glows.add(GLOW.ring, {
          at,
          size: 2,
          grow: 0.7,
          color: gain(SEA, 3),
          life: 16,
          spin: 0,
        });
        break;
      case "spawn":
        if (f) {
          actor?.snap(f);
          this.wakes.delete(f.slot);
        }
        break;
      default:
    }
  }

  private skim(w: World, [x, y, z]: V, k: number): void {
    const { kit } = this;
    const { stage } = w;
    const g = groundAt(stage, x, z, y + 3);
    kit.marks.add(GLOW.disc, {
      at: [x, g + 0.35, z],
      size: 1.6 * k,
      grow: 0.75 * k,
      color: FOAM,
      alpha: 0.75,
      life: 12,
      spin: 0,
      hold: 0.85,
    });
    kit.marks.add(GLOW.disc, {
      at: [x, g + 0.35, z],
      size: 1.1 * k,
      grow: 0.42 * k,
      color: FOAM,
      alpha: 0.8,
      life: 17,
      spin: 0,
      hold: 0.85,
    });
    kit.skirt([x, g, z], 7.5 * k, { stage, tall: 1.9 * k, alpha: 0.6, life: 24 + 6 * k });
    const n = Math.round(6 + 4 * k);
    for (let i = 0; i < n; i++) {
      const a = ((i + kit.r(0.4)) / n) * Math.PI * 2;
      const v = kit.r(0.75, 0.4) * k ** 0.5;
      kit.glows.add(GLOW.streak, {
        at: [x + Math.cos(a) * k, g + 0.4, z + Math.sin(a) * k],
        vel: [Math.cos(a) * v * 0.8, v, Math.sin(a) * v * 0.8],
        size: 0.15 * k ** 0.5,
        color: [2.4, 2.1, 1.6],
        life: 20,
        fall: 0.05,
        drag: 0.97,
        stretch: 3,
        hold: 0.8,
        floor: g,
      });
    }
  }

  private splash(w: World, x: number, z: number, y: number, k: number, team: number): void {
    const { kit } = this;
    const { stage } = w;
    const c = kit.sides.tone(team, 1.3, 0.6);
    kit.marks.add(GLOW.disc, {
      at: [x, y + 0.5, z],
      size: 5 * k,
      grow: 1.5 * k,
      color: c,
      alpha: 0.95,
      life: 15,
      spin: 0,
      hold: 0.95,
    });
    kit.skirt([x, y, z], 15 * k, {
      stage,
      from: 3 * k,
      tall: 3.4 * k,
      alpha: 0.6,
      life: 32,
      tint: [0.74, 0.8, 0.82],
    });
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 20; i++) {
        const a = ((i + kit.r(0.5)) / 20) * Math.PI * 2;
        const v = kit.r(1.25, 0.8) * (ring ? 1.25 : 0.8);
        const out = ring ? 0.35 : 0.8;
        kit.glows.add(GLOW.streak, {
          at: [x + Math.cos(a) * 3 * k, y + 0.5, z + Math.sin(a) * 3 * k],
          vel: [Math.cos(a) * v * out, v, Math.sin(a) * v * out],
          size: kit.r(0.34, 0.18),
          color: i % 3 ? c : [2.4, 2.5, 2.4],
          life: 34,
          fall: 0.055,
          drag: 0.98,
          stretch: 2.6,
          hold: 0.95,
          floor: y,
        });
      }
  }

  private refit(w: World, f: Fighter, out: boolean): void {
    const { kit } = this;
    const { stage } = w;
    const way: V = [Math.sin(f.yaw), 0, Math.cos(f.yaw)];
    const at: V = [f.x, f.y + 8, f.z];
    const g = under(w, f);
    const go: V = [f.vx * 0.85, 0, f.vz * 0.85];
    if (!out) {
      kit.sparks(at, 9, 1.5, { way: gain(way, 0.6), spread: 0.8, life: 14, size: 0.12 });
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const [x, z] = [way[2] * s, -way[0] * s];
        kit.clouds.add({
          at: [at[0] + x * 2.4, at[1] + kit.r(3), at[2] + z * 2.4],
          vel: [x * kit.r(1.1, 0.5) + go[0], kit.r(0.16), z * kit.r(1.1, 0.5) + go[2]],
          size: kit.r(2.6, 1.6),
          grow: 0.11,
          life: 24,
          tint: [0.9, 0.88, 0.84],
          alpha: 0.52,
          drag: 0.9,
          from: kit.r(26, 14),
        });
      }
    if (f.y - g < 9) kit.skirt([f.x, g, f.z], 13, { stage, tall: 2.6, alpha: 0.6, life: 34 });
  }

  private ignite(f: Fighter, a: Actor): void {
    const { kit } = this;
    const { stern, low, top } = a.motion.helm!.hull;
    const way: V = [Math.sin(f.yaw), 0, Math.cos(f.yaw)];
    const at = xyz(a.rig.bones["root"]!.localToWorld(new Vector3(0, (low + top) / 2, stern)));
    const go: V = [f.vx * 0.5, 0, f.vz * 0.5];
    kit.glows.add(GLOW.disc, {
      at,
      vel: go,
      size: 2.4,
      grow: 1.5,
      color: [3, 2, 1.1],
      alpha: 0.7,
      life: 10,
      normal: way,
      spin: 0,
      hold: 0.2,
    });
    kit.glows.add(GLOW.disc, {
      at: [f.x, at[1], f.z],
      vel: gain(go, 1.4),
      size: 5,
      grow: 1.5,
      color: kit.sides.tone(f.team, 1.4, 0.35),
      alpha: 0.85,
      life: 12,
      normal: way,
      spin: 0,
      hold: 0.8,
      drag: 0.97,
    });
    kit.glows.add(GLOW.orb, {
      at,
      vel: go,
      size: 6.5,
      color: [3.6, 1.7, 0.5],
      life: 6,
      alpha: 0.7,
      hold: 0.1,
    });
    kit.sparks(at, 14, 2, { way: gain(way, -0.6), spread: 0.35, life: 14, size: 0.12 });
    kit.lamps.flash([at[0] - way[0] * 6, at[1] + 1, at[2] - way[2] * 6], [1, 0.72, 0.4], 420, 8);
    kit.quake(f.x, f.y, f.z, 0.3, f.slot);
  }

  private evasion(w: World, f: Fighter): void {
    const { kit } = this;
    const e = f.action?.evade;
    if (!e || f.moveFrame < e.from || f.moveFrame > e.to) return void this.dodges.delete(f.slot);
    const v = Math.hypot(f.vx, f.vz) || 1;
    const [dx, dz] = [f.vx / v, f.vz / v];
    if (!this.dodges.has(f.slot)) {
      this.dodges.add(f.slot);
      this.sidestep(w, f, false, dx, dz);
    }
    for (let i = 0; i < 3; i++)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3) - dx * 2, f.y + kit.r(16, 2), f.z + kit.r(3) - dz * 2],
        vel: [-dx * 0.7, 0, -dz * 0.7],
        size: 0.13,
        color: gain(SEA, 4),
        life: 11,
        drag: 0.9,
        stretch: 7,
        hold: 0.6,
      });
  }

  private mired(w: World, f: Fighter, g: number): void {
    const { kit } = this;
    if (f.y - g > 14) return;
    const beat = w.frame % 10;
    if (beat === 0)
      kit.marks.add(GLOW.disc, {
        at: [f.x, g + 0.4, f.z],
        size: 6.4,
        grow: -0.24,
        color: MIRE,
        alpha: 0.95,
        life: 20,
        spin: 0,
        hold: 0.98,
      });
    if (beat % 5 === 0)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3.2), f.y + kit.r(8, 3), f.z + kit.r(3.2)],
        vel: [0, -0.16, 0],
        size: 0.16,
        color: gain(MIRE, 1.3),
        life: 18,
        fall: 0.02,
        stretch: 5,
        hold: 0.95,
        floor: g,
      });
  }

  private heave(w: World, f: Fighter, tone: V): void {
    const { kit } = this;
    const g = under(w, f);
    kit.marks.add(GLOW.disc, {
      at: [f.x, g + 0.5, f.z],
      size: 4,
      grow: 2.4,
      color: gain(tone, 2.6),
      alpha: 0.9,
      life: 16,
      spin: 0,
      hold: 0.85,
    });
    for (let i = 0; i < 12; i++) {
      const [dx, , dz] = kit.around();
      kit.glows.add(GLOW.streak, {
        at: [f.x + dx * 6, f.y + kit.r(9), f.z + dz * 6],
        vel: [0, kit.r(2.8, 1.6), 0],
        size: 0.24,
        stretch: 2.2,
        color: gain(tone, 4),
        life: kit.r(24, 14),
        hold: 0.85,
      });
    }
    kit.skirt([f.x, g, f.z], 13, { stage: w.stage, from: 3, tall: 3.2, alpha: 0.6, life: 36 });
  }

  private vault(w: World, f: Fighter): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const near = clamp(1.4 - (f.y - g) / 12, 0, 1);
    this.spring(w, f, 1.15, [0, -1, 0]);
    if (!near) return;
    kit.marks.add(GLOW.disc, {
      at: [f.x, g + 0.5, f.z],
      size: 5,
      grow: 3.4 * near,
      color: [2.3, 2.2, 2],
      alpha: 0.9 * near,
      life: 14,
      spin: 0,
      hold: 0.85,
    });
    kit.skirt([f.x, g, f.z], 21 * near, { stage, from: 3, tall: 4.4 * near, alpha: 0.8, life: 48 });
    kit.debris([f.x, g + 0.4, f.z], 9, 0.85, g, { paint: gain(kit.dust, 0.72), size: 0.42 });
  }

  private spring(w: World, f: Fighter, k: number, way = aft(f, 0.45 * k)): void {
    const { kit } = this;
    const from: V = [f.x + way[0] * 3.6, f.y + 9 + way[1] * 3, f.z + way[2] * 3.6];
    const jet = gain(way, 1.5 * k);
    kit.glows.add(GLOW.disc, {
      at: from,
      size: 3.4 * k,
      grow: 1.7 * k,
      color: [3, 2, 1.1],
      life: 10,
      alpha: 0.6,
      normal: gain(way, -1),
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.disc, {
      at: [from[0] + way[0] * 5, from[1] + way[1] * 5, from[2] + way[2] * 5],
      vel: gain(way, 0.5),
      size: 2,
      grow: 1.1 * k,
      color: [2.2, 1.5, 0.9],
      life: 12,
      alpha: 0.4,
      normal: gain(way, -1),
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.orb, {
      at: from,
      size: 7.5 * k,
      color: [3.6, 1.7, 0.5],
      life: 7,
      alpha: 0.7,
      hold: 0.1,
    });
    kit.sparks(from, Math.round(16 * k), 2.4, { way, spread: 0.3, life: 16, size: 0.13 });
    for (let i = 0; i < 6; i++)
      kit.clouds.add({
        at: [from[0] + kit.r(1.6), from[1] + kit.r(1.6), from[2] + kit.r(1.6)],
        vel: [jet[0] * kit.r(1.2, 0.5), jet[1] * kit.r(1.2, 0.5), jet[2] * kit.r(1.2, 0.5)],
        size: kit.r(2, 1.2) * k,
        grow: 0.09,
        life: 26,
        tint: ASH,
        alpha: 0.4 * k,
        drag: 0.86,
        from: 2,
      });
    kit.lamps.flash(from, [1, 0.72, 0.4], 620 * k, 9);
    const g = under(w, f);
    if (f.y - g < 14)
      kit.skirt([f.x + way[0] * 4, g, f.z + way[2] * 4], 12, {
        stage: w.stage,
        tall: 2.5,
        alpha: 0.55,
        life: 36,
      });
  }

  private thrust(team: number, { a, b }: BladeRow): void {
    const { kit } = this;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    const way: V = [(b[0] - a[0]) / long, (b[1] - a[1]) / long, (b[2] - a[2]) / long];
    const spot = (k: number): V => [b[0] + way[0] * k, b[1] + way[1] * k, b[2] + way[2] * k];
    kit.glows.add(GLOW.streak, {
      at: spot(10),
      vel: gain(way, 0.4),
      size: 0.95,
      color: kit.sides.tone(team, 3, 0.65),
      life: 9,
      drag: 0.92,
      stretch: 30,
      hold: 0.7,
    });
    for (const n of [0, 1])
      kit.glows.add(GLOW.ring, {
        at: spot(1 + n * 6),
        normal: way,
        vel: gain(way, 0.5),
        size: 2.4 - n * 0.9,
        grow: 0.66 - n * 0.2,
        color: kit.sides.tone(team, 1.7, 0.25),
        life: 10,
        delay: n * 2,
        spin: 0,
        hold: 0.95,
      });
  }

  private launch(w: World, f: Fighter, kick: Vector3): void {
    const k = clamp(kick.length() / 4.2, 0.55, 1.15);
    const echo = this.echoes.get(f.slot);
    if (echo) {
      echo.actor.place(w, f, 0);
      echo.image.cast(this.kit.sides.rgb(f.team), AFTERGLOW);
    }
    this.spring(w, f, k, xyz(kick.clone().normalize().negate()));
  }

  private recover(w: World, f: Fighter): void {
    const { kit } = this;
    const heart: V = [f.x, f.y + 8, f.z];
    const echo = this.echoes.get(f.slot);
    if (echo) {
      echo.actor.place(w, f, 0);
      echo.image.cast(SLIP);
    }
    if (f.ukemi === UKEMI.leap) return this.spring(w, f, 0.9);
    if (f.ukemi >= UKEMI.slide) {
      if (f.grounded) this.scuff(w, f);
      return;
    }
    kit.glows.add(GLOW.disc, {
      at: heart,
      size: 3,
      grow: 1.5,
      color: [3, 2, 1.1],
      life: 11,
      alpha: 0.6,
      normal: [0, 1, 0],
      spin: 0,
      hold: 0.1,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      kit.glows.add(GLOW.streak, {
        at: [heart[0] + dx * 4, heart[1] - 1, heart[2] + dz * 4],
        vel: [dx * 1.5, -0.35, dz * 1.5],
        size: 0.2,
        color: [4, 2.4, 1],
        life: 10,
        drag: 0.86,
        stretch: 5,
      });
    }
    kit.lamps.flash([f.x, f.y - 3, f.z], [1, 0.72, 0.4], 240, 8);
  }

  private scuff(w: World, f: Fighter): void {
    const { kit } = this;
    const [k, floor] = [f.ukemi === UKEMI.slide ? 1.15 : 0.9, under(w, f)];
    kit.skirt([f.x, floor, f.z], 13 * k, {
      stage: w.stage,
      from: 3,
      tall: 3 * k,
      alpha: 0.76,
      life: 38,
    });
    kit.debris([f.x, floor + 0.4, f.z], 6, 0.6, floor, {
      paint: gain(kit.dust, 0.75),
      size: 0.34,
      way: [f.dirX, 0.3, f.dirZ],
    });
  }

  private kickoff(w: World, f: Fighter, force: number): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const k = clamp(force, 0.6, 1.3);
    const back: V = [f.x - f.dirX * 3.4, f.y + 9.5, f.z - f.dirZ * 3.4];
    if (f.y - g < 9) {
      kit.skirt([f.x, g, f.z], 11.5 * k, { stage, tall: 2.5 * k, alpha: 0.6, life: 34 });
      const lit = kit.lit(stage, f.x, g, f.z);
      for (let i = 0; i < 5; i++)
        kit.clouds.add({
          at: [f.x - f.dirX * 3 + kit.r(2), g + 1.6, f.z - f.dirZ * 3 + kit.r(2)],
          vel: [-f.dirX * kit.r(1.7, 0.7) * k, kit.r(0.22, 0.04), -f.dirZ * kit.r(1.7, 0.7) * k],
          size: kit.r(3.2, 2.1) * k,
          grow: 0.07,
          life: 40,
          tint: kit.dust,
          alpha: 0.65,
          drag: 0.89,
          lit,
          from: 3,
        });
    }
    kit.glows.add(GLOW.disc, {
      at: back,
      size: 2.6 * k,
      grow: 1.15 * k,
      color: [2.6, 1.6, 0.8],
      life: 9,
      alpha: 0.45,
      normal: [f.dirX, 0.05, f.dirZ],
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.orb, {
      at: back,
      size: 6 * k,
      color: [3.4, 1.4, 0.35],
      life: 6,
      alpha: 0.6,
      hold: 0.1,
    });
    kit.sparks(back, Math.round(9 * k), 1.7 * k, {
      way: [-f.dirX, 0.05, -f.dirZ],
      spread: 0.4,
      life: 13,
      size: 0.11,
    });
  }

  private sidestep(w: World, f: Fighter, rainbow: boolean, dx = f.dirX, dz = f.dirZ): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const c = rainbow ? kit.sides.tone(f.team, 2.2, 0.2) : gain(SEA, 2);
    const echo = this.echoes.get(f.slot);
    if (echo) {
      echo.actor.place(w, f, 0);
      echo.image.cast(rainbow ? null : SLIP);
    }
    kit.marks.add(GLOW.disc, {
      at: [f.x, Math.max(g + 0.3, f.y + 0.4), f.z],
      size: 3,
      grow: 0.8,
      color: c,
      alpha: 0.7,
      life: 11,
      spin: 0,
    });
    if (rainbow)
      kit.marks.add(GLOW.disc, {
        at: [f.x, f.y + 1, f.z],
        size: 4,
        grow: 0.7,
        color: [4, 3.4, 2.2],
        alpha: 0.9,
        life: 14,
        spin: 0,
      });
    for (let i = 0; i < 9; i++)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3), f.y + kit.r(16, 2), f.z + kit.r(3)],
        vel: [-dx * 0.9, 0, -dz * 0.9],
        size: 0.13,
        color: rainbow ? [5, 3.8, 1.8] : gain(SEA, 4),
        life: 12,
        drag: 0.9,
        stretch: 6,
      });
    if (f.y - g < 3) kit.skirt([f.x, g, f.z], 9.5, { stage, tall: 2, alpha: 0.55, life: 30 });
  }

  private join(w: World, e: SimEvent): void {
    const tie = this.seams.hear(w, e);
    const f = tie && bySlot(w, e.a);
    if (!f) return;
    this.mantles.get(f.slot)?.flare(HUES[tie], tie === "on" ? 0.7 : 1);
    if (tie === "on" || e.t === "step") return;
    if (tie !== "fall") {
      const echo = this.echoes.get(f.slot)!;
      echo.actor.place(w, f, 0);
      echo.image.cast(HUES[tie]);
    }
    mark(this.kit, w, f, tie);
  }

  tick(w: World, actors: readonly Actor[], thuds: readonly Thud[] = []): void {
    this.kit.tick();
    for (const e of w.events) {
      if (e.t === "chip" || e.t === "crumble") {
        this.rubble.struck(w, e);
        continue;
      }
      this.onEvent(w, e, actors);
      this.join(w, e);
    }
    this.rubble.landed(w, thuds);
    this.seams.tick(w);
    this.volleys.tick(w);
    this.holdBeams(w, actors);
    for (const { image } of this.echoes.values()) image.tick();
    this.pillars = this.pillars.filter((c) => ++c.t < SHINE);
    for (const a of actors) this.around(w, bySlot(w, a.slot)!, a);
  }

  private crumble(w: World, a: Actor, t: number): void {
    const { kit } = this;
    const spot = (): V => xyz(a.point(LIMBS[Math.floor(kit.r(LIMBS.length - 0.01, 0))]!));
    if (t % 2 === 0)
      kit.sparks(spot(), 3, 1.3, {
        life: 20,
        size: 0.13,
        floor: groundAt(w.stage, a.to.x, a.to.z, a.to.y + 3),
      });
    if (t % 3 === 0)
      kit.clouds.add({
        at: spot(),
        size: kit.r(1.7, 1),
        grow: 0.06,
        life: 40,
        tint: SOOT,
        alpha: 0.7,
        vel: [0, 0.1, 0],
        lift: 0.004,
        from: 6,
      });
    if (t % 11 === 4)
      kit.boom(spot(), kit.r(3.6, 2.4), {
        stage: w.stage,
        lumps: 2,
        long: 0.7,
        scar: false,
        paint: PAINT[a.rig.model.id]!,
        force: 0.8,
      });
  }

  private around(w: World, f: Fighter, a: Actor): void {
    const { kit } = this;
    const { stage } = w;
    const show = a.motion.show;
    this.mantles.get(a.slot)?.tick(alive(f) && armored(f));
    if (a.wreck.on) this.wreckage(w, a);
    else if (show?.name === "fall" && f.state === ST.dead) this.crumble(w, a, show.t);
    if (f.state === ST.dead) {
      this.sand.tick(stage, a.slot, null);
      return void this.wakes.delete(a.slot);
    }
    const g = under(w, f);
    const busy = f.meleeKey ? 0.55 : 1;
    for (const m of a.motion.marks)
      kit.puffs([m.x, f.y, m.z], m.hard > 0.5 && !f.meleeKey ? 5 : 2, {
        stage,
        size: (1.2 + m.hard * 1.5) * busy,
        speed: 0.12 + m.hard * 0.5,
        alpha: (0.34 + m.hard * 0.4) * busy,
        life: (26 + m.hard * 16) * busy,
        up: 0.03,
        ring: 1,
      });
    if (!charging(f)) this.bolted.delete(a.slot);
    else if (!this.bolted.has(a.slot)) {
      this.bolted.add(a.slot);
      this.kickoff(w, f, meleeOf(f)!.speed / 2.4);
    }
    if (f.state === ST.morph) this.wash(w, f, a);
    else if ((f.state === ST.dash && f.stateFrame > 2) || soaring(f) || plunging(f) || lunging(f))
      this.rush(w, f);
    this.evasion(w, f);
    this.refill(w, f, a);
    const row = a.blade.at(-1);
    if (!a.motion.deed?.thrust) this.thrusts.delete(a.slot);
    else if (row && !this.thrusts.has(a.slot)) {
      this.thrusts.add(a.slot);
      this.thrust(f.team, row);
    }
    const omen = omenOf(f);
    if (omen) {
      const foe = bySlot(w, aimedAt(f));
      a.place(w, f, 1);
      brew(
        kit,
        stage,
        f,
        omen,
        center(this.holes(a, omen.id)),
        foe && alive(foe) ? [foe.x, foe.y, foe.z] : null,
      );
    }
    const bead = beadOf(f);
    if (bead) {
      a.place(w, f, 1);
      gauge(
        kit,
        f,
        bead,
        center(this.holes(a, f.action!.id)),
        a.rig.bones["fan"] ? DIAL.map((at) => xyz(a.point("@fan", at))) : [],
      );
    }
    if (a.motion.flight.kick.lengthSq()) this.launch(w, f, a.motion.flight.kick);
    if (a.motion.floats) this.part(w, f, a, a.motion.floats);
    if (a.motion.davits)
      this.part(w, f, a, { left: a.motion.davits.left, docked: a.motion.davits.docked, away: 0 }, [
        "davit",
        "crane",
      ]);
    if (f.slowLeft > 0) this.mired(w, f, g);
    if (f.state === ST.rise && f.y - g < 14 && w.frame % 3 === 0) {
      const k = 1 - (f.y - g) / 14;
      kit.puffs([f.x + kit.r(1.4), g, f.z + kit.r(1.4)], 3, {
        stage,
        size: 2.4 * k + 0.5,
        speed: 0.7,
        alpha: 0.5 * k,
        life: 32,
        ring: 1.6,
      });
    }
    if (f.state === ST.knock) this.thrown(w, f, a, g);
    if (f.state === ST.stun) this.afflict(w, f, a, g);
    if (alive(f) && f.hp / f.hpMax < 0.3) {
      if (w.frame % 5 === 0)
        kit.clouds.add({
          at: [f.x + kit.r(1.4), f.y + kit.r(13, 8), f.z + kit.r(1.4)],
          vel: [0, 0.14, 0],
          size: 1.1,
          grow: 0.06,
          tint: SOOT,
          alpha: 0.6,
          life: 44,
          lift: 0.002,
          from: 6,
        });
      if (w.frame % 23 === 0)
        kit.sparks([f.x + kit.r(1.4), f.y + kit.r(13, 6), f.z + kit.r(1.4)], 5, 0.9, {
          life: 16,
          size: 0.1,
          floor: g,
        });
    }
    if (f.yellowLock && w.frame % 5 === 0)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(2.6), f.y + kit.r(15, 1), f.z + kit.r(2.6)],
        vel: [0, 0.3, 0],
        size: 0.12,
        color: [2.8, 2.3, 0.6],
        life: 16,
        stretch: 6,
      });
    if (f.burstLeft > 0) {
      const c = BURST_TINT[f.burstType]!;
      if (w.frame % 2 === 0)
        kit.glows.add(GLOW.streak, {
          at: [f.x + kit.r(3.4), f.y + kit.r(12, 0), f.z + kit.r(3.4)],
          vel: [0, kit.r(0.8, 0.35), 0],
          size: 0.17,
          color: gain(c, 5),
          life: 20,
          drag: 0.98,
          stretch: 4.5,
        });
      if (w.frame % 4 === 0)
        kit.glows.add(GLOW.orb, {
          at: [f.x, f.y + 9, f.z],
          size: 15,
          color: gain(c, 0.8),
          life: 10,
          alpha: 0.3,
          hold: 0,
        });
      kit.lamps.flash([f.x, f.y + 5, f.z], c, 380, 2);
    }
    this.sand.tick(stage, a.slot, this.keel(f, a, g));
    this.wake(w, f, a);
  }

  private thrown(w: World, f: Fighter, a: Actor, g: number): void {
    const { kit } = this;
    const { awake } = a.motion;
    if (helpless(f)) {
      a.place(w, f, 0);
      const was = a.point("@chest").clone();
      a.place(w, f, 1);
      const now = a.point("@chest");
      const n = f.hitstop ? 0 : Math.min(4, Math.ceil(now.distanceTo(was) / 1.1));
      for (let i = 1; i <= n; i++) {
        const p = was.clone().lerp(now, (i - kit.r(1, 0)) / n);
        kit.clouds.add({
          at: [p.x + kit.r(0.5), p.y + kit.r(0.5), p.z + kit.r(0.5)],
          size: kit.r(1.9, 1),
          grow: 0.09,
          tint: SOOT,
          alpha: 0.24,
          life: kit.r(34, 20),
          from: 5,
        });
      }
      if (w.frame % 4 === 0)
        kit.sparks(xyz(a.point(LIMBS[(w.frame >> 2) % LIMBS.length]!)), 4, 0.6, {
          life: 16,
          size: 0.13,
          floor: g,
        });
      return;
    }
    if (!awake && w.frame % 3 === 0)
      kit.clouds.add({
        at: [f.x, f.y + 8, f.z],
        size: 1.9,
        grow: 0.08,
        tint: ASH,
        alpha: 0.45,
        life: 32,
      });
    if (!awake || awake > 12 || f.hitstop) return;
    a.place(w, f, 1);
    for (const { at, dir, bone } of a.rig.model.nozzles.filter(
      (z) => z.group === "back" && !z.craft,
    )) {
      const b = a.rig.bones[bone]!;
      const p = xyz(b.localToWorld(new Vector3(...at)));
      const way = new Vector3(...dir).normalize().transformDirection(b.matrixWorld);
      if (awake === 1)
        kit.glows.add(GLOW.star, {
          at: p,
          vel: [f.vx, f.vy, f.vz],
          size: 4.2,
          color: [7, 5.2, 3],
          life: 6,
          hold: 0.5,
          front: 2,
        });
      if (awake % 2)
        kit.clouds.add({
          at: p,
          vel: [way.x * 1.5 + f.vx, way.y * 1.5 + f.vy, way.z * 1.5 + f.vz],
          size: 0.9,
          grow: 0.2,
          tint: STEAM,
          alpha: 0.5 - awake * 0.03,
          life: 18,
          drag: 0.86,
        });
    }
  }

  private part(
    w: World,
    f: Fighter,
    a: Actor,
    { left, docked, away }: Pick<Floats, "left" | "docked" | "away">,
    [root, arm] = ["elbow", "float"],
  ): void {
    const { kit } = this;
    if (left.length || docked.length) a.place(w, f, 1);
    for (const n of left) {
      const p = a.point(`@${root}${n}`);
      const way: V = [
        Math.sin(f.yaw + (n === "L" ? 1.2 : -1.2)),
        0.35,
        Math.cos(f.yaw + (n === "L" ? 1.2 : -1.2)),
      ];
      kit.sparks(xyz(p), 9, 1.7, { way, spread: 0.6, life: 15, size: 0.13 });
      kit.puffs(xyz(p), 5, {
        stage: w.stage,
        size: 1.5,
        speed: 0.5,
        up: 0.2,
        alpha: 0.5,
        life: 26,
      });
      kit.quake(p.x, p.y, p.z, 0.3, f.slot);
    }
    for (const n of docked) {
      const p = a.point(`@${arm}${n}`);
      kit.glows.add(GLOW.star, {
        at: xyz(p),
        size: 3.4,
        color: [7, 5.4, 3],
        life: 4,
        hold: 0.5,
        front: 2,
      });
      kit.sparks(xyz(p), 12, 1.5, {
        life: 17,
        size: 0.14,
        floor: groundAt(w.stage, p.x, p.z, p.y),
      });
      kit.quake(p.x, p.y, p.z, 0.45, f.slot);
    }
    if (away > 0.9 && w.frame % 5 === 0)
      for (const n of ["@floatL", "@floatR"]) {
        const p = a.point(n);
        const g = groundAt(w.stage, p.x, p.z, p.y);
        if (p.y - g < 16)
          kit.puffs([p.x, g, p.z], 2, {
            stage: w.stage,
            size: 1.6,
            speed: 0.5,
            alpha: 0.3,
            life: 30,
            ring: 1.4,
          });
      }
  }

  private rush(w: World, f: Fighter): void {
    const { kit } = this;
    const v = pace(f);
    const [dx, dy, dz] = [f.vx / v, f.vy / v, f.vz / v];
    const flat = Math.hypot(dx, dz);
    const [sx, sz] = flat > 0.05 ? [dz / flat, -dx / flat] : [Math.cos(f.yaw), -Math.sin(f.yaw)];
    if (w.frame % 2 === 0)
      for (let i = 0; i < Math.round(clamp((v - 1.1) * 1.4, 1, 4)); i++) {
        const [o, h] = [kit.r(8), kit.r(9)];
        kit.glows.add(GLOW.streak, {
          at: [
            f.x + dx * 6 + sx * o + dy * sz * h,
            f.y + 9 + dy * 6 + (dz * sx - dx * sz) * h,
            f.z + dz * 6 + sz * o - dy * sx * h,
          ],
          vel: [-f.vx * 0.12, -f.vy * 0.12, -f.vz * 0.12],
          size: 0.08,
          color: [1.9, 1.75, 1.5],
          alpha: 0.6,
          life: 13,
          drag: 0.98,
          stretch: 26,
        });
      }
  }

  private wash(w: World, f: Fighter, a: Actor): void {
    const { kit } = this;
    const v = Math.hypot(f.vx, f.vz);
    const { helm } = a.motion;
    const wide = helm?.hull.wide ?? 4;
    const [dx, dz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    if (w.frame % 2 === 0)
      for (let i = 0; i < Math.round(clamp((v - 1.4) * 1.2, 1, 3)); i++) {
        const o = kit.r(wide * 1.8);
        kit.glows.add(GLOW.streak, {
          at: [f.x + dz * o + dx * 9, f.y + kit.r(11, -1), f.z - dx * o + dz * 9],
          vel: [-f.vx * 0.12, -f.vy * 0.12, -f.vz * 0.12],
          size: 0.08,
          color: [1.9, 1.75, 1.5],
          alpha: 0.6,
          life: 12,
          drag: 0.98,
          stretch: 30,
        });
      }
  }

  private keel(f: Fighter, a: Actor, g: number): Keel | null {
    const v = Math.hypot(f.vx, f.vz);
    const at = { x: f.x, y: f.y, z: f.z };
    if (f.state === ST.morph) {
      const k =
        clamp(1 - (f.y - g) / 15, 0, 1) ** 0.8 * share(f.fold / SYSTEM.morph.foldFrames, [0.4, 1]);
      const { helm } = a.motion;
      const lean = clamp(helm?.lean ?? 0, -1, 1);
      return {
        ...at,
        dx: Math.sin(f.yaw),
        dz: Math.cos(f.yaw),
        wide: (helm?.hull.wide ?? 4) * 0.42,
        tall: 5,
        lead: 0,
        deep: [k * (1 + 0.7 * Math.max(0, -lean)), k * (1 + 0.7 * Math.max(0, lean))],
      };
    }
    if (caught(f) && v > 0.45)
      return {
        ...at,
        dx: f.vx / v,
        dz: f.vz / v,
        wide: 1.6,
        tall: 3.6,
        lead: 2.5,
        deep: [clamp(v / 1.5, 0, 1), clamp(v / 1.5, 0, 1)],
      };
    if (a.motion.scrape > 0.35 && f.grounded && v > 0.12 && v < 1.3) {
      const k = clamp(v / 0.7, 0, 1);
      return {
        ...at,
        dx: f.vx / v,
        dz: f.vz / v,
        wide: 1.2,
        tall: 1 + 1.4 * k,
        lead: 2.2,
        deep: [k, k],
      };
    }
    const circling = charging(f) && meleeOf(f)!.around[0] ? f.meleeSide : 0;
    if (
      v < 1.2 ||
      !((f.state === ST.dash && f.stateFrame > 2) || soaring(f) || charging(f) || sliding(f))
    )
      return null;
    const k = clamp(1 - (f.y - g) / 13, 0, 1) * clamp((v - 1.1) / 1.1, 0, 1);
    return {
      ...at,
      dx: f.vx / v,
      dz: f.vz / v,
      wide: 1.3,
      tall: 2.9,
      lead: 5,
      deep: [k * (1 - 0.45 * circling), k * (1 + 0.45 * circling)],
    };
  }

  private wake(w: World, f: Fighter, a: Actor): void {
    let wake = this.wakes.get(a.slot);
    const boat = a.motion.folded === 1 && f.state === ST.morph;
    const fast =
      boat ||
      (f.state === ST.dash && f.stateFrame > 1) ||
      soaring(f) ||
      (f.state === ST.rise && plunging(f)) ||
      (f.state === ST.act && pace(f) > 2) ||
      charging(f) ||
      f.state === ST.step;
    if (!wake)
      this.wakes.set(a.slot, (wake = { sides: [[], []], tips: [[], []], boat: false, glow: 0 }));
    if (fast) a.place(w, f, 1);
    if (boat && !wake.boat) this.ignite(f, a);
    wake.boat = boat;
    wake.glow = fast ? 1 : wake.glow * EBB;
    const row = (pts: Point[], at: Point | null, most: number): void => {
      if (!at) return void pts.shift();
      const last = pts.at(-1);
      if (last && Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z) > 14) pts.length = 0;
      pts.push({ x: at.x, y: at.y, z: at.z });
      if (pts.length > most) pts.shift();
    };
    const back = a.rig.model.nozzles
      .filter((n) => n.group === "back" && !!n.craft === boat)
      .sort((p, q) => q.r - p.r);
    wake.sides.forEach((pts, i) => {
      const n = back[i];
      row(pts, n && fast ? a.rig.bones[n.bone]!.localToWorld(new Vector3(...n.at)) : null, WAKE);
    });
    const tip = boat ? a.motion.helm!.hull.tip : null;
    wake.tips.forEach((pts, i) =>
      row(
        pts,
        tip && a.rig.bones["root"]!.localToWorld(new Vector3(tip.x * (i ? -1 : 1), tip.y, tip.z)),
        RIBBON,
      ),
    );
  }

  frame(w: World, actors: readonly Actor[], alpha: number, eye: Vector3): void {
    const { kit } = this;
    kit.open(alpha);
    for (const a of actors) this.moor(bySlot(w, a.slot)!, a, actors, alpha);
    this.volleys.frame(w, actors, alpha, eye);
    for (const a of actors) {
      const f = bySlot(w, a.slot)!;
      const omen = omenOf(f);
      if (omen) {
        const foe = actors.find((q) => q.slot === aimedAt(f));
        const holes = this.holes(a, omen.id);
        foretell(
          kit,
          w.stage,
          f,
          omen,
          holes,
          center(holes),
          xyz(a.at),
          a.yaw,
          foe && alive(bySlot(w, foe.slot)!) ? xyz(foe.at) : null,
          eye,
        );
      }
      const bead = beadOf(f);
      if (bead) {
        const foe = actors.find((q) => q.slot === aimedAt(f));
        const goal: V | null = bead.held >= 0 ? [f.aimX, f.aimY, f.aimZ] : foe ? xyz(foe.at) : null;
        sight(
          kit,
          w.stage,
          f.team,
          bead,
          center(this.holes(a, f.action!.id)),
          aimOf({ sp: f.action!.spawns![0]! }, xyz(a.at), a.yaw, f.side, goal),
          eye,
        );
      }
      this.dress(w, f, a);
      this.sand.draw(a.slot, alpha);
    }
    for (const c of this.pillars) {
      const k = clamp((c.t + alpha) / SHINE, 0, 1);
      const [x, y, z] = c.at;
      kit.beams.put(
        [x, y, z],
        [x, y + c.tall * Math.min(1, 0.35 + k * 3), z],
        3.1 * (1 - k) ** 0.7,
        kit.sides.tone(c.team, 1.2, 0.25),
        SHAFT.pillar,
        1.2 - k * 0.7,
        0.61,
      );
    }
    kit.close();
    kit.eye(alpha, eye);
  }

  eye(alpha: number, eye: Vector3): void {
    this.kit.eye(alpha, eye);
  }

  private moor(f: Fighter, a: Actor, actors: readonly Actor[], alpha: number): void {
    const { kit, volleys } = this;
    const { deed, before, lead } = a.motion;
    for (const { side, bob } of lead?.tethers ?? [])
      chain(kit, slack(a.point(`@wrist${side}`), a.point(bob), 0.3));
    if (!deed?.lash && !deed?.moor) return;
    const foe =
      actors.find((o) => o.slot === aimedAt(f))?.point("@chest") ?? a.point("@chest", [0, 0, 14]);
    const anchor = (at: Vector3, way: Vector3): void =>
      volleys.prop(
        "hook",
        f.team,
        at,
        new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), way),
        1.6,
      );
    if (deed.lash) {
      const [was, now] = [before?.lash ?? deed.lash, deed.lash];
      const { at, way } = whip(
        kit,
        f.team,
        a.point(now.way > 0 ? "@wristR" : "@wristL", [0, -1.6, 0]),
        foe,
        { turn: mix(was.turn, now.turn, alpha), far: mix(was.far, now.far, alpha), way: now.way },
      );
      anchor(at, way);
    }
    if (deed.moor && deed.moor.k > 0.02 && f.hitsLanded > 0)
      for (const side of deed.moor.sides) {
        const hand = a.point(`@wrist${side}`, [0, -1.6, 0]);
        const at = hand.clone().lerp(foe, deed.moor.k);
        chain(kit, slack(hand, at, 0.4));
        anchor(at, foe.clone().sub(hand).normalize());
      }
  }

  private dress(w: World, f: Fighter, a: Actor): void {
    if (f.state === ST.dead) return;
    const { beams, trails, arcs, sides } = this.kit;
    const heat = Math.max(0, a.motion.cur.heat);
    const boat = a.rig.model.craft ? f.fold / SYSTEM.morph.foldFrames : 0;
    const flare =
      f.state === ST.knock ? mix(2.3, 1, clamp((a.motion.awake - 3) / 9, 0, 1)) : flareOf(f);
    const tint = f.burstLeft > 0 ? BURST_TINT[f.burstType]! : JET;
    const wide = brawn(f);
    const n = new Vector3();
    a.rig.model.nozzles.forEach((z, i) => {
      const on = z.craft ? share(boat, [0.5, 1]) : 1 - share(boat, [0, 0.6]);
      const { floats, davits } = a.motion,
        side = z.bone.endsWith("L") ? "L" : "R",
        crane = z.bone.startsWith("crane");
      const loose = crane
        ? davits!.thrust(side)
        : z.craft && z.bone.startsWith("float")
          ? (floats?.thrust(side) ?? 0)
          : 0;
      if (crane && !loose) return;
      if (f.state === ST.ground && !loose && z.group === "leg") return;
      const k =
        Math.max(loose, on) *
        (loose
          ? 1
          : z.group === "sail"
            ? Math.max(0, heat - 0.25) * Math.min(1, Math.max(0, a.motion.cur.sail) * 1.6)
            : z.group === "leg"
              ? Math.max(0, heat - 0.45) * 1.5
              : heat);
      if (k < 0.12) return;
      const b = a.rig.bones[z.bone]!;
      n.set(...z.dir)
        .normalize()
        .transformDirection(b.matrixWorld);
      const bore = Math.min(z.r, 0.3 + z.r * 0.4);
      beams.jet(
        new Vector3(...z.at).applyMatrix4(b.matrixWorld),
        n,
        bore * (0.95 + 0.3 * k) * (0.8 + 0.2 * flare) * wide,
        Math.min(bore, 0.5) * (5 + 17 * k) * flare,
        tint,
        i + a.slot * 7,
      );
    });
    const { sides: jets, tips, glow } = this.wakes.get(a.slot) ?? { sides: [], tips: [], glow: 0 };
    if (glow > 0.05)
      for (const pts of jets)
        if (pts.length > 2)
          trails.add(
            pts,
            (t) => 0.08 + t * 0.5,
            gain(tint, 2.1),
            (t) => t ** 1.6 * 0.62 * glow,
          );
    const banked = clamp((Math.abs(a.motion.helm?.lean ?? 0) - 0.1) * 2.2, 0, 0.9);
    if (banked)
      for (const pts of tips)
        if (pts.length > 2)
          trails.add(
            pts,
            (t) => 0.1 + t * 0.34,
            sides.tone(f.team, 1.25, 0.4),
            (t) => t ** 1.3 * (1 - t ** 8) * banked,
          );
    if (a.rig.model.id === "halyard" && a.motion.cur.blade > 0.5)
      beams.put(
        xyz(a.point("blade")),
        xyz(a.point("blade", [0, 0, 10.6])),
        0.5,
        sides.tone(f.team, 1.3),
        SHAFT.blade,
        1,
        0.5,
      );
    for (const [list, thick] of [
      [a.blade, 0.95],
      [a.pair, 0.7],
    ] as const)
      for (const n of new Set(list.map((r) => r.stroke))) {
        const rows = list.filter((r) => r.stroke === n).sort((x, y) => y.age - x.age);
        const { age, life, girth } = rows.at(-1)!;
        const fade = Math.min(1, 1.35 - age / life);
        if (girth) {
          const path = rows.map(({ b: [x, y, z] }) => ({ x, y, z }));
          trails.add(
            path,
            (t) => girth * (0.1 + 0.9 * t),
            sides.tone(f.team, 1.5, 0.2),
            (t) => t ** 1.3 * 0.8 * fade,
          );
          trails.add(
            path,
            (t) => girth * 0.36 * t,
            [4.6, 4.3, 3.9],
            (t) => t ** 1.8 * 0.9 * fade,
          );
          continue;
        }
        const root = 0.04;
        const edge = rows.map((r): Edge => ({
          a: [
            r.a[0] + (r.b[0] - r.a[0]) * root,
            r.a[1] + (r.b[1] - r.a[1]) * root,
            r.a[2] + (r.b[2] - r.a[2]) * root,
          ],
          b: r.b,
        }));
        arcs.add(
          edge,
          sides.tone(f.team, 1.7, 0.22),
          ARC.slash,
          a.slot * 0.31 + n * 0.17,
          () => thick * fade,
          5,
        );
        trails.add(
          spaced(
            rows.map((r) => r.b),
            0.6,
          ).map(([x, y, z]) => ({ x, y, z })),
          (t) => 0.08 + 0.4 * t,
          sides.tone(f.team, 1.9, 0.5),
          (t) => t ** 1.3 * thick * fade,
        );
      }
    const guard = f.action?.barrier;
    if (guard && f.moveFrame >= guard.from && f.moveFrame <= guard.to)
      this.ward(w, f, a, !!guard.around);
    if (f.state === ST.guard || f.state === ST.guardHit)
      this.shield(a, f.state === ST.guardHit ? 2.4 : 1);
    const volt = charged(f);
    if (burning(f) > 0)
      scorched(
        this.kit,
        LIMBS.map((name) => a.point(name)),
        a.point("@chest", [0, 3, -2]),
        w.frame,
        a.slot * 3,
        burning(f),
      );
    else if (volt && throb(f) > 0)
      shock(
        this.kit,
        w.stage,
        POLES.map((name) => a.point(name)),
        a.point("@chest"),
        a.slot,
        { tone: volt, hard: f.reaction === "hardStun", k: throb(f), t: w.frame },
      );
    if (a.motion.winch && !boat) this.coil(w, f, a, a.motion.winch.load);
  }

  private afflict(w: World, f: Fighter, a: Actor, floor: number): void {
    const volt = charged(f);
    const fire = burning(f);
    if (!volt && !fire) return;
    a.place(w, f, 1);
    const heart = xyz(a.point("@chest"));
    if (fire) singe(this.kit, w.stage, heart, floor, f.stateFrame, fire);
    else if (volt && throb(f) > 0)
      crackle(
        this.kit,
        POLES.map((name) => a.point(name)),
        heart,
        floor,
        { tone: volt, hard: f.reaction === "hardStun", k: throb(f), t: f.stateFrame },
      );
  }

  private wound(w: World, f: Fighter, a: Actor, mode: number): void {
    const { kit } = this;
    if (!mode) return;
    a.place(w, f, 1);
    const at = xyz(a.point("@barrel"));
    const up = new Vector3(0, 1, 0).transformDirection(a.rig.bones["waist"]!.matrixWorld);
    const tone = kit.sides.tone(f.team, 1.3, 0.35);
    const loose = mode === REVERSE;
    kit.glows.add(GLOW.disc, {
      at,
      normal: xyz(up),
      size: loose ? 3 : 9,
      grow: loose ? 2.1 : -0.62,
      color: tone,
      alpha: 0.9,
      life: loose ? 13 : 11,
      spin: loose ? 0.2 : -0.25,
      hold: 0.9,
    });
    kit.glows.add(GLOW.star, {
      at,
      size: loose ? 9 : 5 + mode,
      color: kit.sides.tone(f.team, 5, 0.5),
      life: 6,
      hold: 0.4,
      front: 4,
    });
    for (let i = 0; i < (loose ? 26 : 10 + mode * 4); i++) {
      const q = kit.r(Math.PI);
      const [s, c] = [Math.sin(q), Math.cos(q)];
      const v = kit.r(2.2, 1.1) * (loose ? 1.3 : 1);
      kit.glows.add(GLOW.streak, {
        at: [at[0] + s * 2, at[1] + kit.r(0.8), at[2] + c * 2],
        vel: [f.vx * 0.6 + c * v + s * 0.4 * v, kit.r(0.3, -0.1), f.vz * 0.6 - s * v + c * 0.4 * v],
        size: 0.2,
        color: i % 3 ? [6, 3.4, 1.2] : tone,
        life: kit.r(22, 12),
        drag: 0.9,
        stretch: 3,
        fall: 0.02,
        hold: 0.7,
      });
    }
    kit.lamps.flash(
      [at[0], at[1] + 6, at[2]],
      kit.sides.rgb(f.team),
      loose ? 260 : 120 + 40 * mode,
      7,
    );
  }

  private coil(w: World, f: Fighter, a: Actor, load: number): void {
    if (load < 0.05 || f.mode === REVERSE) return;
    const { kit } = this;
    const turn = (along: number, angle: number): V =>
      xyz(
        a.point("@gun", [
          Math.cos(angle) * COIL.wide - 0.38,
          -along,
          Math.sin(angle) * COIL.wide - 1.31,
        ]),
      );
    const tone = kit.sides.tone(f.team, 1.5, 0.35);
    for (let n = 0; n < 3; n++) {
      const k = clamp(load - n, 0, 1);
      if (k < 0.05) continue;
      const from = w.frame * 0.09 + n * 2.1;
      const pts = Array.from({ length: 25 }, (_, i) => {
        const [x, y, z] = turn(
          COIL.from + n * COIL.gap + (i / 24) * 0.9,
          from + (i / 24) * Math.PI * 4 * k,
        );
        return { x, y, z };
      });
      kit.trails.add(
        pts,
        () => 0.13 * k,
        tone,
        (t) => 0.95 * Math.sin(t * Math.PI) ** 0.4,
      );
    }
  }

  private ward(w: World, f: Fighter, a: Actor, round: boolean): void {
    const { arcs, sides } = this.kit;
    if (round) {
      const rows = Array.from({ length: 25 }, (_, i): Edge => {
        const u = (i / 24) * Math.PI * 2 + w.frame * 0.04;
        const wide = 8.6 + Math.sin(u * 5) * 0.3;
        return {
          a: [a.at.x + Math.sin(u) * wide, a.at.y + 0.6, a.at.z + Math.cos(u) * wide],
          b: [a.at.x + Math.sin(u) * wide * 0.72, a.at.y + 9, a.at.z + Math.cos(u) * wide * 0.72],
        };
      });
      return arcs.add(rows, sides.tone(f.team, 1.6, 0.25), ARC.wall, 0.4, () => 0.9);
    }
    const [s, k] = [Math.sin(a.yaw), Math.cos(a.yaw)];
    for (const side of [-1, 1]) {
      const rows = Array.from({ length: 11 }, (_, i): Edge => {
        const u = i / 10;
        const y = a.at.y + 1 + u * 17;
        const sx = side * (0.6 + u * 1.6);
        const fz = 8.5 - (u - 0.45) ** 2 * 7;
        const wide = side * (4.6 + Math.sin(u * 9 + w.frame * 0.7) * 0.6);
        return {
          a: [a.at.x + s * (fz - 7) + k * wide, y, a.at.z + k * (fz - 7) - s * wide],
          b: [a.at.x + s * fz + k * sx * 0.3, y, a.at.z + k * fz - s * sx * 0.3],
        };
      });
      arcs.add(rows, gain(SEA, 3.4), ARC.wall, 0.2 + side * 0.1, () => 0.9);
    }
  }

  private shield(a: Actor, hot: number): void {
    const [s, k] = [Math.sin(a.yaw), Math.cos(a.yaw)];
    const rows = Array.from({ length: 13 }, (_, i): Edge => {
      const u = (i / 12) * 2 - 1;
      const o = u * 6.4;
      const z = 6.5 - u * u * 3.2;
      const [x, q] = [a.at.x + s * z + k * o, a.at.z + k * z - s * o];
      return { a: [x, a.at.y + 1.6, q], b: [x, a.at.y + 17.5, q] };
    });
    this.kit.arcs.add(rows, gain(SEA, 2.6 * hot), ARC.wall, 0.6, () => 0.9);
  }
}

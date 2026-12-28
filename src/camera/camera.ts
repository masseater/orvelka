import { PerspectiveCamera, Vector3 } from "three/webgpu";
import type { Shake } from "#/effects/index.ts";
import { clamp } from "#/math.ts";
import type { MechModel } from "#/mech/index.ts";
import { ease, hullOf, mix } from "#/motion/index.ts";
import {
  ST,
  alive,
  groundAt,
  meleeOf,
  segmentHit,
  stageOf,
  surfaceAt,
  usesSuper,
  type Fighter,
} from "#/sim/index.ts";
import { SYSTEM, charges, type Stage } from "#/tuning/index.ts";
import { openSide } from "./aside.ts";
import type { CameraCue } from "./cue-kit.ts";
import { cuesOf } from "./cues.ts";
import { DUET, Duet, backing } from "./duet.ts";
import { roomier } from "./frame.ts";

const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const RAD = Math.PI / 180;

export const CAMERA = {
  distance: 41,
  pivot: 12,
  fov: 56,
  turn: 0.17,
  tilt: 0.12,
  shake: 1,
  low: 0.3,
  clash: 0.46,
  gap: 0.06,
  sole: 1,
  beside: 0.95,
};

const CORE = 9.5;
const HEAD = 17;
const NARROW = 5;
const STEEP = 1.05;
const TURN = 0.7;
const SKY = 0.6;
const FEET = 0.8;
const CROWN = 0.72;
const WIDE = 0.62;
const SELF = 0.56;
const BESIDE = 0.06;
const EASE = 10;
const BACK = 24;
const SWEEP = 8.5 * RAD;
const LEAN = 0.16;
const HUGGING = { from: 40, full: 22, level: 14, lag: 0.03 };
const FOUND = 12 * RAD;
const PASSED = 100 * RAD;
const ASIDE = 20;
const EDGE = 0.82;
const PULL = { most: 1.7, out: 0.14, back: 0.03 };
const HANG = 14;
const LAND = 1.5;
const LONG = 9.5;
const WAIST = 8.5;
const BITE = { from: 7, full: 22, in: 0.24, dolly: 0.12, fov: 5, stiff: 0.2, damp: 0.66 };
const AFLOAT = { reach: 0.17, low: 0.08, hang: 3.4 };

const DIALS = [
  "dolly",
  "orbit",
  "rise",
  "fov",
  "roll",
  "focus",
  "hang",
  "on",
  "solo",
  "duet",
  "slide",
  "fill",
] as const;
type Dial = (typeof DIALS)[number];
const TURNING: ReadonlySet<Dial> = new Set(["orbit", "focus", "on", "solo", "duet", "slide"]);
const HELD = 0.08;
const poised = (f: Fighter): number =>
  f.meleeKey !== "" && f.state === ST.act && f.hitstop > 0 ? HELD : 1;
type Dials = Record<Dial, number>;
const REST: Dials = {
  dolly: 1,
  orbit: 0,
  rise: 0,
  fov: 0,
  roll: 0,
  focus: 0,
  hang: 0,
  on: 0,
  solo: 0,
  duet: 0,
  slide: 0,
  fill: 0,
};

const least = (lo: number, hi: number, enough: (v: number) => boolean, steps: number): number => {
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if (enough(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
};

export interface Take {
  eye: Vector3;
  look: Vector3;
  fov: number;
  roll: number;
}

interface State {
  yaw: number;
  rise: number;
  reach: number;
  fov: number;
  lift: number;
  hang: number;
  sail: number;
  lay: number;
  near: number;
  lean: number;
  tx: number;
  ty: number;
  tz: number;
  gx: number;
  gz: number;
  slack: number;
  pull: number;
  far: number;
  vx: number;
  vz: number;
  wx: number;
  wz: number;
  flank: number;
  ox: number;
  oy: number;
  oz: number;
  bite: number;
}
type Plain = Exclude<keyof State, "yaw">;
const SETTLED: Omit<State, "yaw" | "rise"> = {
  reach: CAMERA.distance,
  fov: CAMERA.fov,
  lift: 0,
  hang: 0,
  sail: 0,
  lay: 0,
  near: 0,
  lean: 1,
  tx: 0,
  ty: 0,
  tz: 0,
  gx: 0,
  gz: 0,
  slack: 0,
  pull: 1,
  far: 0,
  vx: 0,
  vz: 0,
  wx: 0,
  wz: 0,
  flank: 0,
  ox: 0,
  oy: 0,
  oz: 0,
  bite: 0,
};

const TOPS = new Map<string, number>();
export function crestOf({ id, solid }: MechModel): number {
  const had = TOPS.get(id);
  if (had !== undefined) return had;
  const at = solid.getAttribute("position");
  let top = 0;
  for (let i = 0; i < at.count; i++)
    if (Math.abs(at.getX(i)) < NARROW) top = Math.max(top, at.getY(i));
  TOPS.set(id, top + 0.7);
  return top + 0.7;
}

export const deckOf = (model: MechModel): number =>
  model.craft ? hullOf(model).top + 0.7 : crestOf(model);

const looksAway = (f: Fighter): boolean =>
  f.meleeKey !== "" && f.meleePhase === 1 && f.moveTarget !== f.target;

export function cueOf(f: Fighter): CameraCue | null {
  if (looksAway(f)) return null;
  const d = meleeOf(f);
  const a = d ?? f.action;
  const part = d ? (f.meleePhase === 0 ? d.stages.length : f.meleeStage) : 0;
  return (
    (a &&
      cuesOf(a)[part]?.findLast(
        (c) =>
          f.moveFrame >= c.from &&
          f.moveFrame < c.to &&
          (!c.hit || f.hitsLanded > 0) &&
          (!c.row || f.timesInRow === c.row),
      )) ??
    null
  );
}

const plainCue = (f: Fighter): CameraCue | null => {
  const cue = cueOf(f);
  return cue && usesSuper(f) && !cue.hit && !cue.duet ? null : cue;
};

const widening = (f: Fighter): number => {
  if (f.meleeKey) return f.meleePhase === 0 ? 3.5 : 0;
  if (f.state === ST.step || f.state === ST.knock) return 0;
  const v = Math.hypot(f.vx, f.vz);
  return 3.5 * clamp((v - 1.4) / 0.45, 0, 1) + 4 * clamp((v - 2.05) / 0.7, 0, 1);
};

const between = (f: Fighter): boolean => {
  const s = stageOf(f);
  return (
    s !== undefined &&
    f.hitsLanded === 0 &&
    (f.meleeStage > 0 || !charges(meleeOf(f)!)) &&
    f.moveFrame <= s.start + s.active
  );
};

function clear(f: Fighter, t: Fighter, yaw: number, far: number): number {
  const [x, z] = [-Math.sin(yaw), -Math.cos(yaw)];
  const [dx, dz] = [t.x - f.x, t.z - f.z];
  const on = dx * x + dz * z;
  return on < 0 || on > far + 14 ? 1 : clamp(Math.abs(dx * z - dz * x) / 14, 0, 1);
}

const swing = ({ near, lean }: Pick<State, "near" | "lean">, d: Dials): number =>
  near * lean * TURN * (1 - d.on) + d.orbit * RAD;

export class Follow {
  readonly camera = new PerspectiveCamera(CAMERA.fov, 1, 0.6, 5200);
  private cur: State = { yaw: 0, rise: CAMERA.low, ...SETTLED };
  private prev: State = { ...this.cur };
  private dial: Dials = { ...REST };
  private past: Dials = { ...REST };
  private rate: Dials = { ...REST, dolly: 0 };
  private readonly duet = new Duet();
  private off = 0;
  private view = 0;
  private cue: CameraCue | null = null;
  private span = BACK;
  private room = 0;
  private side = 1;
  private was: { x: number; y: number; z: number } | null = null;
  private adrift = 0;
  private watched = -1;
  private seeking = false;
  private trauma = 0;
  private clock = 0;
  private stop = 0;
  private loose = 0;
  private push = new Vector3();
  private ready = false;
  private fresh = true;
  private aim = 0;
  private aspect = 16 / 9;
  private v = new Vector3();
  private look = new Vector3();
  private seat = new Vector3();
  private shake = 1;
  private far = 1;
  superCam = true;
  crest = 19;
  deck = 19;
  lay = 0;

  tick(
    stage: Stage,
    f: Fighter,
    t: Fighter | undefined,
    shakes: Shake[],
    forced?: CameraCue | null,
    holder?: Fighter,
    ear: { x: number; y: number; z: number } = f,
  ): void {
    const turn = swing(this.cur, this.dial) - swing(this.prev, this.past);
    this.prev = { ...this.cur };
    this.past = { ...this.dial };
    const c = this.cur;
    this.trail(f, f.grip?.how === "swing" ? holder : undefined);
    const spinning = f.meleePhase === 1 && stageOf(f)?.path?.spin;
    c.sail += (ease(f.fold / SYSTEM.morph.foldFrames) - c.sail) * 0.14;
    c.lay += (clamp(this.lay, 0, 1) - c.lay) * 0.16;
    const low = CAMERA.low - AFLOAT.low * c.sail;
    let yaw = f.yaw;
    let near = 0;
    let far = 0;
    let hugging = 0;
    let foe = [Math.sin(c.yaw) * 60, 0, Math.cos(c.yaw) * 60];
    let rise = low;
    if (t) {
      const d = Math.hypot(t.x - f.x - c.ox, t.z - f.z - c.oz);
      const [dx, dz] = spinning
        ? [Math.sin(c.yaw) * d, Math.cos(c.yaw) * d]
        : [t.x - f.x - c.ox, t.z - f.z - c.oz];
      if (d > 3) yaw = Math.atan2(dx, dz);
      else yaw = c.yaw;
      const over = t.y - f.y - c.oy;
      near = clamp((46 - d) / 26, 0, 1) * (Math.abs(over) < 30 ? 1 : 0);
      far = clamp((d - 70) / 90, 0, 1);
      if (Math.abs(over) < HUGGING.level)
        hugging = CAMERA.beside * clamp((HUGGING.from - d) / (HUGGING.from - HUGGING.full), 0, 1);
      foe = [dx, over, dz];
      if (t.slot !== this.watched || !alive(t)) this.seeking = true;
      this.watched = t.slot;
      rise = this.over(d, over + c.hang, c.reach, low, STEEP + (CAMERA.clash - STEEP) * near);
      const o = Math.abs(swing(c, this.dial));
      const beside = Math.atan2(d * Math.sin(o), c.reach + d * Math.cos(o));
      rise = mix(
        rise,
        Math.min(rise, low),
        Math.max(clamp(beside / BESIDE - 1, 0, 1), clamp(this.dial.hang, 0, 1)),
      );
    }
    if (!this.ready) {
      c.yaw = yaw;
      c.rise = rise;
      this.ready = true;
      this.prev = { ...c };
    }
    if (!this.seeking && Math.abs(wrap(yaw - c.yaw)) > PASSED && Math.abs(this.dial.orbit) > ASIDE)
      this.swap();
    const gap = wrap(yaw - c.yaw);
    c.yaw +=
      poised(f) *
      clamp(
        gap * clamp(CAMERA.turn * (1 - near * 0.6) + Math.abs(gap) * 0.03, 0, 0.3),
        Math.min(0, -SWEEP - turn),
        Math.max(0, SWEEP - turn),
      );
    this.seeking &&= Math.abs(gap) > FOUND;
    if (this.seeking)
      foe = [
        Math.sin(c.yaw) * Math.hypot(foe[0]!, foe[2]!),
        foe[1]!,
        Math.cos(c.yaw) * Math.hypot(foe[0]!, foe[2]!),
      ];
    c.rise += (rise - c.rise) * mix(CAMERA.tilt, 0.2, this.dial.on);
    [c.gx, c.gz] = [foe[0]!, foe[2]!];
    const strike = f.meleeKey !== "" && f.meleePhase === 1 ? 1 : 0;
    const fov = CAMERA.fov - c.far * 10 + widening(f) - strike * 2;
    c.fov += (fov - c.fov) * (fov > c.fov ? 0.2 : 0.07);
    c.lift += (clamp(-f.vy * 0.5, -0.9, 0.9) - c.lift) * (f.grounded ? 0.1 : 0.3);
    const brawl = Math.max(hugging, near * (f.meleeKey !== "" || (t && t.meleeKey) ? 1 : 0));
    const swift = this.seeking ? 0 : clamp(this.dial.hang, 0, 1);
    for (const [k, v, rate] of [
      ["tx", foe[0]!, 0.2],
      ["ty", foe[1]!, mix(0.2, strike ? 0.7 : 0.42, near)],
      ["tz", foe[2]!, 0.2],
    ] as const)
      c[k] += (v - c[k]) * mix(rate, 1, swift);
    c.near += (brawl - c.near) * (brawl > c.near ? 0.15 : 0.045) * poised(f);
    const held = c.lean < 0 ? -1 : 1;
    const side = f.meleeKey
      ? openSide(f, held)
      : c.near < HUGGING.lag && Math.abs(gap) > HUGGING.lag
        ? -Math.sign(gap)
        : held;
    c.lean += clamp(side - c.lean, -LEAN, LEAN) * poised(f);
    c.far += (far - c.far) * 0.05;
    const ebb = Math.hypot(f.vx, f.vz) < Math.hypot(c.vx, c.vz) ? 0.2 : 1;
    c.vx += (f.vx - c.vx) * ebb;
    c.vz += (f.vz - c.vz) * ebb;
    c.wx += (f.vx - c.wx) * 0.09;
    c.wz += (f.vz - c.wz) * 0.09;
    this.steer(stage, f, t, forced === undefined ? (this.superCam ? cueOf : plainCue)(f) : forced);
    this.pair(stage, f, t);
    const room =
      this.dial.hang > 0.01
        ? clamp(f.y - groundAt(stage, f.x, f.z, f.y), 0, HANG * this.dial.hang)
        : 0;
    this.room += clamp(room - this.room, -Math.abs(f.vy) - LAND, Math.max(0, f.vy));
    c.hang = AFLOAT.hang * c.sail + this.room;
    const reach =
      CAMERA.distance *
      this.far *
      (1 + AFLOAT.reach * c.sail) *
      clamp(
        this.open(stage, f, c.yaw + swing(c, this.dial), c.rise + this.dial.rise * RAD),
        0.7,
        1,
      );
    c.reach += (reach - c.reach) * (reach < c.reach ? 0.45 : 0.06);
    this.sink(f);
    this.follow(f);
    this.rattle(shakes, ear, f.slot);
  }

  private sink(f: Fighter): void {
    const c = this.cur;
    const landed = f.state === ST.act && f.hitstop > 0;
    this.stop = landed ? Math.max(this.stop, f.hitstop) : 0;
    const hold = clamp((this.stop - BITE.from) / (BITE.full - BITE.from), 0, 1);
    if (landed && hold > 0) {
      this.loose = 0;
      c.bite += (hold - c.bite) * BITE.in;
      return;
    }
    this.loose = (this.loose - c.bite * BITE.stiff) * BITE.damp;
    c.bite += this.loose;
  }

  private follow(f: Fighter): void {
    const c = this.cur;
    const {
      d,
      half,
      behind,
      reach,
      heading,
      real: [gx, gz],
      place,
    } = this.sight(1, f, this.aspect);
    this.aim = this.fresh ? heading : this.aim + clamp(wrap(heading - this.aim), -SWEEP, SWEEP);
    c.slack = wrap(this.aim - heading);
    const holds = (pull: number): boolean => {
      const { x, z } = place(behind + c.slack, reach * pull);
      return (
        Math.abs(wrap(Math.atan2(gx - x, gz - z) - this.aim)) < Math.atan(EDGE * half * this.aspect)
      );
    };
    const pull = d.solo > 0.01 || d.duet > 0.01 || holds(1) ? 1 : least(1, PULL.most, holds, 7);
    c.pull = this.fresh ? pull : c.pull + clamp(pull - c.pull, -PULL.back, PULL.out);
    if (this.fresh) Object.assign(this.prev, { slack: c.slack, pull });
    this.fresh = false;
  }

  private trail(f: Fighter, holder: Fighter | undefined): void {
    const c = this.cur;
    this.adrift = holder ? 1 : this.adrift < 0.02 ? 0 : this.adrift * 0.88;
    const to = holder ?? f;
    const from = this.was ?? f;
    const [x, y, z] = (["x", "y", "z"] as const).map((k) =>
      mix(to[k], from[k], 0.88 * this.adrift),
    ) as [number, number, number];
    this.was = { x, y, z };
    Object.assign(c, { ox: x - f.x, oy: y - f.y, oz: z - f.z });
  }

  rattle(shakes: Shake[], at: { x: number; y: number; z: number }, slot: number): void {
    for (const s of shakes) {
      const d = Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
      const own = s.slot === slot ? 1 : 0.42;
      const k = s.power * own * clamp(1.15 - d / 170, 0, 1);
      this.trauma = Math.min(1.5, this.trauma + k * 0.42);
      if (d > 1)
        this.push.add(this.v.set((at.x - s.x) / d, 0.2, (at.z - s.z) / d).multiplyScalar(k * 0.5));
    }
    this.trauma *= 0.87;
    this.push.multiplyScalar(0.76);
    this.clock++;
  }

  adopt({ shake, reach, superCam }: { shake: number; reach: number; superCam: boolean }): void {
    this.shake = shake;
    this.far = reach;
    this.superCam = superCam;
  }

  reset(): void {
    this.ready = false;
    this.fresh = true;
    this.trauma = 0;
    this.loose = 0;
    this.room = 0;
    this.push.set(0, 0, 0);
    Object.assign(this.cur, SETTLED);
    this.was = null;
    this.duet.drop();
    this.cut(null);
  }

  cut(cue: CameraCue | null, side = 1): void {
    this.cue = cue;
    this.side = side;
    this.dial = { ...this.goal(cue) };
    this.past = { ...this.dial };
    this.fresh = true;
    for (const k of DIALS) this.rate[k] = 0;
  }

  private goal(cue: CameraCue | null): Dials {
    if (!cue) return REST;
    const orbit = (cue.orbit ?? 0) * this.side;
    return {
      dolly: cue.dolly ?? 1,
      orbit,
      rise: cue.rise ?? 0,
      fov: cue.fov ?? 0,
      roll: (cue.roll ?? 0) * this.side,
      focus: cue.focus ?? 0,
      hang: cue.hang ?? 0,
      on: cue.orbit || cue.focus || cue.duet || cue.behind ? 1 : 0,
      solo: clamp((Math.abs(orbit) - 85) / 25, 0, 1),
      duet: cue.duet ?? 0,
      slide: (cue.slide ?? 0) * this.side,
      fill: cue.fill ?? 0,
    };
  }

  private steer(stage: Stage, f: Fighter, t: Fighter | undefined, next: CameraCue | null): void {
    if (next?.duet && t && Math.hypot(t.x - f.x, t.z - f.z) > DUET.apart) next = null;
    if (!next && this.cue && between(f) && !looksAway(f)) next = this.cue;
    if (next !== this.cue) {
      if (next) {
        if (
          next.flank ||
          Math.abs(this.dial.orbit) < 4 ||
          next.ease === 0 ||
          openSide(f, this.side) !== this.side
        )
          this.side = this.free(stage, f, t, next);
        if (next.ease === 0) return this.cut(next, this.side);
        this.span = next.ease ?? EASE;
      } else this.span = this.cue?.back ?? BACK;
      this.cue = next;
    }
    const to = this.goal(this.cue);
    const w = 5.4 / Math.max(2, this.span);
    for (const k of DIALS) {
      const step = TURNING.has(k) ? poised(f) : 1;
      const e = Math.exp(-w * step);
      const x = this.dial[k] - to[k];
      const v = this.rate[k] + w * x;
      this.dial[k] = to[k] + (x + v * step) * e;
      this.rate[k] = (this.rate[k] - w * v * step) * e;
    }
  }

  private swap(): void {
    const way = Math.sign(this.dial.orbit);
    for (const s of [this.cur, this.prev]) s.yaw += way * Math.PI;
    for (const d of [this.dial, this.past]) d.orbit -= way * 180;
    this.side = -this.side;
  }

  private pair(stage: Stage, f: Fighter, t: Fighter | undefined): void {
    const { duet } = this;
    const c = this.cur;
    const plain = c.yaw + swing(c, this.dial);
    const k = this.dial.duet;
    if (!this.cue?.duet && k < 0.002 && Math.abs(c.flank) < 0.002) {
      duet.drop();
      c.flank = 0;
      this.view = plain;
      return;
    }
    if (duet.live) duet.tick(f, t, poised(f));
    else if (t) {
      const first = openSide(f, c.lean < 0 ? -1 : 1);
      const at = (s: number): number => Duet.open(stage, f, t, c.yaw + s * DUET.side);
      const side = at(first) < 0.8 && at(-first) > at(first) + 0.15 ? -first : first;
      duet.start(c.yaw + side * DUET.side, f, t);
      this.off = wrap(duet.yaw - plain);
    }
    const gap = duet.yaw - plain;
    this.off = k > 0.98 ? wrap(gap) : this.off + wrap(gap - this.off);
    this.view += clamp(wrap(plain + this.off * k - this.view), -SWEEP, SWEEP);
    c.flank += wrap(this.view - plain - c.flank);
  }

  private free(stage: Stage, f: Fighter, t: Fighter | undefined, cue: CameraCue): number {
    if (cue.side) return cue.side;
    const first = cue.beside ?? (cue.flank ? -f.meleeSide : openSide(f, 1));
    if (Math.abs(cue.orbit ?? 0) < 8) return first;
    const rise = this.cur.rise + (cue.rise ?? 0) * RAD;
    const at = (s: number): number => {
      const yaw = this.cur.yaw + s * cue.orbit! * RAD;
      return Math.min(
        this.open(stage, f, yaw, rise),
        t ? clear(f, t, yaw, CAMERA.distance * this.far * (cue.dolly ?? 1)) : 1,
      );
    };
    return at(first) < 0.72 && at(-first) > at(first) + 0.15 ? -first : first;
  }

  private open(stage: Stage, f: Fighter, yaw: number, rise: number): number {
    const D = CAMERA.distance * this.far;
    const flat = Math.cos(rise) * D;
    const y = f.y + 13;
    const hit = segmentHit(
      stage,
      f.x,
      y,
      f.z,
      f.x - Math.sin(yaw) * flat,
      y + Math.sin(rise) * D,
      f.z - Math.cos(yaw) * flat,
    );
    return hit < 0 ? 1 : hit * 0.92;
  }

  private over(d: number, y: number, r: number, low: number, most: number): number {
    const { sail } = this.cur;
    const crest = mix(this.crest, this.deck, sail) + AFLOAT.hang * sail;
    const gap = (e: number): number => {
      const back = r * Math.cos(e);
      const high = CAMERA.pivot + r * Math.sin(e);
      return (
        Math.atan2(y + CAMERA.sole - high, d + back) - Math.atan2(crest - high, back) - CAMERA.gap
      );
    };
    const lo = clamp(low - Math.max(0, Math.atan2(y, Math.max(30, d))) * 0.5, -0.12, low);
    const hi = Math.max(lo, most);
    if (gap(lo) >= 0) return lo;
    if (gap(hi) <= 0) return hi;
    return least(lo, hi, (e) => gap(e) >= 0, 10);
  }

  private sight(alpha: number, at: { x: number; y: number; z: number }, aspect: number) {
    const cam = this.camera;
    const a = this.prev;
    const b = this.cur;
    const m = (k: Plain): number => a[k] + (b[k] - a[k]) * alpha;
    at = this.seat.set(at.x + m("ox"), at.y + m("oy"), at.z + m("oz"));
    const d = {} as Dials;
    for (const k of DIALS) d[k] = mix(this.past[k], this.dial[k], alpha);
    const near = m("near");
    const yaw = a.yaw + wrap(b.yaw - a.yaw) * alpha;
    const rise = clamp(mix(m("rise"), 0.12, d.solo) + d.rise * RAD, -0.32, 1.2);
    const away = Math.hypot(m("tx"), m("ty"), m("tz")) + m("reach") * d.dolly;
    const lens = d.fill > 0 ? (2 * Math.atan(HEAD / (2 * d.fill * away))) / RAD : Infinity;
    const fov = Math.min(m("fov") + d.fov - BITE.fov * m("bite"), lens);
    const half = Math.tan((fov * Math.PI) / 360);
    const lx = clamp((m("wx") - m("vx")) * 1.1, -2.4, 2.4);
    const lz = clamp((m("wz") - m("vz")) * 1.1, -2.4, 2.4);
    const px = at.x + lx - Math.cos(yaw) * d.slide;
    const py = at.y + CAMERA.pivot + m("lift") - m("hang");
    const pz = at.z + lz + Math.sin(yaw) * d.slide;
    const tx = at.x + m("tx");
    const ty = at.y + m("ty");
    const tz = at.z + m("tz");
    const place = (o: number, r: number): Vector3 =>
      cam.position.set(
        px - Math.sin(o) * Math.cos(rise) * r,
        py + Math.sin(rise) * r,
        pz - Math.cos(o) * Math.cos(rise) * r,
      );
    const pitch = (x: number, y: number, z: number): number =>
      Math.atan2(y - cam.position.y, Math.hypot(x - cam.position.x, z - cam.position.z));
    const high = (): number =>
      mix(pitch(tx, ty + HEAD, tz), pitch(at.x, at.y + HEAD, at.z), d.solo);
    const crown = (): number => pitch(at.x, at.y + HEAD, at.z);
    const base = (): number =>
      Math.atan2(
        at.y + 1.2 + 2 * d.on + WAIST * clamp(6 * d.fill, 0, 1) - cam.position.y,
        Math.max(6, Math.hypot(at.x - cam.position.x, at.z - cam.position.z) - LONG * m("lay")),
      );
    const low = (): number => Math.min(base(), mix(pitch(tx, ty + 1, tz), 9, d.solo));
    const [sky, brim, sole] = [SKY, CROWN, FEET].map((k) => Math.atan(k * half)) as [
      number,
      number,
      number,
    ];
    const wide = clamp(1.5 / aspect, 0.92, 1.35);
    const plain = m("reach") * wide * (1 + near * 0.12) * d.dolly * (1 - BITE.dolly * m("bite"));
    const reach = (o: number): number => {
      const need = (r: number): number => {
        place(o, r);
        return Math.max(high() - sky, crown() - brim) - low() - sole;
      };
      if (need(plain) <= 0) return plain;
      return plain * least(1, 2.2 / Math.min(1, d.dolly), (r) => need(plain * r) <= 0, 8);
    };
    const across = half * aspect;
    const rim = mix(Math.atan(WIDE * across), Math.PI, d.solo);
    const own = Math.atan(SELF * across) * d.on;
    const lead = (o: number): number => {
      place(o, reach(o));
      return wrap(Math.atan2(tx - cam.position.x, tz - cam.position.z) - o);
    };
    const full = swing({ near, lean: m("lean") }, d);
    const shown = (o: number): boolean => Math.abs(lead(yaw + o)) <= rim + own;
    const turn =
      d.on < 0.01 || shown(full) ? full : full * (1 - least(0, 1, (q) => shown(full * (1 - q)), 7));
    const aside = lead(yaw + turn);
    const pan = clamp(clamp(aside * d.focus * 0.5, aside - rim, aside + rim), -own, own);
    const behind = yaw + turn;
    return {
      at,
      d,
      fov,
      half,
      rise,
      behind,
      reach: reach(behind),
      heading: behind + pan + m("flank"),
      pan,
      pivot: [px, py, pz] as const,
      foe: [tx, ty, tz] as const,
      real: [at.x + m("gx"), at.z + m("gz")] as const,
      slack: m("slack"),
      pull: m("pull"),
      place,
      pitch,
      high,
      crown,
      low,
      sky,
      brim,
      sole,
    };
  }

  frame(alpha: number, from: Vector3, stage: Stage, aspect: number, take?: Take | null): void {
    const cam = this.camera;
    if (take) {
      cam.position.copy(take.eye);
      this.look.copy(take.look);
      this.heading = Math.atan2(take.look.x - take.eye.x, take.look.z - take.eye.z);
      return this.settle(alpha, take.fov, take.roll, aspect);
    }
    this.aspect = aspect;
    const {
      at,
      d,
      fov,
      half,
      rise,
      behind,
      reach,
      heading,
      pan,
      pivot: [px, py, pz],
      foe: [tx, ty, tz],
      slack,
      pull,
      place,
      pitch,
      high,
      crown,
      low,
      sky,
      brim,
      sole,
    } = this.sight(alpha, from, aspect);
    const k = clamp(d.duet, 0, 1);
    place(behind + slack, reach * pull);
    const floor = surfaceAt(stage, cam.position.x, cam.position.z);
    const lowest = floor > at.y + 9 ? -999 : floor + 3;
    if (cam.position.y < lowest) cam.position.y = lowest;
    const foe = pitch(tx, ty + CORE, tz);
    const gaze = mix(
      clamp(
        foe - Math.atan(0.2 * half),
        Math.max(foe - sky, high() - sky, crown() - brim),
        low() + sole,
      ),
      pitch(at.x, at.y + 10.5, at.z),
      d.solo,
    );
    const o = heading + slack;
    this.heading = o;
    let [tip, lens] = [clamp(gaze, -1.35, 1.35), fov];
    if (this.duet.live) {
      lens = mix(fov, DUET.fov + d.fov, k);
      const wideness = Math.tan((lens * Math.PI) / 360);
      const shot = this.duet.frame(alpha, wideness, aspect);
      const r = mix(
        Math.hypot(cam.position.x - px, cam.position.y - py, cam.position.z - pz),
        shot.r * d.dolly,
        k,
      );
      const e = mix(rise, DUET.rise + d.rise * RAD, k);
      const flat = r * Math.cos(e);
      const aim = o - pan;
      cam.position.set(
        mix(px, shot.x, k) - Math.sin(aim) * flat,
        mix(py, shot.y, k) + Math.sin(e) * r,
        mix(pz, shot.z, k) - Math.cos(aim) * flat,
      );
      tip = mix(tip, -DUET.rise - d.rise * RAD, k);
      const t = this.duet.foe(alpha);
      const back =
        backing(
          [
            [at.x, at.y + 1, at.z],
            [at.x, at.y + HEAD, at.z],
            [t.x, t.y + 1, t.z],
            [t.x, t.y + HEAD, t.z],
          ],
          cam.position,
          o,
          tip,
          wideness,
          aspect,
        ) * clamp(k * 3, 0, 1);
      cam.position.x -= Math.sin(o) * Math.cos(tip) * back;
      cam.position.y -= Math.sin(tip) * back;
      cam.position.z -= Math.cos(o) * Math.cos(tip) * back;
      cam.position.y = Math.max(
        cam.position.y,
        groundAt(stage, cam.position.x, cam.position.z, at.y + 9) + 3,
      );
    }
    this.look.set(
      cam.position.x + Math.sin(o) * 60,
      cam.position.y + Math.tan(tip) * 60,
      cam.position.z + Math.cos(o) * 60,
    );
    this.settle(alpha, roomier(lens, aspect), d.roll, aspect);
  }

  private settle(alpha: number, fov: number, roll: number, aspect: number): void {
    const cam = this.camera;
    const t = this.trauma ** 1.6 * this.shake;
    const n = this.clock + alpha;
    cam.position.addScaledVector(this.push, this.shake);
    this.look.x += Math.sin(n * 1.9) * t * 1.5;
    this.look.y += Math.sin(n * 2.35 + 1) * t * 1.9;
    this.look.z += Math.sin(n * 2.1 + 2) * t * 1.5;
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look);
    cam.rotateZ(roll * RAD + Math.sin(n * 1.55) * t * 0.022);
    cam.fov = fov;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }

  heading = 0;
}

import { Euler, Vector3 } from "three/webgpu";
import { TAU, clamp } from "#/math.ts";
import { meleeOf, spec, type Fighter } from "#/sim/index.ts";
import {
  HEAVY,
  SLIDES,
  SYSTEM,
  actionsOf,
  charges,
  leaveOf,
  trained,
  type ActionDef,
  type MeleeStage,
  type Path,
  type PathKind,
} from "#/tuning/index.ts";
import { REFILL, type Act } from "./action-kit.ts";
import { BRACES, REFILLS, actOf } from "./action-poses.ts";
import type { Footing } from "./feet.ts";
import { TRICKS, haste, soar, tumble } from "./flight.ts";
import { ease, mix, play, type Key } from "./keyframes.ts";
import type { Heft } from "./lead.ts";
import { SIDE, type Side } from "./leg.ts";
import { OTHER, type Arc, type Strike, type Tool } from "./melee-kit.ts";
import { MIGHT, STRIKES, sided } from "./melee-poses.ts";
import {
  CHANNELS,
  KEEL,
  flipped,
  type Channel,
  type Hold,
  type HoldName,
  type Part,
  type Pose,
  type Style,
} from "./pose.ts";
import { add, blend, carve, coast, drift, over, put, type Pressed } from "./posing.ts";
import { GATHER } from "./state-poses.ts";
import { reelAt, type Reel } from "./winch.ts";

export interface Grip {
  h: Vector3;
  d: Vector3;
  e: Vector3;
}
export interface Mark {
  at: Vector3;
  k: number;
}
export interface Meet {
  tool: Tool;
  at: Vector3;
  k: number;
  way?: Vector3;
  R?: Grip;
  L?: Grip;
}
export interface Jab {
  muzzle: string;
  k: number;
}
export interface Hands {
  R: Grip | null;
  L: Grip | null;
  two: number;
  firm: boolean;
  mark?: Mark;
  meet?: Meet;
  jab?: Jab;
}
export interface Lash {
  turn: number;
  far: number;
  way: 1 | -1;
}
export interface Moor {
  sides: readonly Side[];
  k: number;
}
export interface Deed {
  key: string;
  foot: Footing | null;
  stiff: number;
  arms: number;
  aim: Act["aim"];
  aimK: number;
  trunk: number;
  lead: number;
  point: boolean;
  loose: boolean;
  trail: Tool | null;
  pair?: Tool;
  armed: boolean;
  step: number;
  look: number;
  sunk: number;
  orbit?: number;
  flap?: number;
  fan?: number;
  heft?: Heft;
  whirl?: boolean;
  reel?: Reel;
  swung?: Strike;
  wake?: number;
  kick?: number;
  sling?: readonly Side[];
  lash?: Lash;
  moor?: Moor;
  palm?: Pressed;
  climb?: number;
  thrust?: boolean;
  rooted?: boolean;
  span?: number;
}
export interface Setting {
  f: Fighter;
  s: Style;
  id: string;
  t: number;
  scale: number;
  aimY: number;
  aimP: number;
  sole: number;
  jolt: number;
  speed: number;
  ahead: number;
  across: number;
  curl: number;
  flow: Vector3 | null;
  swoop: number;
  mark: Vector3 | null;
  live: Vector3 | null;
  linked: Strike | null;
}

const SCATTER = [
  [0, 0],
  [0.7, 0.5],
  [-0.5, -0.6],
  [0.3, -0.9],
  [-0.7, 0.7],
] as const;
const LEAD: Partial<Record<Channel, number>> = {
  yaw: 1.7,
  pitch: 1.4,
  roll: 1.2,
  px: 1.4,
  pz: 1.7,
  py: 1.3,
  waistX: 1.1,
  waistY: 1.1,
  waistZ: 1.1,
  chestX: 0.5,
  chestY: 0.5,
  chestZ: 0.4,
  headX: 1.4,
  headY: 1.4,
  re: -0.7,
  rw: -1.2,
  rwy: -1.2,
  le: -0.7,
  lw: -1.2,
  lx: -0.6,
  ly: -0.6,
  lz: -0.6,
  sail: -2.4,
  sailUp: -2.4,
  sailBack: -2,
  Lx: 1.6,
  Lz: 1.6,
  Rx: 1.6,
  Rz: 1.6,
  Lp: 1.2,
  Rp: 1.2,
  Lh: 1.4,
  Lb: 1,
  La: 0.4,
  Rh: 1.4,
  Rb: 1,
  Ra: 0.4,
};
const HEEL: Partial<Record<Channel, number>> = { Rh: 0.6, Rb: -0.6, Lh: 0.6, Lb: -0.6 };
const FEET: readonly Channel[] = ["Lx", "Lz", "Rx", "Rz"];
const SOLES: readonly Channel[] = [...FEET, "Lp", "Lk", "Rp", "Rk"];
const TOUCH: Record<Tool, readonly [number, number]> = {
  blade: [0, 0.5],
  pole: [0, 0],
  fistR: [-0.4, -0.6],
  fistL: [0.4, -0.6],
  legR: [0, 0],
  legL: [0, 0],
  head: [0, 0],
  body: [0, -0.5],
  barL: [0, -1.4],
  barR: [0, -1.4],
  cannonL: [0, 3],
  cannonR: [0, 3],
};

const short = (o: Part, k: number, sole: number): Part => {
  const out: Part = { ...o };
  for (const c of FEET) if (out[c] !== undefined) out[c]! *= k;
  if (out.pz !== undefined) out.pz *= k * mix(0.5, 1, sole);
  if (out.py !== undefined) out.py *= mix(0.25, out.py < 0 ? k : 1, sole);
  return out;
};

const stretch = (o: Part, by: number, sole: number): Part => ({
  ...o,
  pz: (o.pz ?? 0) + by * mix(1, 0.8, sole),
  ...(sole ? { Lz: (o.Lz ?? 0) + by * 0.7 * sole, Rz: (o.Rz ?? 0) + by * 0.7 * sole } : {}),
});

const turnX = (v: Vector3, a: number): Vector3 =>
  v.set(v.x, v.y * Math.cos(a) + v.z * Math.sin(a), v.z * Math.cos(a) - v.y * Math.sin(a));

const ray = (a: number, tilt: number): Vector3 =>
  new Vector3(Math.sin(a) * Math.cos(tilt), -Math.sin(a) * Math.sin(tilt), Math.cos(a));

const held = (o: Hold): Grip => ({
  h: new Vector3(...o.h),
  d: new Vector3(...o.d).normalize(),
  e: new Vector3(...o.e).normalize(),
});
const mixGrip = (a: Grip, b: Grip, k: number): Grip => ({
  h: a.h.clone().lerp(b.h, k),
  d: a.d.clone().lerp(b.d, k).normalize(),
  e: a.e.clone().lerp(b.e, k).normalize(),
});
const mirror = (g: Grip): Grip => {
  g.h.x *= -1;
  g.d.x *= -1;
  g.e.x *= -1;
  return g;
};

const SHAFT = [-2.8, 0.3, 2.7] as const;

function lever(arc: Arc, turn: number, pitch: number): Grip {
  const way = Math.sign(arc.edge[1] - arc.edge[0]);
  const [flat, high] = [turn * 0.86 * Math.cos(arc.tilt), Math.sin(arc.tilt)];
  const [x, y, z] = SHAFT;
  const up = -Math.sin(turn) * high;
  const h = new Vector3(
    x * Math.cos(flat) + z * Math.sin(flat),
    y + (up > 0 ? 3.2 : 2) * up,
    z * Math.cos(flat) - x * Math.sin(flat) - 1.5 * (1 - Math.cos(turn)) * high,
  );
  const d = ray(turn, arc.tilt);
  const e = new Vector3(
    Math.cos(turn) * Math.cos(arc.tilt) * way,
    -Math.cos(turn) * Math.sin(arc.tilt) * way,
    -Math.sin(turn) * way,
  );
  for (const v of [h, d, e]) turnX(v, pitch * 0.6);
  return { h, d, e };
}

function along(
  arc: Arc,
  reach: number,
  two: boolean,
  hand: number,
  edge: number,
  pitch: number,
): Grip {
  if (arc.staff) return lever(arc, edge, pitch);
  const way = Math.sign(arc.edge[1] - arc.edge[0]);
  const r = ray(hand, arc.tilt).multiplyScalar(arc.reach ?? reach);
  const d = ray(edge, arc.tilt);
  const e = new Vector3(
    Math.cos(edge) * Math.cos(arc.tilt) * way,
    -Math.cos(edge) * Math.sin(arc.tilt) * way,
    -Math.sin(edge) * way,
  );
  const h = new Vector3(two ? -1.1 : -2.4, 1.3 + (arc.lift ?? 0), 0.7).add(r);
  if (two) {
    h.x = Math.max(h.x, -4.6);
    h.z = Math.max(h.z, -1.6);
  }
  for (const v of [h, d, e]) turnX(v, pitch * 0.6);
  return { h, d, e };
}

const settled = (hit: Part): Part => {
  const rest = over(hit, 0.82);
  for (const c of ["pitch", "waistX", "chestX"] as const)
    rest[c] = Math.max(rest[c] ?? 0, (rest[c] ?? 0) * 0.55);
  return rest;
};

const nearness = (m: Vector3, S: Strike): number => {
  const [close, far] = S.arc || S.arcL || S.lance ? [6.5, 18] : [3, 16];
  return (
    (1 - ease((Math.hypot(m.x, m.z) - far) / 4)) *
    ease((m.z - close) / 3) *
    (1 - ease((Math.abs(m.y - 9) - 7) / 5))
  );
};

const kicks = ({ tool }: Strike): boolean => tool === "legR" || tool === "legL";

const thrown = ({ tool, hit }: Strike): Vector3 => {
  const m = tool === "legL" ? "L" : "R";
  const to = (c: Channel): number => hit[c] ?? 0;
  return new Vector3(0, -1, 0)
    .applyEuler(new Euler(-to(`${m}h`), to(`${m}t`) * SIDE[m], to(`${m}s`) * SIDE[m], "ZXY"))
    .applyEuler(new Euler(to("pitch"), to("yaw"), to("roll"), "YXZ"));
};

const unease = (q: number): number => 0.5 - Math.sin(Math.asin(clamp(1 - 2 * q, -1, 1)) / 3);

function gyre(t: number, T: Beat, side: number): number {
  const every = T.every ?? 6;
  const rate = Math.PI / every;
  const a = T.start - 6;
  const last = T.start + T.active - every * 0.5;
  const curve = (u: number, x0: number, x1: number, v0: number, v1: number): number => {
    const [q, c] = [u * u, u * u * u];
    return (2 * c - 3 * q + 1) * x0 + (c - 2 * q + u) * v0 + (3 * q - 2 * c) * x1 + (c - q) * v1;
  };
  if (t < a) return 0;
  if (t < T.start) return curve((t - a) / 6, 0, side, 0, rate * 6);
  if (t < last) return side + rate * (t - T.start);
  const from = side + rate * (last - T.start);
  const to = Math.ceil((from + rate * 3) / TAU) * TAU;
  const span = Math.max(6, ((to - from) / rate) * 1.7);
  return curve(clamp((t - last) / span, 0, 1), from, to, rate * span, 0);
}

interface Beat {
  start: number;
  active: number;
  total: number;
  every?: number;
  hits?: number;
  stay?: number;
  leave?: number;
  backfire?: number;
  path?: Path;
  grip?: MeleeStage["grip"];
}
interface Turn {
  S: Strike;
  T: MeleeStage;
}

const UPPER: ReadonlySet<Channel> = new Set<Channel>([
  "yaw",
  "waistY",
  "waistZ",
  "chestY",
  "chestZ",
  "headX",
  "headY",
  "headZ",
  "rx",
  "ry",
  "rz",
  "re",
  "rt",
  "rw",
  "rwy",
  "lx",
  "ly",
  "lz",
  "le",
  "lt",
  "lw",
  "lwy",
]);
const KEEP: Record<PathKind, number> = {
  through: 0.74,
  carry: 0.74,
  over: 0.6,
  around: 0.56,
  rise: 0.5,
  drop: 0.4,
  cling: 0.4,
  back: 0.3,
  stay: 0,
};
const POISED = 0.16;
const SPRUNG = 1.5;
const FLUNG = 6;
const PAIR = ["L", "R"] as const;
const WHIRLED = 10;
const JABBED = 4;
const BLAST = 3;
const ROLL = 3.5;

function fly(p: Pose, o: Setting, low: number, up: number): void {
  const flow = o.flow!;
  const k = haste(flow);
  const q: Pose = { ...p };
  soar(q, flow, o.sole, o.scale, o.s);
  for (const c of CHANNELS) p[c] = mix(p[c], q[c], k * (UPPER.has(c) ? up : low));
  p.heat = Math.max(p.heat, k);
}

const reared = ({ wind }: Strike): number =>
  clamp((-(wind.waistX ?? 0) - (wind.chestX ?? 0) - 0.3) / 0.4, 0, 1);

function borne(
  S: Strike,
  t: number,
  T: Beat,
  s0: number,
  s1: number,
): readonly [low: number, up: number] {
  const drawn = T.backfire ? 1 : reared(S);
  const into = 1 - mix(ease((t - s0) / (T.start - s0)), ease((t - s0 * 0.3) / (s0 * 0.5)), drawn);
  const off = kicks(S) ? 0 : ease((t - s1 - 1) / 3.5);
  const rest = S.poise ? POISED : 1;
  const kept = T.path && !T.backfire ? KEEP[T.path.way] : 0;
  return [
    Math.max(0.85 * into, off * rest, kept * mix(rest, 1, 1 - off)),
    off * (S.after ? 0.25 : 0.8),
  ];
}

function whirl(p: Pose, t: number, now: Turn, next: Turn | undefined, side: 1 | -1): boolean {
  const { S, T } = now;
  const name = S.trick ?? TRICKS[T.path!.way];
  if (!name || name === "none") return false;
  const from = T.start + 1;
  const to = T.start + leaveOf(T) + (next ? next.T.start - ROLL : 8);
  tumble(
    p,
    name,
    (t - from) / (to - from),
    name === "spin" && next?.S.hit.yaw ? (Math.sign(next.S.hit.yaw) as 1 | -1) : side,
  );
  return t > from && t < to;
}

const parted = (T: Beat): number =>
  Math.max(T.leave ?? T.active, (T.path?.keys.at(-1)?.[0] ?? 0) - 1);

interface Bout {
  S: Strike;
  T: Beat;
  t: number;
  before: Strike | null;
}

function bout(S: Strike, T: MeleeStage, t: number, before: Strike | null): Bout {
  const { next, pointblank: laid = 0 } = S;
  const { every = 0 } = T;
  if (!next) return { S, T: { ...T, start: T.start - laid }, t, before };
  const turn = T.start + every / 2;
  if (t < turn) return { S, T: { ...T, active: JABBED }, t, before };
  return {
    S: next,
    T: { ...T, start: every / 2, active: JABBED, total: T.total - turn, leave: leaveOf(T) - every },
    t: t - turn,
    before: S,
  };
}

function lash(p: Pose, t: number, T: Beat, way: 1 | -1): Lash {
  const every = T.every ?? 6;
  const turn = (t - T.start) / every;
  const far =
    ease((t - T.start + WHIRLED) / (WHIRLED - 1)) *
    (1 - ease((t - T.start - every * ((T.hits ?? 1) - 1) - 1) / 9));
  const [s, c] = [Math.sin(TAU * turn), Math.cos(TAU * turn)];
  add(
    p,
    {
      px: 0.5 * s * way,
      waistZ: -0.1 * s * way,
      chestZ: -0.14 * s * way,
      chestX: -0.14 * c,
      ...(way > 0 ? { rx: 0.24 * c, rz: 0.24 * s } : { lx: 0.24 * c, lz: 0.24 * s }),
    },
    far,
  );
  return { turn, far, way };
}

function strike(
  p: Pose,
  hands: Hands,
  S: Strike,
  t: number,
  T: Beat,
  o: Setting,
  out: Deed,
  from: Part = {},
  gripped = false,
  chained = false,
): void {
  const g = o.f.grounded === 1;
  const long = T.active > 8;
  const pierce = !S.arc && !S.arcL && !S.sweep;
  const laid = S.pointblank ?? 0;
  const round = !!S.turns && !S.sling && !laid && (long || (S.tool === "fistR" && T.start >= 9));
  const s0 = Math.max(1.6, T.start - (S.swing ?? T.backfire ?? (pierce ? 6 : 5)));
  const every = T.every ?? 4;
  const strides = S.drill === "stride" ? (T.hits ?? 1) : 1;
  const s1 = S.slow
    ? T.start + T.active * 0.9
    : long && !S.drill
      ? T.start + T.active
      : T.start + every * (strides - 1) + (pierce ? 1.2 : 4.4);
  const tw = Math.max(1, s0 * 0.62);
  const kick = kicks(S);
  const press = (S.press ?? 0) + laid;
  const prey =
    press && o.live && o.mark ? o.live.clone().setY(Math.min(o.live.y, o.mark.y)) : o.mark;
  const close = o.mark ? nearness(o.mark, S) : 0;
  const more = close * clamp((o.mark?.z ?? 0) - (S.arc ? 14 : 11.5), -1, 3.6);
  const { sole } = o;
  const tall = S.leap ? 1 : sole;
  const wind = stretch(short(S.wind, o.scale, tall), more * 0.4, sole);
  const full = stretch(short(S.hit, o.scale, tall), more, sole);
  const steps = Array.from({ length: strides }, (_, i) => (i % 2 ? flipped(full) : full));
  const hit = steps.at(-1)!;
  const after = S.after ? stretch(short(S.after, o.scale, sole), more, sole) : settled(hit);
  const kept = T.grip ? T.start + (T.leave ?? 0) : 0;
  const hold = T.stay ?? Math.max(s1 + 3, kept, Math.min(s1 + (S.poise ? 24 : 11), T.total - 12));
  const keys: Key[] = [
    [0, o.flow ? (S.rise ?? wind) : from],
    ...(S.rise
      ? [[Math.min(4.5, s0 * 0.4), S.rise] as const, [s0 * 0.62, over(S.rise, 1.04)] as const]
      : [[tw, wind] as const]),
    [s0, over(wind, 1.08)],
    ...(S.taut ? [[T.start - S.taut, hit] as const] : []),
    ...steps.slice(0, -1).flatMap((o, i): Key[] => [
      [T.start + every * i + 1.2, o],
      [T.start + every * (i + 0.6), { ...o, py: (o.py ?? 0) + SPRUNG }],
    ]),
    [s1, hit],
    [s1 + 2.6, over(hit, 1.06)],
    ...(hold > s1 + 9 ? [[s1 + 7.6, after] as const] : []),
    [hold, after],
    [Math.max(hold + 6, T.total - 1), {}],
  ];
  const lead = (c: Channel): number => (kick && HEEL[c] !== undefined ? HEEL[c]! : (LEAD[c] ?? 0));
  play(p, keys, t, lead);
  if (o.flow) fly(p, o, ...borne(S, t, T, s0, s1));
  const arched = (S.hit.waistX ?? 0) + (S.hit.chestX ?? 0) < 0;
  const aim =
    clamp(o.aimP, -0.7, 0.7) * ease(t / 6) * (1 - ease((t - s1 - 6) / 10)) * (arched ? 0.35 : 1);
  p.pitch -= aim * 0.3;
  p.chestX -= aim * 0.18;
  if (kick) p[S.tool === "legL" ? "Lh" : "Rh"] += aim * 0.6;

  let whirl = false;
  if (S.turns && (long || T.start >= 9)) {
    const [a, b] = round
      ? [T.start - 5, T.start + T.active + 3]
      : T.stay
        ? [1, s0 * SPUN]
        : [Math.min(1, s0 * 0.2), T.start - 0.5];
    const u = clamp((t - a) / (b - a), 0, 1);
    whirl = u > 0 && t < b + 3;
    p.spin += round
      ? gyre(t, T, S.arc ? Math.PI / 2 : long ? 2.15 : 0.95)
      : TAU * S.turns * ease(u);
    if (long) p.cart += 0.12 * Math.sin(u * Math.PI) * Math.sin(p.spin);
    if (round && !S.arc) out.orbit = close * ease((t - a) / 4) * (1 - ease((t - b) / 8));
  }
  if (S.about && !o.flow)
    p.spin += Math.PI * (ease((t - 1) / 12) + ease((t - s1 - 9) / Math.max(6, T.total - s1 - 11)));
  if (S.twirl) p.twirl += TAU * S.twirl * ease((t - 1) / Math.max(1, s0 - 1.5));
  if (S.flip && !T.stay) {
    const [a, b] =
      S.flip > 0 ? [0.5, T.start] : [kick ? T.start - 2 : s0 + 1, Math.min(T.total - 6, s1 + 17)];
    const u = clamp((t - a) / (b - a), 0, 1);
    p.tumble -= TAU * S.flip * ease(u);
    if (g) p.py += 3.2 * Math.sin(u * Math.PI);
  }
  if (S.drill === "bore" && t > T.start - 1 && t < T.start + T.active + 1) {
    const beat = ((t - T.start) % every) / every;
    const thrust = 0.9 * Math.exp(-beat * 3.4) - 0.2;
    const [, rise, ahead] = S.lance?.dir ?? [0, 0, 1];
    const n = Math.hypot(rise, ahead);
    p.pz += (thrust * ahead) / n;
    p.py += (thrust * Math.max(0, rise)) / n;
    if (!S.slow) {
      p.chestX += 0.05 * Math.sin(t * 2.6);
      p.roll += 0.03 * Math.sin(t * 3.1);
    }
  }

  const reach = o.s.wield?.reach ?? 6;
  const swingAt = (arc: Arc, at: number): Grip => {
    const drift = ease(at / Math.max(1, s0));
    const past = clamp((at - s1) / 7, 0, 1);
    const [h0, h1] = arc.hand;
    const [e0, e1] = arc.edge;
    const beat = (T.start - s0) / (s1 - s0);
    const bow = long
      ? 1
      : Math.log(unease(clamp(((arc.cross ?? 0) - e0) / (e1 - e0), 0.25, 0.9))) / Math.log(beat);
    const u = clamp((at - s0) / (s1 - s0), 0, 1) ** bow;
    const hand =
      h0 * (0.92 + 0.08 * drift) +
      (h1 - h0) * ease(u * 1.06) +
      (h1 - h0) * 0.05 * Math.sin(past * Math.PI * 0.5);
    const edge =
      e0 * (0.88 + 0.12 * drift) +
      (e1 - e0) * ease(u) +
      (e1 - e0) * 0.07 * Math.sin(past * Math.PI * 0.5);
    return along(arc, reach, !!S.two, hand, edge, o.aimP * ease(t / 6));
  };
  const home = held({ ...KEEL.guard, ...o.s.wield?.keel?.guard });
  const rest = S.poise ? 16 : 6;
  const calm = ease((t - Math.max(s1 + rest, kept)) / Math.max(6, T.total - s1 - rest - 2));
  const low = S.trail && t < s0 ? carryHold(o.s, S.trail) : null;
  const raised = (now: Grip): Grip =>
    low ? mixGrip(low, now, ease((t - s0 * 0.48) / (s0 * 0.44))) : now;
  if (S.arc) hands.R = mixGrip(raised(swingAt(S.arc, t)), home, calm);
  if (S.arcL) hands.L = mirror(mixGrip(swingAt(S.arcL, t), home, calm));
  if (S.lance) {
    out.thrust = t >= T.start - 0.6 && t < s1 + 1;
    const u = ease((t - s0) / ((S.slow ? s1 : T.start + 0.8) - s0));
    const back = ease((t - Math.max(T.start + T.active + 2, s1 + (S.poise ? 16 : 3), kept)) / 9);
    const dir = S.lance.dir ?? [0.05, 0, 1];
    const from = S.lance.from ?? [dir[0] + 0.1, dir[1], dir[2]];
    const w: Grip = {
      h: new Vector3(...S.lance.wind),
      d: new Vector3(...from).normalize(),
      e: new Vector3(0, -1, 0),
    };
    const x: Grip = {
      h: new Vector3(...S.lance.hit),
      d: new Vector3(...dir).normalize(),
      e: new Vector3(0, -1, 0),
    };
    const now = mixGrip(w, x, u);
    if (S.drill === "bore" && !S.slow && t > T.start)
      now.h.addScaledVector(now.d, 0.5 * Math.sin(t * 2.2));
    if (S.drill === "stab" && t > T.start && t < T.start + T.active + 1) {
      const every = T.every ?? 3;
      const n = (t - T.start) / every;
      const pull = Math.sin((n % 1) * Math.PI);
      const [x, y] = SCATTER[Math.floor(n + T.start) % SCATTER.length]!;
      now.h.add(new Vector3(x, y, -3.1 * pull));
      now.d.add(new Vector3(x * 0.07, y * 0.08, 0)).normalize();
      p.chestY -= 0.2 * pull;
    }
    if (!S.slow) for (const v of [now.h, now.d, now.e]) turnX(v, o.aimP * 0.8 * ease(t / 6));
    hands.R = mixGrip(raised(now), home, back);
    if (o.mark) {
      const far = Math.max(8, o.mark.z);
      const flat = x.d.z > 0.9;
      hands.mark = {
        at: new Vector3(x.d.x * far, flat ? o.mark.y + x.d.y * far : Number.NaN, far),
        k: (S.slow ? 1 : u) * (1 - back),
      };
    }
  }
  if (prey && close > 0 && !S.lance && !S.apart && !round) {
    const [x, y] = S.at ?? TOUCH[S.tool];
    hands.meet = {
      tool: S.tool,
      at: prey.clone().add(new Vector3(x, y, 0)),
      k: close * ease((t - s0) / (T.start - s0)) * (1 - ease((t - T.start - 1.4 - press) / 4.6)),
      ...(T.backfire ? { way: thrown(S) } : {}),
      ...(S.arc ? { R: swingAt(S.arc, T.start) } : {}),
      ...(S.arcL ? { L: mirror(swingAt(S.arcL, T.start)) } : {}),
    };
  }
  hands.two = S.two
    ? (gripped ? 1 : low ? ease((t - s0 * 0.55) / (s0 * 0.34)) : ease(t / 5)) *
      (1 - ease((t - s1 - 8) / 8))
    : 0;
  hands.firm = t > s0 - 1 && t < s1 + 7;
  p.rg = p.rg || 1;
  if (S.two) p.lg = 1.1;

  out.stiff = t < s0 ? 27 : 32;
  out.arms = t < s0 ? 25 : 32;
  out.look = 1;
  const flips = !!S.flip && Math.abs(p.tumble) > 0.05;
  const stand: Footing = t < s1 + 7 || o.speed > 0.55 || whirl ? "ride" : "plant";
  out.foot =
    g && !flips && (chained || t > s0 + 1 || t > T.start - 4) && !(kick && t < s1 + 4)
      ? stand
      : "free";
  if (g && kick && S.tool === "legR" && !flips && !S.leap && t > 3) out.foot = stand;
  out.step = kick && t < s1 + 6 ? (S.tool === "legR" ? 2 : 1) : 0;
  const holds = T.grip && !S.arc && !S.lance;
  out.trail =
    !holds &&
    !S.lash &&
    ((t >= (long ? T.start - 3 : s0) && t <= s1 + 1.5) || (S.reap && t > 2 && t < s0 * SPUN))
      ? S.tool
      : null;
  if (S.wake) out.wake = S.wake;
  if (S.arc && S.arcL) out.pair = S.tool === "blade" ? "pole" : "blade";
  else if (S.heft?.L && S.heft.L !== "fist" && S.heft.R) out.pair = "fistL";
  else if (/^(bar|cannon)/.test(S.tool)) out.pair = OTHER[S.tool];
  const reel = S.reel && reelAt(S.reel, t);
  if (reel) out.reel = reel;
  out.armed = S.tool === "blade" || S.tool === "pole";
  if (S.heft) out.heft = S.heft;
  if (S.sling && t > T.start - FLUNG && t < T.start + 1.5)
    out.sling = S.sling === "both" ? PAIR : [S.tool === "fistL" ? "L" : "R"];
  if (S.lash) out.lash = lash(p, t, T, S.tool === "fistR" ? 1 : -1);
  if (laid) out.kick = BLAST;
  p.sailBack += 0.35;
  p.sailUp += 0.15;
  p.sail = 0.35 + 0.5 * p.sail;
}

const READY = ["waistY", "chestY", "rx", "ry", "rz", "re", "lx", "ly", "lz", "le"] as const;
const SETTLED = 8;
const approach = (s: Style, S: Strike, ran: number, pace: number): Part => {
  const base: Part = {
    ...s.poses.dash,
    pitch: mix(0.4, 0.86, pace),
    headX: mix(-0.3, -0.6, pace),
    chestX: -0.12,
  };
  const k = 0.62 * ease(ran / SETTLED);
  for (const c of READY)
    if (S.wind[c] !== undefined) base[c] = mix(base[c] ?? s.carry[c] ?? 0, S.wind[c]!, k);
  return blend(base, GATHER, 1 - ease((ran - 1.5) / (SETTLED - 1.5)));
};

function curve(p: Pose, o: Setting, k: number): void {
  const v = Math.hypot(o.ahead, o.across);
  const aside = Math.atan2(o.across, Math.max(0.01, o.ahead)) * clamp(v / 0.5, 0, 1);
  carve(p, clamp(aside, -0.8, 0.8) * k, clamp(o.curl * 24, -1, 1) * k);
}

const THROUGH = 7;
const SPUN = 0.88;

const muzzleTime = (a: ActionDef): number =>
  (a.spawns ?? []).reduce((m, s) => Math.max(m, s.at), a.start);

const DRAWN = 1.7;
const SPENT = 1.05;

const RIDDEN = 20;
const SWEPT = 1;
const within = (
  t: number,
  { from, to }: Pick<NonNullable<ActionDef["glide"]>, "from" | "to">,
): number => ease((t - from + 2.5) / 4) * (1 - ease((t - to + 2) / 9));

function slide(p: Pose, t: number, a: ActionDef, o: Setting, g: boolean, left: number): void {
  const v = Math.hypot(o.ahead, o.across);
  const k = ease(t / 6) * left * (1 - (a.glide ? within(t, a.glide) : 0)) * ease((v - 0.25) / 0.8);
  if (k < 0.01) return;
  coast(
    p,
    { x: o.across / v, z: o.ahead / v },
    SLIDES[a.slip ?? SYSTEM.move.stopSlip].coast > RIDDEN,
    k * SWEPT,
    o.scale,
    g,
  );
  p.heat = Math.max(p.heat, 0.5 + 0.5 * k);
}

function travel(
  p: Pose,
  A: Act,
  t: number,
  glide: NonNullable<ActionDef["glide"]>,
  o: Setting,
  g: boolean,
): void {
  const { from, to } = glide;
  const v = Math.hypot(o.ahead, o.across);
  const [along, across] = v > 0.05 ? [o.ahead / v, o.across / v] : [0, 0];
  const k = within(t, glide) * clamp(v / 1.8, 0, 1);
  drift(p, across, along, k * (A.slip ?? 0.8), g);
  const u = ease((t - from) / (to - from + 1));
  if (A.flip) p.tumble -= TAU * A.flip * u;
  if (A.roll) p.cart -= TAU * A.roll * (Math.sign(across) || 1) * u;
  if (A.spin) p.spin += TAU * A.spin * (Math.sign(across) || 1) * u;
  if (A.cant) p.cart -= A.cant * (Math.sign(across) || 1) * k;
  if (A.flip || A.roll) p.py += 1.6 * Math.sin(u * Math.PI);
}

const LEAN = 1.65;
const SET = 6;
const paced = (every: number): number => clamp((every - 3) / 9, 0.12, 1);

function arm(p: Pose, hands: Hands, A: Act, t: number, a: ActionDef, o: Setting, out: Deed): void {
  const { f, s } = o;
  const g = f.grounded === 1;
  const start = Math.max(3, a.start);
  const shots = a.spawns ?? [];
  const last = Math.max(muzzleTime(a), a.glide ? a.glide.to : 0, a.barrier ? a.barrier.to : 0);
  const long = shots.find((x) => x.shot.kind === "laser");
  const free = a.move === "free" && !f.turnedAround;
  const again = f.timesInRow > 1;
  const tail = !long
    ? last + 8
    : last + (free ? long.shot.life : Math.min(40, a.total - last - 14));
  const fired = muzzleTime(a);
  const end = Math.max(start + 4, fired + 5, a.total - 1);
  const release = clamp(
    tail,
    Math.max(start + 5, fired + 1),
    Math.max(start + 5.5, fired + 1.5, end - (long && free ? 4 : 9)),
  );
  const on = (again ? 1 : ease(t / (start * 0.75))) * (1 - ease((t - release) / (end - release)));
  const first = shots[0]?.at;
  const brace = BRACES[free ? "none" : A.legs === "none" ? "stand" : A.legs];
  const span = Math.min(SET, start * 0.6);
  const settled = first === undefined ? on : again ? 1 : ease(t / span);
  const load = A.jab ? 1 - ease((t - start * 0.42) / (start * 0.44)) : 0;
  const spent = A.jab ? ease((t - last - 1.5) / 5) : 0;
  if (!free) put(p, short(g ? brace.ground : brace.air, o.scale, o.sole), settled);
  if (!free && first !== undefined) {
    const ground = short(brace.ground, o.scale, 1);
    for (const c of SOLES) p[c] = ground[c]!;
  }
  if (!free)
    put(p, { yaw: 0, waistY: 0, chestY: 0, waistX: 0, chestX: 0, chestZ: 0, headX: 0 }, on);
  else if (A.aim) put(p, { waistY: 0, chestY: 0 }, on);
  const turned = A.hand && f.side < 0;
  const aim = turned && A.aim === "R" ? "L" : turned && A.aim === "L" ? "R" : A.aim;
  const ready = turned ? flipped(A.ready) : A.ready;
  const shot = A.fire && (turned ? flipped(A.fire) : A.fire);
  const fire = shot ? { ...ready, ...shot } : ready;
  const kick = (A.jab ? last : A.aim === "body" ? fired + 3 : start) + (A.late ?? 0);
  const from = again ? ready : {};
  const keys: readonly Key[] = A.score
    ? A.score
    : A.wind && shot
      ? [
          [0, {}],
          [start * 0.34, A.wind],
          [start * 0.66, A.wind],
          [start, over(ready, 1.05)],
          [Math.max(start + 1, kick - 4), ready],
          [kick + 1, over(fire, 1.1, ready)],
          [kick + 7, fire],
          [Math.max(release, kick + 7.5), over(fire, 0.95, ready)],
          [end, {}],
        ]
      : shot
        ? [
            [0, from],
            [start * 0.62, over(ready, 1.06)],
            [Math.max(start * 0.66, kick - (A.jab ? 2.6 : 3.8)), over(ready, 1.1)],
            [kick + (A.jab ? 3.5 : 1), over(fire, 1.1, ready)],
            [kick + 7, fire],
            [Math.max(release, kick + 7.5), over(fire, 0.95, ready)],
            [end, {}],
          ]
        : [
            [0, from],
            [start * 0.62, over(ready, 1.05)],
            [start, ready],
            [release, ready],
            [end, {}],
          ];
  play(p, keys, t, (c) => (shot || A.score ? (LEAD[c] ?? 0) * 0.7 : 0));
  if (A.jab) add(p, { pz: -1.3 * load, pitch: -0.12 * load, chestX: -0.1 * load }, on);
  if (A.pump && !A.jab && shots.length > 1 && t > start && t < last + 1) {
    const n = shots.findLast((x) => x.at <= t)!;
    const next = shots.find((x) => x.at > t)?.at ?? n.at + 4;
    put(
      p,
      over(ready, 0.6),
      A.pump *
        paced(next - n.at) *
        0.55 *
        Math.sin(clamp((t - n.at) / (next - n.at), 0, 1) * Math.PI),
    );
  }
  if (a.glide && !free) travel(p, A, t, a.glide, o, g);
  if (!free) slide(p, t, a, o, g, 1 - ease((t - release) / (end - release)));
  if (A.aim || shots.some(trained)) out.trunk = on;
  if (A.aim) {
    const swing = aim === "L" ? -1 : 1;
    const lead =
      aim === "both" || aim === "body"
        ? 0
        : A.jab
          ? mix(mix(A.lead ?? -0.7, 0.6, load), 0.3, spent) * swing
          : (A.lead ?? (A.two ? 0.5 : -0.1)) * swing;
    const body = clamp(o.aimY - lead, -LEAN, LEAN);
    const rest = clamp(o.aimY - body, -0.9, 0.9);
    const climb =
      (A.climb ?? 0) * ease((t - last) / 4) * (1 - ease((t - last - 5) / (end - last - 5)));
    const lift = -o.aimP - climb - (p.pitch + p.chestX + p.waistX) * 0.9;
    let bend = A.jab ? DRAWN * load + SPENT * spent : (A.bend ?? 0);
    if (A.jab && A.pump && shots.length > 1 && t >= start && t < last) {
      const every = (last - start) / (shots.length - 1);
      bend += A.pump * paced(every) * Math.sin((((t - start) % every) / every) * Math.PI);
    }
    const cock = A.jab ? 0.16 * load : 0;
    const held = A.flung ? on * (1 - ease((t - last - A.flung) / 3)) : on;
    const straight = t > release ? held * held : held;
    if (aim === "R" || aim === "both") {
      put(
        p,
        {
          rx: -1.54 + lift + bend,
          ry: rest,
          rz: 0.02 + cock,
          rw: aim === "both" ? 0 : s.aimWrist,
          rwy: 0,
        },
        held,
      );
      put(p, { re: -0.05 - bend }, straight);
    }
    if (aim === "L" || aim === "both") {
      put(
        p,
        {
          lx: -1.54 + lift + bend,
          ly: rest,
          lz: 0.02 + cock,
          lw: A.cuff ?? (s.twin ? 0 : -1.35),
          lg: s.twin || A.cuff !== undefined ? 1 : -0.3,
        },
        held,
      );
      put(p, { le: -0.05 - bend }, straight);
    }
    if (A.two) p.hold = on;
    out.aim = aim;
    out.aimK = held;
    out.lead = lead;
    out.climb = climb;
    if (A.fan)
      out.fan = A.fan[0] * on * (1 - clamp((t + 1.5 - A.fan[1]) / (A.fan[2] - A.fan[1]), 0, 1));
  }
  if (A.jab)
    hands.jab = {
      muzzle: A.jab,
      k: ease((t - start * 0.5) / (start * 0.42)) * (1 - ease((t - last - 1) / 3)),
    };
  if (A.shake && t > start && t < release) {
    const k = A.shake * (long ? 1 : 0.6);
    add(
      p,
      {
        chestX: 0.012 * Math.sin(t * 2.7),
        chestY: 0.01 * Math.sin(t * 3.3),
      },
      k,
    );
  }
  if (A.spin && !a.glide) p.spin += TAU * A.spin * ease((t - 1) / (last - 1));
  if (A.whirl) p.spin += TAU * A.whirl[0] * ease((t - A.whirl[1]) / (A.whirl[2] - A.whirl[1]));
  if (a.glide && t > 1 && t < a.glide.to + 2) p.heat = 1;
  if (a.move === "stop" && !g) p.heat = Math.max(p.heat, 0.5);
  if (A.jab || a.glide) out.flap = 15;
  out.stiff = A.jab || a.glide ? 32 : 26;
  out.arms = clamp(310 / start, t < start || A.fire ? 27 : 24, 38);
  if (!free) {
    const set = first !== undefined && t >= span;
    out.foot =
      g && !(A.flip || A.roll || A.cant)
        ? set
          ? "set"
          : o.speed > 0.5 || (a.glide && t < a.glide.to)
            ? "ride"
            : "plant"
        : "free";
    out.rooted = first !== undefined && t >= first;
    if (first !== undefined && !set) out.span = span;
  }
  if (A.point) {
    const y = clamp(o.aimY, -1.9, 1.9);
    const d = new Vector3(
      Math.sin(y) * Math.cos(o.aimP),
      Math.sin(o.aimP),
      Math.cos(y) * Math.cos(o.aimP),
    );
    const far = 4.8 - o.jolt * 6;
    hands.R = {
      h: new Vector3(
        -1.9 * Math.cos(y) + d.x * far,
        1.4 + d.y * 4.6,
        1.9 * Math.sin(y) + d.z * far,
      ),
      d,
      e: new Vector3(0, -1, 0),
    };
    out.point = on > 0.05;
    if (t > release) hands.R = null;
  }
  out.loose = !!A.loose;
  if (A.palm && g) out.palm = { L: { k: on, ...A.palm }, R: { k: on, ...A.palm } };
  if (A.kick) out.kick = A.kick;
  if (A.heft && t < release) out.heft = A.heft;
  const reel = A.reel && reelAt(A.reel, t);
  if (reel) out.reel = reel;
  const { blow } = a;
  if (A.trail && blow && t >= blow.start - 3 && t < blow.start + blow.active + 3)
    [out.trail, out.pair] = A.trail;
}

function strikesOf(id: string, key: string, stages: number): readonly Strike[] {
  const own = STRIKES[`${id}.${key}`];
  if (own) return own;
  const plain = STRIKES[`${id}.n`]!;
  const turns = Math.max(1, plain.length - 1);
  return Array.from({ length: stages }, (_, i) =>
    i === stages - 1 ? plain.at(-1)! : plain[i % turns]!,
  );
}

function refill(p: Pose, f: Fighter, out: Deed): Deed | null {
  const { id, ammo } = actionsOf(spec(f))[f.loading - 1]!;
  const keys = REFILLS[id];
  if (!keys) return null;
  play(p, keys, (f.reload[f.loading - 1]! / ammo!.reload) * REFILL, () => 0);
  out.key = `${id}#fill`;
  return out;
}

export function perform(p: Pose, hands: Hands, o: Setting): Deed | null {
  const { f, s, id } = o;
  const out: Deed = {
    key: "",
    foot: null,
    stiff: 24,
    arms: 22,
    aim: undefined,
    aimK: 0,
    trunk: 0,
    lead: 0,
    point: false,
    loose: false,
    trail: null,
    armed: false,
    step: 0,
    look: 1,
    sunk: 0,
  };
  if (f.meleeKey) {
    const { stages, early, speed, brace = 0 } = meleeOf(f)!;
    const pace = clamp((f.rushPace - early) / (speed - early), 0, 1);
    const list = strikesOf(id, f.meleeKey, stages.length);
    const strokeOf = (i: number): Strike =>
      sided(list[Math.min(i, list.length - 1)]!, stages[i]?.backfire ? 1 : f.meleeSide);
    const S = strokeOf(f.meleeStage);
    const T = stages[Math.min(f.meleeStage, stages.length - 1)]!;
    out.key = `${f.meleeKey}${f.meleeStage}.${f.meleePhase}`;
    const { linked } = o;
    const entry = (ran: number): Part =>
      linked
        ? blend(short(linked.hit, o.scale, 0), approach(s, S, SETTLED, pace), ease(ran / THROUGH))
        : approach(s, S, ran, pace);
    if (f.meleePhase === 0) {
      put(p, entry(Math.max(0, o.t - brace)));
      if (o.t > brace) curve(p, o, 1);
      if (brace)
        put(
          p,
          short(S.wind, o.scale, o.sole),
          ease(o.t / (brace * 0.6)) * (1 - ease((o.t - brace) / 5)),
        );
      if (S.arc)
        hands.R = along(
          S.arc,
          s.wield?.reach ?? 6,
          !!S.two,
          S.arc.hand[0] * 0.8,
          S.arc.edge[0] * 0.92,
          0,
        );
      else if (S.lance)
        hands.R = {
          h: new Vector3(...S.lance.wind),
          d: new Vector3(0.12, 0.05, 1).normalize(),
          e: new Vector3(0, -1, 0),
        };
      if (S.arcL)
        hands.L = mirror(
          along(S.arcL, s.wield?.reach ?? 6, false, S.arcL.hand[0] * 0.8, S.arcL.edge[0] * 0.92, 0),
        );
      hands.two = S.two ? ease(o.t / 6) : 0;
      p.heat = o.t > brace ? 1 : 0.5;
      p.sailBack = 0.7;
      out.stiff = 27;
      out.arms = 22;
      out.foot = f.grounded && o.t <= brace ? "plant" : "free";
      out.armed = S.tool === "blade" || S.tool === "pole";
      if (S.heft) out.heft = S.heft;
      return out;
    }
    const before = f.meleeStage > 0 ? strokeOf(f.meleeStage - 1) : null;
    const t = o.t / (f.burstLeft > 0 ? SYSTEM.melee.burstTempo : 1);
    const b = bout(S, T, t, before);
    if (b.S !== S) out.key += "+";
    strike(
      p,
      hands,
      b.S,
      b.t,
      b.T,
      o,
      out,
      b.before
        ? short(b.before.hit, o.scale, o.sole)
        : entry(linked ? f.stateFrame - f.moveFrame : SETTLED),
      b.before ? !!b.before.two : !!S.two,
      !!b.before && !b.before.leap && !b.before.flip,
    );
    if (!f.meleeStage && !f.hitsLanded && !o.flow && charges(meleeOf(f)!))
      curve(p, o, 1 - ease((t - T.start + 8) / 5));
    if (S.moor && (before?.moor || t > T.start))
      out.moor = { sides: S.moor, k: 1 - ease((t - T.start - parted(T)) / 7) };
    if (t > T.start - 1) out.swung = S;
    if (o.flow) {
      const turn = (i: number): Turn | undefined =>
        stages[i] ? { S: strokeOf(i), T: stages[i] } : undefined;
      const side = f.meleeSide < 0 ? -1 : 1;
      const last = turn(f.meleeStage - 1);
      if (last?.T.path)
        out.whirl = whirl(p, last.T.start + leaveOf(last.T) + t, last, turn(f.meleeStage), side);
      out.whirl =
        whirl(p, t, turn(f.meleeStage)!, turn(f.meleeStage + 1), side) || out.whirl === true;
      if (out.whirl) out.foot = "free";
    }
    return out;
  }
  const a = f.action;
  if (!a) return f.loading ? refill(p, f, out) : null;
  const might = MIGHT[a.id];
  const heavy = HEAVY[a.id];
  out.key = `${a.id}*${f.timesInRow}`;
  if (might) {
    const start = heavy?.start ?? a.start;
    const active = heavy?.active ?? 6;
    const S = might.strike;
    const { dive } = a;
    const ready = start - (S.swing ?? (S.arc ? 5 : 6));
    const swoop = dive && o.t < dive.from + 2 ? o.swoop : 1;
    const t =
      !dive || o.t >= dive.from + 2
        ? o.t
        : swoop < 1
          ? mix(Math.min(o.t, ready), start + 0.6, swoop)
          : start + 0.6 + (swoop - 1) * 6;
    strike(
      p,
      hands,
      S,
      t,
      {
        start,
        active: Math.min(active, 8),
        total: a.total,
        ...(dive ? { stay: a.total - 13 } : {}),
      },
      o,
      out,
      o.linked ? short(o.linked.hit, o.scale, 0) : {},
    );
    if (dive) {
      out.flap = 19;
      const furl = ease(swoop * 1.7 - 0.15);
      for (const c of ["sail", "sailUp", "sailBack"] as const)
        p[c] = mix(p[c], S.hit[c] ?? p[c], furl);
      const turn = TAU * ease((o.t - 1) / (dive.from - 1));
      p.tumble -= turn * (S.flip ?? 0);
      p.cart -= turn * (S.wheel ?? 0);
    }
    if (S.over)
      p.tumble -= mix(
        S.over * ease((o.t - 3) / (ready - 1)) + 0.07 * clamp(o.t - ready, 0, 9),
        TAU,
        ease(swoop),
      );
    if (
      a.glide &&
      (dive
        ? !f.grounded
        : a.glide.from > start
          ? o.t > a.glide.from && o.t < a.glide.to + 2
          : o.t < start - 5)
    ) {
      out.foot = "free";
      p.heat = o.t < 9 ? 1 : (S.heat ?? 1);
    }
    return out;
  }
  arm(p, hands, actOf(a.id, a.weapon, f.timesInRow), o.t, a, o, out);
  return out;
}

export const turned = (id: string, f: Fighter): boolean =>
  !!f.meleeKey && !!strikesOf(id, f.meleeKey, 1)[f.meleeStage]?.about;

export const carryHold = (s: Style, name: HoldName): Grip =>
  held({ ...KEEL[name], ...s.wield?.keel?.[name] });

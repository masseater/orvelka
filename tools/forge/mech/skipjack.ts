import { Blueprint } from "../blueprint.ts";
import { type Form, type Rib, type Ribbed, glide, pin, plank, ribbed } from "../form.ts";
import { HARD, KIND, M, aim, bellows, hand } from "../kit.ts";
import { type Knot, type Shape, type Slice, type Solid, type Stop, type V2, type V3, add, around, ball, box, circle, cut2, cyl, extrude, fine, flip, half, loft, meet, move, move2, paint, patch, poly, pose, rect, ring, rotation, spin, tube, turn, turn2 } from "../sdf.ts";
import { type Dot, TAU, cylm, mix, nut, run, step, strip, turnX, turned, unit } from "../turnery.ts";

const { main: shell, second: stripe, accent: lemon, frame, steel, rubber, eye, heat, trim: vein, dark, gun, inner, lamp: light, extra: rock, more: slate, deck: navy, cloth: sail, iron: belly } = M;

export const SKIPJACK = {
  ...HARD,
  [shell]: { color: 0xdfe4e4, rough: 0.42, metal: 0.12 },
  [belly]: { color: 0xd3dce2, rough: 0.32, metal: 0.45, kind: KIND.scaly },
  [stripe]: { color: 0x28304f, rough: 0.38, metal: 0.2, kind: KIND.scaly },
  [lemon]: { color: 0xf2dc2c, rough: 0.42, metal: 0 },
  [frame]: { color: 0x2b2f3a, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xb0b6bd, rough: 0.3, metal: 0.92 },
  [rubber]: { color: 0x1c1e26, rough: 0.86, metal: 0 },
  [eye]: { color: 0xf8f07a, rough: 0.15, metal: 0, glow: 1 },
  [vein]: { color: 0xf3f0e6, rough: 0.4, metal: 0 },
  [dark]: { color: 0x10121a, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x474d5b, rough: 0.4, metal: 0.65 },
  [inner]: { color: 0x59647a, rough: 0.6, metal: 0.2 },
  [light]: { color: 0xfbf3a0, rough: 0.12, metal: 0, glow: 1, kind: KIND.prism },
  [rock]: { color: 0x343b49, rough: 0.36, metal: 0, kind: KIND.pebble },
  [slate]: { color: 0x68758a, rough: 0.4, metal: 0, kind: KIND.pebble },
  [navy]: { color: 0x2d385a, rough: 0.44, metal: 0.1 },
  [sail]: { color: 0xf2dc2c, rough: 0.7, metal: 0, kind: KIND.cloth },
};

const rad = (d: number): number => (d * Math.PI) / 180;
const HIP: V3 = [0.95, -0.3, 0], KNEE: V3 = [0, -4.0, -0.05], ANKLE: V3 = [0, -4.0, 0.05], TOE: V3 = [0, -0.72, 1.05];
const WING: V3 = [0.62, 1.95, -1.75], PIN: V3 = [0.4, -0.55, -0.25], OPEN: V2 = [rad(6), rad(11)], GRIP: V3 = [-0.45, 2.85, -3.05], MOTOR: V3 = [1.02, 0.14, -0.72], TRACK: V3 = [0, 1.45, -1.2], CREST: V3 = [0, 1.22, 0.42];
const LOW = 4.65, TUCK = 2.3, STERN = 2.2, BLADE = 8.25;

export default function skipjack(): Blueprint {
  const b = new Blueprint("skipjack", 17.5, SKIPJACK);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 9.35, 0]);
  b.joint("waist", "pelvis", [0, 0.9, 0]);
  b.joint("chest", "waist", [0, 1.1, 0]);
  b.joint("neck", "chest", [0, 1.95, -0.05]);
  b.joint("head", "neck", [0, 0.4, 0.05]);
  for (const n of "ABCD") b.joint(`crest${n}`, "head", CREST);
  b.lone = new Set([..."ABCD"].map((n) => `crest${n}`));
  b.pair("pauldron", "chest", [1.7, 1.75, 0]);
  b.pair("shoulder", "chest", [2.05, 1.5, 0]);
  b.pair("elbow", "shoulder", [0.1, -2.45, 0]);
  b.pair("wrist", "elbow", [0, -2.35, 0]);
  b.pair("fingers", "wrist", [-0.05, -0.8, 0]);
  b.pair("tips", "fingers", [0, -0.62, 0]);
  b.pair("hip", "pelvis", HIP);
  b.pair("knee", "hip", KNEE);
  b.pair("ankle", "knee", ANKLE);
  b.pair("toe", "ankle", TOE);
  b.pair("skirtF", "pelvis", [0.55, 0.1, 0.72]);
  b.joint("skirtB", "pelvis", [0, 0.1, -0.78]);
  b.pair("sail", "chest", WING);
  b.pair("motor", "sail", hung(MOTOR));
  b.joint("track", "chest", TRACK);
  b.joint("keel", "chest", GRIP);
  b.joint("blade", "wristR", [0.45, -0.56, 0]);
  halves(b);
  motors(b);
  torso(b);
  cairn(b);
  pelvis(b);
  helmet(b);
  shoulders(b);
  arms(b);
  lantern(b);
  thighs(b);
  shins(b);
  feet(b);
  board(b);
  const chest = 0.9 + 1.1 - 1.0;
  b.fold("pelvis", [-90, 0, 0], [0, LOW - 9.35, -2.4]);
  b.fold("waist", [0, 0, 0], [0, -0.5, 0]);
  b.fold("chest", [0, 0, 0], [0, -0.5, 0]);
  b.fold("neck", [90, 0, 0], [0, -0.35, 0.45]);
  FAN.forEach(([rest, up], i) => b.fold(`crest${"ABCD"[i]}`, [up - rest, 0, 0]));
  b.fold("pauldron", [86, 0, -56], [0.42, -1.4, 0.28]);
  b.fold("shoulder", [0, 0, -2.5], [-0.15, 0, 0]);
  b.fold("elbow", [0, 0, 0]);
  b.fold("wrist", [0, 0, -5]);
  b.fold("hip", [0, 0, 0], [-0.27, 0, 0]);
  b.fold("knee", [0, 0, 0], [0, TUCK, 0.14]);
  b.fold("ankle", [80, 0, 0], [0, 0.8, 0.24]);
  b.fold("sail", [-6, 0, -11], [PIN[0] - WING[0], STERN - chest + PIN[1] - WING[1], -0.35 + PIN[2] - WING[2]]);
  b.fold("motor", [126, 0, 0]);
  b.fold("track", [0, 0, 0], [0, -0.42, 1.62], [0, 0.6]);
  b.fold("keel", [0, 90, 0], [-GRIP[0], STERN - 0.97 * LONG + BLADE - chest - GRIP[1], -1.47 - GRIP[2]]);
  b.fold("blade", [90, 0, 0]);
  return b;
}

type Along = number | ((y: number) => number);
interface Stone {
  body: Solid;
  at(turn: number, rise: number, out?: number): V3;
}
interface Cut {
  back?: number;
  pole?: number;
  veins?: readonly V2[];
  egg?: number;
  bulk?: number;
  crown?: number;
  sharp?: number;
  mat?: number;
}
function pebble(a: number, b: number, c: number, o: Cut = {}): Stone {
  const m = o.bulk ?? 2.3, crown = 2 / (o.crown ?? 2.9), sharp = 2 / (o.sharp ?? 1.45), egg = o.egg ?? 0, back = o.back ?? c * 0.7, mat = o.mat ?? rock, veins = o.veins ?? [], f = rad(o.pole ?? 30);
  const place = (x: number, y: number, z: number): V3 => {
    const plan = (Math.abs(x) ** m + Math.abs(z) ** m) ** (1 / m) || 1e-9, l = Math.hypot(plan, y), r = Math.max(0, plan / l) ** crown / plan, h = Math.sign(y) * Math.abs(y / l) ** sharp;
    return [x * r * a * (1 - egg * z * r), h * (y > 0 ? c : back), z * r * b];
  };
  const ways = (u: number, v: number): V3 => {
    const t = v * Math.PI, w = u * TAU, p = Math.cos(w), s = Math.sin(w) * 0.7, l = Math.hypot(p, s), k = Math.sin(t);
    return [Math.cos(t) * Math.sin(f) + (k * p * Math.cos(f)) / l, (k * s) / l, -Math.cos(t) * Math.cos(f) + (k * p * Math.sin(f)) / l];
  };
  const edges = veins.flat();
  const grid = [...Array.from({ length: 21 }, (_, i) => i / 20).map((t) => mix(t, 0.5 - Math.cos(t * Math.PI) / 2, 0.5)).filter((t) => edges.every((e) => Math.abs(e - t) > 0.016)).map((t): Stop => [t]), ...edges.map((t): Stop => [t, 1])].sort((p, r) => p[0] - r[0]);
  const at = (t: number, rise: number, out = 0): V3 => {
    const way = (p: number, r: number): V3 => place(Math.sin(p) * Math.cos(r), Math.sin(r), -Math.cos(p) * Math.cos(r));
    const p = way(t, rise);
    if (!out) return p;
    const e = 0.01, d = (u: V3, w: V3): V3 => [u[0] - w[0], u[1] - w[1], u[2] - w[2]];
    const x = d(way(t + e, rise), way(t - e, rise)), y = d(way(t, rise + e), way(t, rise - e));
    return step(p, unit([x[2] * y[1] - x[1] * y[2], x[0] * y[2] - x[2] * y[0], x[1] * y[0] - x[0] * y[1]]), out);
  };
  return {
    at,
    body: patch((u, v) => place(...ways(u, v)), { u: run(0, 1, 28), v: grid, ring: true, ink: (_, v) => (veins.some(([p, r]) => v > p && v < r) ? vein : mat) }),
  };
}
const claw = (s: Stone, t: number, r = 0.065, from = -0.75, to = 0.72, mat: number = steel): Solid => paint(add(
  tube(Array.from({ length: 9 }, (_, i) => s.at(rad(t), mix(from, to, i / 8), r * 0.3)), r * 1.15, { taper: r * 0.7 }), move(ball(r * 0.95), ...s.at(rad(t), to, r * 0.25)),
), mat);
const bezel = (s: Stone, rise = -0.16, r = 0.04, mat: number = steel): Solid => paint(tube(Array.from({ length: 41 }, (_, i) => s.at((i / 40) * TAU, rise, 0)), r), mat);
const mounted = (s: Stone, claws: readonly number[], r = 0.065): Solid => add(s.body, bezel(s), ...claws.map((t) => claw(s, t, r)));
const fin = (l: number, h: number, w = 0.05, back = 0.7): Solid => add(
  paint(extrude(poly([[-l / 2, -0.04], [l / 2, -0.04], [l / 2 - l * 0.1, h * 0.25, 0, -0.03 * l], [-l / 2 - l * back * 0.3, h, 0.02], [-l / 2 - l * 0.02, h * 0.3, 0, 0.05 * l]]), "x", -w / 2, w / 2, 0.012), lemon),
  paint(box(w * 0.8, 0.035, l * 0.5, 0.012), frame),
);
const smooth = (list: readonly V2[], n: number): V2[] => {
  const u = list.map((_, i) => i / (list.length - 1)), x = glide(u, list.map((q) => q[0])), y = glide(u, list.map((q) => q[1]));
  return Array.from({ length: n + 1 }, (_, i): V2 => [x(i / n), y(i / n)]);
};
const panel = (f: Ribbed, ys: readonly number[], a0: number, a1: number, mat: number, out: Along = 0.07, t = 0.1, c = 0.025): Solid => {
  const mids: [number, number][] = [];
  for (let i = Math.ceil(a0 + 0.01); i < a1 - 0.01; i++) mids.push([i, 1]);
  return paint(plank(f, { y: ys, a: [[a0, 1], ...mids, [a1, 1]], out, t, c }), mat);
};
const nine = (f: number, x1: number, z1: number, x2: number, z2: number, x3: number, z3: number, x4: number, z4: number): Knot[] => [[0, f, 1], [x1, z1, 1], [x2, z2, 1], [x3, z3, 1], [x4, z4, 1], [-x4, z4, 1], [-x3, z3, 1], [-x2, z2, 1], [-x1, z1, 1]];
const line = (f: Ribbed, y: number, a0: number, a1: number, mat: number = lemon, out = 0.05, w = 0.028): Solid => panel(f, [y - w, y + w], a0, a1, mat, out, 0.07, 0.008);
const pairOf = (f: Ribbed, ys: readonly number[], a0: number, a1: number, mat: number, out: Along = 0.07, t = 0.1, c = 0.025): Solid => add(panel(f, ys, a0, a1, mat, out, t, c), panel(f, ys, 9 - a1, 9 - a0, mat, out, t, c));
const octa = (y: number, f: number, o: number, i: number, k: number, z = 0): Rib => ({ y, p: ([[0, f], [o * 0.7, f * 0.6], [o, -0.04], [o * 0.74, -k * 0.7], [0, -k], [-i * 0.74, -k * 0.7], [-i, -0.04], [-i * 0.7, f * 0.6]] as V2[]).map(([u, v]): Knot => [u, v + z, 1]) });

const LONG = 11;
const T = [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.95, 1];
const along = (v: readonly number[]): ((y: number) => number) => {
  const g = glide(T, v);
  return (y) => g(Math.min(1, Math.max(0, -y / LONG)));
};
const SHEER = along([1.72, 1.98, 2.14, 2.08, 1.72, 1.12, 0.6, 0.14]), CHINE = along([1.6, 1.82, 1.94, 1.8, 1.36, 0.72, 0.32, 0.1]);
const HS = along([0.1, 0.04, 0, 0.04, 0.16, 0.36, 0.5, 0.6]), HC = along([-0.78, -0.84, -0.86, -0.8, -0.58, -0.22, 0.06, 0.3]), HK = along([-1.12, -1.24, -1.34, -1.3, -1.04, -0.56, -0.12, 0.26]);
const SLOT = along([0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.1, 0.03]), STEP = -5.6;
const rise = (y: number): number => (y > STEP ? 0.07 : 0);
const under = (y: number, q: number): V2 => [mix(SLOT(y), CHINE(y), q), mix(HK(y), HC(y), q) + rise(y)];
const STRIPES = [[0.2, 0.062, 0.02, 0.9], [0.49, 0.07, 0, 0.95], [0.78, 0.055, 0.05, 0.84]] as const;
const edgeOf = (i: number, k: number, y: number): number => {
  const [m, w, a, c] = STRIPES[i]!, s = Math.min(1, Math.max(0, (-y / LONG - a) / (c - a)));
  return m + k * Math.max(0.004, w * Math.min(1, s / 0.1) ** 0.5 * (1 - s) ** 0.6);
};
const turned3 = (p: V3, m: readonly number[]): V3 => [0, 1, 2].map((r) => m[r * 3]! * p[0] + m[r * 3 + 1]! * p[1] + m[r * 3 + 2]! * p[2]) as unknown as V3;
function hung(p: V3): V3 {
  return turned3(turned3([p[0] - PIN[0], p[1] - PIN[1], p[2] - PIN[2]], rotation(OPEN[0], 0, 0)), rotation(0, 0, OPEN[1]));
}
const hungWay = (v: V3): V3 => turned3(turned3(v, rotation(OPEN[0], 0, 0)), rotation(0, 0, OPEN[1]));
const hang = (s: Solid): Solid => turn(turn(move(s, -PIN[0], -PIN[1], -PIN[2]), OPEN[0], 0, 0), 0, 0, OPEN[1]);
const spread = (y0: number, y1: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => mix(y0, y1, i / n));

const cross = (a: V3, c: V3): V3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const less = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const fourteen = (h: number, mat: number, t = 0.012): Solid => {
  const k = (list: readonly V2[], x: number): V2[] => list.map(([u, v]): V2 => [(u + x) * h, (v - 0.5) * h]);
  return paint(add(
    extrude(poly(k([[0.06, 0], [0.26, 0], [0.26, 1], [0.1, 1], [-0.1, 0.83], [-0.1, 0.62], [0.06, 0.74]], -0.48)), "z", -t, t),
    extrude(cut2(poly(k([[0.36, 0], [0.56, 0], [0.56, 0.2], [0.68, 0.2], [0.68, 0.38], [0.56, 0.38], [0.56, 1], [0.32, 1], [0, 0.4], [0, 0.2], [0.36, 0.2]], -0.12)), poly(k([[0.18, 0.38], [0.36, 0.38], [0.36, 0.7]], -0.12))), "z", -t, t),
  ), mat);
};
interface Spot3 {
  at: V3;
  n: V3;
  fore: V3;
}
const spotOf = (f: (y: number, q: number) => V3, s: number) => (y: number, q: number, out = 0): Spot3 => {
  const e = 0.02, fore = unit(less(f(y - e, q), f(y + e, q))), w = less(f(y, q + e), f(y, q - e)), n = unit(cross(w, fore)).map((v) => v * s) as unknown as V3;
  return { at: step(f(y, q), n, out), n, fore };
};
const topside = spotOf((y, q) => [mix(SHEER(y), CHINE(y), q), y, mix(HS(y), HC(y) + rise(y), q)], -1);
const bottom = spotOf((y, q) => [under(y, q)[0], y, under(y, q)[1]], 1);
const lie = (s: Solid, p: Spot3): Solid => pose(s, cross(p.n, p.fore), p.n, p.fore, p.at);

function halves(b: Blueprint): void {
  const section = (y: number): Knot[] => {
    const g = SHEER(y), c = CHINE(y), zs = HS(y), zc = HC(y) + rise(y), s = SLOT(y), zk = HK(y) + rise(y), d = g - Math.min(0.42, g * 0.42), th = 0.11;
    const low = (i: number, k: number): Knot => [...under(y, edgeOf(i, k, y)), 1];
    return [[d, zs, 1], [g, zs, 1], [mix(g, c, 0.36), mix(zs, zc, 0.36), 1], [c, zc, 1], low(2, 1), low(2, -1), low(1, 1), low(1, -1), low(0, 1), low(0, -1), [s, zk, 1], [s, zk + 0.42, 1], [s + 0.16, zk + 0.42, 1], [s + 0.16, zk + th + 0.04, 1], [c - th, zc + th, 1], [g - th, zs - th, 1], [d, zs - th, 1]];
  };
  const inks = [shell, shell, navy, belly, stripe, belly, stripe, belly, stripe, belly, lemon, lemon, inner, inner, inner, inner, lemon];
  const strakes = ([[-0.0, -2.9], [-2.94, STEP], [STEP - 0.001, -9.42]] as const).map(([p, q]) => loft("y", spread(p, q, 5).map((y): Slice => ({ at: y, p: section(y) })), { c: 0.012, ink: inks, ends: lemon }));
  b.armor("sail", hang(paint(add(...strakes), shell)), { mat: shell, h: 0.022, name: "half hull" });
  const solid = (y: number): Knot[] => [[SLOT(y), HS(y), 1], [SHEER(y), HS(y), 1], [CHINE(y), HC(y), 1], [SLOT(y), HK(y), 1]];
  const bow = (y0: number, y1: number, n: number, ink: readonly number[], ends: number): Solid => loft("y", spread(y0, y1, n).map((y): Slice => ({ at: y, p: solid(y) })), { c: 0.012, ink, ends });
  b.armor("sail", hang(paint(add(bow(-9.45, -9.66, 2, [vein, vein, vein, lemon], lemon), bow(-9.68, -LONG, 5, [rock, rock, rock, lemon], rock)), rock)), { mat: rock, h: 0.02, name: "stem" });
  const transom = loft("y", [-0.03, -0.14].map((y): Slice => ({ at: y, p: [[SLOT(y) + 0.02, HS(y) - 0.12, 1], [SHEER(y) - 0.07, HS(y) - 0.12, 1], [CHINE(y) - 0.07, HC(y) + 0.13, 1], [SLOT(y) + 0.02, HK(y) + 0.15, 1]] })), { c: 0.015 });
  b.frame("sail", hang(paint(transom, navy)), { mat: navy, h: 0.022, name: "transom" });
  const rib = (y: number): Solid => {
    const g = SHEER(y) - 0.1, c = CHINE(y) - 0.1, zs = HS(y) - 0.1, zc = HC(y) + rise(y) + 0.1, a = SLOT(y) + 0.16, zk = HK(y) + rise(y) + 0.14;
    const holes = [0.3, 0.56].map((t) => circle(0.075, mix(a, c, t), mix(zk + 0.14, zc + 0.17, t)));
    return paint(extrude(cut2(poly([[a, zk], [c, zc], [g, zs], [g - 0.2, zs], [c - 0.3, zc + 0.36, 0.16], [a, zk + 0.28]]), ...holes), "y", y - 0.045, y + 0.045, 0.012), lemon);
  };
  b.frame("sail", hang(add(
    ...[-1.5, -3.0, -4.5, -6.0, -7.5, -8.8].map(rib),
    paint(tube(spread(-0.02, -9.4, 24).map((y): V3 => [SHEER(y) + 0.02, y, HS(y) - 0.09]), 0.06), lemon), paint(tube(spread(-0.02, -9.4, 24).map((y): V3 => [CHINE(y), y, HC(y) + rise(y)]), 0.04), steel),
    paint(tube([[SLOT(-0.55) + 0.1, -0.55, HK(-0.55) + 0.45], [SHEER(-0.55) - 0.2, -0.55, -0.1]], 0.09), steel),
    paint(tube(spread(-0.5, -9.1, 18).map((y): V3 => [mix(SLOT(y) + 0.16, CHINE(y) - 0.1, 0.56), y, mix(HK(y) + rise(y) + 0.28, HC(y) + rise(y) + 0.27, 0.56)]), 0.035), steel),
  )), { mat: lemon, h: 0.018, name: "ribs and rails" });
  const board = topside(-4.25, 0.68, 0.012), sight = topside(-4.25, 0.68, 0.045);
  b.frame("sail", hang(lie(paint(extrude(rect(0.2, 1.24, 0.04), "y", -0.03, 0.033, 0.012), navy), board)), { mat: navy, h: 0.018, name: "name board", marks: [
    { key: "num/w/14", at: hung(step(sight.at, sight.fore, 0.92)), n: hungWay(sight.n), up: hungWay([0, 0, 1]), w: 0.36 }, { key: "text/w/SKIPJACK", at: hung(step(sight.at, sight.fore, -0.24)), n: hungWay(sight.n), up: hungWay([0, 0, 1]), w: 1.62 },
  ] });
  const grate = add(
    paint(extrude(rect(0.27, 0.46, 0.08), "y", -0.03, 0.02, 0.01), dark), ...[1, -1].flatMap((k) => [paint(move(box(0.035, 0.05, 0.47, 0.015), k * 0.27, 0.01, 0), gun), paint(move(box(0.3, 0.05, 0.035, 0.015), 0, 0.01, k * 0.45), gun)]),
    ...Array.from({ length: 7 }, (_, i) => paint(move(turn(box(0.24, 0.012, 0.045, 0.004), 0.55, 0, 0), 0, 0.035, -0.36 + i * 0.12), steel)),
  );
  const anode = add(paint(extrude(rect(0.05, 0.21, 0.045), "y", -0.02, 0.05, 0.02), steel), ...[1, -1].map((k) => move(nut(0.03), 0, 0.05, k * 0.12)));
  const seam = (y: number): Solid => add(...[0.07, 0.24, 0.5, 0.68, 0.86].map((q) => lie(nut(0.03), topside(y, q))), ...[0.1, 0.32, 0.4, 0.58, 0.68, 0.9].map((q) => lie(nut(0.03), bottom(y, q))));
  b.frame("sail", hang(add(
    lie(grate, bottom(-6.35, 0.5, 0.01)), ...[[-0.75, 0.345], [-1.65, 0.345], [-0.75, 0.64], [-1.65, 0.64]].map(([y, q]) => lie(anode, bottom(y!, q!))),
    ...[-2.82, -3.03, -5.48].map(seam), ...spread(-0.4, -9.2, 22).map((y) => lie(nut(0.026), topside(y, 0.2))),
    fine(add(...[0.46, 0.58, 0.7, 0.82, 0.94].map((q, i) => lie(paint(box(0.014, 0.004, i % 2 ? 0.06 : 0.11), vein), topside(-8.55, q, 0.003)))), 1),
    ...[1, -1].map((k) => lie(paint(box(0.014, 0.03, 1.28, 0.006), lemon), { ...board, at: step(board.at, cross(board.n, board.fore), k * 0.215) })), ...[1, -1].map((k) => lie(paint(box(0.225, 0.03, 0.014, 0.006), lemon), { ...board, at: step(board.at, board.fore, k * 1.27) })),
  )), { mat: steel, h: 0.016, name: "hull fittings" });
}

function motors(b: Blueprint): void {
  const pose1 = (s: Solid): Solid => turn(turn(s, 0, 0, OPEN[1]), rad(-120), 0, 0), dir = turned3(turned3([0, 1, 0], rotation(0, 0, OPEN[1])), rotation(rad(-120), 0, 0));
  const cowl = (y: number, r: number, h: number): Slice => ({ at: y, p: ([[r * 0.34, h], [r * 0.8, h * 0.74], [r, h * 0.2], [r * 0.94, -h * 0.5], [r * 0.5, -h * 0.94], [-r * 0.5, -h * 0.94], [-r * 0.94, -h * 0.5], [-r, h * 0.2], [-r * 0.8, h * 0.74], [-r * 0.34, h]] as V2[]).map(([u, v]): Knot => [u, v, 1]) });
  const ring1 = (y0: number, y1: number, r: number, h: number, mat: number): Solid => paint(loft("y", [cowl(y0, r, h), cowl(y1, r, h)], { c: 0.015, linear: true }), mat);
  b.armor("motor", pose1(add(
    paint(loft("y", [cowl(-0.74, 0.28, 0.3), cowl(-0.5, 0.38, 0.42), cowl(-0.06, 0.45, 0.5)], { c: 0.02 }), shell), ring1(-0.04, 0.16, 0.44, 0.49, navy), paint(loft("y", [cowl(0.18, 0.46, 0.505), cowl(0.52, 0.42, 0.46)], { c: 0.02, linear: true }), shell), ring1(0.54, 0.66, 0.39, 0.425, lemon),
    turned([[0.2, 0.62], [0.37, 0.64, 0.02], [0.42, 0.8, 0.02], [0.37, 1.24, 0.02], [0.3, 1.24], [0.32, 0.86], [0.2, 0.84]], steel), turned([[0.14, -0.7], [0.2, -0.9, 0.02], [0.27, -0.9, 0.02], [0.31, -0.7]], steel),
  )), { mat: shell, h: 0.02, name: "pod" });
  b.frame("motor", pose1(add(
    cylm(0.32, 0.8, 0.88, heat), turnX(cylm(0.16, -0.56, 0.56, steel)), paint(move(box(0.14, 0.3, 0.12, 0.03), 0, 0, -0.42), frame), cylm(0.2, -0.8, -0.72, dark), turned([[0, -0.92], [0.05, -0.88], [0.09, -0.74], [0, -0.74]], steel),
    fine(paint(around(move(turn(box(0.012, 0.03, 0.06, 0.004), 0, 0, 0.6), 0, -0.8, 0.14), "y", 9), gun), 1), fine(paint(around(move(box(0.014, 0.07, 0.13, 0.004), 0, 0.95, 0.18), "y", 8), gun), 1), fine(paint(around(move(box(0.03, 0.15, 0.02, 0.006), 0, 0.98, 0.395), "y", 10), gun), 1),
    paint(extrude(poly([[0.4, -0.5], [0.66, 0.06, 0.03], [0.68, 0.4, 0.02], [0.42, 0.5]]), "x", -0.035, 0.035, 0.01), lemon),
    ...[1, -1].flatMap((k) => [0, 1, 2, 3].map((i) => paint(move(turn(box(0.03, 0.018, 0.13, 0.005), 0, 0, k * 0.5), k * 0.45, -0.44 + i * 0.09, -0.06), gun))), fine(paint(move(ring(0.33, 0.02, "y"), 0, 1.2, 0), gun), 1),
  )), { mat: frame, h: 0.02, name: "pod throat and fins" });
  const at: V3 = step([0, 0, 0], dir, 1.1);
  b.nozzle("motor", at, dir, 0.3, "back");
  b.nozzle("motor", at, dir, 0.3, "back", true);
}

const TORSO = ribbed([
  { y: -0.36, p: nine(0.74, 0.46, 0.64, 0.9, 0.12, 0.8, -0.54, 0.4, -0.8) }, { y: 0.35, p: nine(1.02, 0.64, 0.88, 1.32, 0.22, 1.16, -0.74, 0.52, -1.04) }, { y: 1.1, p: nine(1.08, 0.72, 0.92, 1.56, 0.24, 1.38, -0.82, 0.56, -1.16) }, { y: 1.65, p: nine(0.86, 0.7, 0.7, 1.42, 0.14, 1.28, -0.76, 0.54, -1.08) }, { y: 1.95, p: nine(0.56, 0.5, 0.44, 0.95, 0.05, 0.9, -0.6, 0.42, -0.8) },
]);
const rivets = (f: Form, list: readonly V2[], out: number, r = 0.03): Solid => add(...list.map(([y, a]) => pin(f, nut(r), y, a, out)));
const level = (y: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [y, mix(a0, a1, (i + 0.5) / n)]);
const upright = (a: number, y0: number, y1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [mix(y0, y1, (i + 0.5) / n), a]);
const twin9 = (list: readonly V2[]): V2[] => [...list, ...list.map(([y, a]): V2 => [y, 9 - a])];
function torso(b: Blueprint): void {
  b.armor("chest", paint(TORSO.body({ out: -0.05, c: 0.04 }), navy), { mat: navy, h: 0.025, name: "torso core" });
  b.armor("chest", add(
    pairOf(TORSO, [-0.32, 0.35, 1.06], 0.05, 0.96, shell), pairOf(TORSO, [0.42, 1.06], 1.04, 1.96, shell), pairOf(TORSO, [-0.3, 0.36], 1.04, 1.96, stripe, 0.045), pairOf(TORSO, [1.17, 1.61], 0.05, 1.96, shell, 0.085),
    pairOf(TORSO, [1.66, 1.92], 0.05, 1.96, shell, 0.06), pairOf(TORSO, [1.66, 1.92], 2.04, 3.96, shell, 0.06), panel(TORSO, [1.66, 1.92], 4.04, 4.96, shell, 0.06),
    ...[0, 1, 2, 3].map((i) => pairOf(TORSO, [-0.2 + i * 0.42, 0.18 + i * 0.42], 2.08, 2.92, i % 2 ? stripe : shell, 0.12 - 0.014 * i, 0.06, 0.015)),
    pairOf(TORSO, [-0.3, 0.35, 0.72], 3.05, 3.95, stripe, 0.045), pairOf(TORSO, [0.78, 1.1, 1.61], 3.05, 3.95, shell, 0.08),
  ), { mat: shell, h: 0.022, name: "breast and rib plates" });
  b.frame("chest", add(
    pairOf(TORSO, [1.085, 1.145], 0.05, 1.96, lemon, 0.05, 0.08, 0.01), pairOf(TORSO, [0.73, 0.77], 3.05, 3.95, lemon, 0.05, 0.08, 0.008),
    rivets(TORSO, twin9([...level(1.24, 0.14, 0.92, 4), ...level(1.24, 1.1, 1.9, 5), ...level(1.54, 1.1, 1.9, 5)]), 0.085), rivets(TORSO, twin9([...level(0.96, 1.12, 1.88, 4), ...upright(1.12, 0.46, 0.92, 3)]), 0.07), rivets(TORSO, twin9([...level(1.52, 3.12, 3.88, 4), ...level(0.86, 3.12, 3.88, 4)]), 0.08),
  ), { h: 0.016, name: "pinstripes and rivets" });
  const big = pebble(1.14, 0.94, 0.36, { back: 0.24, pole: 64, veins: [[0.3, 0.325], [0.345, 0.353]], egg: 0.14, crown: 3.2 });
  const crack = (s: Solid): Solid => aim(s, [0, 0.14, 1], [0, 0.78, 1.04], [0, 1, 0]), n: V3 = [Math.cos(rad(-34)), 0, Math.sin(rad(-34))], d = 0.12;
  b.armor("chest", crack(add(meet(big.body, half(n[0], n[1], n[2], d - 0.045), 0, slate), meet(big.body, half(-n[0], -n[1], -n[2], -d - 0.045), 0, slate), bezel(big, -0.16, 0.06), ...[-62, -20, 62, 118, 160, 242].map((t) => claw(big, t, 0.055)))), { mat: rock, h: 0.022, name: "breast stone" });
  b.frame("chest", crack(add(paint(move(turn(box(0.045, 0.08, 0.84), 0, rad(34), 0), n[0] * d, 0.1, n[2] * d), eye), ...[-0.45, 0, 0.45].map((k) => paint(aim(box(0.13, 0.035, 0.045, 0.012), [0, 1, 0], [n[0] * d - n[2] * k, 0.355 - 0.12 * k * k, n[2] * d + n[0] * k], [0, 0, 1], rad(-34)), steel)))), { mat: eye, h: 0.02, name: "crack light" });
  b.armor("chest", add(
    turned([[0.42, 1.72], [0.7, 1.74], [0.74, 1.98, 0.03], [0.66, 2.1, 0.03], [0.58, 2.1, 0.02], [0.56, 1.9], [0.42, 1.88]], gun), turned([[0.6, 2.06], [0.68, 2.07, 0.015], [0.68, 2.14, 0.015], [0.6, 2.14, 0.01]], lemon),
  ), { mat: gun, h: 0.02, name: "collar jet" });
  b.frame("chest", add(
    cylm(0.54, 1.78, 1.84, heat), turned([[0, 1.8], [0.2, 1.8], [0.17, 1.96, 0.02], [0.06, 2.08, 0.03], [0, 2.09]], steel), paint(around(move(turn(box(0.016, 0.055, 0.19, 0.005), 0, 0, 0.62), 0, 1.92, 0.36), "y", 11), gun), fine(paint(move(ring(0.545, 0.018, "y"), 0, 2.0, 0), lemon), 1),
    ...[1, -1].map((s) => paint(move(box(0.15, 0.36, 0.14, 0.03), s * 0.66, 1.42, -1.04), frame)), ...[1, -1].map((s) => add(paint(move(ring(0.09, 0.028, "z"), s * 0.8, 2.0, -0.36), steel), paint(move(box(0.07, 0.04, 0.07, 0.015), s * 0.8, 1.93, -0.36), gun))),
    ...[1, -1].map((s) => paint(move(box(0.045, 0.86, 0.07, 0.015), s * 0.2, 0.56, -1.2), steel)), ...[-0.1, 0.45, 1.0].map((y) => paint(move(turnX(cyl(0.12, -0.15, 0.15, "y", 0.02)), 0, y, -1.12), rubber)),
  ), { mat: frame, h: 0.02, name: "stern jet and keel rollers" });
  b.nozzle("chest", [0, 2.02, -0.05], [0, 1, 0], 0.42, "back", true);
  const jaw = (s: number): Solid => paint(extrude(poly([[s * 0.52, -0.12], [s * 0.34, -0.12], [s * 0.24, -0.42, 0.03], [s * 0.24, -1.98, 0.03], [s * 0.42, -1.98, 0.03], [s * 0.42, -0.5]]), "y", -0.2, 0.2, 0.03), frame);
  const at0 = (s: Solid): Solid => move(s, -TRACK[0], -TRACK[1], -TRACK[2]);
  b.frame("track", add(at0(add(...[1, -1].map((s) => add(paint(move(box(0.13, 0.26, 0.2, 0.03), s * 0.66, 1.5, -1.24), gun), paint(tube([[s * 0.66, 1.72, -1.24], [s * 0.64, 1.95, -1.48], [s * 0.62, 1.95, -1.85]], 0.14), steel), paint(move(ring(0.17, 0.05, "z"), s * 0.62, 1.95, -1.62), lemon))))), jaw(1), jaw(-1), paint(move(box(0.4, 0.14, 0.12, 0.02), 0, 0, -0.62), steel), ...[1, -1].map((s) => paint(move(box(0.06, 0.26, 0.2, 0.02), s * 0.47, 0, -1.78), lemon))), { mat: frame, h: 0.02, name: "wing yokes and keel clamp" });
}

function cairn(b: Blueprint): void {
  const a = pebble(1.02, 0.86, 0.27, { back: 0.25, pole: 74, veins: [[0.3, 0.345]] }), c = pebble(0.86, 0.74, 0.22, { back: 0.2, pole: -52, mat: slate, veins: [[0.62, 0.655]] }), d = pebble(0.95, 0.78, 0.23, { back: 0.21, pole: 24, veins: [[0.42, 0.46]] });
  b.armor("waist", add(move(turn(a.body, 0.03, 0, 0.03), 0, -0.3, 0.02), move(turn(c.body, 0.05, 0.5, -0.05), 0.06, 0.16, 0), move(turn(d.body, -0.03, 0.2, 0.05), -0.04, 0.58, 0.02)), { mat: rock, h: 0.022, name: "belly stones" });
  b.frame("waist", add(
    bellows(0.5, -0.75, 0.95, 8, { squash: 0.9 }), ...[1, -1].map((s) => add(
      paint(tube([[s * 0.5, -0.7, -0.5], [s * 0.68, -0.2, -0.66], [s * 0.68, 0.4, -0.66], [s * 0.5, 0.95, -0.55]], 0.075), rubber), paint(tube([[s * 0.72, -0.62, 0.3], [s * 0.8, 0.9, 0.24]], 0.05), steel), paint(tube([[s * 0.72, -0.62, 0.3], [s * 0.755, 0.1, 0.27]], 0.08), gun),
    )),
  ), { mat: rubber, h: 0.025, name: "belly core" });
}

const SEAT = ribbed([{ y: -1.0, p: nine(0.3, 0.12, 0.22, 0.3, 0, 0.26, -0.3, 0.12, -0.42) }, { y: -0.45, p: nine(0.66, 0.26, 0.5, 0.46, 0.05, 0.42, -0.5, 0.2, -0.72) }, { y: 0.0, p: nine(0.84, 0.5, 0.66, 0.92, 0.1, 0.86, -0.62, 0.4, -0.84) }, { y: 0.36, p: nine(0.74, 0.48, 0.58, 0.9, 0.08, 0.84, -0.58, 0.38, -0.78) }]);
const louvre = add(paint(extrude(rect(0.13, 0.17, 0.03), "y", -0.02, 0.02, 0.008), gun), ...[-0.1, 0, 0.1].map((z) => paint(move(turn(box(0.11, 0.01, 0.034, 0.004), 0.55, 0, 0), 0, 0.022, z), steel)));
const TASSET = ribbed([{ y: -1.5, p: [[-0.1, 0.3, 1], [0.12, 0.2, 1], [0.2, 0, 1], [-0.16, 0, 1]] }, { y: -0.9, p: [[-0.36, 0.28, 1], [0.28, 0.2, 1], [0.46, -0.06, 1], [-0.44, 0.06, 1]] }, { y: 0.1, p: [[-0.4, 0.16, 1], [0.36, 0.12, 1], [0.56, -0.16, 1], [-0.46, -0.02, 1]] }]);
function pelvis(b: Blueprint): void {
  b.armor("pelvis", add(paint(SEAT.body({ out: -0.03 }), navy), pairOf(SEAT, [-0.9, -0.45, 0.0], 0.04, 0.96, shell, 0.06), pairOf(SEAT, [0.04, 0.33], 0.06, 2.96, shell, 0.06), pairOf(SEAT, [-0.4, 0.0], 3.05, 3.95, shell, 0.06)), { mat: shell, h: 0.025, name: "seat" });
  b.armor("skirtF", add(paint(TASSET.body({ ink: [shell, navy, frame, frame] }), shell)), { mat: shell, h: 0.02, name: "tasset" });
  const TAIL = ribbed([{ y: -1.2, p: [[0, -0.1, 1], [0.44, 0, 1], [0.3, -0.24, 1], [0, -0.34, 1], [-0.3, -0.24, 1], [-0.44, 0, 1]] }, { y: 0.1, p: [[0, 0.02, 1], [0.78, 0.12, 1], [0.6, -0.14, 1], [0, -0.26, 1], [-0.6, -0.14, 1], [-0.78, 0.12, 1]] }]);
  b.armor("skirtB", paint(TAIL.body({ ink: [frame, shell, shell, shell, shell, frame] }), shell), { mat: shell, h: 0.02, name: "fantail" });
  b.frame("skirtB", add(line(TAIL, -0.86, 1.05, 4.95, lemon, 0.014), rivets(TAIL, [...level(-0.02, 2.2, 2.9, 3), ...level(-0.02, 3.1, 3.8, 3)], 0), pin(TAIL, louvre, -0.42, 2.5, 0.0), pin(TAIL, louvre, -0.42, 3.5, 0.0)), { h: 0.016, name: "fantail fittings" });
  b.frame("skirtF", add(line(TASSET, -0.8, 0.04, 1.96, lemon, 0.014), rivets(TASSET, [...level(0.0, 0.16, 0.86, 4), ...level(-1.0, 0.2, 0.8, 3)], 0)), { h: 0.016, name: "tasset fittings" });
}

const FACE = ribbed([
  { y: -0.22, p: nine(0.74, 0.1, 0.62, 0.25, 0.18, 0.28, -0.3, 0.18, -0.46) }, { y: 0.08, p: nine(1.12, 0.21, 0.82, 0.45, 0.22, 0.49, -0.46, 0.28, -0.7) }, { y: 0.5, p: nine(1.26, 0.28, 0.88, 0.58, 0.2, 0.61, -0.56, 0.32, -0.84) }, { y: 0.9, p: nine(1.2, 0.31, 0.84, 0.62, 0.16, 0.63, -0.6, 0.34, -0.9) },
]);
const FAN: readonly (readonly [rest: number, up: number, long: number, x: number])[] = [[41, 84, 4.3, 0], [36, 61, 4.15, 0.06], [31, 38, 3.8, -0.06], [26, 15, 3.2, 0.12]];
function helmet(b: Blueprint): void {
  b.frame("neck", bellows(0.34, -0.1, 0.62, 4), { mat: rubber, h: 0.025, name: "neck" });
  b.armor("head", add(
    paint(FACE.body({ ys: [-0.2, 0.08, 0.5, 0.88], out: -0.04 }), dark), pairOf(FACE, [-0.21, 0.08, 0.42], 0.02, 0.97, shell, 0.03, 0.07, 0.012), pairOf(FACE, [-0.12, 0.08, 0.42], 1.03, 1.97, shell, 0.045, 0.08, 0.012), pairOf(FACE, [-0.06, 0.08, 0.5, 0.8], 2.03, 3.97, stripe, 0.03, 0.07, 0.012),
    panel(FACE, [0.0, 0.08, 0.5, 0.8], 4.03, 4.97, shell, 0.03, 0.07, 0.012), pairOf(FACE, [0.65, 0.86], 0.02, 1.97, shell, 0.05, 0.08, 0.012),
  ), { mat: shell, h: 0.018, name: "face" });
  const lampAt = FACE.at(0.44, 4.5, 0.03);
  b.frame("head", add(
    panel(FACE, [0.485, 0.585], 0, 1.7, eye, 0, 0.05, 0.01), panel(FACE, [0.485, 0.585], 7.3, 9, eye, 0, 0.05, 0.01), paint(tube([FACE.at(-0.2, 0, 0.03), FACE.at(0.08, 0, 0.03), FACE.at(0.41, 0, 0.03)], 0.034), steel), paint(tube([FACE.at(0.66, 0, 0.05), FACE.at(0.84, 0, 0.05)], 0.034), steel),
    ...[1, -1].map((s) => aim(add(turned([[0, -0.06], [0.2, -0.06], [0.2, 0.05, 0.02], [0.14, 0.08, 0.015], [0, 0.08]], steel), paint(ring(0.15, 0.022), lemon), fine(paint(box(0.1, 0.095, 0.016, 0.005), gun), 0)), [s, 0, 0], [s * 0.64, 0.46, -0.24])),
    ...[2.26, 2.42, 2.58].flatMap((a) => [a, 9 - a]).map((a) => pin(FACE, paint(turn(box(0.018, 0.014, 0.12, 0.005), 0, a < 4.5 ? 0.35 : -0.35, 0), lemon), 0.1, a, 0.032)),
    aim(add(turned([[0, -0.05], [0.13, -0.05], [0.13, 0.05, 0.015], [0.095, 0.06], [0.095, 0.03], [0, 0.03]], gun), paint(ball(0.09), light)), FACE.n(0.44, 4.5), lampAt), ...[-1, 1].map((k) => pin(FACE, louvre, 0.16, 4.5 + k * 1.02, 0.03)),
  ), { mat: eye, h: 0.016, name: "visor, gills and stern lamp" });
  const cap = pebble(0.76, 1.44, 0.5, { back: 0.2, pole: 90, veins: [[0.6, 0.635], [0.655, 0.665]], egg: -0.13, bulk: 1.98, crown: 2.5, sharp: 1.6 });
  b.armor("head", aim(add(cap.body, bezel(cap, -0.1, 0.045), ...[46, -46, 128, -128].map((t) => claw(cap, t, 0.04, -0.6, 0.5))), [0, 1, 0.03], [0, 0.84, -0.28], [0, 0, 1]), { mat: rock, h: 0.02, name: "helmet stone" });
  FAN.forEach(([tilt, , long, x], i) => {
    const w = 22, next = FAN[i + 1]?.[2] ?? 2.3, ray = (deg: number, r: number, dx = 0): V3 => [x + dx, Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r];
    const web = (u: number, v: number): V3 => ray(tilt - w * u, mix(0.36, mix(long * 0.95, next * 0.93, u) - 0.13 * long * Math.sin(Math.PI * u), v), 0.026);
    const seams: readonly V2[] = [[0.34, 0.352], [0.62, 0.632], [0.91, 1]], stops = [0, 0.17, 0.34, 0.352, 0.48, 0.62, 0.632, 0.77, 0.91, 1].map((v): Stop => [v, 1]);
    b.armor(`crest${"ABCD"[i]}`, patch(web, { u: run(0, 1, 9), v: stops, t: 0.052, twin: true, edge: navy, ink: (_, v) => (v > seams[2]![0] ? navy : seams.some(([p, q]) => v > p && v < q) ? stripe : sail) }), { mat: sail, h: 0.018, name: `crest gore ${i + 1}` });
    const batten = add(paint(tube([ray(tilt, 0), ray(tilt, long * 0.5), ray(tilt, long)], 0.066, { taper: 0.026 }), i ? frame : steel), paint(move(ball(0.045), ...ray(tilt, long)), i ? frame : lemon));
    const hinge = add(turnX(turned([[0, -0.22], [0.15, -0.22, 0.02], [0.2, -0.18, 0.02], [0.2, 0.18, 0.02], [0.15, 0.22, 0.02], [0, 0.22]], steel)), paint(tube([[0, -0.3, 0.14], [0, 0, 0], [0, -0.3, -0.14]], 0.08), frame));
    const face = (k: number): Solid => pose(fourteen(0.62, navy, 0.008), [0, -k * Math.cos(rad(46)), -k * Math.sin(rad(46))], [0, Math.sin(rad(46)), -Math.cos(rad(46))], [k, 0, 0], ray(tilt - w * 0.52, 2.5, k > 0 ? 0.034 : -0.034));
    b.frame(`crest${"ABCD"[i]}`, add(batten, ...(i ? [] : [hinge, fine(face(1), 1), fine(face(-1), 1)])), { mat: frame, h: 0.016, name: `crest spine ${i + 1}` });
  });
}

const UPPER = ribbed([octa(0.1, 0.36, 0.38, 0.34, 0.38), octa(-0.5, 0.42, 0.42, 0.34, 0.46), octa(-1.3, 0.38, 0.36, 0.32, 0.4), octa(-1.95, 0.3, 0.3, 0.28, 0.32)]);
const FORE = ribbed([octa(-0.3, 0.34, 0.32, 0.3, 0.36), octa(-0.9, 0.44, 0.42, 0.36, 0.56), octa(-1.5, 0.42, 0.38, 0.34, 0.5), octa(-2.12, 0.3, 0.28, 0.27, 0.34)]);
function shoulders(b: Blueprint): void {
  const slab = pebble(0.98, 1.5, 0.28, { back: 0.14, pole: 58, veins: [[0.4, 0.43], [0.446, 0.455]], egg: 0.14, crown: 3.2 });
  b.armor("pauldron", aim(mounted(slab, [35, 145, 90, -40], 0.055), [0.46, 0.88, 0], [0.6, 0.12, 0.0], [0, 0, 1]), { mat: rock, h: 0.022, name: "shoulder stone" });
  b.armor("pauldron", aim(paint(extrude(poly([[-0.62, -0.7, 0.1], [0.5, -0.98, 0.1], [0.78, -0.4, 0.1], [0.78, 0.4, 0.1], [0.5, 0.98, 0.1], [-0.62, 0.7, 0.1]]), "y", -0.1, 0.02, 0.03), shell), [0.55, 0.83, 0], [0.45, -0.06, 0], [0, 0, 1]), { mat: shell, h: 0.022, name: "shoulder plate" });
  const flap = poly([[-0.66, 0.02, 0.05], [0.66, 0.02, 0.05], [0.6, -0.56, 0.08], [0.34, -0.8, 0.08], [-0.34, -0.8, 0.08], [-0.6, -0.56, 0.08]]), hung2 = (s: Solid): Solid => move(turn(s, 0, 0, 0.09), 1.1, -0.42, 0);
  b.armor("pauldron", hung2(paint(extrude(flap, "x", -0.045, 0.045, 0.018), shell)), { mat: shell, h: 0.022, name: "shoulder flap" });
  b.frame("pauldron", add(
    paint(tube([[1.09, -0.4, -0.7], [1.09, -0.4, 0.7]], 0.055), steel), ...[-0.52, 0, 0.52].map((z) => paint(tube([[1.09, -0.4, z - 0.12], [1.09, -0.4, z + 0.12]], 0.078), gun)),
    hung2(add(paint(tube([[0.04, -0.54, -0.585], [0.04, -0.77, -0.33], [0.04, -0.77, 0.33], [0.04, -0.54, 0.585]], 0.03), lemon), ...[-0.5, -0.3, 0.3, 0.5].map((z) => aim(nut(0.03), [1, 0, 0], [0.045, -0.08, z])))),
    ...[[-0.3, -0.62], [0.1, -0.76], [-0.3, 0.62], [0.1, 0.76]].map(([u, z]) => aim(move(nut(0.035), u!, 0.02, -z!), [0.55, 0.83, 0], [0.45, -0.06, 0], [0, 0, 1])),
  ), { h: 0.016, name: "shoulder hinge" });
  for (const k of [1, -1]) b.frame(k > 0 ? "pauldronL" : "pauldronR", (k > 0 ? (q: Solid): Solid => q : flip)(hung2(fine(pose(fourteen(0.4, navy, 0.008), [0, 0, -k], [0, 1, 0], [k, 0, 0], [0.05, -0.38, 0]), 1))), { h: 0.016, name: "shoulder number" });
  b.frame("pauldron", paint(tube([[0.06, -0.24, 0], [0.45, -0.08, 0]], 0.13), frame), { mat: frame, h: 0.025, name: "shoulder yoke" });
  b.frame("chest", add(...[1, -1].map((k) => add(paint(tube([[k * 1.2, 1.36, 0], [k * 1.62, 1.6, 0]], 0.15), frame), paint(tube([[k * 1.32, 1.43, 0], [k * 1.44, 1.5, 0]], 0.19), steel)))), { mat: frame, h: 0.025, name: "shoulder struts" });
}
function arms(b: Blueprint): void {
  b.armor("shoulder", add(paint(UPPER.body({ out: -0.03 }), navy), panel(UPPER, [-0.1, -0.5, -1.3, -1.88], 7.04, 8.96, shell, 0.04, 0.08, 0.02), panel(UPPER, [-0.1, -0.5, -1.3, -1.88], 1.06, 2.94, shell, 0.04, 0.08, 0.02), panel(UPPER, [-0.5, -1.3, -1.88], 3.06, 4.94, stripe, 0.04, 0.08, 0.02)), { mat: shell, h: 0.022, name: "upper sleeve" });
  b.frame("shoulder", add(
    line(UPPER, -0.66, 7.04, 8.96, lemon, 0.024), line(UPPER, -0.66, 1.06, 2.94, lemon, 0.024), rivets(UPPER, [...level(-0.8, 7.2, 8.8, 4), ...level(-1.76, 7.2, 8.8, 4), ...level(-1.76, 1.2, 2.8, 4), ...level(-0.8, 1.2, 2.8, 4), ...upright(3.2, -0.7, -1.8, 4), ...upright(4.8, -0.7, -1.8, 4)], 0.04, 0.026),
  ), { h: 0.016, name: "sleeve stripes" });
  b.frame("elbow", add(
    line(FORE, -0.56, 7.04, 8.96, lemon, 0.024), line(FORE, -1.9, 7.04, 8.96, lemon, 0.024), line(FORE, -1.9, 1.06, 4.94, lemon, 0.024), rivets(FORE, [...level(-0.7, 7.2, 8.8, 4), ...level(-1.76, 7.2, 8.8, 4), ...level(-1.76, 3.2, 4.8, 4), ...level(-0.84, 3.2, 4.8, 4)], 0.04, 0.026), pin(FORE, louvre, -1.3, 4, 0.03),
  ), { h: 0.016, name: "cuff stripes" });
  b.frame("shoulder", add(
    move(add(turned([[0, -0.12], [0.3, -0.12], [0.3, 0.02, 0.02], [0.23, 0.07, 0.02], [0.12, 0.07], [0.1, 0.1, 0.01], [0, 0.1]], steel), paint(move(ring(0.245, 0.026, "y"), 0, 0.05, 0), lemon), fine(paint(around(move(cyl(0.024, 0, 0.09, "y", 0.006), 0, 0, 0.175), "y", 6), gun), 0)), 0, 0.37, 0),
    paint(ball(0.44), frame), paint(cyl(0.2, -2.3, -1.9, "y"), frame)), { mat: frame, h: 0.025, name: "shoulder ball" });
  b.frame("elbow", add(turnX(turned([[0, -0.34], [0.26, -0.34, 0.03], [0.31, -0.28, 0.03], [0.31, 0.28, 0.03], [0.26, 0.34, 0.03], [0, 0.34]], frame)), ...[1, -1].map((s) => aim(add(turned([[0, 0], [0.2, 0], [0.18, 0.06, 0.015], [0, 0.07]], steel)), [s, 0, 0], [s * 0.34, 0, 0]))), { mat: frame, h: 0.022, name: "elbow joint" });
  b.armor("elbow", add(paint(FORE.body({ out: -0.03 }), navy), panel(FORE, [-0.34, -0.9, -1.5, -2.06], 7.04, 8.96, shell, 0.04, 0.08, 0.02), panel(FORE, [-0.34, -0.9, -1.5, -2.06], 1.06, 2.94, shell, 0.04, 0.08, 0.02), panel(FORE, [-0.7, -0.9, -1.5, -2.06], 3.06, 4.94, shell, 0.04, 0.08, 0.02)), { mat: shell, h: 0.022, name: "fore sleeve" });
  hand(b, { k: 0.88, mat: frame, back: shell, knuckle: steel });
  const disc = pebble(0.5, 0.64, 0.13, { back: 0.13, pole: 40, veins: [[0.46, 0.52]] });
  b.armor("elbowR", add(...[-0.62, -1.14, -1.66].map((y) => aim(disc.body, unit([-1, 0.34, 0]), [-0.6, y, 0], [0, 1, 0]))), { mat: rock, h: 0.02, name: "throwing stones" });
  b.frame("elbowR", add(...[1, -1].map((s) => paint(tube([[-0.3, -0.3, s * 0.4], [-0.62, -0.36, s * 0.54], [-0.64, -1.9, s * 0.5], [-0.26, -2.0, s * 0.3]], 0.05), steel))), { mat: steel, h: 0.02, name: "stone rack" });
}
function lantern(b: Blueprint): void {
  const X = 0.8;
  b.armor("elbowL", move(add(
    turned([[0, 0.1], [0.22, 0.1, 0.05], [0.34, -0.12, 0.05], [0.4, -0.5], [0.4, -1.15], [0.32, -1.2], [0, -1.2]], navy), turned([[0.34, -1.15], [0.48, -1.2, 0.02], [0.48, -1.36, 0.02], [0.34, -1.4]], steel), turned([[0.34, -2.12], [0.5, -2.16, 0.02], [0.52, -2.34, 0.02], [0.38, -2.38]], lemon),
  ), X, -0.3, 0), { mat: navy, h: 0.022, name: "lamp housing" });
  b.frame("elbowL", move(add(paint(cyl(0.32, -2.3, -1.3, "y", 0.12), light), paint(around(tube([[0, -1.36, 0.44], [0, -1.75, 0.5], [0, -2.2, 0.46]], 0.04), "y", 6), steel), paint(box(0.1, 0.2, 0.18, 0.03), frame), paint(tube([[0, -0.42, 0.42], [0, 0.0, 0.42], [0, 0.26, 0.26], [0, 0.34, 0], [0, 0.26, -0.26], [0, 0.0, -0.42], [0, -0.42, -0.42]], 0.04), steel), ...[1, -1].map((k) => paint(move(cyl(0.07, -0.03, 0.05, "z", 0.01), 0, -0.42, k * 0.41), steel)), fine(paint(move(ring(0.402, 0.02, "y"), 0, -0.68, 0), lemon), 1), fine(paint(move(ring(0.402, 0.02, "y"), 0, -1.02, 0), lemon), 1)), X, -0.3, 0), { mat: light, h: 0.02, name: "lamp glass" });
  b.muzzles.lamp = { bone: "elbowL", at: [X, -2.95, 0] };
}

const THIGH = ribbed([octa(0.24, 0.42, 0.42, 0.36, 0.45), octa(-0.5, 0.74, 0.74, 0.58, 0.78), octa(-1.3, 0.72, 0.7, 0.57, 0.78), octa(-2.3, 0.54, 0.55, 0.49, 0.58), octa(-3.2, 0.43, 0.45, 0.42, 0.44)]);
const CALF = ribbed([octa(0.95, 0.42, 0.24, 0.24, -0.1, 0.42), octa(0.1, 0.72, 0.62, 0.54, 0.56), octa(-0.7, 0.78, 0.8, 0.66, 0.96), octa(-1.4, 0.74, 0.8, 0.65, 1.04), octa(-2.4, 0.58, 0.6, 0.52, 0.8), octa(-3.25, 0.43, 0.44, 0.4, 0.5)]);
function thighs(b: Blueprint): void {
  const Y = [-0.24, -0.5, -1.3, -2.3, -3.02];
  b.armor("hip", add(
    paint(THIGH.body({ out: -0.05 }), navy), panel(THIGH, [0.0, -0.5, -1.3, -2.0], 7.05, 8.95, shell, 0.08), panel(THIGH, [-2.07, -2.3, -3.0], 7.05, 8.95, shell, 0.055),
    panel(THIGH, Y, 1.05, 1.78, shell, 0.06), panel(THIGH, Y, 2.22, 2.95, shell, 0.06), panel(THIGH, [-0.36, -0.5, -1.3, -1.62], 3.05, 4.95, stripe, 0.05), panel(THIGH, [-1.69, -2.3, -2.72], 3.05, 4.95, shell, 0.06), panel(THIGH, [-0.6, -1.3, -2.3, -2.9], 6.05, 6.95, stripe, 0.03), panel(THIGH, [-0.6, -1.3, -2.3, -2.9], 5.05, 5.95, stripe, 0.03),
  ), { mat: shell, h: 0.025, name: "thigh plates" });
  b.frame("hip", add(
    line(THIGH, -2.035, 7.05, 8.95), line(THIGH, -1.655, 3.05, 4.95), paint(tube([-0.3, -0.5, -1.3, -2.3, -3.1].map((y) => THIGH.at(y, 2, 0.03)), 0.055), steel), ...[-0.36, -3.02].map((y) => pin(THIGH, paint(box(0.1, 0.07, 0.06, 0.02), lemon), y, 2, 0.02)),
    fine(add(...Array.from({ length: 12 }, (_, i) => pin(THIGH, paint(box(i % 3 ? 0.03 : 0.05, 0.012, 0.01, 0.003), vein), -0.62 - i * 0.2, 1.87, 0.0))), 0),
    rivets(THIGH, [...level(-0.36, 7.2, 8.8, 6), ...level(-1.86, 7.2, 8.8, 6)], 0.08), rivets(THIGH, [...upright(1.14, -0.5, -2.9, 9), ...upright(2.86, -0.5, -2.9, 9)], 0.06, 0.026),
    pin(THIGH, add(paint(extrude(poly([[-0.2, -0.13], [0.2, -0.13], [0.2, 0.13], [-0.2, 0.13]]), "y", -0.02, 0.03, 0.012), gun), ...[-0.07, 0, 0.07].map((z) => paint(move(turn(box(0.16, 0.012, 0.028, 0.004), 0.5, 0, 0), 0, 0.03, z), steel))), -2.2, 4, 0.06),
  ), { h: 0.016, name: "thigh rail and fittings" });
  b.frame("hip", add(paint(ball(0.44), frame), aim(add(turned([[0, -0.1], [0.38, -0.1], [0.38, 0.04, 0.02], [0.28, 0.1, 0.02], [0.14, 0.1], [0.12, 0.15, 0.012], [0, 0.15]], steel), paint(ring(0.29, 0.032), lemon), fine(paint(around(move(cyl(0.03, 0, 0.075, "y", 0.008), 0, 0, 0.33), "y", 8), gun), 0)), [1, 0, 0], [0.62, 0.02, 0]), paint(cyl(0.27, -3.8, -3.1, "y"), frame)), { mat: frame, h: 0.022, name: "hip joint" });
}
function shins(b: Blueprint): void {
  b.armor("knee", add(
    paint(CALF.body({ ys: [-1.62, -2.4, -3.25], out: -0.05 }), navy), panel(CALF, [0.9, 0.5, 0.1, -0.7, -0.98], 7.05, 8.95, shell, 0.1, 0.14, 0.03), panel(CALF, [-1.05, -1.4, -2.4, -3.18], 7.05, 8.95, shell, 0.07),
    panel(CALF, [0.0, -0.7, -1.4, -2.4, -3.18], 1.05, 1.95, stripe, 0.045), panel(CALF, [-0.1, -0.7, -1.4, -2.4, -3.12], 2.05, 2.95, shell, 0.065), panel(CALF, [0.0, -0.7, -1.4, -2.4, -3.18], 6.05, 6.95, stripe, 0.045), panel(CALF, [-0.2, -0.7, -1.4, -2.4, -3.12], 5.05, 5.95, shell, 0.05),
    panel(CALF, [-0.46, -0.7, -1.4, -2.26], 3.05, 4.95, shell, 0.08), panel(CALF, [-2.94, -3.18], 3.05, 4.95, shell, 0.07),
  ), { mat: shell, h: 0.025, name: "shin plates" });
  b.frame("knee", paint(CALF.body({ ys: [0.1, -0.7, -1.4, -1.6], out: -0.05 }), navy), { mat: navy, h: 0.025, name: "calf socket" });
  const cap = pebble(0.46, 0.68, 0.22, { back: 0.12, pole: 62, veins: [[0.4, 0.45], [0.475, 0.49]], egg: 0.12 });
  b.armor("knee", aim(mounted(cap, [50, 130, -50, -130], 0.045), [0, 0.1, 1], [0, 0.2, 0.86], [0, 1, 0]), { mat: rock, h: 0.02, name: "knee stone" });
  const vent = add(
    paint(extrude(poly([[-0.3, -0.33], [0.3, -0.33], [0.36, 0.33], [-0.36, 0.33]]), "y", -0.1, 0.02, 0.012), gun), ...[-0.2, -0.05, 0.1, 0.25].map((z) => paint(move(turn(box(0.29, 0.015, 0.06, 0.005), -0.6, 0, 0), 0, 0.03, z), steel)), paint(move(box(0.27, 0.012, 0.27), 0, 0.022, 0), heat),
  );
  b.frame("knee", add(
    line(CALF, -1.015, 7.05, 8.95), pin(CALF, vent, -2.6, 4, 0.03), ...Array.from({ length: 5 }, (_, i) => pin(CALF, fin(0.42 - i * 0.03, 0.46 - i * 0.055, 0.055), -0.62 - i * 0.36, 4, 0.08)),
    rivets(CALF, [...level(0.34, 7.3, 8.7, 4), ...level(-0.86, 7.2, 8.8, 6)], 0.1), rivets(CALF, [...level(-1.18, 7.2, 8.8, 6), ...level(-3.06, 7.3, 8.7, 4)], 0.07), rivets(CALF, [...upright(2.14, -0.3, -3.0, 9), ...upright(2.86, -0.3, -3.0, 9)], 0.065, 0.026), rivets(CALF, twinned8(upright(3.2, -0.6, -2.16, 5)), 0.08, 0.026),
  ), { h: 0.016, name: "calf finlets and vents" });
  b.frame("knee", add(
    turnX(turned([[0, -0.52], [0.38, -0.52, 0.03], [0.44, -0.44, 0.03], [0.44, 0.44, 0.03], [0.38, 0.52, 0.03], [0, 0.52]], frame)), ...[1, -1].map((s) => aim(add(turned([[0, -0.04], [0.34, -0.04], [0.34, 0.05, 0.02], [0.26, 0.1, 0.02], [0.12, 0.1], [0.1, 0.14, 0.01], [0, 0.14]], steel), paint(ring(0.26, 0.03), lemon)), [s, 0, 0], [s * 0.52, 0, 0])),
    paint(cyl(0.2, -3.9, -3.1, "y"), steel), ...[1, -1].map((s) => add(paint(tube([[s * 0.24, -3.0, -0.3], [s * 0.24, -3.55, -0.36]], 0.08), gun), paint(tube([[s * 0.24, -3.4, -0.34], [s * 0.24, -3.96, -0.4]], 0.045), steel))),
  ), { mat: frame, h: 0.022, name: "knee joint" });
  b.nozzle("knee", CALF.at(-2.6, 4, 0.12), unit([0, -0.55, -0.83]), 0.26, "leg");
}
const twinned8 = (list: readonly V2[]): V2[] => [...list, ...list.map(([y, a]): V2 => [y, 8 - a])];

const FZ = [-0.62, -0.3, 0.4, 1.2, 1.9, 2.5, 2.9] as const;
const foot = (v: readonly number[]): ((z: number) => number) => glide(FZ, v);
const FW = foot([0.2, 0.46, 0.6, 0.6, 0.46, 0.25, 0.05]), FL = foot([-0.82, -0.95, -0.98, -0.98, -0.95, -0.84, -0.66]), FT = foot([-0.68, -0.62, -0.6, -0.61, -0.61, -0.59, -0.6]);
const sole = (z: number): Slice => ({ at: z, p: Array.from({ length: 16 }, (_, i): Knot => {
  const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a), h = (FT(z) - FL(z)) / 2;
  return [c * FW(z), (FT(z) + FL(z)) / 2 + Math.sign(s) * Math.abs(s) ** 0.8 * h, 0];
}) });
const slab1 = (zs: readonly number[], mat: number): Solid => paint(loft("z", zs.map(sole), { steps: 2, c: 0 }), mat);
const grip1 = (z: number): Solid => add(...[1, -1].map((k) => paint(tube([[k * (FW(z) - 0.26), FT(z) + 0.03, z], [k * (FW(z) - 0.06), FT(z) + 0.02, z], [k * (FW(z) + 0.03), (FT(z) + FL(z)) / 2, z], [k * (FW(z) - 0.1), FL(z) + 0.01, z]], 0.06, { taper: 0.04 }), steel)));
const leaf = (list: readonly V2[], w: number, x: number, t = 0.07): Solid => {
  const u = list.map((_, i) => i / (list.length - 1)), z = glide(u, list.map((q) => q[0])), y = glide(u, list.map((q) => q[1]));
  return paint(extrude(poly(strip(Array.from({ length: 25 }, (_, i): V2 => [z(i / 24), y(i / 24)]), () => t)), "x", x - w / 2, x + w / 2, 0.015), steel);
};
function feet(b: Blueprint): void {
  const runner = (list: readonly V2[]): Solid => paint(extrude(poly(list), "x", -0.04, 0.04, 0.012), steel);
  b.armor("ankle", add(slab1([-0.62, -0.3, 0.1, 0.6, 1.02], rock), runner([[-0.5, -0.8], [-0.46, -0.98], [-0.3, -1.05], [1.02, -1.05], [1.02, -0.9]])), { mat: rock, h: 0.022, name: "sole stone" });
  const toe = (s: Solid): Solid => move(s, -TOE[0], -TOE[1], -TOE[2]);
  b.armor("toe", toe(add(slab1([1.06, 1.3, 1.52], rock), slab1([1.52, 1.62], vein), slab1([1.62, 1.68], rock), slab1([1.68, 1.72], vein), slab1([1.72, 1.9, 2.5, 2.9], rock), runner([[1.06, -0.9], [1.06, -1.05], [1.95, -1.05], [2.6, -0.88], [2.5, -0.76]]))), { mat: rock, h: 0.022, name: "toe stone" });
  b.frame("toe", toe(grip1(1.36)), { mat: steel, h: 0.02, name: "toe claws" });
  const hoop: readonly V2[] = [[0.86, -0.54], [0.3, -0.54], [-0.4, -0.52], [-0.98, -0.3], [-0.96, 0.06], [-0.5, 0.2], [0, 0.08]];
  b.frame("ankle", add(
    leaf(hoop, 0.19, 0.24), leaf(hoop, 0.19, -0.24), grip1(0.22), paint(move(box(0.4, 0.05, 0.14, 0.02), 0, -0.52, 0.62), gun), ...[1, -1].map((k) => fine(move(nut(0.045), k * 0.24, -0.46, 0.62), 0)),
    turnX(turned([[0, -0.44], [0.2, -0.44, 0.02], [0.2, -0.38, 0.02], [0.17, -0.36], [0.17, 0.36], [0.2, 0.38, 0.02], [0.2, 0.44, 0.02], [0, 0.44]], frame)), ...[1, -1].map((k) => aim(turned([[0, 0], [0.13, 0], [0.12, 0.05, 0.012], [0, 0.06]], lemon), [k, 0, 0], [k * 0.44, 0, 0])), paint(move(box(0.36, 0.05, 0.1, 0.015), 0, -0.36, -0.92), rubber),
  ), { mat: steel, h: 0.02, name: "running blades" });
  const GUARD = ribbed([
    { y: -0.56, p: [[0, 1.3, 1], [0.4, 0.78, 1], [0.44, 0.3, 1], [0.34, 0.3, 1], [0, 1.1, 1], [-0.34, 0.3, 1], [-0.44, 0.3, 1], [-0.4, 0.78, 1]] }, { y: -0.1, p: [[0, 0.86, 1], [0.36, 0.48, 1], [0.4, 0.12, 1], [0.32, 0.12, 1], [0, 0.72, 1], [-0.32, 0.12, 1], [-0.4, 0.12, 1], [-0.36, 0.48, 1]] },
    { y: 0.3, p: [[0, 0.66, 1], [0.27, 0.4, 1], [0.3, 0.2, 1], [0.24, 0.2, 1], [0, 0.54, 1], [-0.24, 0.2, 1], [-0.3, 0.2, 1], [-0.27, 0.4, 1]] },
  ]);
  b.armor("ankle", add(paint(GUARD.body({ ys: [-0.54, -0.1, 0.28], c: 0.02 }), shell), line(GUARD, -0.42, 0.05, 1.95, lemon, 0.02), line(GUARD, -0.42, 6.05, 7.95, lemon, 0.02)), { mat: shell, h: 0.02, name: "ankle bow" });
}

const REACH = 0.97 * LONG - BLADE;
const spine = (z: number): number => HK(-(REACH + z)) + 1.1;
const DEEP = glide([1.2, 3, 5, BLADE - 2.1, BLADE - 1.15, BLADE - 0.45, BLADE], [0.82, 0.94, 1.02, 0.98, 0.72, 0.38, 0.03]);
function board(b: Blueprint): void {
  const keen = (z: number): number => spine(z) - DEEP(z), low = (z: number): number => spine(z) - DEEP(z) * 0.62, zs = spread(1.2, BLADE - 1.25, 13), slope = (z: number): number => Math.atan2(low(z + 0.1) - low(z - 0.1), 0.2);
  const slot = (z: number, l: number): Shape => {
    const c = (spine(z) - 0.1 + low(z)) / 2, h = (spine(z) - 0.1 - low(z)) / 2 - 0.09;
    return move2(turn2(poly([[-l, -h, 0.07], [l - 0.12, -h, 0.07], [l, h, 0.07], [-l + 0.12, h, 0.07]]), slope(z)), z, c);
  };
  const plate = cut2(poly([...zs.map((z): V2 => [z, spine(z)]), ...zs.slice().reverse().map((z): V2 => [z, low(z) - 0.02])]), ...([[2.1, 0.44], [3.35, 0.5], [4.68, 0.5], [6.0, 0.44]] as const).map(([z, l]) => slot(z, l)));
  const wedge = (list: readonly number[], ink: readonly number[]): Solid => loft("z", list.map((z): Slice => ({ at: z, p: [[0.105, low(z), 1], [0.085, mix(low(z), keen(z), 0.4), 1], [0, keen(z), 1], [-0.085, mix(low(z), keen(z), 0.4), 1], [-0.105, low(z), 1]] })), { c: 0, ink });
  const tip = loft("z", ([[1.23, 1], [0.85, 1], [0.45, 0.85], [0.15, 0.55], [0, 0.15]] as const).map(([d, k]): Slice => {
    const z = BLADE - d, w = k * 0.105;
    return { at: z, p: [[w * 0.6, spine(z), 1], [w, mix(spine(z), keen(z), 0.14), 1], [w, mix(spine(z), keen(z), 0.62), 1], [0, keen(z), 1], [-w, mix(spine(z), keen(z), 0.62), 1], [-w, mix(spine(z), keen(z), 0.14), 1], [-w * 0.6, spine(z), 1]] };
  }), { c: 0, ink: [lemon, lemon, steel, steel, lemon, lemon, lemon] });
  const blade = add(
    paint(extrude(plate, "x", -0.105, 0.105, 0.02), slate), paint(wedge(zs, [slate, steel, steel, slate, slate]), slate), paint(tip, lemon), paint(tube(zs.map((z): V3 => [0, spine(z) + 0.01, z]), 0.075), navy),
    paint(extrude(poly([[1.0, spine(1.2) + 0.16, 0.05], [1.3, spine(1.2) + 0.12, 0.05], [1.42, -1.06, 0.06], [1.24, -1.16, 0.06], [1.02, -0.72, 0.05]]), "x", -0.2, 0.2, 0.04), navy),
  );
  const knuckle: V2[] = [[1.12, -0.9], [0.86, -0.86], [0.2, -0.66], [-0.6, -0.52], [-1.05, -0.36], [-1.16, -0.08]];
  const hilt = add(
    aim(turned([[0, -1.1], [0.15, -1.1, 0.02], [0.17, -0.98], [0.13, -0.6], [0.15, -0.1], [0.13, 0.4], [0.15, 0.95], [0.18, 1.05], [0, 1.05]], rubber), [0, 0, 1], [0, 0, 0]), ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((z) => fine(paint(move(ring(0.148, 0.024, "z"), 0, 0, z), lemon), 1)),
    paint(extrude(poly(strip(smooth(knuckle, 18), () => 0.06)), "x", -0.13, 0.13, 0.018), lemon), aim(turned([[0, -0.02], [0.19, -0.02, 0.02], [0.2, 0.08, 0.03], [0.1, 0.16, 0.02], [0, 0.17]], steel), [0, 0, -1], [0, 0, -1.08]),
  );
  for (const bone of ["blade", "keel"]) {
    const s = (q: Solid): Solid => (bone === "blade" ? q : turn(spin(q, 90), 0, -Math.PI / 2, 0));
    b.armor(bone, s(blade), { mat: slate, h: 0.02, name: "keel blade" });
    b.frame(bone, s(add(hilt, fine(add(...[1, -1].flatMap((k) => zs.slice(1, -1).map((z, i) => paint(move(box(0.006, i % 2 ? 0.05 : 0.09, 0.012), k * 0.107, low(z) + (i % 2 ? 0.05 : 0.09), z), vein)))), 0))), { mat: rubber, h: 0.02, name: "hilt" });
  }
  b.muzzles.blade = { bone: "blade", at: [0, spine(BLADE), BLADE] };
}

export function skimmer(b: Blueprint): void {
  const s = pebble(1.66, 1.42, 0.42, { back: 0.34, pole: 62, veins: [[0.36, 0.4], [0.425, 0.44], [0.66, 0.685]], egg: 0.12, crown: 3 });
  b.frame("stone", s.body, { h: 0.03, name: "skimming stone" });
}

export function drifter(b: Blueprint): void {
  const R = 1.46, globe = patch((u, v) => {
    const a = u * TAU, e = (v - 0.5) * Math.PI;
    return [Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R];
  }, { u: run(0, 1, 18), v: [[0], [0.1], [0.2, 1], [0.32, 1], [0.44], [0.56], [0.68, 1], [0.8, 1], [0.9], [1]], ring: true, ink: (_, v) => (v > 0.32 && v < 0.68 ? light : v > 0.2 && v < 0.8 ? eye : lemon) });
  const line = (way: number, i: number): Solid => tube(Array.from({ length: 9 }, (_, k): V3 => {
    const t = k / 8, e = mix(-1.22, 1.22, t), a = (i / 6 + way * t * 0.36) * TAU, q = R + 0.03;
    return [Math.sin(a) * Math.cos(e) * q, Math.sin(e) * q, Math.cos(a) * Math.cos(e) * q];
  }), 0.05);
  const cup: Dot[] = [[0, 1.3], [0.56, 1.3, 0.02], [0.6, 1.42, 0.02], [0.4, 1.66, 0.04], [0.22, 1.72, 0.02], [0, 1.72]];
  b.frame("lamp", add(
    globe, paint(add(...[0, 1, 2, 3, 4, 5].flatMap((i) => [line(1, i), line(-1, i + 0.5)])), navy), turned(cup, navy), turn(turned(cup, navy), Math.PI, 0, 0), ...[1.34, -1.34].map((y) => paint(move(ring(0.6, 0.055, "y"), 0, y, 0), lemon)),
    paint(tube([[-0.2, 1.66, 0], [-0.24, 1.98, 0], [0, 2.22, 0], [0.24, 1.98, 0], [0.2, 1.66, 0]], 0.06), steel), turned([[0, -2.44], [0.16, -2.42, 0.05], [0.3, -2.2, 0.1], [0.2, -1.84, 0.05], [0.08, -1.7], [0, -1.7]], rock),
  ), { h: 0.03, name: "drifting lamp" });
}

import { Blueprint } from "../blueprint.ts";
import { type Cover, type Girth, form, glide, hull, lined, pin, skin, trail, vane } from "../form.ts";
import { HARD, KIND, M, aim, cord, hand, squash } from "../kit.ts";
import { type Slice, type Solid, type V2, type V3, add, apart, around, ball, box, cyl, extrude, fine, flip, lathe, limb, loft, move, paint, poly, pose, ring, spline, sym, tube, turn } from "../sdf.ts";
import { type Dot, TAU, alongZ, cylm, screw, step, sub, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main, second: bone, accent: baleen, frame, steel, rubber, eye, heat, trim: brass, dark, gun, iron, extra: oak, more: oil, star: tar, inner: hair, wood: bark, rope } = M;

export const HARPOON = {
  ...HARD,
  [main]: { color: 0x741524, rough: 0.3, metal: 0 },
  [bone]: { color: 0xe6dcc3, rough: 0.5, metal: 0, kind: KIND.bone },
  [baleen]: { color: 0x33291f, rough: 0.34, metal: 0, kind: KIND.anod },
  [frame]: { color: 0x34343a, rough: 0.5, metal: 0.5 },
  [steel]: { color: 0xb0aca4, rough: 0.26, metal: 1 },
  [rubber]: { color: 0x1f1b1a, rough: 0.85, metal: 0 },
  [eye]: { color: 0x8fc23a, rough: 0.2, metal: 0, glow: 1 },
  [brass]: { color: 0xc09549, rough: 0.28, metal: 1 },
  [dark]: { color: 0x161211, rough: 0.7, metal: 0 },
  [gun]: { color: 0x2d3036, rough: 0.34, metal: 0.8 },
  [iron]: { color: 0x3b3d42, rough: 0.66, metal: 0.5, kind: KIND.cast },
  [oak]: { color: 0x8f7753, rough: 0.6, metal: 0, kind: KIND.wood },
  [oil]: { color: 0xdc8a1c, rough: 0.1, metal: 0, kind: KIND.prism },
  [tar]: { color: 0x3a2a20, rough: 0.8, metal: 0 },
  [hair]: { color: 0x94744a, rough: 0.8, metal: 0 },
  [bark]: { color: 0x6b4a30, rough: 0.72, metal: 0, kind: KIND.leather },
};

export default function harpoon(): Blueprint {
  const b = new Blueprint("harpoon", 17.4, HARPOON);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.992, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 1, 0]);
  b.joint("neck", "chest", [0, 3, 0.728]);
  b.joint("head", "neck", [0, 0.45, 0.25]);
  b.pair("pauldron", "chest", [2.576, 2.45, -0.104]);
  b.pair("shoulder", "chest", [3.584, 2, -0.104]);
  b.pair("elbow", "shoulder", [0.132, -2.55, 0]);
  b.pair("wrist", "elbow", [0, -2.862, 0.025]);
  b.pair("fingers", "wrist", [-0.068, -1.026, 0]);
  b.pair("tips", "fingers", [0, -0.798, 0]);
  b.pair("hip", "pelvis", [1.306, -0.4, 0]);
  b.pair("knee", "hip", [0.074, -3.692, 0.055]);
  b.pair("cuff", "hip", [0.074, -3.692, 0.055]);
  b.pair("ankle", "knee", [0.08, -3.7, -0.12]);
  b.pair("toe", "ankle", [0, -0.8, 1]);
  b.pair("skirtF", "pelvis", [0.754, 0.42, 0.987]);
  b.pair("skirtS", "pelvis", [1.619, 0.36, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -0.987]);
  b.joint("rack", "chest", [1.008, 2.2, -2.704]);
  b.joint("blade", "wristR", [0.57, -0.71, 0]);
  hips(b);
  skirts(b);
  chest(b);
  spine(b);
  trypots(b);
  rack(b);
  battery(b);
  head(b);
  spaulder(b);
  tub(b);
  tooth(b);
  arm(b);
  cannon(b);
  thigh(b);
  shin(b);
  foot(b);
  lance(b);
  b.muzzles.hand = { bone: "wristR", at: [0, -1, 0.3] };
  b.muzzles.palm = { bone: "elbowL", at: [CANNON, -2.9, 0] };
  b.muzzles.blade = { bone: "blade", at: [0, 0, 11.4] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 3.5] };
  return b;
}


type Round = (y: number) => number;
const cask = (r: Round, rows: readonly number[], n: number, o: { t?: number; gap?: number; mat?: number } = {}): Solid => {
  const t = o.t ?? 0.14, gap = o.gap ?? 0.016;
  const stave = loft("y", rows.map((y): Slice => {
    const R = r(y), k = Math.PI / n - gap / R, e = 0.032 / R, q = R - t;
    const at = (w: number, u: number): [number, number, number] => [Math.sin(w) * u, Math.cos(w) * u, 1];
    return { at: y, p: [at(-k, R - 0.03), at(e - k, R), [0, R, 0], at(k - e, R), at(k, R - 0.03), at(k, q), at(-k, q)] };
  }), { steps: 2, c: 0.02 });
  const staves = paint(around(stave, "y", n), o.mat ?? main), lo = rows[0]!, hi = rows.at(-1)!;
  return apart(staves, staves, turned([[r(lo) - t, lo], ...rows.map((y): Dot => [r(y), y]), [r(hi) - t, hi]], o.mat ?? main));
};
const hoop = (r: Round, y: number, w: number, mat: number = iron, high = 0.045): Solid => {
  const a = r(y - w / 2), c = r(y + w / 2);
  return paint(lathe(poly([[a - 0.05, y - w / 2], [a + high, y - w / 2, 0.014], [c + high, y + w / 2, 0.014], [c - 0.05, y + w / 2]]), "y"), mat);
};
const tall = (s: Solid, k: number): Solid => pose(s, [1, 0, 0], [0, k, 0], [0, 0, 1], [0, 0, 0]);
const helix = (rx: number, rz: number, y0: number, y1: number, n: number, start = 0, per = 14): V3[] => Array.from({ length: Math.round(n * per) + 1 }, (_, i): V3 => {
  const t = i / Math.round(n * per), a = start + t * n * TAU;
  return [Math.sin(a) * rx, y0 + (y1 - y0) * t, Math.cos(a) * rz];
});
const served = (r: number, y0: number, y1: number, d = 0.09, mat: number = tar, end = r): Solid => {
  const n = Math.max(1, Math.round((y1 - y0) / d)), w = (y1 - y0) / n;
  return paint(lathe(poly([[0, y0], ...Array.from({ length: n }, (_, i): Dot[] => {
    const q = r + ((end - r) * (i + 0.5)) / n;
    return [[q - 0.03, y0 + w * i], [q, y0 + w * (i + 0.28), 0.02], [q, y0 + w * (i + 0.72), 0.02], [q - 0.03, y0 + w * (i + 1)]];
  }).flat(), [0, y1]]), "y"), mat);
};
const lame = (r: number, a0: number, a1: number, t: number, mat: number = main): Solid => {
  const q = r - t, h = 1 - Math.cos((a1 - a0) / 2);
  const p = (d: number, a: number): V2 => [Math.sin(a) * d, Math.cos(a) * d];
  return turned([[...p(r, a1), 0, r * h], p(r, a0), [...p(q, a0), 0, -q * h], p(q, a1)] as Dot[], mat);
};
const slope = (y0: number, y1: number, k0: number, k1: number): Round => (y) => k0 + ((k1 - k0) * (y - y0)) / (y1 - y0);
const diamond = (at: number, w: number, t: number, x = 0, z = 0): Slice => ({ at, p: [[x, z + t, 1], [x + w, z, 1], [x, z - t, 1], [x - w, z, 1]] });

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.95, w: 0.5, f: 0.46, b: -0.46, c: 0.14 }, { y: -0.3, w: 0.84, f: 0.66, b: -0.66, c: 0.18 }, { y: 0.3, w: 0.92, f: 0.76, b: -0.76, c: 0.2 }]),
    cyl(0.34, -1.3, 1.3, "x", 0.03),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(turnX(add(cylm(0.56, -0.08, 0.1, iron), cylm(0.42, 0.08, 0.2, steel))), 0.8, -0.4, 0)), { h: 0.02, name: "hip caps" });
  const seat = form([{ y: -0.1, w: 1.16, f: 0.98, k: 0.98, e: 0.8 }, { y: 0.3, w: 1.26, f: 1.08, k: 1.08, e: 0.8 }, { y: 0.66, w: 1.2, f: 1.0, k: 1.0, e: 0.8 }]);
  b.armor("pelvis", add(
    paint(hull(seat, [-0.08, 0.3, 0.64]), main), paint(hull(seat, [0.44, 0.52, 0.58], 0.045), iron), paint(hull(seat, [0, 0.07, 0.14], 0.045), iron),
  ), { mat: main, h: 0.022, name: "girdle" });
  const wing = poly([[-0.02, 0.56], [0.13, 0.74, 0.06], [0.52, 0.86, 0.16], [0.98, 0.92, 0.12], [1.42, 0.82, 0.03], [1.26, 0.58, 0.16], [0.9, 0.3, 0.26], [0.48, 0.02, 0.24], [0.26, -0.34, 0.2], [0.19, -0.8, 0.12], [0.24, -1.12, 0.05], [-0.02, -1.16]].reverse() as Dot[]);
  const ridge: V3[] = [[0.1, 0.12, 0.11], [0.5, 0.42, 0.1], [0.92, 0.66, 0.08], [1.24, 0.76, 0.06]];
  b.armor("pelvis", move(turn(sym(turn(add(
    paint(extrude(wing, "z", -0.1, 0.11, 0.05), bone), paint(tube(ridge, 0.055, { taper: 0.02 }), bone),
  ), 0, 0.16, 0)), 0.04, 0, 0), 0, 0.04, 1.34), { mat: bone, h: 0.02, name: "flukes" });
  b.frame("pelvis", add(
    paint(move(tube([[0, -0.98, 0.06], [0, 0.02, 0.1], [0, 0.4, 0.08]], 0.08, { taper: 0.03 }), 0, 0.04, 1.36), bone),
    fine(sym(add(...[0.24, 0.42, 0.6].map((x, i) => move(turnZ(paint(tube([[0, 0, 0], [0.05, 0, -0.17 - i * 0.03]], 0.012), dark)), x + 0.1, 0.6 + i * 0.04, 1.425 - x * 0.16)))), 0),
  ), { h: 0.018, name: "stock" });
  b.frame("waist", add(
    paint(lathe(poly([[0, -0.42], [1.02, -0.42], [1.02, 0.66], [0.8, 0.9], [0, 0.9]]), "y"), tar),
    ...[cord(helix(1.1, 0.98, -0.3, 0.62, 4, 2.6), 0.135, { pitch: 0.95 })].map((s) => apart(s, s, squash(served(1.22, -0.42, 0.74, 0.29, rope), 0.9))),
  ), { h: 0.02, name: "whale line" });
}

const blade = (l: number, x: number, turnBy: number, z: number): Solid => move(turn(add(
  paint(extrude(poly([[0.17, 0.04, 0.02], [0.23, -l * 0.3, 0.3], [0.17, -l * 0.7, 0.3], [-0.05, -l, 0.03], [-0.19, -l * 0.72, 0.3], [-0.24, -l * 0.3, 0.3], [-0.21, 0.04, 0.02]].reverse() as Dot[]), "x", -0.03, 0.03, 0.014), baleen),
), 0, turnBy, 0), x, 0, z);
const beard = (l: number, x: number, turnBy: number, z: number): Solid => move(turn(
  paint(extrude(poly([[0.1, -l * 0.2], [0.08, -l * 0.7], [-0.06, -l - 0.16], [-0.26, -l * 0.78], [-0.34, -l * 0.66], [-0.27, -l * 0.2]].reverse() as Dot[]), "x", -0.012, 0.012), hair),
  0, turnBy, 0,
), x, 0, z);

interface Comb { n: number; pitch: number; lean: number; bow: number; long: (u: number) => number }
const comb = ({ n, pitch, lean, bow, long }: Comb): Solid => {
  const at = (i: number): [number, number, number, number] => {
    const u = i - (n - 1) / 2, v = u / ((n - 1) / 2);
    return [long(v), u * pitch, u * lean, -bow * v * v];
  };
  const row = (every: number): Solid => add(...Array.from({ length: n }, (_, i) => i).filter((i) => i % every === 0).map((i) => blade(...at(i))));
  const tufts = add(...Array.from({ length: n - 1 }, (_, i) => beard(...at(i + 0.5))));
  return add(apart(row(1), row(1), row(2)), fine(tufts, 1));
};
const gum = ({ n, pitch, bow }: Comb): Solid => {
  const half = ((n - 1) / 2) * pitch, path = (z: number, y: number): V3[] => [-1, -0.5, 0, 0.5, 1].map((v): V3 => [v * (half + 0.05), y, z - bow * v * v]);
  return add(paint(tall(tube(path(0.02, 0.03), 0.17), 0.8), bone), paint(tube(path(0.06, 0.17), 0.09), iron));
};

function skirts(b: Blueprint): void {
  const F: Comb = { n: 10, pitch: 0.135, lean: 0.045, bow: 0.12, long: (v) => 2.25 - 0.42 * v * v + 0.18 * v };
  const front = (s: Solid): Solid => move(turn(s, 0.05, 0.24, 0), 0.06, -0.12, 0.1);
  b.armor("skirtF", front(add(comb(F), gum(F))), { mat: baleen, h: 0.02, name: "baleen" });
  const W: Comb = { n: 13, pitch: 0.138, lean: 0.05, bow: 0.16, long: (v) => 2.65 - 0.5 * v * v - 0.22 * v };
  const side = (s: Solid): Solid => move(turn(turn(s, 0, Math.PI / 2, 0), 0, 0, 0.09), 0.1, -0.1, 0);
  b.armor("skirtS", side(add(comb(W), gum(W))), { mat: baleen, h: 0.02, name: "baleen" });
  const B: Comb = { n: 17, pitch: 0.138, lean: 0.05, bow: 0.22, long: (v) => 3.3 - 0.85 * v * v };
  const rear = (s: Solid): Solid => move(turn(turn(s, 0, Math.PI, 0), 0.13, 0, 0), 0, -0.1, -0.2);
  b.armor("skirtB", rear(add(comb(B), gum(B))), { mat: baleen, h: 0.02, name: "baleen" });
}

const TRUNK: Girth[] = [
  { y: -0.5, w: 1.14, f: 1.0, k: 0.94, e: 0.86 },
  { y: 0.1, w: 1.34, f: 1.2, k: 1.04, e: 0.86 },
  { y: 0.8, w: 1.76, f: 1.5, k: 1.26, e: 0.86, keel: 0.02 },
  { y: 1.5, w: 2.18, f: 1.72, k: 1.42, e: 0.84, keel: 0.06 },
  { y: 2.1, w: 2.38, f: 1.7, k: 1.44, e: 0.84, keel: 0.05 },
  { y: 2.6, w: 2.14, f: 1.4, k: 1.36, e: 0.88, z: 0.08 },
  { y: 3.0, w: 1.6, f: 1.0, k: 1.2, e: 0.95, z: 0.26 },
  { y: 3.2, w: 1.1, f: 0.74, k: 1.04, z: 0.36 },
];
const trunk = form(TRUNK);
const rear = (y: number): number => -trunk.at(y, Math.PI)[2];

function chest(b: Blueprint): void {
  b.armor("chest", paint(hull(trunk, [-0.5, -0.1, 0.4, 0.9, 1.5, 2.1, 2.6, 3.0, 3.18], -0.1), tar), { mat: tar, h: 0.03, name: "cask" });
  const belly = add(...[[-0.44, 0.04], [-0.04, 0.44], [0.36, 0.86]].map(([y0, y1]) => paint(hull(trunk, [y0!, (y0! + y1!) / 2, y1!], slope(y0!, y1!, 0.09, -0.02)), main)));
  b.armor("chest", add(apart(belly, belly, paint(hull(trunk, [-0.44, 0.2, 0.86], 0.04, 10), main)),
    paint(hull(trunk, [2.62, 2.86, 3.04, 3.2], -0.02), main)), { mat: main, h: 0.022, name: "strakes" });
  const y = [0.72, 1.1, 1.5, 1.95, 2.4, 2.78];
  const breast: Cover = { y, from: glide([0.72, 1.6, 2.78], [0.24, 0.25, 0.3]), to: glide([0.72, 1.15, 1.5, 2.1, 2.78], [1.36, 1.32, 1.18, 1.08, 1.16]), out: 0.08, t: 0.17, n: 12 };
  b.armor("chest", sym(lined(trunk, breast, main, bone, 0.045)), { mat: main, h: 0.022, name: "breast", marks: [{ key: "text/w/HARPOON", at: trunk.at(2.32, 0.66, 0.1), n: trunk.n(2.32, 0.66), w: 0.78, up: [0, 1, 0] }] });
  const back: Cover = { y: [1.16, 1.6, 2.1, 2.5, 2.8], from: glide([1.16, 1.6, 2.1, 2.8], [2.0, 2.06, 2.12, 2.06]), to: 2.96, out: 0.08, t: 0.16, n: 10 };
  b.armor("chest", sym(lined(trunk, back, main, bone, 0.045, false)), { mat: main, h: 0.022, name: "back plates" });
  b.frame("chest", sym(move(turnX(add(
    cylm(0.5, 1.6, 2.98, frame), cylm(0.76, 2.0, 2.36, iron), cylm(0.62, 2.34, 2.52, steel), served(0.58, 2.5, 3.0, 0.12, rubber),
    fine(around(move(screw(0.055), 0, 2.36, 0.69), "y", 10), 1),
  )), 0, 2, -0.104)), { h: 0.02, name: "trunnions" });
  const house = poly([[0, 0.8, 0.03], [0.42, 0.94, 0.08], [0.5, 1.5, 0.3], [0.46, 2.12, 0.08], [0.22, 2.34, 0.05], [0, 2.36], [-0.22, 2.34, 0.05], [-0.46, 2.12, 0.08], [-0.5, 1.5, 0.3], [-0.42, 0.94, 0.08]]);
  const zg = 1.96;
  b.frame("chest", add(
    paint(extrude(house, "z", 1.4, 1.84, 0.06), iron),
    paint(move(box(0.3, 0.5, 0.02, 0.01), 0, 1.54, 1.835), dark),
    fine(add(...[[0.34, 0.98], [0.37, 2.08]].map(([x, h]) => sym(move(turnZ(screw(0.045)), x!, h!, 1.84)))), 1),
    paint(move(cyl(0.2, 1.14, 1.92, "y"), 0, 0, zg), oil),
    ...[1, -1].map((k) => move(add(
      turned([[0, -0.02], [0.25, -0.02, 0.02], [0.27, 0.05, 0.03], [0.22, 0.13, 0.03], [0.13, 0.17], [0.12, 0.26, 0.03], [0, 0.27]].map(([r, q]) => [r!, q! * k, 0.02] as Dot), brass),
      paint(box(0.12, 0.1, 0.2, 0.03), iron),
    ), 0, k > 0 ? 1.92 : 1.14, zg - 0)),
    move(paint(around(move(cyl(0.024, 1.1, 1.96, "y"), 0, 0, 0.245), "y", 6, 0.52), brass), 0, 0, zg),
  ), { h: 0.016, name: "oil lamp" });
  const shield = extrude(poly([[0, 0.36, 0.05], [0.4, 0.16, 0.12], [0.5, -0.2, 0.1], [0.36, -0.36, 0.05], [0, -0.32, 0.1], [-0.36, -0.36, 0.05], [-0.5, -0.2, 0.1], [-0.4, 0.16, 0.12]]), "y", -0.1, 0.08, 0.04);
  b.armor("chest", pin(trunk, paint(shield, bone), 2.62, 0, 0.1), { mat: bone, h: 0.018, name: "breastbone", marks: [{ key: "scrim/k/star", at: trunk.at(2.66, 0, 0.18), n: trunk.n(2.62, 0), w: 0.44, up: [0, 1, 0] }] });
  const ANGLES = [Math.PI - 0.14, 2.4, 1.56, 1.02, 0.66];
  const RIBS = [[2.36, 2.0, 1.2, 0.96, 1.06], [1.84, 1.46, 0.76, 0.5, 0.58], [1.32, 0.98, 0.34, 0.08, 0.14], [0.82, 0.52, -0.06, -0.3, -0.26]];
  const cage = (steps: number): Solid => sym(paint(add(...RIBS.map((row) => tall(tube(trail(trunk, row.map((h, i): V2 => [h, ANGLES[i]!]), (t) => 0.13 + 0.05 * Math.sin(Math.PI * t) - 0.02 * t, steps).map(([x, h, z]): V3 => [x, h / 1.5, z]), 0.16, { taper: 0.03 }), 1.5))), bone));
  b.armor("chest", apart(cage(6), cage(3), cage(1)), { mat: bone, h: 0.02, name: "ribs" });
  const neckline = form([{ y: 0, w: 0.88, f: 0.84, k: 0.84 }, { y: 0.3, w: 0.92, f: 0.9, k: 0.9 }, { y: 0.66, w: 1.08, f: 1.06, k: 1.06 }]);
  const collar: Cover = { y: [0, 0.22, 0.44, 0.66], from: 0.52, to: TAU - 0.52, t: 0.12, n: 18 };
  b.armor("chest", move(turn(lined(neckline, collar, main, main, 0.066, false), 0.3, 0, 0), 0, 2.84, 0.62), { mat: main, h: 0.022, name: "collar" });
  const disc = (at: number): Solid => move(turned([[0, -0.14], [0.42, -0.14, 0.05], [0.34, 0, 0.08], [0.42, 0.14, 0.05], [0, 0.14]], bone), 0, at, 0);
  b.frame("neck", add(paint(cyl(0.3, -0.5, 0.5, "y"), rubber), disc(-0.26), disc(0.1), disc(0.42)), { h: 0.02, name: "neck" });
}

function spine(b: Blueprint): void {
  const vertebra = add(
    turned([[0, -0.27], [0.37, -0.27, 0.05], [0.28, 0, 0.14], [0.37, 0.27, 0.05], [0, 0.27]], bone),
    paint(extrude(poly([[-0.18, -0.22, 0.05], [-0.56, -0.26, 0.1], [-0.98, -0.42, 0.06], [-1.06, -0.22, 0.08], [-0.66, 0.1, 0.12], [-0.18, 0.22, 0.05]]), "x", -0.08, 0.08, 0.04), bone),
    paint(sym(extrude(poly([[0.2, 0.16, 0.04], [0.2, -0.15, 0.04], [0.62, -0.1, 0.08], [1.0, -0.2, 0.08], [1.06, 0.08, 0.08], [0.7, 0.2, 0.1]]), "z", -0.09, 0.06, 0.04)), bone),
  );
  const rows = [[0.1, 0.82], [0.78, 0.98], [1.46, 1.06], [2.14, 1.0], [2.74, 0.84]] as const;
  const seat = (y: number, s: Solid): Solid => move(turn(s, Math.atan((rear(y + 0.05) - rear(y - 0.05)) / 0.1), 0, 0), 0, y, -rear(y) - 0.14);
  b.armor("chest", add(...rows.map(([y, k]) => seat(y, pose(vertebra, [k, 0, 0], [0, k, 0], [0, 0, k], [0, 0, 0])))), { mat: bone, h: 0.02, name: "vertebrae" });
  b.frame("chest", add(...[0.44, 1.12, 1.8, 2.45].map((y) => seat(y, paint(cyl(0.27, -0.12, 0.12, "y", 0.03), tar)))), { h: 0.02, name: "discs" });
  const outline = spline([[0.02, 1.16], [-0.15, 0.56], [-0.17, -0.1], [-0.04, -0.82], [0.24, -0.98], [0.72, -0.54], [1.25, -0.32], [1.62, -0.38], [1.84, -0.12], [1.84, 0.2], [1.6, 0.38], [1.14, 0.44], [0.62, 0.86], [0.28, 1.24]], true, 3);
  const scapula = add(
    paint(extrude(poly(outline), "z", -0.06, 0.06, 0.035), bone),
    paint(tube([[-0.02, 0.5, -0.05], [0.7, 0.26, -0.13], [1.3, 0.08, -0.13], [1.8, 0.02, -0.04]], 0.085, { taper: 0.12 }), bone),
    paint(tube([[0.1, -0.86, -0.04], [0.8, -0.4, -0.07], [1.5, -0.14, -0.06]], 0.05), bone),
  );
  b.armor("chest", sym(move(turn(scapula, 0.04, -0.42, 0.3), 0.8, 1.42, -1.88)), { mat: bone, h: 0.02, name: "scapulae" });
}

function trypots(b: Blueprint): void {
  const out = unit([0, -0.88, -0.48]), up: V3 = [0, -out[1], -out[2]], mouth: V3 = [1.12, -0.66, -2.558];
  const put = (s: Solid): Solid => sym(aim(s, up, mouth));
  b.armor("chest", put(add(
    turned([[0.54, 0.02], [0.72, 0, 0.03], [0.76, 0.08, 0.03], [0.68, 0.15, 0.04], [0.72, 0.42, 0.2], [0.66, 0.78, 0.2], [0.44, 1.1, 0.15], [0, 1.2], [0, 1.02], [0.36, 0.94], [0.52, 0.72], [0.58, 0.42], [0.54, 0.14]], iron),
    turned([[0.66, 0.44], [0.745, 0.44, 0.012], [0.745, 0.5, 0.012], [0.66, 0.5]], iron), turned([[0.62, 0.62], [0.72, 0.62, 0.012], [0.715, 0.67, 0.012], [0.62, 0.67]], iron),
    fine(paint(sym(move(turnZ(ring(0.17, 0.05, "y")), 0.78, 0.22, 0)), iron), 1),
    fine(paint(around(move(turn(limb([{ y: 0, w: 0.1, f: 0.1, b: -0.1, c: 0.04 }, { y: 0.34, w: 0.07, f: 0.07, b: -0.07, c: 0.03 }]), 0.3, 0, 0), 0, 0.98, 0.36), "y", 3), iron), 1),
  )), { mat: iron, h: 0.02, name: "try-pots" });
  b.frame("chest", put(add(
    paint(lathe(poly([[0, 0.98], [0.34, 0.9], [0.5, 0.7], [0.55, 0.42], [0.5, 0.3], [0.3, 0.52], [0, 0.58]]), "y"), heat),
    fine(paint(add(around(move(box(0.03, 0.03, 0.27, 0.01), 0, 0.2, 0.27), "y", 6), move(ring(0.3, 0.035, "y"), 0, 0.2, 0)), steel), 1),
  )), { h: 0.018, name: "grate" });
  const root = step(mouth, up, 1.1), wall: V3 = [1.02, 0.82, -1.2];
  b.frame("chest", sym(add(
    paint(tube([root, [1.1, 0.62, -1.86], wall], 0.22), frame),
    aim(add(cylm(0.38, -0.05, 0.1, iron), around(move(screw(0.045), 0, 0.1, 0.3), "y", 6)), sub(root, wall), step(wall, unit(sub(root, wall)), 0.14)),
    aim(cylm(0.32, -0.1, 0.12, steel), up, step(mouth, up, 1.22)),
  )), { h: 0.02, name: "pot arms" });
  b.nozzle("chest", mouth, out, 0.48, "back");
  b.nozzle("chest", [-mouth[0], mouth[1], mouth[2]], out, 0.48, "back");
}

type Head = "flued" | "toggle";
function spare(kind: Head, low: number): Solid {
  const arrow = poly([[0, 7.6, 0.02], [-0.24, 6.9, 0.4], [-0.5, 6.1, 0.4], [-0.86, 5.0, 0.02], [-0.42, 5.44, 0.15], [-0.14, 5.5], [0.14, 5.5], [0.42, 5.44, 0.15], [0.86, 5.0, 0.02], [0.5, 6.1, 0.4], [0.24, 6.9, 0.4]]);
  const leaf = poly([[0.1, 7.2, 0.02], [-0.22, 6.5, 0.15], [-0.4, 5.7, 0.2], [-0.62, 4.96, 0.02], [-0.18, 5.34, 0.1], [0.16, 5.2, 0.05], [0.34, 5.6, 0.1], [0.34, 6.3, 0.2]]);
  return add(
    turned([[0, low], [0.1, low, 0.03], [0.14, low + 0.3], [0.15, 1.6], [0.13, 2.7], [0, 2.7]], bark),
    turned([[0, low - 0.06], [0.16, low - 0.06, 0.03], [0.17, low + 0.16, 0.02], [0, low + 0.16]], iron),
    turned([[0, 2.5], [0.17, 2.5, 0.02], [0.2, 2.62, 0.02], [0.2, 2.9], [0.11, 3.5], [0, 3.5]], iron),
    served(0.2, 1.9, 2.5, 0.1),
    turned([[0, 3.4], [0.085, 3.4], [0.075, 5.5], [0, 5.5]], steel),
    paint(extrude(kind === "flued" ? arrow : leaf, "z", -0.085, 0.085, 0.07), steel),
    kind === "toggle" ? add(turnZ(cylm(0.09, -0.13, 0.13, brass), [0.06, 5.75, 0]), paint(sym(move(box(0.07, 0.3, 0.035, 0.015), 0.0, 5.6, 0.1)), iron), paint(move(box(0.07, 0.3, 0.035, 0.015), 0, 5.6, -0.1), iron)) : null,
  );
}

function rack(b: Blueprint): void {
  b.frame("chest", add(
    paint(tube([[0.96, 2.1, -1.5], [1.0, 2.2, -2.3]], 0.25), frame),
    aim(add(cylm(0.44, -0.06, 0.08, iron), around(move(screw(0.05), 0, 0.08, 0.34), "y", 6)), [0, 0, -1], [0.98, 2.14, -1.92]),
  ), { h: 0.02, name: "rack step" });
  b.frame("rack", add(
    paint(box(0.34, 0.5, 0.26, 0.07), iron), move(turnZ(cylm(0.3, -0.06, 0.1, steel)), 0, 0, 0.24),
    ...[-0.32, 0.32].map((y) => paint(move(box(0.84, 0.07, 0.1, 0.03), 0, y, -0.12), iron)),
  ), { h: 0.02, name: "rack block" });
  const at = (y: number, w: number, d: number, x = 0, z = 0): Slice => ({ at: y, p: [[x, z + d], [x + w, z], [x, z - d], [x - w, z]] });
  const back = -0.42;
  const teeth = (every: number): Solid => sym(add(...Array.from({ length: 9 }, (_, i) => i).filter((i) => i % every === 0).map((i) => {
    const y = 0.36 + i * 0.46, k = 1 - i * 0.05;
    return move(turn(lathe(poly([[0, -0.06], [0.1 * k, -0.06], [0.095 * k, 0.12], [0.055 * k, 0.32], [0.012, 0.42], [0, 0.42]]), "y"), 0.12, 0, -1.2), 0.2 - i * 0.013, y, back - (i > 5 ? (i - 5) * 0.05 : 0));
  })));
  b.armor("rack", add(
    paint(loft("y", [at(-0.7, 0.36, 0.2, 0, back), at(0.2, 0.29, 0.22, 0, back), at(1.6, 0.22, 0.19, 0, back), at(3.2, 0.17, 0.15, 0, back - 0.06), at(4.5, 0.11, 0.1, 0, back - 0.2), at(4.9, 0.03, 0.03, 0, back - 0.27)], { steps: 3 }), bone),
    paint(sym(loft("y", [at(-2.7, 0.04, 0.1, 0.98, back + 0.1), at(-2.4, 0.09, 0.34, 0.9, back + 0.05), at(-1.5, 0.1, 0.44, 0.56, back), at(-0.7, 0.13, 0.3, 0.24, back), at(-0.2, 0.12, 0.2, 0.14, back)], { steps: 3 })), bone),
    paint(apart(teeth(1), teeth(1), teeth(2)), bone),
  ), { mat: bone, h: 0.02, name: "jawbone" });
  const lash = (y: number, w: number, d: number): Solid => add(...[0, 1, 2].map((i) => move(squash(ring(w, 0.055, "y"), d / w), 0, y + i * 0.11, back + 0.12)));
  b.armor("rack", add(
    move(turn(spare("flued", -4.1), 0, 0.5, -0.045), 0.56, 0, -0.1), move(turn(spare("toggle", -4.0), 0, -0.4, 0.03), -0.54, -1.25, -0.08),
  ), { mat: steel, h: 0.02, name: "irons" });
  b.frame("rack", paint(add(lash(0.5, 0.78, 0.5), lash(-0.78, 0.84, 0.5)), M.rope), { h: 0.02, name: "lashings" });
}

const BARREL = [1.66, 1.8, 1.86, 1.8, 1.62].map((l, i) => {
  const a = 0.06 + i * 0.085, d = unit([-Math.sin(a), Math.cos(a), -0.2]);
  return { l, d, at: [-0.98 - i * 0.35, 2.62 - i * 0.035, -1.62 + i * 0.05] as V3 };
});
function battery(b: Blueprint): void {
  const each = (f: (l: number, i: number) => Solid): Solid => add(...BARREL.map(({ l, d, at }, i) => aim(f(l, i), d, at)));
  const on = (i: number, h: number, back = 0): V3 => {
    const { at, d } = BARREL[i]!, p = step(at, d, h);
    return [p[0], p[1], p[2] - back];
  };
  b.armor("chest", each((l) => add(
    turned([[0.105, l - 0.5], [0.15, l - 0.5], [0.15, 0.1], [0.15, l - 0.16], [0.2, l - 0.13, 0.02], [0.2, l - 0.03, 0.02], [0.165, l, 0.015], [0.105, l]].filter(([, y]) => y !== 0.1) as Dot[], brass),
    turned([[0, 0.12], [0.15, 0.12], [0.15, l - 0.48], [0, l - 0.48]], brass), ...[0.36, 0.64].map((k) => turned([[0.1, l * k - 0.045], [0.172, l * k - 0.045, 0.012], [0.172, l * k + 0.045, 0.012], [0.1, l * k + 0.045]], brass)),
  )), { mat: brass, h: 0.018, name: "bomb gun barrels" });
  b.armor("chest", each((l) => add(
    turned([[0, l - 0.5], [0.075, l - 0.5], [0.075, l + 0.06], [0, l + 0.06]], tar), turned([[0, l + 0.02], [0.095, l + 0.02, 0.01], [0.095, l + 0.13, 0.01], [0, l + 0.13]], main),
    paint(loft("y", [diamond(l + 0.12, 0.085, 0.085), diamond(l + 0.24, 0.12, 0.12), diamond(l + 0.62, 0.012, 0.012)], { steps: 1, linear: true }), steel),
  )), { mat: steel, h: 0.018, name: "bomb lances" });
  b.frame("chest", add(
    each(() => add(turned([[0, -0.16], [0.1, -0.16, 0.02], [0.13, -0.08, 0.02], [0.19, -0.02, 0.03], [0.2, 0.2, 0.02], [0.14, 0.24], [0, 0.24]], iron), fine(paint(move(box(0.045, 0.1, 0.05, 0.015), 0, 0.1, 0.21), gun), 1))),
    ...[0.5, 1.12].map((h) => add(
      paint(tube(BARREL.map((_, i) => on(i, h, 0.17)), 0.062), iron), paint(tube(BARREL.map((_, i) => on(i, h, -0.17)), 0.05), iron),
      ...[0, 4].map((i) => paint(tube([on(i, h, 0.17), [on(i, h)[0] + (i ? -0.2 : 0.2), on(i, h)[1], on(i, h)[2]], on(i, h, -0.17)], 0.055), iron)),
    )),
    paint(tube([on(1, 0.5, -0.17), [-1.36, 2.72, -1.0]], 0.13), frame), paint(tube([on(3, 0.5, -0.17), [-1.72, 2.5, -0.9]], 0.13), frame),
    fine(add(...BARREL.map((_, i) => {
      const [x, y, z] = on(i, -0.14);
      return paint(tube([[x, y, z], [x * 0.96 - 0.05, y - 0.14, z - 0.1], [-1.66 + (x + 1.68) * 0.3, 2.12, -1.98]], 0.026), rope);
    })), 1),
    cord([[-1.66, 2.16, -1.98], [-1.68, 1.9, -2.06], [-1.72, 1.62, -2.04]], 0.05), move(turnZ(turned([[0, -0.2], [0.05, -0.2, 0.03], [0.07, -0.08, 0.03], [0.05, 0, 0.02], [0.07, 0.08, 0.03], [0.05, 0.2, 0.03], [0, 0.2]], bone)), -1.72, 1.58, -2.04),
  ), { h: 0.018, name: "bomb gun rack" });
  BARREL.forEach((_, i) => {
    b.muzzles[`lance${i + 1}`] = { bone: "chest", at: on(i, BARREL[i]!.l + 0.1) };
  });
}

const STATION = [-2.36, -2.24, -1.95, -1.5, -0.95, -0.35, 0.3, 0.85, 1.15, 1.33, 1.42];
const crest = glide(STATION, [0.06, 0.2, 0.52, 1.06, 1.6, 1.86, 1.86, 1.52, 1.22, 1.08, 1.03]);
const beam = glide(STATION, [0.2, 0.52, 0.92, 1.12, 1.14, 1.08, 1.06, 1.0, 0.82, 0.52, 0.22]);
const sheer = glide(STATION, [-0.06, -0.08, -0.06, 0.12, 0.4, 0.66, 0.84, 0.93, 0.96, 0.98, 0.99]);
const PROFILE = [[0, 0], [0.4, 0.07], [0.72, 0.3], [0.85, 0.62], [1, 1]] as const;
const onHat = (z: number, i: number, out = 0): V2 => {
  const [u, v] = PROFILE[i]!, top = crest(z) + out, w = beam(z) + out;
  return [w * u, top - (top - sheer(z)) * v];
};
const hat = (zs: readonly number[], out: number, t: number): Solid => loft("z", zs.map((z): Slice => {
  const o = PROFILE.map((_, i): [number, number, number] => [...onHat(z, i, out), i === 4 ? 1 : 0]);
  const [, p1, p2, p3, p4] = o as [number, number, number][];
  return { at: z, p: [...o, [p4![0] - t, p4![1], 1], [p3![0] - t, p3![1], 0], [p2![0] - t * 0.8, p2![1] - t * 0.6, 0], [p1![0], p1![1] - t, 0], [0, o[0]![1] - t, 0]] };
}), { mirror: "u", steps: 4, c: 0.02 });
const arch = (z: number, out: number): V3[] => {
  const side = spline(PROFILE.map((_, i) => onHat(z, i, out)), false, 4);
  return [...side.slice(1).reverse().map(([x, y]): V3 => [-x, y, z]), ...side.map(([x, y]): V3 => [x, y, z])];
};

const FACE: Girth[] = [
  { y: -0.62, w: 0.36, f: 0.62, k: 0.34, keel: 0.05 },
  { y: -0.3, w: 0.56, f: 0.82, k: 0.44, keel: 0.08 },
  { y: 0.1, w: 0.72, f: 0.96, k: 0.56, keel: 0.1 },
  { y: 0.5, w: 0.82, f: 1.04, k: 0.68, keel: 0.12 },
  { y: 0.9, w: 0.88, f: 1.02, k: 0.78, keel: 0.1 },
  { y: 1.3, w: 0.8, f: 0.8, k: 0.8 },
];
const face = form(FACE);
const jaw = (a: number): number => -0.5 + 0.86 * (Math.abs(a) / 1.72) ** 1.9;

function head(b: Blueprint): void {
  b.frame("head", add(
    paint(hull(face, [-0.5, -0.2, 0.2, 0.6, 1.0, 1.36], -0.16), frame),
    sym(move(turnX(add(cylm(0.3, -0.12, 0.08, iron), cylm(0.2, 0.06, 0.14, brass))), 0.84, 0.42, -0.1)),
    paint(cyl(0.42, -0.5, 0.1, "y"), rubber),
  ), { h: 0.02, name: "skull" });
  const tilt = (s: Solid): Solid => turn(s, 0.05, 0, 0);
  const strap = (y: readonly number[], from: number, to: number, out = 0.05): Solid => skin(face, { y, from, to, out, t: 0.16, n: 14, c: 0.03 });
  b.armor("head", tilt(paint(add(strap([0.74, 0.88, 1.02], -1.74, 1.74, 0.08), strap([0.36, 0.5, 0.66], -1.74, 1.74), sym(strap([0.63, 0.7, 0.77], 1.06, 1.74))), bone)), { mat: bone, h: 0.018, name: "snow goggles" });
  b.frame("head", tilt(add(
    paint(skin(face, { y: [0.6, 0.7, 0.8], from: -1.14, to: 1.14, out: -0.07, t: 0.06, n: 12 }), eye),
    fine(paint(add(...[0.42, 0.46].map((y) => tube(trail(face, [[y, -1.5], [y, -0.7], [y, 0], [y, 0.7], [y, 1.5]], 0.052, 5), 0.01))), dark), 0),
  )), { h: 0.016, name: "slit" });
  b.armor("head", paint(add(...Array.from({ length: 15 }, (_, i) => {
    const a = (i - 7) * 0.19, lo = jaw(a) + 0.02;
    return vane(face, [lo, (lo + 0.4) / 2, 0.42], a, 0.028, -0.14, (y) => 0.05 - 0.05 * Math.max(0, 0.1 - y));
  })), baleen), { mat: baleen, h: 0.016, name: "baleen mask" });
  b.armor("head", paint(tall(tube(trail(face, Array.from({ length: 13 }, (_, i): V2 => {
    const a = (i - 6) * 0.29;
    return [jaw(a), a];
  }), 0.02, 2).map(([x, y, z]): V3 => [x, y / 1.35, z]), 0.085), 1.35), bone), { mat: bone, h: 0.018, name: "jaw" });
  const T = 0.09, R = 0.052;
  const shells = add(hat([-1.0, -0.95, -0.35, 0.3, 0.85, 1.15, 1.25, 1.33, 1.38, 1.42], 0, T), hat([-1.66, -1.5, -0.95, -0.85], -0.045, T), hat([-2.36, -2.3, -2.24, -2.12, -1.95, -1.5, -1.45], -0.09, T));
  b.armor("head", paint(apart(shells, shells, hat([-2.36, -1.95, -1.2, -0.35, 0.5, 1.15, 1.42], -0.02, 0.14)), main), { mat: main, h: 0.02, name: "sou'wester" });
  const lip = (z: number, out: number): V3 => [Math.max(0, beam(z) + out - T / 2), sheer(z), z];
  const span2 = (from: number, to: number, n: number, out: number): V3[] => Array.from({ length: n + 1 }, (_, i) => lip(from + ((to - from) * i) / n, out));
  const over = (list: readonly V3[]): V3[] => [...list, ...list.slice().reverse().map(([x, y, z]): V3 => [-x, y, z])];
  b.armor("head", paint(add(
    tube(over([...span2(-0.98, 1.0, 14, 0), ...span2(1.03, 1.42, 12, 0)]), R), sym(tube(span2(-1.64, -1.02, 6, -0.045), R)), tube(over([...span2(-1.68, -2.1, 5, -0.09), ...span2(-2.12, -2.36, 10, -0.09)]), R),
    tube(arch(-1.0, -0.04), 0.045), tube(arch(-1.66, -0.085), 0.045),
  ), bone), { mat: bone, h: 0.018, name: "hat piping" });
  const comb2 = (from: number, to: number, out: number): Solid => tube(Array.from({ length: 21 }, (_, i): V3 => {
    const z = from + ((to - from) * i) / 20;
    return [0, crest(z) + out, z];
  }), 0.06);
  const line = (k: number, from: number, to: number): Solid => tube(Array.from({ length: 25 }, (_, i): V3 => {
    const z = from + ((to - from) * i) / 24, p = spline(PROFILE.map((_, j) => onHat(z, j, 0.006)), false, 4)[k]!;
    return [p[0], p[1], z];
  }), 0.013);
  b.frame("head", add(
    paint(comb2(-0.92, 1.3, 0), main), paint(comb2(-1.6, -1.06, -0.045), main), paint(comb2(-2.28, -1.72, -0.09), main),
    fine(paint(sym(line(6, -0.92, 1.2)), dark), 1),
    fine(sym(add(...[[-0.82, 0], [-1.5, -0.045]].flatMap(([z, out]) => [3, 7, 11].map((k) => {
      const p = spline(PROFILE.map((_, j) => onHat(z!, j, out)), false, 4), q = p[k]!, r = p[k + 1]!, d = unit([-(r[1] - q[1]), r[0] - q[0], 0]);
      return aim(screw(0.04), d, [q[0], q[1], z!]);
    })))), 1),
  ), { h: 0.018, name: "hat seams" });
}

const BALL: V3 = [1.008, -0.45, 0];
const LEAN = unit([0.56, 0.83, 0]);
function spaulder(b: Blueprint): void {
  const put = (s: Solid): Solid => aim(squash(s, 1.1), LEAN, BALL);
  const bead = (r: number, a: number): Solid => paint(move(ring(Math.sin(a) * (r - 0.055), 0.058, "y"), 0, Math.cos(a) * (r - 0.055), 0), bone);
  b.armor("pauldron", put(add(lame(1.4, 0, 0.7, 0.11), lame(1.31, 0.56, 1.14, 0.11), lame(1.22, 1.0, 1.6, 0.11))), { mat: main, h: 0.022, name: "spaulder" });
  b.armor("pauldron", put(add(bead(1.4, 0.7), bead(1.31, 1.14), bead(1.22, 1.6))), { mat: bone, h: 0.02, name: "spaulder beads" });
  b.frame("pauldron", put(add(
    fine(add(...[[1.4, 0.56], [1.31, 1.0], [1.22, 1.46]].map(([r, a]) => around(aim(screw(0.04), [0, Math.cos(a!), Math.sin(a!)], [0, Math.cos(a!) * r!, Math.sin(a!) * r!]), "y", 14))), 1),
    turned([[0, 1.3], [0.3, 1.34, 0.02], [0.3, 1.44, 0.03], [0.2, 1.49, 0.02], [0, 1.5]], iron),
    paint(cyl(0.3, 0.3, 1.12, "y"), frame),
  )), { h: 0.018, name: "spaulder pin" });
}

function tub(b: Blueprint): void {
  const n = unit([0.95, 0.31, 0]), at = step(BALL, n, 0.86);
  const seat = (s: Solid): Solid => aim(s, n, at);
  const wide: Round = (y) => 1.3 + 0.16 * y;
  b.armor("pauldronL", seat(add(
    cask(wide, [0, 0.42, 0.84], 20, { t: 0.11 }), paint(lathe(poly([[0, 0.02], [1.24, 0.02], [1.27, 0.5], [0, 0.5]]), "y"), tar),
  )), { mat: main, h: 0.022, name: "line tub" });
  b.armor("pauldronL", seat(add(hoop(wide, 0.13, 0.17), hoop(wide, 0.66, 0.15))), { mat: iron, h: 0.02, name: "tub hoops" });
  const flake = Array.from({ length: 90 }, (_, i): V3 => {
    const t = i / 89, a = t * TAU * 4, r = 1.16 - 0.82 * t;
    return [Math.sin(a) * r, 0.62 - 0.05 * t, Math.cos(a) * r];
  });
  b.armor("pauldronL", seat(paint(cyl(1.2, 0.4, 0.56, "y"), rope)), { mat: rope, h: 0.03, name: "tub fill" });
  b.frame("pauldronL", seat(add(
    ...[cord(flake, 0.135, { pitch: 0.86 })].map((s) => apart(s, s, turned([[0, 0.5], ...[0.42, 0.7, 0.98, 1.26].flatMap((r): Dot[] => [[r - 0.14, 0.68], [r, 0.58]]).reverse()], rope))),
    turned([[0, 0.5], [0.24, 0.5], [0.24, 0.66, 0.03], [0.17, 0.78, 0.04], [0, 0.8]], bone),
  )), { h: 0.02, name: "flemish coil" });
  b.frame("pauldronL", seat(cord([[0.1, 0.66, -1.05], [0.06, 0.92, -1.3], [0.02, 0.98, -1.5], [-0.04, 0.7, -1.62], [-0.08, 0.2, -1.6], [-0.1, -0.3, -1.42]], 0.1)), { h: 0.02, name: "line end" });
  const tag = step([0, 0.42, 0], [-1, 0, 0], wide(0.42) + 0.085), seen = step(step(BALL, n, 1.28), [0, 0, 1], wide(0.42) + 0.15);
  b.armor("pauldronL", seat(aim(paint(extrude(poly([[-0.42, -0.24, 0.12], [0.42, -0.24, 0.12], [0.42, 0.24, 0.12], [-0.42, 0.24, 0.12]]), "y", -0.04, 0.05, 0.02), bone), [-1, 0, 0], tag, [0, 0, -1])), { mat: bone, h: 0.016, name: "number plate", marks: [{ key: "num/k/08", at: seen, n: [0, 0, 1], w: 0.4, up: [-n[1], n[0], 0] }] });
}

const FANG = [[0.78, 1.9, 0.34, 0.9, 0.06], [0.4, 2.12, 0.42, 1.06, 0.05], [-0.2, 2.3, 0.45, 1.1, 0.02], [-0.95, 2.36, 0.42, 1.0, -0.08], [-1.7, 2.32, 0.35, 0.78, -0.28], [-2.35, 2.22, 0.25, 0.48, -0.6], [-2.8, 2.12, 0.13, 0.22, -0.9], [-3.0, 2.06, 0.03, 0.05, -1.06]] as const;
function tooth(b: Blueprint): void {
  const at = ([y, x, hx, hz, z]: readonly number[], k = 0): Slice => ({ at: y!, p: Array.from({ length: 10 }, (_, i): [number, number, number] => {
    const a = (i / 10) * TAU;
    return [x! + Math.sin(a) * (hx! + k), z! + Math.cos(a) * (hz! + k), 0];
  }) });
  b.armor("pauldronR", flip(paint(loft("y", FANG.map((v) => at(v)), { steps: 3 }), bone)), { mat: bone, h: 0.02, name: "scrimshaw tooth", marks: [{ key: "scrim/k/chase", at: [-2.76, -0.8, -0.02], n: [-1, 0.0, 0], w: 1.24, deep: 0.5 }] });
  const mix = (y: number): number[] => [y, ...[1, 2, 3, 4].map((k) => glide(FANG.map((v) => v[0]).reverse(), FANG.map((v) => v[k as 1]).reverse())(y))];
  b.armor("pauldronR", flip(add(paint(loft("y", [at(mix(0.3), 0.06), at(mix(0.52), 0.06), at(mix(0.76), 0.05)], { steps: 3, c: 0.03 }), iron), paint(loft("y", [at(mix(-1.98), 0.045), at(mix(-1.88), 0.045), at(mix(-1.78), 0.045)], { steps: 3, c: 0.02 }), iron))), { mat: iron, h: 0.02, name: "tooth bands" });
  b.frame("pauldronR", flip(add(
    ...[-0.52, 0, 0.52].map((z) => cord([[2.68, 0.36, z * 1.06], [2.56, 0.66, z], [2.2, 0.98, z * 0.9], [1.6, 1.02, z * 0.8], [1.1, 0.96, z * 0.7]], 0.09)),
    fine(add(...[-0.78, -0.26, 0.26, 0.78].map((z) => aim(screw(0.05), unit([1, 0.2, z * 0.3]), [2.66 - z * z * 0.3, 0.42, z]))), 1),
  )), { h: 0.02, name: "tooth lashing" });
}

const CANNON = 1.24;
const fore = form([
  { y: -2.6, w: 0.5, f: 0.54, k: 0.52, x: 0.02, e: 0.9 }, { y: -2.2, w: 0.58, f: 0.62, k: 0.6, x: 0.03, e: 0.9 }, { y: -1.5, w: 0.72, f: 0.76, k: 0.75, x: 0.04, e: 0.9 },
  { y: -0.85, w: 0.8, f: 0.85, k: 0.84, x: 0.04, e: 0.9 }, { y: -0.4, w: 0.72, f: 0.78, k: 0.76, x: 0.03, e: 0.9 },
]);
const upper = form([
  { y: -2.2, w: 0.46, f: 0.5, k: 0.5, x: 0.12, e: 0.9 }, { y: -1.7, w: 0.56, f: 0.6, k: 0.6, x: 0.1, e: 0.9 }, { y: -1.1, w: 0.62, f: 0.68, k: 0.66, x: 0.07, e: 0.9 }, { y: -0.4, w: 0.54, f: 0.6, k: 0.58, x: 0.04, e: 0.9 },
]);
function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(ball(0.58), frame),
    paint(limb([{ y: -2.5, w: 0.28, f: 0.32, b: -0.32, c: 0.12, x: 0.13 }, { y: -0.2, w: 0.36, f: 0.38, b: -0.38, c: 0.12 }]), frame),
  ), { name: "bone" });
  b.armor("shoulder", add(
    paint(hull(upper, [-2.02, -1.6, -1.1, -0.6], (y) => (y < -2 ? 0.02 : 0)), main), paint(hull(upper, [-2.06, -1.98, -1.9], 0.055), bone), paint(hull(upper, [-0.98, -0.9, -0.82], 0.045), iron),
  ), { mat: main, h: 0.02, name: "rerebrace" });
  b.frame("shoulder", add(
    move(served(0.44, -2.3, -2.04, 0.09), 0.13, 0, 0),
    fine(paint(add(...Array.from({ length: 9 }, (_, i) => tube(trail(upper, [[-1.88, (i / 9) * TAU + 0.35], [-1.5, (i / 9) * TAU + 0.35], [-1.0, (i / 9) * TAU + 0.35]], 0, 3), 0.013))), dark), 1),
    fine(add(...Array.from({ length: 8 }, (_, i) => pin(upper, screw(0.036), -0.9, (i / 8) * TAU + 0.2, 0.045))), 1),
  ), { h: 0.018, name: "rerebrace seams" });
  b.frame("elbow", add(
    turnX(add(cylm(0.5, -0.5, 0.5, frame), cylm(0.4, 0.48, 0.6, iron), cylm(0.22, 0.58, 0.67, brass))),
    turnX(turn(add(cylm(0.4, 0.48, 0.6, iron), cylm(0.22, 0.58, 0.67, brass)), Math.PI, 0, 0)),
    paint(limb([{ y: -2.8, w: 0.28, f: 0.3, b: -0.3, c: 0.1 }, { y: 0.1, w: 0.3, f: 0.34, b: -0.34, c: 0.1 }]), frame),
  ), { h: 0.02, name: "bone" });
  b.armor("elbow", paint(hull(fore, [-2.5, -2.0, -1.4, -0.8, -0.42], -0.13), tar), { mat: tar, h: 0.025, name: "forearm core" });
  const bracer: Cover = { y: [-2.4, -2.0, -1.5, -1.0, -0.48], from: -1.12, to: Math.PI + 1.12, t: 0.13, n: 16 };
  b.armor("elbow", lined(fore, bracer, main, bone, 0.042, false), { mat: main, h: 0.022, name: "bracer" });
  b.armor("elbow", add(...[-2.02, -0.92].map((y) => paint(hull(fore, [y - 0.09, y, y + 0.09], 0.045), iron))), { mat: iron, h: 0.02, name: "bracer hoops" });
  b.frame("elbow", add(
    served(0.4, -2.76, -2.44, 0.1, rope),
    fine(paint(add(...Array.from({ length: 11 }, (_, i) => -0.9 + i * 0.48).map((a) => tube(trail(fore, [[-1.9, a], [-1.5, a], [-1.04, a]], 0, 3), 0.013))), dark), 1),
    fine(add(...[-2.02, -0.92].flatMap((y) => [-0.6, 0.4, 1.4, 2.8, 3.8].map((a) => pin(fore, screw(0.038), y, a, 0.045)))), 1),
  ), { h: 0.018, name: "bracer seams" });
  const A = 2.36;
  b.armor("elbow", paint(add(
    tube([fore.at(-2.2, A, 0.0), fore.at(-1.6, A, 0.07), fore.at(-1.0, A, 0.12), fore.at(-0.5, A, 0.16)], 0.06, { taper: 0.18 }),
    tube([fore.at(-0.5, A, 0.16), [0.66, -0.05, -0.92], [0.68, 0.45, -1.1], [0.66, 0.92, -1.36]], 0.18, { taper: 0.03 }),
  ), bone), { mat: bone, h: 0.02, name: "elbow tusk" });
  b.frame("elbow", add(...[-1.5, -1.36].map((y) => aim(paint(ring(0.14, 0.05, "y"), rope), [0, 1, 0], fore.at(y, A, 0.08)))), { h: 0.02, name: "tusk lashing" });
  hand(b, { k: 1.14, mat: frame, back: main, knuckle: steel });
}

function cannon(b: Blueprint): void {
  const lay = (s: Solid): Solid => move(s, CANNON, 0, 0);
  b.armor("elbowL", lay(add(
    turned([[0, 0.52], [0.16, 0.52, 0.03], [0.16, 0.36, 0.03], [0.34, 0.3, 0.04], [0.42, 0.2, 0.05], [0.42, -0.5, 0.02], [0.37, -0.56], [0.34, -1.72, 0.03], [0.4, -1.86, 0.04], [0.4, -2.1, 0.04], [0.24, -2.1, 0.02], [0.22, -1.7], [0, -1.7]].reverse() as Dot[], gun),
    turned([[0.3, -0.72], [0.3, -0.58], [0.44, -0.58, 0.02], [0.44, -0.72, 0.02]].reverse() as Dot[], brass),
    turned([[0.3, -1.5], [0.3, -1.38], [0.41, -1.38, 0.02], [0.41, -1.5, 0.02]].reverse() as Dot[], brass),
  )), { mat: gun, h: 0.02, name: "harpoon gun" });
  const claw = loft("y", [diamond(-3.02, 0.07, 0.07, 0, 0.16), diamond(-2.62, 0.1, 0.055, 0, 0.26), diamond(-2.26, 0.07, 0.04, 0, 0.42), diamond(-2.12, 0.012, 0.012, 0, 0.5)]);
  b.armor("elbowL", lay(add(
    turned([[0, -3.0], [0.12, -3.0], [0.12, -1.6], [0, -1.6]], steel),
    paint(around(claw, "y", 4, Math.PI / 4), steel),
    turned([[0, -4.72], [0.035, -4.7, 0.02], [0.2, -4.12], [0.25, -3.8], [0, -3.8]], steel),
    turned([[0, -3.84], [0.27, -3.84, 0.02], [0.28, -3.5, 0.02], [0, -3.5]], main),
    turned([[0, -3.54], [0.25, -3.54], [0.25, -3.06, 0.04], [0.14, -2.94], [0, -2.94]], iron),
  )), { mat: steel, h: 0.018, name: "grenade iron" });
  const guard = form([{ y: -1.6, w: 0.5, f: 0.54, k: 0.54, e: 0.85 }, { y: -1.0, w: 0.62, f: 0.68, k: 0.68, e: 0.85 }, { y: -0.2, w: 0.68, f: 0.76, k: 0.76, e: 0.85 }, { y: 0.4, w: 0.62, f: 0.68, k: 0.68, e: 0.85 }]);
  const half = glide([-1.62, -0.9, 0, 0.42], [0.5, 0.96, 1.12, 0.9]);
  b.armor("elbowL", lay(lined(guard, { y: [-1.62, -1.2, -0.8, -0.3, 0.1, 0.42], from: (y) => Math.PI / 2 - half(y), to: (y) => Math.PI / 2 + half(y), t: 0.11, n: 10 }, main, bone, 0.042, false)), { mat: main, h: 0.02, name: "gun shield", marks: [{ key: "num/w/08", at: [2.1, -0.36, 0], n: [1, 0, 0], w: 0.62, up: [0, 1, 0] }] });
  b.frame("elbowL", lay(add(
    served(0.2, -2.88, -2.74, 0.07), paint(move(ring(0.15, 0.04, "x"), 0.16, -2.3, 0), steel),
    ...[-1, 1].map((k) => add(
      paint(move(cyl(0.12, -1.5, -0.2, "y", 0.02), -0.12, 0, k * 0.48), iron), paint(move(cyl(0.07, -1.74, -1.4, "y", 0.01), -0.12, 0, k * 0.48), steel),
      paint(move(box(0.09, 0.09, 0.16, 0.02), -0.12, -1.7, k * 0.42), iron),
      paint(move(box(0.36, 0.1, 0.05, 0.02), -0.4, -0.36, k * 0.34), iron), paint(move(box(0.36, 0.1, 0.05, 0.02), -0.4, -1.3, k * 0.34), iron),
    )),
    paint(add(tube([[0.1, 0.44, 0], [0.24, 0.72, 0.0], [0.24, 0.98, 0]], 0.05), move(ball(0.1), 0.24, 1.02, 0)), steel),
  )), { h: 0.018, name: "gun carriage" });
  b.frame("elbowL", lay(cord([[0.2, -2.4, 0.02], [0.34, -2.66, 0.24], [0.3, -2.4, 0.56], [0.2, -1.8, 0.7], [0.06, -1.1, 0.72], [-0.06, -0.5, 0.66]], 0.065)), { h: 0.02, name: "foregoer" });
}

const ham = form([
  { y: -0.2, w: 0.76, f: 0.8, k: 0.8, x: 0.06, e: 0.86 }, { y: -0.9, w: 0.88, f: 0.96, k: 0.92, x: 0.08, e: 0.86 }, { y: -1.6, w: 0.86, f: 0.94, k: 0.9, x: 0.08, e: 0.86 },
  { y: -2.4, w: 0.76, f: 0.82, k: 0.7, x: 0.07, e: 0.86 }, { y: -3.0, w: 0.68, f: 0.7, k: 0.56, x: 0.07, e: 0.86 },
]);
function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(ball(0.66), frame),
    paint(limb([{ y: -3.5, w: 0.36, f: 0.4, b: -0.4, c: 0.14, x: 0.06 }, { y: -0.2, w: 0.46, f: 0.5, b: -0.5, c: 0.16 }]), frame),
  ), { name: "bone" });
  const rows = [[-1.04, -0.26], [-1.7, -0.92], [-2.34, -1.58], [-2.96, -2.22]] as const;
  const plates = add(...rows.map(([y0, y1]) => hull(ham, [y0, (y0 + y1) / 2, y1], slope(y0, y1, 0.08, -0.03))));
  b.armor("hip", paint(apart(plates, plates, hull(ham, [-2.96, -2.0, -1.0, -0.26], 0.03, 10)), main), { mat: main, h: 0.022, name: "clinker plates" });
  b.armor("hip", paint(hull(ham, [-3.0, -2.93, -2.86], 0.1), bone), { mat: bone, h: 0.02, name: "thigh bead" });
  b.frame("hip", fine(add(...rows.slice(0, 3).flatMap(([y]) => [0.3, 0.9, 1.57, 2.2, 2.85, -0.3, -2.85].map((a) => pin(ham, screw(0.042), y + 0.12, a, 0.062)))), 1), { h: 0.016, name: "roves" });
  b.frame("cuff", add(turnX(add(cylm(0.5, -0.56, 0.56, frame)))), { h: 0.02, name: "knee pin" });
}

const calf = form([
  { y: -3.3, w: 0.6, f: 0.54, k: 0.5, x: 0.07, z: -0.04, e: 0.82, keel: 0.04 }, { y: -2.8, w: 0.7, f: 0.68, k: 0.64, x: 0.06, z: -0.03, e: 0.82, keel: 0.1 }, { y: -2.1, w: 0.86, f: 0.86, k: 0.86, x: 0.05, z: -0.02, e: 0.82, keel: 0.15 },
  { y: -1.4, w: 0.92, f: 0.98, k: 0.94, x: 0.04, z: -0.02, e: 0.82, keel: 0.16 }, { y: -0.8, w: 0.84, f: 0.96, k: 0.82, x: 0.03, z: -0.01, e: 0.82, keel: 0.12 }, { y: -0.4, w: 0.7, f: 0.82, k: 0.6, x: 0.02, e: 0.82, keel: 0.08 },
]);
function shin(b: Blueprint): void {
  b.frame("knee", add(
    paint(limb([{ y: -3.72, w: 0.3, f: 0.2, b: -0.46, c: 0.12, x: 0.08 }, { y: -2.0, w: 0.34, f: 0.4, b: -0.4, c: 0.14, x: 0.05 }, { y: -0.2, w: 0.38, f: 0.42, b: -0.42, c: 0.14 }]), frame),
    turnX(add(cylm(0.44, -0.72, 0.72, frame), cylm(0.36, 0.7, 0.82, iron), cylm(0.19, 0.8, 0.88, brass))), turnX(turn(add(cylm(0.36, 0.7, 0.82, iron), cylm(0.19, 0.8, 0.88, brass)), Math.PI, 0, 0)),
  ), { h: 0.02, name: "bone" });
  const cap = (at: number, z: number, w: number, d: number): Slice => ({ at, p: Array.from({ length: 6 }, (_, i): [number, number, number] => {
    const a = (i / 5) * Math.PI;
    return [Math.sin(a) * w, z + Math.cos(a) * d, 0];
  }) });
  b.armor("knee", paint(loft("y", [cap(-0.69, 1.04, 0.2, 0.12), cap(-0.6, 1.0, 0.36, 0.22), cap(-0.36, 0.94, 0.54, 0.34), cap(0.05, 0.94, 0.6, 0.38), cap(0.5, 1.0, 0.5, 0.33), cap(0.95, 1.1, 0.29, 0.19), cap(1.24, 1.16, 0.1, 0.08), cap(1.32, 1.17, 0.02, 0.02)], { mirror: "u", steps: 4 }), bone), { mat: bone, h: 0.02, name: "knee fang", marks: [{ key: "scrim/k/whale", at: [0, 0.02, 1.3], n: [0, 0, 1], w: 0.86, deep: 0.3 }] });
  const greave: Cover = { y: [-3.2, -2.8, -2.3, -1.8, -1.3, -0.9, -0.52], from: glide([-3.2, -2.0, -0.52], [-2.2, -2.34, -2.2]), to: glide([-3.2, -2.0, -0.52], [2.2, 2.34, 2.2]), t: 0.14, n: 18 };
  b.armor("knee", lined(calf, greave, main, bone, 0.045), { mat: main, h: 0.022, name: "greave" });
  b.armor("knee", add(...[[-2.98, 0.2], [-0.8, 0.16]].map(([y, w]) => paint(skin(calf, { y: [y! - w! / 2, y!, y! + w! / 2], from: -2.18, to: 2.18, out: 0.045, t: 0.1, n: 18 }), iron))), { mat: iron, h: 0.02, name: "greave bands" });
  b.armor("knee", paint(tube(trail(calf, [[-2.86, 0], [-2.2, 0], [-1.6, 0], [-1.06, 0]], 0.02, 4), 0.06), bone), { mat: bone, h: 0.02, name: "keel" });
  b.frame("knee", add(
    fine(paint(add(...[0.5, 0.98, 1.44, 1.9].flatMap((a) => [a, -a]).map((a) => tube(trail(calf, [[-2.86, a], [-2.2, a], [-1.5, a], [-0.9, a]], 0, 4), 0.014))), dark), 1),
    fine(add(...[-2.98, -0.8].flatMap((y) => [0.36, 0.9, 1.57, 2.05].flatMap((a) => [a, -a]).map((a) => pin(calf, screw(0.042), y, a, 0.045)))), 1),
  ), { h: 0.016, name: "greave seams" });
  const d = unit([0, 0.985, 0.17]), at: V3 = [0.05, -1.88, -0.7];
  const keg: Round = (y) => 0.46 + 0.12 * Math.cos((y * Math.PI) / 2.7);
  const put = (s: Solid): Solid => aim(s, d, at, [0, 0, 1]);
  b.armor("knee", put(add(cask(keg, [-0.8, -0.4, 0, 0.4, 0.8], 12, { t: 0.1, mat: oak }), paint(cyl(0.42, -0.74, 0.74, "y"), tar))), { mat: oak, h: 0.02, name: "oil keg" });
  b.armor("knee", put(add(...[-0.68, -0.28, 0.28, 0.68].map((y) => hoop(keg, y, y ** 2 > 0.3 ? 0.17 : 0.11)))), { mat: iron, h: 0.02, name: "keg hoops" });
  b.frame("knee", put(add(
    turned([[0.24, -1.2], [0.33, -1.2, 0.02], [0.36, -1.12, 0.02], [0.3, -0.98], [0.4, -0.76], [0.2, -0.76]], iron),
    paint(lathe(poly([[0, -1.02], [0.25, -1.14], [0.3, -0.84], [0, -0.7]]), "y"), heat),
    move(turned([[0, 0], [0.12, 0], [0.12, 0.06, 0.02], [0.07, 0.1], [0, 0.1]], bone), 0, 0.74, 0.12),
  )), { h: 0.018, name: "keg burner" });
  b.frame("knee", move(squash(served(0.44, -3.56, -3.2, 0.1), 1.05), 0.08, 0, -0.12), { h: 0.018, name: "ankle serving" });
  b.nozzle("knee", step(at, d, -1.2), [0, -0.985, -0.17], 0.3, "leg");
}

const roof = (z: number, w: number, top: number, side: number, low: number): Slice => ({ at: z, p: [[0, top, 1], [w * 0.42, top - 0.05, 1], [w, side, 1], [w + 0.03, low, 1], [0, low, 1]] });
function foot(b: Blueprint): void {
  const SOLE = -1.2;
  const half: Dot[] = [[0.78, 0.99, 0.02], [0.96, 0.2, 0.3], [1.16, -1.62, 0.03], [0.84, -0.98, 0.16], [0.58, -0.62, 0.1], [0, -0.6]];
  const base = poly([...half, ...half.slice(0, -1).reverse().map(([x, z, c]): Dot => [-x, z, c])]);
  b.armor("ankle", add(
    paint(extrude(base, "y", SOLE + 0.03, SOLE + 0.31, 0.1), steel),
    paint(loft("z", [roof(-1.32, 0.05, -0.9, -1.0, SOLE + 0.05), roof(-0.9, 0.16, -0.66, -0.9, SOLE + 0.05), roof(-0.4, 0.3, -0.5, -0.8, SOLE + 0.05)], { mirror: "u", c: 0.02 }), iron),
  ), { mat: steel, h: 0.02, name: "flues" });
  b.armor("ankle", paint(loft("z", [roof(-0.62, 0.42, -0.62, -0.78, SOLE + 0.22), roof(-0.1, 0.68, -0.4, -0.72, SOLE + 0.22), roof(0.42, 0.72, -0.44, -0.74, SOLE + 0.22), roof(0.96, 0.6, -0.66, -0.82, SOLE + 0.22)], { mirror: "u", c: 0.03 }), main), { mat: main, h: 0.022, name: "vamp" });
  b.frame("ankle", add(
    paint(ball(0.44), frame),
    turned([[0, -0.72], [0.62, -0.72, 0.03], [0.6, -0.5], [0.44, -0.2], [0.44, -0.06, 0.03], [0, -0.06]], iron),
    served(0.49, -0.38, -0.14, 0.08, rope, 0.46),
    turnX(add(cylm(0.2, -0.66, 0.66, iron), cylm(0.12, 0.64, 0.72, brass))), turnX(turn(cylm(0.12, 0.64, 0.72, brass), Math.PI, 0, 0)),
    paint(move(box(0.55, 0.05, 0.7, 0.02), 0, SOLE + 0.05, 0.18), rubber),
    fine(sym(add(...[-0.2, 0.3, 0.76].map((z) => aim(screw(0.045), unit([0.8, 0.6, 0]), [0.52 - Math.abs(z - 0.25) * 0.1, -0.6 - (z > 0.6 ? 0.12 : 0), z])))), 1),
  ), { h: 0.02, name: "socket" });
  b.armor("toe", add(
    paint(extrude(poly([[0, 1.56, 0.03], [-0.36, 0.86, 0.5], [-0.76, 0.03, 0.02], [0.76, 0.03, 0.02], [0.36, 0.86, 0.5]]), "y", -0.37, -0.09, 0.1), steel),
    paint(loft("z", [roof(0.04, 0.56, 0.1, -0.04, -0.16), roof(0.55, 0.42, 0.0, -0.08, -0.16), roof(1.12, 0.12, -0.1, -0.13, -0.18)], { mirror: "u", c: 0.03 }), main),
  ), { mat: steel, h: 0.02, name: "point" });
  b.frame("toe", add(turnX(add(cylm(0.17, -0.62, 0.62, iron), cylm(0.11, 0.6, 0.7, bone))), turnX(turn(cylm(0.11, 0.6, 0.7, bone), Math.PI, 0, 0))), { h: 0.018, name: "toggle pin" });
}

export function iron2(near: 0 | 1): Solid {
  const seen = (s: Solid): Solid => fine(s, near);
  const neck = loft("z", Array.from({ length: 9 }, (_, i): Slice => {
    const a = i * 0.55, r = 0.18 - i * 0.004;
    return { at: 6.5 + i * 0.13, p: [0, 1, 2, 3].map((k): [number, number, number] => [Math.cos(a - (k * Math.PI) / 2) * r, Math.sin(a - (k * Math.PI) / 2) * r, 1]) };
  }));
  const wide = (at: number, w: number, t: number): Slice => ({ at, p: [[0, w, 1], [t, 0, 1], [0, -w, 1], [-t, 0, 1]] });
  const half: Dot[] = [[0, 11.4, 0.02], [0.3, 10.5, 0.6], [0.56, 9.5, 0.6], [0.8, 8.6, 0.5], [1.12, 7.35, 0.02], [0.78, 7.7, 0.2], [0.5, 8.1, 0.2], [0.24, 8.2, 0.06]];
  const flukes = extrude(poly([...half, ...half.slice(1).reverse().map(([x, y, c]): Dot => [-x, y, c])].reverse()), "y", -0.13, 0.13, 0.11);
  return add(
    alongZ([[0, -5.3], [0.2, -5.3], [0.21, -2], [0.215, 1], [0.21, 5.4], [0, 5.4]], bark),
    alongZ([[0, -6.95], [0.03, -6.93, 0.02], [0.19, -5.95], [0.19, -5.8], [0, -5.8]], steel),
    alongZ([[0, -5.92], [0.27, -5.92, 0.03], [0.3, -5.7, 0.04], [0.26, -5.5], [0.25, -4.96, 0.02], [0, -4.96]], iron),
    seen(alongZ([[0.2, -5.4], [0.29, -5.4, 0.015], [0.29, -5.28, 0.015], [0.2, -5.28]], brass)),
    aim(served(0.25, 4.3, 5.1, 0.105, rope), [0, 0, 1], [0, 0, 0]),
    alongZ([[0, 5.0], [0.3, 5.0, 0.03], [0.36, 5.12, 0.03], [0.36, 5.5], [0.31, 6.1], [0.22, 6.6, 0.03], [0, 6.6]], iron),
    alongZ([[0.3, 5.22], [0.4, 5.22, 0.015], [0.39, 5.46, 0.015], [0.3, 5.46]], bone),
    paint(neck, iron),
    paint(loft("z", [wide(7.45, 0.16, 0.18), wide(7.8, 0.24, 0.24), wide(8.6, 0.23, 0.26), wide(9.8, 0.15, 0.19), wide(10.7, 0.04, 0.14)]), iron),
    paint(flukes, steel),
    paint(move(cyl(0.1, -0.34, 0.34, "y", 0.02), 0, 0, 8.05), brass),
  );
}

export function dartHead(b: Blueprint): void {
  b.frame("spear", move(iron2(0), 0, 0, -4), { h: 0.03, name: "spear" });
}

function lance(b: Blueprint): void {
  b.armor("blade", iron2(1), { mat: steel, h: 0.02, name: "great iron" });
  b.frame("blade", add(
    aim(served(0.24, -0.95, 0.95, 0.1), [0, 0, 1], [0, 0, 0]),
    fine(cord([[0, 0.4, 5.34], [0, 0.42, 4.8], [0, 0.33, 4.2], [0, 0.31, 3.5], [0.02, 0.35, 2.9], [0, 0.3, 2.2], [0, 0.26, 1.7]], 0.06), 1),
    ...[3.9, 2.9, 1.9].map((z) => aim(served(0.25, z - 0.14, z + 0.14, 0.09), [0, 0, 1], [0, 0, 0])),
    move(paint(ring(0.18, 0.045, "x"), steel), 0, 0.4, -5.2),
  ), { h: 0.018, name: "lance lines" });
}

export function skyIron(b: Blueprint): void {
  const barb = (k: number, t: number): Solid => paint(extrude(poly([[0, 2.2], [-0.17 * k, 1.62], [-0.58 * k, 1.0, 0.02], [-0.5 * k, 0.92, 0.02], [-0.13, 1.24], [-0.11, 0.7], [0.11, 0.7], [0.13, 1.24], [0.5 * k, 0.92, 0.02], [0.58 * k, 1.0, 0.02], [0.17 * k, 1.62]]), "z", -t, t, t * 0.6), steel);
  b.frame("rocket", turnZ(add(
    barb(1, 0.06), turn(barb(0.8, 0.055), 0, Math.PI / 2, 0), turned([[0, 0.5], [0.28, 0.5], [0.2, 0.92, 0.04], [0.15, 1.12, 0.02], [0, 1.12]], iron),
    turned([[0, -1.3], [0.38, -1.3, 0.02], [0.41, -1.22], [0.41, 0.42, 0.06], [0.28, 0.6, 0.02], [0, 0.6]], brass), turned([[0.3, -0.42], [0.425, -0.42], [0.425, 0.06], [0.3, 0.06]], main),
    ...[-0.5, 0.16].map((y) => turned([[0.3, y - 0.06], [0.45, y - 0.045, 0.015], [0.45, y + 0.045, 0.015], [0.3, y + 0.06]], iron)), ...[-0.03, 0.03].map((y) => turned([[0.2, 0.7 + y * 2 - 0.03], [0.27, 0.7 + y * 2], [0.2, 0.7 + y * 2 + 0.03]], tar)),
    turned([[0.2, -1.66], [0.31, -1.68, 0.01], [0.25, -1.44], [0.33, -1.28], [0.2, -1.28]], gun), turned([[0, -1.5], [0.23, -1.5], [0.23, -1.38], [0, -1.38]], heat),
    paint(around(extrude(poly([[0.38, -0.56], [0.38, -1.24], [0.56, -1.62, 0.03], [0.68, -1.68, 0.03], [0.62, -1.22, 0.05]]), "z", -0.035, 0.035), "y", 4, Math.PI / 4), bone),
  )), { h: 0.03, name: "sky iron" });
}

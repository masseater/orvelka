import { Blueprint } from "../blueprint.ts";
import { type Form, type Rib, type Ribbed, glide, pin, plank, ribbed } from "../form.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Knot, type Slice, type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, cyl, egg, extrude, fine, flip, loft, move, ngon, paint, patch, poly, pose, rect, ring, tube, turn } from "../sdf.ts";
import { TAU, cylm, join, mix, pare, run, step, turnX, turned, unit } from "../turnery.ts";

const { main: teal, second: salt, accent: coral, frame, steel, rubber, heat, trim: brass, dark, glass, gun, inner, lamp: amber, extra: sun, more: deep, deck: node, wood: cane, cloth: weft, rope: cord, iron: saffron, copper, port: indigo, star: mat, white: linen, red: cover } = M;

export const OUTRIGGER = {
  ...HARD,
  [teal]: { color: 0x22a89c, rough: 0.44, metal: 0 },
  [salt]: { color: 0xf0e8d6, rough: 0.5, metal: 0 },
  [coral]: { color: 0xef5a40, rough: 0.46, metal: 0 },
  [frame]: { color: 0x2d3438, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa6abad, rough: 0.3, metal: 0.92 },
  [rubber]: { color: 0x1b1f22, rough: 0.88, metal: 0 },
  [brass]: { color: 0xc39a48, rough: 0.28, metal: 0.98 },
  [dark]: { color: 0x101619, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x475054, rough: 0.4, metal: 0.65 },
  [inner]: { color: 0x2c5a60, rough: 0.62, metal: 0.1 },
  [amber]: { color: 0xd8841e, rough: 0.12, metal: 0, glow: 0.5, kind: KIND.prism },
  [sun]: { color: 0xf5b91e, rough: 0.46, metal: 0 },
  [deep]: { color: 0x17404a, rough: 0.48, metal: 0 },
  [node]: { color: 0x74502a, rough: 0.5, metal: 0, kind: KIND.cane },
  [cane]: { color: 0xd6aa5c, rough: 0.4, metal: 0, kind: KIND.cane },
  [weft]: { color: 0xe4533b, rough: 0.86, metal: 0, kind: KIND.cloth },
  [cord]: { color: 0xeadfc4, rough: 0.9, metal: 0 },
  [saffron]: { color: 0xf2b526, rough: 0.86, metal: 0, kind: KIND.cloth },
  [copper]: { color: 0xc07a50, rough: 0.3, metal: 1 },
  [indigo]: { color: 0x1c4854, rough: 0.86, metal: 0, kind: KIND.cloth },
  [mat]: { color: 0xd8b26a, rough: 0.62, metal: 0, kind: KIND.wicker },
  [linen]: { color: 0xeee5d0, rough: 0.86, metal: 0, kind: KIND.cloth },
  [cover]: { color: 0xc23a2a, rough: 0.6, metal: 0.1, kind: KIND.cast },
};

const HIP: V3 = [1.3, -0.35, 0], KNEE: V3 = [0, -3.55, -0.05], ANKLE: V3 = [0, -3.7, 0.05], TOE: V3 = [0, -0.72, 1.05];
const BEARING: V3 = [1.0, -1.2, 0], YOKE: V3 = [0.32, 2.35, -2.1], TAIL: V3 = [0.72, -0.5, -1.95], SHAFT: V3 = [2.0, -4.0, -4.35];
const FLOOR = 5.0;

export default function outrigger(): Blueprint {
  const b = new Blueprint("outrigger", 17.5, OUTRIGGER);
  b.ease = [1.35, 2.0];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.75, 0]);
  b.joint("waist", "pelvis", [0, 0.85, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0, 2.75, -0.05]);
  b.joint("head", "neck", [0, 0.4, 0.05]);
  b.pair("pauldron", "chest", [2.2, 2.2, 0]);
  b.pair("shoulder", "chest", [2.7, 1.95, 0]);
  b.pair("elbow", "shoulder", [0.12, -2.5, 0]);
  b.pair("wrist", "elbow", [0, -2.5, 0]);
  b.pair("fingers", "wrist", [-0.06, -0.88, 0]);
  b.pair("tips", "fingers", [0, -0.68, 0]);
  b.pair("float", "elbow", BEARING);
  b.pair("hip", "pelvis", HIP);
  b.pair("knee", "hip", KNEE);
  b.pair("ankle", "knee", ANKLE);
  b.pair("toe", "ankle", TOE);
  b.pair("skirtF", "pelvis", [0.62, 0.1, 0.95]);
  b.joint("skirtB", "pelvis", [0, 0.2, -1.0]);
  b.pair("boom", "chest", YOKE);
  b.pair("tail", "chest", TAIL);
  b.pair("screw", "tail", SHAFT);
  b.lone = new Set(["floatL", "floatR", "kneeL", "kneeR"]);
  floats(b);
  booms(b);
  tails(b);
  torso(b);
  engine(b);
  belly(b);
  pelvis(b);
  face(b);
  hat(b);
  shoulders(b);
  arms(b);
  thighs(b);
  shins(b);
  feet(b);
  b.fold("pelvis", [90, 0, 0], [0, FLOOR - 8.75, -1.2]);
  b.fold("waist", [0, 0, 0], [0, -0.4, 0]);
  b.fold("chest", [0, 0, 0], [0, -0.4, 0]);
  b.fold("neck", [-90, 0, 0], [0, 0.4, 1.2]);
  b.fold("pauldron", [-50, 0, 0]);
  b.fold("shoulder", [90, 0, 90]);
  b.fold("elbow", [0, 0, 0]);
  b.fold("wrist", [0, 0, 90], [0, 0.3, 0]);
  b.fold("float", [90, 0, 0], [0, 0, 2.9]);
  b.fold("hip", [-90, 0, 0], [-0.4, 0, 0]);
  b.fold("knee", [90, 0, 0], [0, 2.1, 0]);
  b.fold("ankle", [-90, 172, 0], [0, 0.1, 0.62]);
  b.fold("fingers", [0, 0, 20]);
  b.fold("tips", [0, 0, 46]);
  b.fold("skirtF", [-90, 0, 0]);
  b.fold("boom", [-72.7, 13.9, -38.5]);
  b.fold("tail", [-76.8, -29.6, -20.3]);
  return b;
}

type Along = number | ((y: number) => number);
const cross = (a: V3, c: V3): V3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const less = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const spread = (y0: number, y1: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => mix(y0, y1, i / n));
const rivets = (f: Form, list: readonly V2[], out: number, r = 0.032): Solid => add(...list.map(([y, a]) => pin(f, nut(r), y, a, out)));
const level = (y: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [y, mix(a0, a1, (i + 0.5) / n)]);
const nine = (f: number, x1: number, z1: number, x2: number, z2: number, x3: number, z3: number, x4: number, z4: number): Knot[] => [[0, f, 1], [x1, z1, 1], [x2, z2, 1], [x3, z3, 1], [x4, z4, 1], [-x4, z4, 1], [-x3, z3, 1], [-x2, z2, 1], [-x1, z1, 1]];
const panel = (f: Ribbed, ys: readonly number[], a0: number, a1: number, coat: number, out: Along = 0.07, t = 0.1, c = 0.025): Solid => {
  const mids: [number, number][] = [];
  for (let i = Math.ceil(a0 + 0.01); i < a1 - 0.01; i++) mids.push([i, 1]);
  return paint(plank(f, { y: ys, a: [[a0, 1], ...mids, [a1, 1]], out, t, c }), coat);
};
const pairOf = (f: Ribbed, ys: readonly number[], a0: number, a1: number, coat: number, out: Along = 0.07, t = 0.1, c = 0.025): Solid => add(panel(f, ys, a0, a1, coat, out, t, c), panel(f, ys, 9 - a1, 9 - a0, coat, out, t, c));

const spun = (points: readonly V2[], inks: readonly number[], n = 14): Solid => {
  const k = points.length - 1;
  return patch((u, v) => {
    const w = Math.min(k, Math.max(0, v * k)), i = Math.min(k - 1, Math.floor(w)), p = points[i]!, q = points[i + 1]!, r = mix(p[0], q[0], w - i), a = u * TAU;
    return [Math.sin(a) * r, mix(p[1], q[1], w - i), Math.cos(a) * r];
  }, { u: run(0, 1, n), v: points.map((_, i): Stop => [i / k, 3]), ring: true, ink: (_, v) => inks[Math.min(k - 1, Math.floor(v * k))]! });
};
const knuckle = (r: number, k = 1): Solid => spun([[r * 0.94, -0.1 * k], [r * 1.075, -0.045 * k], [r * 1.02, -0.018 * k], [r * 1.02, 0.014 * k], [r * 1.085, 0.036 * k], [r * 0.94, 0.11 * k]], [cane, cane, node, cane, cane], r > 0.2 ? 16 : 12);
const plainKnot = (r: number, k = 1): Solid => turned([[r * 0.9, -0.045 * k], [r * 1.06, -0.045 * k], [r * 1.06, 0.045 * k], [r * 0.9, 0.045 * k]], node);
const joint = (r: number, k = 1): Solid => fine(apart(knuckle(r, k), plainKnot(r, k), plainKnot(r, k)), 1);
const whip = (r: number, w: number, turns: number, coat: number = cord): Solid => {
  const h = w / turns;
  const near = spun([[r * 0.9, -w / 2], ...Array.from({ length: turns }, (_, i): V2[] => [[r + 0.012, -w / 2 + h * i], [r + 0.052, -w / 2 + h * (i + 0.5)]]).flat(), [r + 0.012, w / 2], [r * 0.9, w / 2]], Array.from({ length: turns * 2 + 2 }, () => coat), r > 0.2 ? 16 : 12);
  const far = turned([[r * 0.9, -w / 2], [r + 0.036, -w / 2], [r + 0.036, w / 2], [r * 0.9, w / 2]], coat);
  return apart(near, far, far);
};
const nut = (r: number): Solid => fine(paint(extrude(ngon(6, r), "y", -0.012, r * 0.55), steel), 0);
interface Rail {
  at(t: number): V3;
  dir(t: number): V3;
}
const rail3 = (points: readonly V3[]): Rail => {
  const t = points.map((_, i) => i / (points.length - 1)), f = [0, 1, 2].map((i) => glide(t, points.map((p) => p[i]!))), at = (u: number): V3 => [f[0]!(u), f[1]!(u), f[2]!(u)];
  return { at, dir: (u) => unit(less(at(u + 0.01), at(u - 0.01))) };
};
const bough = (r: Rail, r0: number, r1: number, knots: readonly number[], n = 20, k = 1): Solid => add(
  paint(tube(spread(0, 1, n).map((t) => r.at(t)), r0, { taper: r1 }), cane), ...knots.map((u) => aim(joint(mix(r0, r1, u), k), r.dir(u), r.at(u))),
);
const pole = (r: number, l: number, knots: readonly number[], ends: number = salt, k = 1): Solid => add(
  turned([[0, -l], [r * 0.9, -l, 0.012], [r, -l + 0.03], [r, l - 0.03], [r * 0.9, l, 0.012], [0, l]], cane), ...knots.map((y) => move(joint(r, k), 0, y, 0)),
  ...[1, -1].map((s) => paint(cyl(r * 0.74, Math.min(s * (l - 0.02), s * (l + 0.012)), Math.max(s * (l - 0.02), s * (l + 0.012)), "y"), ends)),
);
const sweep = (r: Rail, up: V3, section: (t: number) => readonly V2[], ts: readonly number[], inks: readonly number[]): Solid => {
  const k = inks.length;
  const at = (u: number, t: number): V3 => {
    const d = r.dir(t), side = unit(cross(up, d)), top = cross(d, side), p = section(t), w = (((u * k) % k) + k) % k, i = Math.floor(w), a = p[i]!, c = p[(i + 1) % k]!, s = w - i, x = mix(a[0], c[0], s), y = mix(a[1], c[1], s), o = r.at(t);
    return [o[0] + side[0] * x + top[0] * y, o[1] + side[1] * x + top[1] * y, o[2] + side[2] * x + top[2] * y];
  };
  return patch(at, { u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, 3]), v: ts.map((t): Stop => [t]), ring: true, flip: true, ink: (u) => inks[Math.min(k - 1, Math.floor(u * k))]! });
};

const RUN = [-4.1, -3.5, -2.6, -1.3, 0, 1.5, 3.0, 4.2, 4.9];
const along = (v: readonly number[], at: readonly number[] = RUN): ((y: number) => number) => {
  const g = glide(at, v);
  return (y) => g(-y);
};
const DECK = along([-0.3, -0.12, 0.05, 0.13, 0.15, 0.15, 0.13, 0.08, 0.04]), BEAM = along([0.5, 0.66, 0.86, 0.99, 1.04, 1.02, 0.9, 0.72, 0.6]);
const CHX = along([0.42, 0.66, 0.92, 1.06, 1.12, 1.12, 1.05, 0.96, 0.9]), CHW = along([0.4, 0.55, 0.72, 0.85, 0.9, 0.88, 0.76, 0.58, 0.46]), KEEL = along([0.72, 1.1, 1.46, 1.68, 1.76, 1.76, 1.68, 1.54, 1.44]);
const wall = (y: number, q: number): V2 => [mix(DECK(y), CHX(y), q), mix(BEAM(y), CHW(y), q)];
const plate = (y: number, q: number): V2 => [mix(CHX(y), KEEL(y), q), mix(CHW(y), 0.06, q)];
type Strake = readonly [side: 0 | 1, q: number, out: number, ink: number];
const planks = (gunwale: number, line: number, upper: number, chine: number, lower: number, keel: number): readonly Strake[] => [
  [0, 0, 0.02, gunwale], [0, 0.25, 0.045, line], [0, 0.34, 0.05, dark], [0, 0.34, 0, upper], [0, 0.92, 0.045, chine], [0, 1, 0.05, chine], [1, 0, 0.05, chine], [1, 0.08, 0.05, lower], [1, 0.78, 0.055, dark], [1, 0.78, 0, keel], [1, 1, 0.03, keel],
];
const strakes = (list: readonly Strake[], ys: readonly number[], ends: number): Solid => {
  const side = (y: number): V2[] => list.map(([s, q, out]) => {
    const f = s ? plate : wall, a = f(y, 0), c = f(y, 1), p = f(y, q), l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [p[0] + ((a[1] - c[1]) / l) * out, p[1] + ((c[0] - a[0]) / l) * out];
  });
  const inks = list.map((s) => s[3]), n = list.length;
  return loft("y", ys.map((y): Slice => {
    const h = side(y), d = DECK(y), w = BEAM(y);
    return { at: y, p: [...h, ...h.slice().reverse().map(([x, z]): V2 => [x, -z]), [d, 0.13 - w], [d + 0.12, 0.13 - w], [d + 0.12, w - 0.13], [d, w - 0.13]].map(([x, z]): Knot => [x!, z!, 1]) };
  }), { c: 0.012, ink: [...inks.slice(0, n - 1), inks[n - 1]!, ...inks.slice(0, n - 1).reverse(), inks[0]!, node, deep, node, inks[0]!], ends });
};
interface Spot3 {
  at: V3;
  n: V3;
  fore: V3;
  down: V3;
}
const spotOf = (f: (y: number, q: number) => V2, s: number) => (y: number, q: number, out = 0): Spot3 => {
  const e = 0.02, p = (u: number, v: number): V3 => {
    const [x, z] = f(u, v);
    return [x, u, z * s];
  };
  const fore = unit(less(p(y - e, q), p(y + e, q))), w = less(p(y, q + e), p(y, q - e)), n = unit(cross(fore, w)).map((v) => v * s) as unknown as V3;
  return { at: step(p(y, q), n, out), n, fore, down: unit(cross(n, fore)).map((v) => v * s) as unknown as V3 };
};
const lie = (s: Solid, p: Spot3): Solid => pose(s, cross(p.n, p.fore), p.n, p.fore, p.at);
const fifteen = (h: number, coat: number, t = 0.012): Solid => {
  const k = (list: readonly V2[], x: number): V2[] => list.map(([u, v]): V2 => [(u + x) * h, (v - 0.5) * h]);
  return paint(add(
    extrude(poly(k([[0.06, 0], [0.27, 0], [0.27, 1], [0.1, 1], [-0.1, 0.83], [-0.1, 0.62], [0.06, 0.74]], -0.47)), "z", -t, t),
    extrude(poly(k([[0, 1], [0, 0.43], [0.4, 0.43], [0.4, 0.2], [0.2, 0.2], [0.2, 0.3], [0, 0.3], [0, 0.14], [0.15, 0], [0.46, 0], [0.62, 0.15], [0.62, 0.47], [0.46, 0.62], [0.21, 0.62], [0.21, 0.8], [0.6, 0.8], [0.6, 1]], -0.08)), "z", -t, t),
  ), coat);
};
const tri = (a: number, h: number, coat: number, t = 0.014): Solid => paint(extrude(poly([[-a, 0], [a, 0], [0, h]]), "y", -0.03, t), coat);
const louvre = (w: number, l: number, n: number, coat: number = gun): Solid => add(
  paint(extrude(rect(w, l, 0.04), "y", -0.03, 0.022, 0.008), coat), paint(extrude(rect(w * 0.8, l * 0.86, 0.02), "y", 0, 0.026), dark),
  ...spread(-l * 0.74, l * 0.74, n - 1).map((z) => fine(paint(move(turn(box(w * 0.78, 0.01, l * 0.5 / n, 0.003), 0.6, 0, 0), 0, 0.034, z), steel), 0)),
);
const cleat = (l: number, coat: number = brass): Solid => paint(add(
  tube([[0, 0.1, -l], [0, 0.135, -l * 0.4], [0, 0.135, l * 0.4], [0, 0.1, l]], 0.034, { taper: 0.03 }), ...[1, -1].map((s) => move(cyl(0.036, -0.04, 0.12, "y"), 0, 0, s * l * 0.36)), box(0.06, 0.02, l * 0.62, 0.012),
), coat);

const JAW = [4.4, 5.1, 5.8, 6.45, 7.1], LIPX = along([0.08, 0, -0.2, -0.54, -1.08], JAW), LIPW = along([0.68, 0.56, 0.42, 0.27, 0.05], JAW), LIPH = along([0.32, 0.29, 0.23, 0.16, 0.05], JAW);
const GUMX = along([0.82, 0.86, 0.88, 0.87, 0.8], JAW), GUMW = along([0.6, 0.48, 0.34, 0.2, 0.03], JAW), RAM = along([1.51, 1.41, 1.27, 1.1, 0.88], JAW);
const BORE = 0.55;
function floats(b: Blueprint): void {
  const main = planks(salt, coral, teal, salt, teal, coral), bow = planks(coral, sun, salt, coral, salt, coral), stern = planks(coral, sun, deep, coral, deep, coral);
  b.armor("float", paint(add(strakes(stern, [4.08, 3.72, 3.36], coral), strakes(main, [3.32, 2.6, 1.8, 0.9, 0, -0.9, -1.8, -2.62], deep), strakes(bow, [-2.66, -3.3, -3.9, -4.46], coral)), teal), { mat: teal, h: 0.025, name: "float hull" });
  const ys = spread(-4.42, -7.1, 7), t = (w: number): number => Math.min(0.1, w * 0.34);
  b.armor("float", add(
    paint(loft("y", ys.map((y): Slice => {
      const x = LIPX(y), w = LIPW(y), h = LIPH(y), k = t(w);
      return { at: y, p: [[x, w, 1], [x + h * 0.52, w * 1.02, 1], [x + h, w * 0.95, 1], [x + h, w * 0.95 - k, 1], [x + k, w - k * 1.2, 1], [x + k, k * 1.2 - w, 1], [x + h, k - w * 0.95, 1], [x + h, -w * 0.95, 1], [x + h * 0.52, -w * 1.02, 1], [x, -w, 1]] };
    }), { c: 0.006, ink: [coral, salt, salt, cover, cover, cover, salt, salt, coral, coral], ends: coral }), coral),
    paint(loft("y", ys.map((y): Slice => {
      const x = GUMX(y), w = GUMW(y), k = RAM(y), c = t(w), m = mix(x, k, 0.36);
      return { at: y, p: [[x, w, 1], [m, w * 0.99, 1], [k - 0.02, 0.05 * Math.min(1, w * 5), 1], [k - 0.02, -0.05 * Math.min(1, w * 5), 1], [m, -w * 0.99, 1], [x, -w, 1], [x, c - w, 1], [mix(x, k, 0.34), (c - w) * 0.8, 1], [mix(x, k, 0.34), (w - c) * 0.8, 1], [x, w - c, 1]] };
    }), { c: 0.006, ink: [coral, salt, coral, salt, coral, salt, cover, cover, cover, salt], ends: coral }), coral),
  ), { mat: coral, h: 0.022, name: "crocodile jaws" });
  const tooth = (h: number): Solid => extrude(poly([[-0.06, -h * 0.44], [-0.06, h * 0.44], [h * 0.5, h * 0.2], [h, -h * 0.12], [h * 0.5, -h * 0.3]]), "z", -0.032, 0.032, 0.008);
  const teeth = [-4.72, -5.06, -5.4, -5.72, -6.02, -6.3];
  b.frame("float", paint(add(...[1, -1].flatMap((s) => teeth.flatMap((y, i) => [
    move(tooth(0.27 - i * 0.026), LIPX(y) + LIPH(y), y, s * (LIPW(y) * 0.95 - 0.045)), move(turn(tooth(0.24 - i * 0.024), Math.PI, Math.PI, 0), GUMX(y - 0.16), y - 0.16, s * (GUMW(y - 0.16) - 0.045)),
  ]))), linen), { mat: linen, h: 0.02, name: "teeth" });
  const gunBarrel = add(
    turned([[0, -7.2], [0.31, -7.2], [0.33, -5.9], [0.35, -4.3], [0, -4.3]], cane), ...[-4.95, -5.65, -6.3].map((y) => move(joint(0.335, 1.15), 0, y, 0)),
    turned([[0.3, -6.72], [0.375, -6.72, 0.012], [0.375, -6.86, 0.012], [0.345, -6.88], [0.345, -7.12], [0.4, -7.16, 0.02], [0.44, -7.36, 0.03], [0.5, -7.62, 0.02], [0.5, -7.76, 0.03], [0.42, -7.8, 0.015], [0.27, -7.66], [0.25, -7.1], [0, -7.1]], brass),
    move(whip(0.33, 0.34, 4, cover), 0, -5.28, 0), turned([[0.3, -4.36], [0.5, -4.36], [0.5, -4.5, 0.02], [0.42, -4.56, 0.02], [0.3, -4.56]], steel), fine(paint(around(move(cyl(0.03, -4.53, -4.4, "y"), 0, 0, 0.455), "y", 8), gun), 0),
    ...[1, -1].map((s) => paint(tube([[0, -7.04, s * 0.36], [0, -7.0, s * 0.5], [0, -6.78, s * 0.52], [0, -6.72, s * 0.36]], 0.034), brass)),
    fine(paint(add(...[-7.44, -7.52].map((y) => move(ring(0.465, 0.014, "y"), 0, y, 0))), dark), 0), cylm(0.24, -7.3, -7.05, dark), fine(turned([[0.2, -7.42], [0.27, -7.5], [0.27, -7.44], [0.2, -7.36]], copper), 0),
  );
  b.frame("float", move(gunBarrel, BORE, 0, 0), { mat: cane, h: 0.02, name: "bamboo cannon" });
  const horn = loft("y", [[3.3, -0.16, 0.5, 0.15], [3.9, -0.32, 0.44, 0.14], [4.5, -0.62, 0.32, 0.12], [5.0, -1.02, 0.2, 0.09], [5.34, -1.42, 0.06, 0.05]].map(([y, x, w, k]): Slice => ({ at: y!, p: [[x!, w!, 1], [x! + k!, w! * 0.8, 1], [x! + k!, -w! * 0.8, 1], [x!, -w!, 1], [x! + 0.02, -w! * 0.5, 1], [x! + 0.02, w! * 0.5, 1]] })), { c: 0.01, ink: [salt, coral, salt, salt, sun, salt], ends: coral });
  const skeg = add(paint(extrude(poly([[KEEL(1.2), 1.2], [KEEL(2.0) + 0.22, 2.2, 0.1], [KEEL(3.3) + 0.92, 3.42, 0.08], [KEEL(3.3) + 0.82, 3.72, 0.05], [KEEL(3.6), 3.66], [KEEL(3.0) - 0.1, 3.0]]), "z", -0.055, 0.055, 0.02), coral), paint(extrude(poly([[2.06, 2.98], [2.08, 3.5, 0.06], [2.02, 3.76, 0.06], [1.86, 3.74], [1.8, 3.0]]), "z", -0.065, 0.065, 0.015), salt));
  b.armor("float", add(paint(horn, coral), skeg), { mat: coral, h: 0.02, name: "stern horn and skeg" });
  const slat = (u0: number, u1: number): Solid => loft("y", [3.2, 2.2, 1, -0.4, -1.8, -3.0, -4.2].map((y): Slice => {
    const w = BEAM(y) - 0.15, d = DECK(y);
    return { at: y, p: [[d + 0.115, u0 * w, 1], [d + 0.045, u0 * w, 1], [d + 0.045, u1 * w, 1], [d + 0.115, u1 * w, 1]].reverse() as unknown as Knot[] };
  }), { c: 0 });
  const bed = add(
    paint(add(...Array.from({ length: 7 }, (_, i) => slat(-1 + (i * 2 + 0.12) / 7, -1 + (i * 2 + 1.88) / 7))), cane),
    ...[2.0, 0.3, -1.4, -3.0].map((y) => paint(move(box(0.018, 0.05, BEAM(y) - 0.15), DECK(y) + 0.03, y, 0), node)),
    ...[1, -1].map((s) => paint(loft("y", [1.5, 0, -1.5, -2.8, -3.8].map((y): Slice => ({ at: y, p: [[DECK(y) + 0.06, s * 0.66 - 0.035, 1], [DECK(y) - 0.045, s * 0.66 - 0.035, 1], [DECK(y) - 0.045, s * 0.66 + 0.035, 1], [DECK(y) + 0.06, s * 0.66 + 0.035, 1]] })), { c: 0.008 }), steel)),
  );
  b.frame("float", bed, { mat: cane, h: 0.02, name: "slat deck and slide rails" });
  const beam = (y: number): Solid => {
    const w = BEAM(y), x = DECK(y) - 0.085;
    return add(aim(pole(0.1, w + 0.26, [-w * 0.42, w * 0.42], coral, 0.8), [0, 0, 1], [x, y, 0]), ...[1, -1].map((s) => add(
      aim(whip(0.1, 0.2, 3), [0, 0, 1], [x, y, s * (w - 0.08)]), fine(paint(tube([[x - 0.06, y - 0.12, s * (w - 0.02)], [x + 0.14, y - 0.13, s * (w + 0.06)], [mix(DECK(y), CHX(y), 0.33), y, s * (w + 0.075)], [x + 0.14, y + 0.13, s * (w + 0.06)], [x - 0.06, y + 0.12, s * (w - 0.02)]], 0.036), cord), 1),
    )));
  };
  b.frame("float", add(beam(2.5), beam(-4.02)), { mat: cane, h: 0.02, name: "lashed crossbeams" });
  const sides = ([1, -1] as const).map((s) => {
    const up = spotOf(wall, s), low = spotOf(plate, s);
    return add(
      ...spread(3.1, -2.45, 23).map((y) => lie(paint(box(0.066, 0.012, 0.017), cord), up(y, 0.335, 0.05))),
      ...spread(-2.86, -4.22, 4).flatMap((y, i) => [lie(turn(tri(0.15, 0.3, i % 2 ? teal : deep), 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0), up(y, 0.88, 0.044)), lie(turn(tri(0.15, 0.34, i % 2 ? sun : coral), 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0), low(y, 0.12, 0.05))]),
      lie(louvre(0.17, 0.42, 5), up(2.55, 0.62, 0.02)), lie(louvre(0.17, 0.42, 5), up(1.5, 0.62, 0.02)), lie(cleat(0.17), up(-0.2, 0.12, 0.03)),
      ...[1.42, -0.78, -1.98].map((y) => lie(paint(box(0.32 * (plate(y, 1)[0] - plate(y, 0)[0]) / 0.62 + 0.06, 0.006, 0.014), deep), low(y, 0.43, 0.052))),
      ...[1.42, -0.78, -1.98].flatMap((y) => [0.16, 0.34, 0.52, 0.7].flatMap((q) => [-0.09, 0.09].map((d) => lie(nut(0.028), low(y + d, q, 0.05))))),
      ...spread(3.1, -2.4, 15).map((y) => lie(nut(0.026), up(y, 0.42, 0.006))), ...spread(-2.8, -4.3, 5).map((y) => lie(nut(0.026), up(y, 0.42, 0.006))), ...spread(3.0, -2.4, 11).map((y) => lie(nut(0.024), low(y, 0.9, 0.018))),
      lie(add(paint(extrude(rect(0.2, 0.36, 0.06), "y", -0.02, 0.02, 0.008), salt), ...[1, -1].flatMap((i) => [1, -1].map((j) => move(nut(0.026), i * 0.145, 0.02, j * 0.3))), paint(move(box(0.03, 0.012, 0.13, 0.008), 0, 0.03, 0), steel)), low(0.35, 0.43, 0.052)),
      lie(add(paint(extrude(rect(0.13, 0.24, 0.12), "y", -0.02, 0.035, 0.012), steel), paint(extrude(rect(0.09, 0.2, 0.085), "y", -0.02, 0.04), dark)), low(-1.38, 0.43, 0.05)),
    );
  });
  b.frame("float", add(...sides), { mat: salt, h: 0.016, name: "stitches and bands" });
  for (const k of [1, -1]) b.frame(k > 0 ? "floatL" : "floatR", add(...([1, -1] as const).map((s) => {
    const q = spotOf(plate, s)(2.3, 0.42, 0.055), to = (v: V3, m = 1): V3 => [v[0] * k * m, v[1] * m, v[2] * m], up = to(q.down, -1), n = to(q.n);
    return pose(fifteen(0.6, salt, 0.012), cross(up, n), up, n, to(q.at));
  })), { mat: salt, h: 0.016, name: "float number" });
  b.frame("float", add(
    move(turned([[0.18, 3.98], [0.26, 4.0], [0.33, 4.1, 0.02], [0.4, 4.42, 0.02], [0.4, 4.5, 0.02], [0.35, 4.5], [0.27, 4.14], [0.18, 4.1]], steel), 0.36, 0, 0), move(add(cylm(0.27, 4.0, 4.13, heat), turned([[0, 4.1], [0.1, 4.1], [0.08, 4.34, 0.02], [0, 4.42]], steel), paint(around(move(turn(box(0.012, 0.07, 0.12, 0.003), 0, 0, 0.55), 0, 4.2, 0.18), "y", 9), gun)), 0.36, 0, 0),
    paint(tube([[KEEL(1.0) + 0.02, 1.0, 0], [KEEL(-1) + 0.03, -1, 0], [KEEL(-3) + 0.03, -3, 0], [KEEL(-4.4) + 0.02, -4.4, 0], [RAM(-5.6), -5.6, 0], [RAM(-7.0) + 0.02, -7.0, 0]], 0.05, { taper: 0.03 }), steel),
  ), { mat: steel, h: 0.02, name: "stern jet and keel shoe" });
  b.muzzles["gunL"] = { bone: "floatL", at: [BORE, -7.85, 0] };
  b.muzzles["gunR"] = { bone: "floatR", at: [-BORE, -7.85, 0] };
  b.nozzle("float", [0.36, 4.5, 0], [0, 1, 0], 0.32, "back", true);
}

const ARCH = rail3([[0, 0, 0], [1.3, 0.62, -0.3], [2.7, 1.12, -0.5], [4.1, 1.32, -0.45], [5.4, 1.18, -0.1], [6.6, 0.7, 0.42]]), UPPER = rail3([[0, 0.5, -0.04], [1.3, 1.16, -0.34], [2.7, 1.62, -0.52], [4.0, 1.75, -0.44], [5.0, 1.62, -0.18], [5.7, 1.38, 0.08]]);
function booms(b: Blueprint): void {
  const near = (x: number): number => {
    let best = 0;
    for (let i = 0; i <= 200; i++) if (Math.abs(UPPER.at(i / 200)[0] - x) < Math.abs(UPPER.at(best)[0] - x)) best = i / 200;
    return best;
  };
  b.armor("boom", bough(ARCH, 0.25, 0.17, [0.07, 0.24, 0.4, 0.55, 0.69]), { mat: cane, h: 0.02, name: "main boom" });
  b.armor("boom", bough(UPPER, 0.15, 0.1, [0.13, 0.31, 0.48, 0.64, 0.8], 18, 0.85), { mat: cane, h: 0.02, name: "upper boom" });
  const tie = (t: number, coat: number): Solid => {
    const p = ARCH.at(t), u = near(p[0]), q = UPPER.at(u), d = unit(less(q, p));
    return add(paint(tube([step(p, d, -0.1), step(q, d, 0.16)], 0.075), node), aim(whip(mix(0.25, 0.17, t), 0.3, 4, coat), ARCH.dir(t), p), aim(whip(mix(0.15, 0.1, u), 0.22, 3, coat), UPPER.dir(u), q));
  };
  b.frame("boom", add(tie(0.155, cord), tie(0.32, cover), tie(0.475, cord), tie(0.62, cover), aim(whip(0.1, 0.26, 4), UPPER.dir(0.96), UPPER.at(0.96))), { mat: node, h: 0.02, name: "struts and lashings" });
  const HOOK = rail3([ARCH.at(0.6), ARCH.at(0.73), ARCH.at(0.87), ARCH.at(1), [7.15, 0.4, 0.98], [7.62, 0.14, 1.78]]);
  const edge = (t: number): readonly V2[] => {
    const w = 0.02 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.66)) ** 0.8 * Math.min(1, (1 - t) * 2.4), k = 0.075 * Math.min(1, (1 - t) * 3 + 0.05), o = t < 0.62 ? 0.1 : mix(0.1, -0.1, (t - 0.62) / 0.38);
    return [[o - 0.16, k], [o + 0.05, k * 1.25], [o + 0.05 + w * 0.55, k * 0.75], [o + 0.06 + w, 0], [o + 0.05 + w * 0.55, -k * 0.75], [o + 0.05, -k * 1.25], [o - 0.16, -k]];
  };
  b.armor("boom", sweep(HOOK, [0, -0.87, 0.5], edge, spread(0, 1, 20), [gun, gun, steel, steel, gun, gun, gun]), { mat: steel, h: 0.02, name: "beam blade" });
  b.armor("boom", add(
    turned([[0.13, -0.32], [0.3, -0.32, 0.02], [0.33, -0.24, 0.02], [0.33, 0.2, 0.02], [0.26, 0.26, 0.02], [0.26, 0.34, 0.02], [0.3, 0.4, 0.02], [0.3, 0.7, 0.02], [0.26, 0.76, 0.02], [0.13, 0.76]], steel),
    ...([[ARCH, 0.25, 0.09], [UPPER, 0.15, 0.1]] as const).map(([r, q, t]) => aim(turned([[q * 0.9, -0.5], [q + 0.06, -0.5], [q + 0.06, 0.2, 0.02], [q + 0.1, 0.22, 0.02], [q + 0.1, 0.34, 0.02], [q * 0.9, 0.34]], gun), r.dir(t), r.at(t))),
  ), { mat: steel, h: 0.022, name: "boom root" });
  const end = ARCH.at(1), way = ARCH.dir(1);
  b.frame("boom", add(
    aim(add(turned([[0.12, -0.5], [0.24, -0.5, 0.02], [0.25, -0.1, 0.02], [0.2, 0.0, 0.02], [0.12, 0]], brass), turned([[0, -0.02], [0.17, -0.02], [0.17, 0.05, 0.02], [0.1, 0.16, 0.02], [0, 0.18]], coral), fine(paint(move(ring(0.247, 0.018, "y"), 0, -0.3, 0), dark), 0)), way, end),
    ...[0.74, 0.86].map((t) => aim(add(turned([[0.12, -0.09], [mix(0.25, 0.17, t) + 0.05, -0.09, 0.015], [mix(0.25, 0.17, t) + 0.05, 0.09, 0.015], [0.12, 0.09]], steel), fine(paint(around(move(cyl(0.026, 0.0, 0.03, "z"), 0, 0, mix(0.25, 0.17, t) + 0.05), "y", 6), gun), 0)), ARCH.dir(t), ARCH.at(t))),
  ), { mat: brass, h: 0.02, name: "beam ends" });
  b.muzzles["blade"] = { bone: "boomR", at: [-7.62, 0.14, 1.78] };
}

const REACH = Math.hypot(...SHAFT), WAY = unit(SHAFT);
function tails(b: Blueprint): void {
  const lay = (s: Solid, y = 0): Solid => aim(move(s, 0, y, 0), WAY, [0, 0, 0], [0, 0, 1]), L = REACH;
  b.armor("tail", lay(add(
    turned([[0, 0.3], [0.2, 0.3], [0.2, 0.5, 0.02], [0.15, 0.56], [0.15, L - 0.6], [0.2, L - 0.5, 0.02], [0.2, L - 0.1, 0.02], [0, L - 0.1]], steel),
    turned([[0.12, 1.5], [0.24, 1.52, 0.02], [0.25, 3.05, 0.02], [0.12, 3.08]], cane), move(joint(0.245, 1.1), 0, 2.02, 0), move(joint(0.245, 1.1), 0, 2.58, 0),
  )), { mat: steel, h: 0.02, name: "long shaft" });
  const boot = turned([[0.14, -0.12], [0.38, -0.12], [0.42, -0.04, 0.02], [0.34, 0.03], [0.39, 0.1, 0.02], [0.31, 0.17], [0.35, 0.24, 0.02], [0.27, 0.31], [0.3, 0.37, 0.02], [0.2, 0.44], [0.14, 0.44]], rubber);
  const stay = paint(tube([[0, 1.0, 0.16], [0, 1.5, 0.42], [0, L - 1.5, 0.42], [0, L - 0.75, 0.2]].map(([x, y, z]): V3 => [x!, y!, z!]), 0.045), steel);
  b.frame("tail", lay(add(
    boot, stay, ...spread(1.7, L - 1.7, 4).map((y, i) => fine(paint(tube([[0, y, 0.12], [0, y + (i % 2 ? 0.3 : -0.3), 0.42]], 0.032), steel), 1)),
    ...[1.42, 3.12].map((y) => move(add(turned([[0.12, -0.09], [0.28, -0.09, 0.02], [0.28, 0.09, 0.02], [0.12, 0.09]], brass), fine(paint(around(move(cyl(0.028, 0, 0.03, "z"), 0, 0, 0.27), "y", 6), dark), 0)), 0, y, 0)),
    move(whip(0.245, 0.3, 4, cover), 0, 1.74, 0), move(whip(0.245, 0.3, 4, cord), 0, 2.84, 0),
    turned([[0.12, L - 1.62], [0.19, L - 1.62], [0.19, L - 1.42], [0.12, L - 1.42]], coral), turned([[0.12, L - 1.42], [0.188, L - 1.42], [0.188, L - 1.22], [0.12, L - 1.22]], salt), turned([[0.12, L - 1.22], [0.19, L - 1.22], [0.19, L - 1.02], [0.12, L - 1.02]], coral),
  )), { mat: steel, h: 0.02, name: "shaft stays and boot" });
  b.armor("tail", lay(add(
    turned([[0.76, -0.3], [0.8, -0.34, 0.02], [0.9, -0.28, 0.03], [0.93, -0.12]], coral), turned([[0.74, -0.31], [0.8, -0.31], [0.93, -0.13], [0.93, 0.05], [0.9, 0.05], [0.78, 0.05]], coral), turned([[0.78, 0.05], [0.932, 0.05], [0.922, 0.2], [0.78, 0.2]], salt), turned([[0.78, 0.2], [0.92, 0.2], [0.87, 0.42, 0.02], [0.8, 0.44, 0.015], [0.75, 0.2]], coral), turned([[0.72, -0.31], [0.76, -0.33], [0.79, 0.42], [0.76, 0.43]], gun),
  ), L - 0.12), { mat: coral, h: 0.02, name: "screw ring" });
  b.frame("tail", lay(add(
    ...[0, 1, 2].map((i) => turn(paint(extrude(poly([[0.1, -0.2], [0.8, -0.24], [0.8, -0.1], [0.1, 0.0]]), "z", -0.025, 0.025, 0.008), steel), 0, (i * TAU) / 3 + 0.5, 0)),
    paint(extrude(poly([[0.9, -0.12], [1.12, 0.1, 0.04], [1.5, 0.62, 0.06], [1.42, 0.74, 0.04], [1.0, 0.42, 0.05], [0.88, 0.34]]), "x", -0.03, 0.03, 0.012), steel),
  ), L - 0.12), { mat: steel, h: 0.018, name: "ring struts and fin" });
  const leaf = patch((u, v) => {
    const r = mix(0.12, 0.72, v), c = 0.17 + 0.13 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.12)), a = mix(1.0, 0.42, v), x = u * c * (v > 0.9 ? Math.sqrt(Math.max(0, 1 - ((v - 0.9) / 0.1) ** 2)) * 0.75 + 0.25 : 1);
    return [Math.cos(a) * x + v * v * 0.1, Math.sin(a) * x, r];
  }, { u: run(-1, 1, 4), v: run(0, 1, 8), t: 0.045 });
  b.armor("screw", aim(paint(around(leaf, "y", 3), brass), WAY, [0, 0, 0], [0, 0, 1]), { mat: brass, h: 0.018, name: "propeller" });
  b.frame("screw", aim(add(turned([[0, -0.2], [0.19, -0.2], [0.2, 0.14, 0.03], [0.12, 0.34, 0.03], [0, 0.4]], brass), fine(paint(move(ring(0.195, 0.016, "y"), 0, -0.1, 0), dark), 0)), WAY, [0, 0, 0]), { mat: brass, h: 0.018, name: "propeller hub" });
  const mouth = step(SHAFT, WAY, 0.32);
  b.nozzle("tail", mouth, WAY, 0.5, "back");
  b.nozzle("tail", mouth, WAY, 0.5, "back", true);
}

type Corner = (y: number) => V2;
type Lap = readonly [seg: number, q: number, out: number, ink: number];
const ribs = (ys: readonly number[], list: readonly (readonly [xs: readonly number[], zs: readonly number[]])[]): Corner[] => list.map(([xs, zs]) => {
  const x = glide(ys, xs), z = glide(ys, zs);
  return (y) => [x(y), z(y)];
});
const clad = (corner: readonly Corner[], list: readonly Lap[], back: readonly (readonly [Corner, number])[], ys: readonly number[], ends: number, c = 0.012): Solid => loft("y", ys.map((y): Slice => ({
  at: y, p: [...list.map(([s, q, out]): Knot => {
    const a = corner[s]!(y), e = corner[s + 1]!(y), l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, k = (out / l) * Math.min(1, l * 2.6);
    return [mix(a[0], e[0], q) + (a[1] - e[1]) * k, mix(a[1], e[1], q) + (e[0] - a[0]) * k, 1];
  }), ...back.map(([f]): Knot => [...f(y), 1])],
})), { c, ink: [...list.map((s) => s[3]), ...back.map((s) => s[1])], ends });
const facing = (corner: readonly Corner[], s: number) => {
  const p = (y: number, q: number): V3 => {
    const a = corner[s]!(y), e = corner[s + 1]!(y);
    return [mix(a[0], e[0], q), y, mix(a[1], e[1], q)];
  };
  return (y: number, q: number, out = 0): Spot3 => {
    const e = 0.02, fore = unit(less(p(y - e, q), p(y + e, q))), w = unit(less(p(y, q + e), p(y, q - e))), n = unit(cross(fore, w));
    return { at: step(p(y, q), n, out), n, fore, down: w };
  };
};

const BY = [-0.4, 0.3, 1.0, 1.65, 2.12];
const BREAST = ribs(BY, [
  [[0.4, 0.58, 0.74, 0.84, 0.84], [1.0, 1.24, 1.42, 1.36, 1.1]], [[0.72, 1.04, 1.32, 1.46, 1.44], [1.26, 1.74, 2.04, 1.96, 1.5]], [[1.08, 1.62, 2.02, 2.2, 2.12], [0.84, 1.06, 1.16, 1.04, 0.74]], [[1.2, 1.76, 2.18, 2.36, 2.26], [0.05, 0.08, 0.08, 0.04, 0.0]], [[1.06, 1.5, 1.86, 2.0, 1.92], [-0.8, -0.92, -1.0, -0.98, -0.8]],
]);
const TORSO = ribbed([
  { y: -0.5, p: nine(0.72, 0.5, 0.66, 1.02, 0.1, 0.96, -0.72, 0.5, -0.98) }, { y: 0.6, p: nine(0.96, 0.8, 0.86, 1.62, 0.1, 1.48, -0.86, 0.7, -1.16) }, { y: 1.7, p: nine(0.98, 0.95, 0.88, 2.0, 0.08, 1.84, -0.92, 0.8, -1.28) }, { y: 2.2, p: nine(0.9, 0.86, 0.8, 1.86, 0.05, 1.72, -0.82, 0.76, -1.16) }, { y: 2.56, p: nine(0.62, 0.56, 0.52, 1.05, 0.02, 1.0, -0.62, 0.5, -0.84) },
]);
const GONG: V3 = [0, 1.06, 1.98], GONGWAY = unit([0, 0.1, 1]);
const both = (s: Solid): Solid => add(s, flip(s));
function torso(b: Blueprint): void {
  b.armor("chest", paint(TORSO.body({ out: -0.03, c: 0.04 }), deep), { mat: deep, h: 0.03, name: "torso core" });
  const laps: readonly Lap[] = [[0, 0, 0.02, salt], [0, 0.17, 0.045, dark], [0, 0.17, 0, teal], [0, 0.82, 0.045, coral], [0, 1, 0.05, coral], [1, 0, 0.05, coral], [1, 0.15, 0.05, dark], [1, 0.15, 0, teal], [1, 0.83, 0.05, dark], [1, 0.83, 0, salt], [1, 1, 0.03, salt], [2, 0, 0.03, dark], [2, 0.06, 0, teal], [2, 1, 0, teal], [3, 0, 0, teal]];
  b.armor("chest", both(paint(clad(BREAST, laps, [[BREAST[4]!, deep], [() => [0.5, -0.4], deep], [(y) => [BREAST[0]!(y)[0] - 0.02, BREAST[0]!(y)[1] - 0.3], salt]], spread(-0.38, 2.1, 6), deep, 0.03), teal)), { mat: teal, h: 0.025, name: "breast hulls" });
  const inner1 = facing(BREAST, 0), outer1 = facing(BREAST, 1), flank = facing(BREAST, 2), rear = facing(BREAST, 3);
  b.frame("chest", both(add(
    ...spread(-0.2, 1.95, 12).map((y) => lie(paint(box(0.06, 0.012, 0.016), cord), outer1(y, 0.15, 0.05))),
    ...spread(-0.22, 1.98, 9).map((y) => lie(nut(0.026), outer1(y, 0.24, 0.008))), ...spread(-0.22, 1.98, 8).map((y) => lie(nut(0.026), outer1(y, 0.92, 0.014))), ...spread(-0.22, 1.98, 7).map((y) => lie(nut(0.024), inner1(y, 0.08, 0.03))),
    ...[0.5, 1.24].map((y) => lie(paint(box(0.36, 0.008, 0.014), deep), outer1(y, 0.49, 0.026))), ...[0.5, 1.24].flatMap((y) => [0.3, 0.5, 0.7].flatMap((q) => [-0.09, 0.09].map((d) => lie(nut(0.026), outer1(y + d, q, 0.024))))),
    lie(louvre(0.22, 0.34, 5), outer1(0.86, 0.5, 0.03)), lie(add(paint(extrude(rect(0.24, 0.3, 0.05), "y", -0.02, 0.03, 0.01), salt), paint(move(box(0.03, 0.016, 0.2, 0.008), 0, 0.03, 0), coral), ...[1, -1].flatMap((i) => [1, -1].map((j) => move(nut(0.026), i * 0.18, 0.03, j * 0.24)))), flank(1.55, 0.5, 0.01)),
    ...[0.9, 0.62, 0.34, 0.06].map((y, i) => lie(paint(box(0.4 - i * 0.02, 0.05, 0.055, 0.02), cane), flank(y, 0.52, 0.03))), ...[1, -1].map((s) => lie(paint(box(0.035, 0.07, 0.5, 0.012), node), flank(0.48, 0.52 + s * 0.3, 0.05))),
    ...[0.2, 0.9, 1.5].map((y) => lie(nut(0.03), rear(y, 0.14, 0.006))),
  )), { mat: salt, h: 0.016, name: "breast stitches and vents" });
  const dish = turned([[0, 0.1], [0.3, 0.1], [0.34, 0.085], [0.6, 0.07], [0.62, 0.04], [0.7, 0.04], [0.73, 0.07], [0.86, 0.04, 0.03], [0.93, -0.06, 0.04], [0.92, -0.3, 0.02], [0.86, -0.3, 0.02], [0.85, -0.1, 0.03], [0.6, -0.02], [0, -0.02]], brass);
  b.armor("chest", aim(dish, GONGWAY, GONG, [0, 1, 0]), { mat: brass, h: 0.02, name: "gong" });
  const hangs = [1, -1].map((s): V3 => [s * 0.5, 1.72, 1.94]);
  b.frame("chest", add(
    aim(add(
      turned([[0.26, 0.08], [0.32, 0.09, 0.02], [0.33, 0.17, 0.02], [0.28, 0.21, 0.015], [0.22, 0.19], [0.22, 0.08]], steel), move(turned([[0, 0.02], [0.23, 0.02], [0.225, 0.1, 0, 0.0], [0.17, 0.17, 0, 0.02], [0.09, 0.215, 0, 0.01], [0, 0.23]], amber), 0, 0.03, 0),
      fine(paint(around(move(cyl(0.02, 0.05, 0.1, "y"), 0, 0, 0.42), "y", 16), dark), 1), fine(paint(add(...[0.48, 0.53, 0.8].map((r, i) => move(ring(r, 0.012, "y"), 0, i === 2 ? 0.058 : 0.078, 0))), dark), 0),
      fine(paint(around(move(cyl(0.03, -0.24, -0.16, "z"), 0, 0, 0.93), "y", 12), steel), 0),
    ), GONGWAY, GONG, [0, 1, 0]),
    ...hangs.map((h) => add(paint(tube([[h[0], 1.92, 2.0], [h[0] * 1.02, 2.12, 2.16], [h[0], 2.36, 2.04], [h[0] * 0.98, 2.2, 1.84], [h[0], 1.86, 1.86]], 0.05), cord))),
    move(aim(pole(0.13, 1.72, [-1.1, -0.42, 0.42, 1.1], coral, 0.9), [1, 0, 0], [0, 0, 0]), 0, 2.2, 2.0), ...[1, -1].flatMap((s) => [move(aim(whip(0.13, 0.36, 5, cover), [1, 0, 0], [0, 0, 0]), s * 1.42, 2.2, 2.0), paint(tube([[s * 1.42, 2.06, 1.96], [s * 1.42, 1.8, 1.92], [s * 1.42, 1.6, 1.5]], 0.09), node)]),
    paint(add(...[-0.24, -0.02, 0.2].map((y, i) => move(box(0.36 + i * 0.07, 0.07, 0.07, 0.02), 0, y, 0.92 + i * 0.12))), cane), paint(add(...[-0.13, 0.09, 0.31].map((y, i) => move(box(0.36 + i * 0.07, 0.03, 0.05), 0, y, 0.88 + i * 0.12))), dark),
  ), { mat: brass, h: 0.02, name: "gong stand" });
  b.muzzles["chest"] = { bone: "chest", at: step(GONG, GONGWAY, 0.4) };
  const roll = (r: number, big: V2, tilt: number, folds: number, phase: number, nu: number, nv: number): Solid => turn(patch((u, v) => {
    const a = u * TAU, t = v * TAU, q = r * (1 + 0.13 * Math.sin(a * folds + t * 2 + phase) * (0.5 + 0.5 * Math.cos(t))), k = 1 + (Math.cos(t) * q) / ((big[0] + big[1]) / 2);
    return [Math.sin(a) * big[0] * k, Math.sin(t) * q * 0.86, Math.cos(a) * big[1] * k];
  }, { u: run(0, 1, nu), v: run(0, 1, nv), ring: true }), tilt, 0, 0);
  const wound = (nu: number, nv: number): Solid => paint(add(move(roll(0.24, [0.86, 0.76], 0.1, 7, 0, nu, nv), 0, 2.62, 0), move(roll(0.2, [0.72, 0.64], 0.06, 6, 2, nu, nv), 0, 2.86, -0.02)), weft);
  b.frame("chest", apart(wound(40, 10), wound(26, 7), wound(14, 5)), { mat: weft, h: 0.022, name: "scarf" });
}

const C38 = Math.cos((38 * Math.PI) / 180), S38 = Math.sin((38 * Math.PI) / 180), CRANK: V3 = [0, 0.98, -1.66];
function engine(b: Blueprint): void {
  const bank = (s: Solid): Solid => pose(s, [C38, 0, S38], [S38, 0, -C38], [0, 1, 0], CRANK);
  const on = (x: number, y: number, z: number): V3 => [CRANK[0] + C38 * x + S38 * y, CRANK[1] + z, CRANK[2] + S38 * x - C38 * y];
  const wide = (y0: number, y1: number, w0: number, w1: number, l: number, c = 0.02): Solid => loft("y", [{ at: y0, p: [[w0, l, 1], [w0, -l, 1], [-w0, -l, 1], [-w0, l, 1]] }, { at: y1, p: [[w1, l, 1], [w1, -l, 1], [-w1, -l, 1], [-w1, l, 1]] }], { c });
  b.armor("chest", both(bank(add(
    paint(add(wide(0.1, 0.8, 0.42, 0.4, 1.12), ...spread(-0.96, 0.96, 6).map((z) => move(box(0.445, 0.24, 0.035, 0.012), 0, 0.46, z))), gun), paint(wide(0.8, 0.84, 0.425, 0.425, 1.13, 0), copper), paint(wide(0.84, 1.1, 0.44, 0.42, 1.14), steel),
    paint(loft("y", [{ at: 1.1, p: [[0.37, 1.06, 1], [0.37, -1.06, 1], [-0.37, -1.06, 1], [-0.37, 1.06, 1]] }, { at: 1.3, p: [[0.36, 1.05, 1], [0.36, -1.05, 1], [-0.36, -1.05, 1], [-0.36, 1.05, 1]] }, { at: 1.42, p: [[0.25, 0.96, 1], [0.25, -0.96, 1], [-0.25, -0.96, 1], [-0.25, 0.96, 1]] }], { linear: true, c: 0.015 }), coral),
  ))), { mat: gun, h: 0.025, name: "cylinder banks" });
  const pipe = (z: number, i: number): Solid => {
    const p = on(0.42, 0.96, z), q = on(0.74, 0.98, z - 0.04);
    return paint(tube([p, q, [q[0] + 0.12, q[1] - 0.2, q[2] + 0.03], [1.56 - i * 0.07, 0.1 + i * 0.05, -2.08 - i * 0.1], [1.5, -0.42, -2.18]], 0.1), copper);
  };
  b.frame("chest", both(add(
    bank(add(
      ...[-0.2, -0.1, 0, 0.1, 0.2].map((x) => paint(move(box(0.018, 0.022, 0.8, 0.006), x, 1.43, 0), linen)), ...[1, -1].flatMap((s) => [-0.92, -0.46, 0, 0.46, 0.92].map((z) => move(nut(0.036), s * 0.4, 1.12, z))),
      move(turned([[0, 1.4], [0.15, 1.4], [0.15, 1.5, 0.02], [0.1, 1.53, 0.02], [0, 1.53]], brass), 0, 0, 0.66), fine(move(paint(box(0.12, 0.02, 0.025), dark), 0, 1.54, 0.66), 0),
      ...[-0.7, 0, 0.7].map((z) => aim(add(cylm(0.075, -0.02, 0.16, dark), cylm(0.05, 0.14, 0.26, salt)), [-0.8, 0.6, 0], [-0.38, 1.0, z])),
    )),
    ...[-0.7, 0, 0.7].map(pipe), ...[-0.7, 0, 0.7].map((z) => aim(turned([[0.08, -0.03], [0.17, -0.03], [0.17, 0.04, 0.015], [0.08, 0.04]], steel), [C38, 0, S38], on(0.44, 0.96, z))),
    aim(add(turned([[0.12, -0.3], [0.2, -0.3], [0.26, -0.1, 0.02], [0.26, 0.12, 0.03], [0.19, 0.24], [0.19, 0.5], [0.3, 0.98, 0.02], [0.34, 1.02, 0.02], [0.34, 1.12, 0.02], [0.28, 1.12], [0.17, 0.5], [0.12, 0.3]], copper), turned([[0.185, 0.27], [0.23, 0.27, 0.012], [0.23, 0.37, 0.012], [0.185, 0.37]], steel), turned([[0.27, 0.86], [0.31, 0.88], [0.345, 1.0, 0.012], [0.345, 1.125, 0.012], [0.3, 1.125]], coral), cylm(0.2, 0.6, 0.66, heat)), STACK, [1.5, -0.42, -2.18]),
    ...[0, 1, 2].map((i) => paint(tube([on(-0.52, 1.18, [-0.7, 0, 0.7][i]!), on(-0.62, 1.5, [-0.6, 0.06, 0.74][i]!), [0.24, 0.98 + [-0.5, 0.16, 0.84][i]!, -2.86], [0.12, 0.98 + [-0.42, 0.2, 0.86][i]!, -2.5]], 0.026), cover)),
  )), { mat: copper, h: 0.02, name: "valve covers and headers" });
  const trumpet = (y: number): Solid => aim(add(
    turned([[0.13, 0], [0.17, 0], [0.17, 0.3], [0.19, 0.44], [0.27, 0.6, 0, -0.02], [0.3, 0.62, 0.012], [0.28, 0.64, 0.012], [0.2, 0.52, 0, 0.01], [0.13, 0.36]], brass), cylm(0.135, 0.28, 0.34, dark), turned([[0.15, 0.08], [0.215, 0.08, 0.012], [0.215, 0.18, 0.012], [0.15, 0.18]], rubber), fine(paint(move(box(0.13, 0.012, 0.016), 0, 0.35, 0), steel), 0),
  ), [0, 0.05, -1], [0, y, -2.36]);
  b.frame("chest", add(
    paint(move(box(0.24, 1.02, 0.16, 0.05), 0, 0.98, -2.24), steel), ...[0.3, 0.98, 1.66].map(trumpet), ...[0.64, 1.32].map((y) => paint(move(box(0.1, 0.1, 0.05, 0.015), 0, y, -2.42), gun)),
    paint(add(turned([[0, 2.06], [0.5, 2.06], [0.5, 2.18, 0.02], [0, 2.18]], gun)), gun),
  ), { mat: steel, h: 0.02, name: "intake trumpets" });
  b.armor("chest", add(
    move(turned([[0, -0.52], [0.52, -0.52, 0.03], [0.74, -0.28, 0.04], [0.8, -0.16, 0.02], [0.8, -0.06, 0.02], [0, -0.06]], steel), 0, 0, -1.78), paint(extrude(poly([[-1.06, -2.36, 0.1], [1.06, -2.36, 0.1], [1.12, -1.9, 0.1], [0.62, -1.26, 0.1], [-0.62, -1.26, 0.1], [-1.12, -1.9, 0.1]]), "y", -0.62, -0.24, 0.05), gun),
  ), { mat: gun, h: 0.025, name: "bell housing" });
  b.frame("chest", add(
    move(fine(around(move(nut(0.036), 0, -0.055, 0.73), "y", 14), 0), 0, 0, -1.78),
    ...[1, -1].map((s) => aim(turned([[0.2, -0.16], [0.42, -0.16], [0.46, -0.06, 0.02], [0.46, 0.1, 0.02], [0.4, 0.16, 0.02], [0.2, 0.16]], steel), unit([s * SHAFT[0], SHAFT[1], SHAFT[2]]), [s * TAIL[0], TAIL[1], TAIL[2]])),
    paint(tube([[-0.34, 0.12, -2.62], [0, 0.0, -2.72], [0.34, 0.12, -2.62]], 0.035), rubber), move(aim(turned([[0, -0.3], [0.2, -0.3, 0.04], [0.21, 0.2, 0.02], [0.17, 0.26], [0, 0.26]], coral), [0, 1, 0], [0, 0, 0]), 0, -0.02, -2.5), move(turned([[0.15, 0.2], [0.22, 0.2], [0.22, 0.27], [0.15, 0.27]], steel), 0, -0.02, -2.5),
    ...[1, -1].map((s) => add(paint(tube([[s * 1.0, 1.7, -0.9], [s * 0.82, 1.74, -1.36], [s * 0.5, 1.78, -1.7]], 0.09), coral), paint(tube([[s * 0.95, 0.2, -0.85], [s * 0.8, 0.14, -1.3], [s * 0.5, 0.1, -1.6]], 0.09), coral), paint(tube([[s * 1.0, 1.66, -0.92], [s * 0.86, 0.9, -1.24], [s * 0.95, 0.24, -0.88]], 0.06), coral))),
  ), { mat: steel, h: 0.02, name: "gearbox, filter and mounts" });
  const Y = YOKE[1], Z = YOKE[2];
  b.armor("chest", add(
    ...[Y - 0.4, Y + 0.84].map((y) => paint(extrude(poly([[-0.72, Z - 0.3, 0.22], [0.72, Z - 0.3, 0.22], [0.74, Z + 0.28, 0.1], [0.5, Z + 0.86, 0.1], [-0.5, Z + 0.86, 0.1], [-0.74, Z + 0.28, 0.1]]), "y", y - 0.07, y + 0.07, 0.025), teal)), paint(move(box(0.42, 0.56, 0.12, 0.03), 0, Y + 0.22, Z + 0.72), gun),
  ), { mat: teal, h: 0.022, name: "yoke clevis" });
  b.frame("chest", add(
    ...[1, -1].map((s) => add(cylm2(0.12, Y - 0.56, Y + 1.0, s * YOKE[0], Z), move(turned([[0, 0.9], [0.17, 0.9], [0.17, 0.98, 0.015], [0.11, 1.04, 0.015], [0, 1.04]], brass), s * YOKE[0], Y, Z), move(turned([[0, -0.6], [0.11, -0.6, 0.015], [0.17, -0.54, 0.015], [0.17, -0.46], [0, -0.46]], brass), s * YOKE[0], Y, Z))),
    paint(tube([[-0.3, Y + 0.94, Z + 0.5], [-0.3, Y + 1.12, Z + 0.4], [0.3, Y + 1.12, Z + 0.4], [0.3, Y + 0.94, Z + 0.5]], 0.045), steel),
    ...[-0.5, -0.17, 0.17, 0.5].map((x) => move(nut(0.035), x, Y + 0.91, Z + 0.66)),
  ), { mat: steel, h: 0.02, name: "kingpins" });
  b.nozzle("chest", step([1.5, -0.42, -2.18], STACK, 1.12), STACK, 0.27, "back");
}
const STACK = unit([0.2, -0.78, -0.6]);
const cylm2 = (r: number, y0: number, y1: number, x: number, z: number, coat: number = steel): Solid => move(cylm(r, y0, y1, coat), x, 0, z);

const FACE = ribbed([
  { y: -0.34, p: nine(0.6, 0.28, 0.54, 0.52, 0.2, 0.5, -0.36, 0.26, -0.56) }, { y: 0.16, p: nine(0.84, 0.38, 0.77, 0.72, 0.28, 0.68, -0.44, 0.34, -0.7) }, { y: 0.6, p: nine(0.88, 0.4, 0.82, 0.78, 0.3, 0.72, -0.46, 0.36, -0.76) }, { y: 1.12, p: nine(0.84, 0.38, 0.78, 0.75, 0.28, 0.7, -0.45, 0.35, -0.72) }, { y: 1.9, p: nine(0.6, 0.27, 0.55, 0.54, 0.2, 0.5, -0.33, 0.25, -0.52) },
]);
function face(b: Blueprint): void {
  b.frame("neck", bellowsOf(0.42, -0.5, 0.5, 5), { mat: rubber, h: 0.03, name: "neck" });
  b.armor("head", paint(FACE.body({ out: -0.05, c: 0.02 }), dark), { mat: dark, h: 0.025, name: "skull" });
  const veil = (u: number, v: number): V3 => {
    const a = mix(-4.5, 4.5, u), t = Math.abs(a) / 4.5, y = mix(0.58, mix(-0.66, 0.02, Math.min(1, t * 1.3) ** 1.3), v), swell = Math.max(0, v - 0.4) * Math.max(0, 1 - t * 1.4) * 0.26;
    const p = FACE.at(Math.max(-0.3, y), a, 0.035 + 0.05 * v + swell + 0.034 * Math.sin(a * 4.4 + v * 5 * Math.sign(a)) * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.12)));
    return [p[0], y, p[2]];
  };
  b.armor("head", patch(veil, { u: run(0, 1, 40), v: join(run(0, 0.8, 6, 1), run(0.8, 0.87, 1, 1), run(0.87, 1, 1, 1)), ring: true, t: 0.055, twin: true, ink: (_, v) => (v > 0.8 && v < 0.87 ? saffron : indigo) }), { mat: indigo, h: 0.02, name: "bandana" });
  const back = FACE.at(0.34, 4.5, 0.1), flap = (s: number, l: number): Solid => patch((u, v) => [back[0] + s * (0.08 + v * 0.34) + (u - 0.5) * (0.16 + v * 0.3), back[1] - 0.06 - v * l + (u - 0.5) * s * 0.2 * v, back[2] - 0.1 - 0.16 * Math.sin(v * 2.2) + 0.04 * Math.sin(u * 7 + v * 4)], { u: run(0, 1, 4), v: join(run(0, 0.82, 5, 1), run(0.82, 1, 1, 1)), t: 0.052, twin: true, flip: true, ink: (_, v) => (v > 0.82 ? saffron : indigo) });
  b.frame("head", add(flap(1, 0.92), flap(-1, 0.74), paint(move(egg(0.19, 0.14, 0.13), back[0], back[1], back[2] - 0.07), indigo)), { mat: indigo, h: 0.02, name: "bandana knot" });
  const glassY = [0.62, 0.98] as const;
  b.frame("head", add(
    panel(FACE, [...glassY], 8.5, 9.5, glass, -0.02, 0.05, 0.008), ...([[0.62, 0.98], [1.06, 1.94]] as const).flatMap(([p, q]) => [panel(FACE, [...glassY], p, q, glass, -0.02, 0.05, 0.008), panel(FACE, [...glassY], 9 - q, 9 - p, glass, -0.02, 0.05, 0.008)]),
    panel(FACE, [0.73, 0.87], 7.1, 10.9, amber, 0.002, 0.04, 0.006),
    ...[[0.54, 0.62], [0.98, 1.08]].map(([p, q]) => panel(FACE, [p!, q!], 6.6, 11.4, deep, 0.05, 0.09, 0.012)), ...[0.56, 1.02, 2.0].flatMap((a) => [a, 9 - a]).map((a) => panel(FACE, [0.61, 0.99], a - 0.07, a + 0.07, deep, 0.045, 0.09, 0.008)), panel(FACE, [1.09, 1.13], 6.6, 11.4, brass, 0.045, 0.07, 0.008),
    panel(FACE, [0.54, 1.08], 2.5, 6.5, deep, 0.02, 0.08, 0.02), ...[3.0, 6.0].map((a) => pin(FACE, louvre(0.16, 0.2, 4), 0.8, a + (a < 4 ? 0.5 : -0.5), 0.02)),
    ...[-0.18, 0.0, 0.18].map((k) => pin(FACE, nut(0.026), 0.58, k * 3, 0.05)),
  ), { mat: amber, h: 0.016, name: "wheelhouse windows" });
}
const bellowsOf = (r: number, y0: number, y1: number, n: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): V2[] => [[r * 0.86, mix(y0, y1, (i + 0.02) / n)], [r, mix(y0, y1, (i + 0.5) / n)]]).flat(), [r * 0.86, y1], [0, y1]], rubber);

function hat(b: Blueprint): void {
  const line: readonly V2[] = [[0.34, 3.12], [0.7, 2.86], [1.2, 2.44], [1.75, 1.98], [2.25, 1.62], [2.62, 1.42]], u = line.map((_, i) => i / (line.length - 1)), gr = glide(u, line.map((p) => p[0])), gy = glide(u, line.map((p) => p[1]));
  const on = (t: number, a: number, out = 0): V3 => {
    const e = 0.01, dr = gr(t + e) - gr(t - e), dy = gy(t + e) - gy(t - e), l = Math.hypot(dr, dy), r = gr(t) - (dy / l) * out, y = gy(t) + (dr / l) * out;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  const shellOf = (t0: number, t1: number, n: number, out: number, t: number, ink: (u: number, v: number) => number, us = 48): Solid => patch((x, v) => on(mix(t0, t1, v), x * TAU, out), { u: run(0, 1, us), v: run(0, 1, n), ring: true, t, ink, flip: true });
  b.armor("head", add(shellOf(0, 0.8, 10, 0, 0.09, () => mat), shellOf(0.8, 0.985, 3, 0.03, 0.12, () => teal)), { mat, h: 0.022, name: "salakot" });
  const N = 8, seat = (t: number, a: number, out: number): Spot3 => {
    const p = on(t, a, 0), e = 0.01, fore = unit(less(on(t + e, a), on(t - e, a))), n = unit(less(on(t, a, 0.1), p));
    return { at: on(t, a, out), n, fore, down: fore };
  };
  b.frame("head", add(
    ...Array.from({ length: N }, (_, i) => paint(tube(spread(0.02, 0.985, 8).map((t) => on(t, (i / N) * TAU, 0.035)), 0.052, { taper: 0.06 }), cane)), ...Array.from({ length: N }, (_, i) => fine(paint(add(...[0.32, 0.62].map((t) => lie(box(0.066, 0.02, 0.024, 0.006), seat(t, (i / N) * TAU, 0.075)))), node), 1)),
    paint(tube(spread(0, 1, 48).map((t) => on(1.0, t * TAU, 0.0)), 0.085), cane), ...Array.from({ length: N * 2 }, (_, i) => aim(whip(0.085, 0.16, 3, i % 2 ? cover : cord), [Math.cos(((i + 0.5) / N / 2) * TAU), 0, -Math.sin(((i + 0.5) / N / 2) * TAU)], on(1.0, ((i + 0.5) / N / 2) * TAU, 0))),
    paint(tube(spread(0, 1, 40).map((t) => on(0.795, t * TAU, 0.035)), 0.045), brass), paint(tube(spread(0, 1, 32).map((t) => on(0.44, t * TAU, 0.025)), 0.035), cane),
    ...Array.from({ length: 32 }, (_, i) => lie(tri(0.15, i % 4 === 0 ? 0 : 0.3, i % 2 ? salt : sun, 0.012), { ...seat(0.965, ((i + 0.0) / 32) * TAU, 0.034), fore: seat(0.965, (i / 32) * TAU, 0).fore.map((v) => -v) as unknown as V3 })).filter((_, i) => i % 4 !== 0),
    turned([[0, 4.2], [0.035, 4.1], [0.05, 3.86], [0.12, 3.8, 0.02], [0.12, 3.72, 0.02], [0.06, 3.66], [0.1, 3.5], [0.24, 3.36, 0.02], [0.26, 3.28, 0.02], [0.2, 3.22], [0.42, 3.12, 0.02], [0.46, 3.03, 0.02], [0.4, 2.96], [0, 2.96]], brass),
  ), { mat: cane, h: 0.02, name: "hat ribs and finial" });
  b.frame("head", add(
    apart(...([[5, 32], [3, 24], [1, 16]] as const).map(([n, us]) => shellOf(0.05, 0.96, n, -0.13, 0.05, () => cover, us)) as [Solid, Solid, Solid]), ...Array.from({ length: 8 }, (_, i) => fine(paint(tube(spread(0.3, 0.94, 4).map((t) => on(t, ((i + 0.5) / 8) * TAU, -0.19)), 0.04), cane), 1)), turned([[0.72, 1.3], [0.9, 1.3, 0.02], [0.96, 1.9], [0.72, 1.9]], deep),
  ), { mat: cover, h: 0.025, name: "hat lining" });
}

const oval = (rx: number, rz: number, a: number, y: number): V3 => [Math.sin(a) * rx, y, Math.cos(a) * rz];
function belly(b: Blueprint): void {
  b.frame("waist", add(cylm(0.66, -0.85, 0.95, rubber), ...[1, -1].map((s) => add(paint(tube([[s * 0.72, -0.8, -0.45], [s * 0.9, -0.2, -0.62], [s * 0.86, 0.9, -0.6]], 0.1), rubber), paint(tube([[s * 0.4, -0.8, -0.72], [s * 0.42, 0.9, -0.8]], 0.075), steel)))), { mat: rubber, h: 0.03, name: "belly core" });
  const n = 9, spots = Array.from({ length: n }, (_, i) => mix(-1.42, 1.42, i / (n - 1)));
  b.armor("waist", add(...spots.map((a, i) => {
    const h = 0.66 - Math.abs(i - 4) * 0.045, [x, , z] = oval(1.02, 0.86, a, 0);
    return move(add(turned([[0, -0.5], [0.165, -0.5, 0.01], [0.17, h - 0.04, 0.02], [0.13, h, 0.01], [0, h]], cane), move(joint(0.165, 0.9), 0, i % 2 ? 0.16 : -0.06, 0)), x, 0, z);
  })), { mat: cane, h: 0.022, name: "belly raft" });
  const loopAt = (y: number): Solid => paint(tube(Array.from({ length: 37 }, (_, i) => {
    const a = mix(-1.56, 1.56, i / 36), w = 0.025 * Math.cos((a / 0.355) * TAU);
    return oval(1.19 + w, 1.03 + w, a, y);
  }), 0.036), cover);
  b.frame("waist", add(loopAt(0.34), loopAt(0.41), loopAt(-0.2)), { mat: cover, h: 0.02, name: "raft lashings" });
  const wrap = (y0: number, y1: number, tilt: number, out: number, phase: number, nu: number, nv: number): Solid => patch((u, v) => {
    const a = u * TAU, k = out + 0.07 * Math.sin(Math.PI * v) ** 0.7 + 0.02 * Math.sin(v * 16 + a * 2 + phase);
    return oval(1.2 + k, 1.03 + k, a, mix(y0, y1, v) + tilt * Math.sin(a + phase));
  }, { u: run(0, 1, nu), v: run(0, 1, nv), t: 0.07, ring: true, flip: true });
  const sash = (nu: number, nv: number): Solid => paint(add(wrap(-0.2, -0.62, 0.05, 0.03, 0, nu, nv), wrap(-0.06, -0.42, -0.09, 0.09, 0.7, nu, nv)), weft);
  b.armor("waist", apart(sash(32, 8), sash(22, 5), sash(16, 2)), { mat: weft, h: 0.025, name: "sash" });
  const A = 0.5, knotAt = oval(1.36, 1.2, A, -0.32), kn = unit([Math.sin(A), 0, Math.cos(A)]);
  const bow = (s: number, big: number): Solid => patch((u, v) => {
    const a = u * TAU, t = v * Math.PI, r = Math.sin(t) ** 0.8;
    return [s * (0.04 + (1 - Math.cos(t)) * 0.25 * big), 0.19 * big * Math.sin(a) * r - v * 0.2 * s, 0.13 * Math.cos(a) * r + 0.07];
  }, { u: run(0, 1, 12), v: run(0, 1, 8), ring: true, flip: s < 0 });
  b.frame("waist", pose(paint(add(bow(1, 1), bow(-1, 0.86), move(egg(0.16, 0.19, 0.14), 0, -0.01, 0.13)), weft), [kn[2], 0, -kn[0]], [0, 1, 0], kn, knotAt), { mat: weft, h: 0.022, name: "sash knot" });
}

const SEAT = ribbed([
  { y: -1.0, p: nine(0.46, 0.24, 0.4, 0.44, 0.02, 0.4, -0.4, 0.24, -0.54) }, { y: -0.5, p: nine(0.84, 0.44, 0.74, 0.72, 0.05, 0.66, -0.62, 0.36, -0.9) }, { y: 0.05, p: nine(1.0, 0.62, 0.86, 1.14, 0.1, 1.04, -0.74, 0.5, -1.04) }, { y: 0.42, p: nine(0.9, 0.58, 0.76, 1.1, 0.06, 1.0, -0.68, 0.48, -0.94) },
]);
const cloth = (at: (u: number, v: number) => V3, cols: readonly (readonly [number, number])[], hems: readonly (readonly [number, number])[], n = 14): Solid => {
  const us = [0, ...cols.map((c) => c[0])], grid = [...us.map((u): Stop => [u, 1]), ...run(0, 1, n).filter(([u]) => us.every((w) => Math.abs(w - u) > 0.02))].sort((p, q) => p[0] - q[0]);
  const vs = [0, ...hems.map((h) => h[0])], down = [...vs.map((v): Stop => [v, 1]), ...run(0, 1, 8).filter(([v]) => vs.every((w) => Math.abs(w - v) > 0.03))].sort((p, q) => p[0] - q[0]);
  return patch(at, { u: grid, v: down, t: 0.058, twin: true, lip: 0, ink: (u, v) => {
    const h = hems.findIndex((k) => v < k[0]), c = cols.find((k) => u < k[0])!;
    return h >= 0 && hems[h]![1] >= 0 ? hems[h]![1] : c[1];
  } });
};
const VINTA = [[0.22, weft], [0.3, saffron], [0.52, linen], [0.6, indigo], [0.78, weft], [0.84, saffron], [1, linen]] as const;
const HEM = [[0.8, -1], [0.84, saffron], [0.93, indigo], [1, weft]] as const;
const rodX = (x0: number, x1: number, y: number, z: number, r = 0.062): Solid => add(paint(tube([[x0, y, z], [(x0 + x1) / 2, y, z + 0.01], [x1, y, z]], r), cane), ...[[x0, -1], [x1, 1]].map(([x, s]) => aim(turned([[0, -0.08], [r + 0.022, -0.08, 0.01], [r + 0.022, 0.03, 0.012], [r * 0.6, 0.08, 0.02], [0, 0.09]], brass), [s!, 0, 0], [x!, y, z])));
function pelvis(b: Blueprint): void {
  b.armor("pelvis", add(paint(SEAT.body({ out: -0.03 }), deep), pairOf(SEAT, [-0.92, -0.5, -0.06], 0.06, 0.96, teal, 0.05), pairOf(SEAT, [-0.02, 0.36], 1.04, 2.96, teal, 0.06), pairOf(SEAT, [-0.44, 0.0, 0.36], 3.05, 3.95, teal, 0.06)), { mat: teal, h: 0.025, name: "seat" });
  b.frame("pelvis", add(
    ...[1, -1].map((s) => aim(add(turned([[0, -0.4], [0.5, -0.4], [0.52, 0.02, 0.03], [0.42, 0.08, 0.02], [0, 0.08]], frame)), [s, 0, 0], [s * 0.86, HIP[1], 0])), paint(tube([[-1.05, 0.28, 0.72], [0, 0.3, 1.06], [1.05, 0.28, 0.72]], 0.07), steel), paint(tube([[-0.95, 0.32, -0.9], [0, 0.32, -1.12], [0.95, 0.32, -0.9]], 0.07), steel),
  ), { mat: frame, h: 0.025, name: "hip sockets and cloth rails" });
  const front = (u: number, v: number): V3 => [mix(-0.56, 0.74 + 0.12 * v, u), 0.2 - 2.05 * v, 0.1 + 0.2 * v * v - 0.42 * Math.max(0, u - 0.45) ** 1.6 + 0.075 * Math.sin(u * 14) * v ** 0.7];
  b.armor("skirtF", cloth(front, VINTA, HEM), { mat: weft, h: 0.022, name: "front cloth" });
  b.frame("skirtF", add(rodX(-0.6, 0.72, 0.2, 0.09), move(turn(rodX(-0.62, 0.72, 0, 0, 0.07), 0, 0.25, 0), 0.08, -1.88, 0.16)), { mat: cane, h: 0.02, name: "front battens" });
  const tail = (x: number, l: number, lean: number, lift: number): Solid => patch((u, v) => [x + lean * v + (u - 0.5) * (0.26 + 0.2 * v), 0.28 - l * v + (u - 0.5) * 0.24 * v, 0.24 + lift + 0.16 * v * v + 0.05 * Math.sin(u * 5 + v * 6)], { u: run(0, 1, 4), v: join(run(0, 0.76, 6, 1), run(0.76, 0.82, 1, 1), run(0.82, 1, 1, 1)), t: 0.054, twin: true, ink: (_, v) => (v < 0.76 ? weft : v < 0.82 ? saffron : indigo) });
  b.frame("skirtFL", add(tail(-0.02, 1.5, -0.12, 0.02), tail(0.14, 1.15, 0.2, 0.08)), { mat: weft, h: 0.02, name: "sash ends" });
  const back = (u: number, v: number): V3 => [mix(-1.02 - 0.1 * v, 1.02 + 0.1 * v, u), 0.16 - 2.35 * v, -0.12 - 0.22 * v * v + 0.2 * Math.abs(u * 2 - 1) ** 2.2 + 0.08 * Math.sin(u * 20) * v ** 0.7];
  const wide = [[0.12, weft], [0.17, saffron], [0.3, linen], [0.36, indigo], [0.64, weft], [0.7, indigo], [0.83, linen], [0.88, saffron], [1, weft]] as const;
  b.armor("skirtB", cloth(back, wide, HEM, 18), { mat: weft, h: 0.022, name: "back cloth" });
  b.frame("skirtB", add(rodX(-1.06, 1.06, 0.16, -0.06), rodX(-1.18, 1.18, -2.14, -0.24, 0.075), ...[1, -1].map((s) => fine(paint(tube([[s * 1.12, -2.18, -0.24], [s * 1.12, -2.4, -0.26], [s * 1.12, -2.62, -0.27]], 0.05, { taper: 0.075 }), cover), 1))), { mat: cane, h: 0.02, name: "back battens" });
}

const octa = (y: number, f: number, o: number, i: number, k: number, z = 0): Rib => ({ y, p: ([[0, f], [o * 0.7, f * 0.62], [o, -0.04], [o * 0.74, -k * 0.7], [0, -k], [-i * 0.74, -k * 0.7], [-i, -0.04], [-i * 0.7, f * 0.62]] as V2[]).map(([u, v]): Knot => [u, v + z, 1]) });
const hexa = (y: number, fw: number, f: number, o: number, i: number, m: number, k: number, kw: number, z = 0): Rib => ({ y, p: ([[fw, f], [o, m], [o * 0.92, -m], [kw, -k], [-kw, -k], [-i * 0.92, -m], [-i, m], [-fw, f]] as V2[]).map(([u, v]): Knot => [u, v + z, 1]) });
const lames = (f: Ribbed, y0: number, y1: number, n: number, a0: number, a1: number, coat: (i: number) => number, high = 0.075, base = 0.02): Solid => add(...Array.from({ length: n }, (_, i) => {
  const p = mix(y0, y1, i / n), q = mix(y0, y1, (i + 1) / n) - 0.05;
  return panel(f, [p, (p + q) / 2, q], a0, a1, coat(i), (y) => base + high * ((y - p) / (q - p)), 0.07, 0.014);
}));
const PAULDRON = ribs([-1.95, -1.5, -0.8, 0, 0.8, 1.4], [
  [[0.14, 0.12, 0.05, 0.02, 0.06, 0.16], [0.03, 0.36, 0.74, 0.86, 0.78, 0.5]], [[0.22, 0.38, 0.52, 0.52, 0.5, 0.5], [0.03, 0.3, 0.61, 0.74, 0.68, 0.44]], [[0.28, 0.64, 0.93, 1.0, 0.96, 0.84], [0, 0, 0, 0, 0, 0]], [[0.2, 0.26, 0.33, 0.34, 0.34, 0.36], [-0.03, -0.4, -0.8, -0.96, -0.86, -0.54]], [[0.1, -0.1, -0.42, -0.58, -0.48, -0.18], [-0.03, -0.48, -0.96, -1.14, -1.0, -0.58]],
]);
function shoulders(b: Blueprint): void {
  const put = (s: Solid): Solid => pose(s, [0, 1, 0], [0, 0, -1], [-1, 0, 0], [0.62, 0, 0]);
  const laps: readonly Lap[] = [[0, 0, 0.02, salt], [0, 0.24, 0.03, teal], [0, 1, 0.03, teal], [1, 0.06, 0.03, teal], [1, 0.84, 0.04, coral], [1, 1, 0.05, coral], [2, 0.16, 0.04, dark], [2, 0.16, 0, teal], [2, 0.92, 0.045, salt], [2, 1, 0.05, salt], [3, 0.1, 0.05, dark], [3, 0.1, 0, teal], [3, 0.72, 0.045, coral], [3, 0.8, 0.05, dark], [3, 0.8, 0, salt], [3, 1, 0.03, salt]];
  const within1 = (i: number, d: number): Corner => (y) => {
    const p = PAULDRON[i]!(y);
    return [p[0] - d * Math.min(1, (y + 1.97) * 1.6), p[1] * 0.86];
  };
  b.armor("pauldron", put(paint(clad(PAULDRON, laps, [[within1(4, 0), inner], [within1(3, 0.12), inner], [within1(2, 0.14), inner], [within1(1, 0.12), inner], [within1(0, 0), salt]], [1.4, 1.0, 0.5, 0, -0.5, -1.0, -1.45, -1.95], coral), teal)), { mat: teal, h: 0.025, name: "shoulder hull" });
  b.armor("pauldron", put(paint(extrude(poly([[0.7, 1.42], [0.94, 1.46, 0.04], [1.08, 1.0, 0.1], [1.12, 0, 0.2], [1.05, -0.8, 0.2], [0.82, -1.46, 0.2], [0.56, -2.02, 0.1], [0.3, -2.18, 0.03], [0.2, -1.92], [0.56, -1.4], [0.84, -0.8], [0.9, 0], [0.84, 0.9]]), "z", -0.055, 0.055, 0.018), coral)), { mat: coral, h: 0.022, name: "shoulder keel" });
  const top = facing(PAULDRON, 2), side = facing(PAULDRON, 3);
  b.frame("pauldron", put(add(
    ...spread(1.2, -1.2, 13).map((y) => lie(paint(box(0.055, 0.012, 0.016), cord), side(y, 0.8, 0.05))), ...spread(1.2, -1.2, 9).map((y) => lie(nut(0.026), side(y, 0.18, 0.008))), ...spread(1.2, -1.1, 9).map((y) => lie(nut(0.026), top(y, 0.24, 0.006))),
    lie(louvre(0.17, 0.3, 4), side(-0.42, 0.44, 0.022)), ...[0.95, -0.95].map((y) => lie(paint(box(0.26, 0.007, 0.014), deep), side(y, 0.46, 0.028))),
  )), { mat: salt, h: 0.016, name: "shoulder stitches" });
  const TUBES = [[0.2, 1.36, -0.72, 7, 13], [0.68, 1.4, -0.78, 19, 15], [1.14, 1.32, -0.82, 31, 17]] as const, L = 2.15;
  const way = (yaw: number, pitch: number): V3 => {
    const a = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180;
    return [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
  };
  b.armor("pauldron", add(...TUBES.map(([x, y, z, yaw, pitch]) => aim(add(turned([[0.2, 0.06], [0.265, 0.06, 0.02], [0.27, L - 0.02, 0.02], [0.21, L]], cane), turned([[0, -0.06], [0.2, -0.06, 0.04], [0.285, 0.02, 0.03], [0.285, 0.2, 0.02], [0, 0.2]], brass)), way(yaw, pitch), [x, y, z]))), { mat: cane, h: 0.022, name: "torpedo tubes" });
  const across = (t: number, dy: number): V3[] => TUBES.map(([x, y, z, yaw, pitch]) => step(step([x, y, z], way(yaw, pitch), t), [0, 1, 0], dy));
  b.frame("pauldron", add(
    ...TUBES.map(([x, y, z, yaw, pitch], i) => aim(add(
      move(joint(0.268, 1), 0, 0.8 + i * 0.05, 0), move(joint(0.268, 1), 0, 1.45 - i * 0.05, 0), turned([[0.2, L - 0.16], [0.3, L - 0.16, 0.015], [0.31, L + 0.02, 0.02], [0.22, L + 0.04, 0.01], [0.2, L - 0.1]], steel),
      turned([[0, L - 0.5], [0.19, L - 0.5], [0.2, L - 0.02], [0.17, L + 0.12, 0, 0.012], [0.09, L + 0.24, 0, 0.01], [0, L + 0.27]], coral), turned([[0.17, L + 0.09], [0.192, L + 0.055], [0.202, L + 0.02], [0.17, L + 0.02]], salt), move(whip(0.268, 0.24, 3, i % 2 ? cord : cover), 0, 0.42, 0), move(whip(0.27, 0.24, 3, i % 2 ? cover : cord), 0, L - 0.42, 0),
    ), way(yaw, pitch), [x, y, z])),
    ...[[0.42, -0.31], [L - 0.42, -0.31]].map(([t, d]) => {
      const p = across(t!, d!), o = unit(less(p[2]!, p[0]!));
      return add(paint(tube([step(p[0]!, o, -0.34), p[0]!, p[1]!, p[2]!, step(p[2]!, o, 0.34)], 0.075), node));
    }),
    ...[-0.42, 0.62].map((z) => paint(tube([[0.62, 0.86, z * 0.9], [0.62, 1.08, z]], 0.11), gun)), paint(tube([[0.1, 0.5, 0], [0.5, 0.0, 0]], 0.14), frame),
  ), { mat: steel, h: 0.02, name: "tube fittings" });
  for (const s of [1, -1]) b.muzzles[s > 0 ? "tubeL" : "tubeR"] = { bone: s > 0 ? "pauldronL" : "pauldronR", at: [s * across(L + 0.3, 0)[1]![0], across(L + 0.3, 0)[1]![1], across(L + 0.3, 0)[1]![2]] };
  b.frame("shoulder", add(
    paint(ball(0.62), frame), aim(add(turned([[0, -0.1], [0.4, -0.1], [0.4, 0.06, 0.02], [0.3, 0.12, 0.02], [0.14, 0.12], [0.12, 0.17, 0.012], [0, 0.17]], steel), paint(ring(0.31, 0.035), coral), fine(paint(around(move(cyl(0.03, 0, 0.09, "y"), 0, 0, 0.35), "y", 8), gun), 0)), [1, 0, 0], [0.58, 0.0, 0]), cylm(0.3, -2.3, -0.4, frame),
  ), { mat: frame, h: 0.025, name: "shoulder joint" });
  b.frame("chest", both(add(paint(tube([[1.7, 1.92, 0], [2.3, 1.94, 0]], 0.32), frame), paint(tube([[1.95, 1.93, 0], [2.14, 1.94, 0]], 0.38), steel))), { mat: frame, h: 0.025, name: "shoulder axles" });
}

const UPARM = ribbed([octa(-0.3, 0.56, 0.6, 0.46, 0.58), octa(-0.9, 0.62, 0.64, 0.5, 0.64), octa(-1.6, 0.54, 0.54, 0.46, 0.56), octa(-2.0, 0.46, 0.46, 0.42, 0.48)]);
const FORE = ribbed([hexa(-0.36, 0.26, 0.5, 0.48, 0.46, 0.24, 0.5, 0.26), hexa(-0.9, 0.32, 0.64, 0.56, 0.58, 0.3, 0.66, 0.32), hexa(-1.6, 0.32, 0.62, 0.55, 0.56, 0.3, 0.62, 0.32), hexa(-2.3, 0.25, 0.46, 0.46, 0.44, 0.22, 0.46, 0.25)]);
function arms(b: Blueprint): void {
  b.armor("shoulder", add(paint(UPARM.body({ out: -0.04 }), deep), lames(UPARM, -0.36, -1.98, 3, 0, 8, (i) => (i === 2 ? salt : teal), 0.09, 0.02)), { mat: teal, h: 0.025, name: "upper arm lames" });
  b.frame("shoulder", add(...[-0.8, -1.34].map((y, i) => rivets(UPARM, level(y, 0, 8, 12), 0.09 - i * 0.004, 0.026)), move(whip(0.5, 0.2, 3, cover), 0, -2.06, 0)), { mat: steel, h: 0.018, name: "upper arm rivets" });
  b.frame("elbow", add(turnX(turned([[0, -0.5], [0.36, -0.5, 0.03], [0.44, -0.42, 0.03], [0.44, 0.42, 0.03], [0.36, 0.5, 0.03], [0, 0.5]], frame)), turnX(whip(0.42, 0.5, 5, cover)), ...[1, -1].map((s) => aim(add(turned([[0, -0.02], [0.32, -0.02], [0.32, 0.05, 0.02], [0.22, 0.1, 0.02], [0, 0.1]], steel), paint(ring(0.25, 0.028), brass)), [s, 0, 0], [s * 0.5, 0, 0]))), { mat: frame, h: 0.025, name: "elbow joint" });
  b.armor("elbow", add(
    paint(FORE.body({ out: -0.04 }), deep), panel(FORE, [-0.42, -0.9, -1.6, -1.92], 7.0 + 0.04, 7.96, teal, 0.05), panel(FORE, [-0.5, -0.9, -1.6, -1.92], 6.06, 6.96, teal, 0.05), panel(FORE, [-0.5, -0.9, -1.6, -1.92], 0.06, 0.9, teal, 0.05), panel(FORE, [-0.42, -0.9, -1.6, -1.92], 3.04, 3.96, teal, 0.05), panel(FORE, [-0.5, -0.9, -1.6, -1.92], 4.06, 5.96, deep, 0.04), panel(FORE, [-1.98, -2.26], 0, 8, salt, 0.06),
  ), { mat: teal, h: 0.025, name: "forearm planks" });
  const front = (y: number, a: number, s: Solid): Solid => pin(FORE, s, y, a, 0.05);
  b.frame("elbow", add(
    ...[7.5, 3.5].map((a) => add(front(-1.24, a, louvre(0.2, 0.28, 4)), ...[-0.62, -1.8].flatMap((y) => [-0.24, 0.24].map((d) => front(y, a + d, nut(0.028)))))), rivets(FORE, level(-2.12, 0, 8, 14), 0.062, 0.026), move(whip(0.46, 0.16, 2, cover), 0, -2.36, 0),
  ), { mat: steel, h: 0.018, name: "forearm fittings" });
  b.armor("elbow", move(turnX(add(
    turned([[0, 0.3], [0.6, 0.3], [0.62, 0.52, 0.03], [0.62, 0.62, 0.02], [0.4, 0.7, 0.03], [0.32, 0.74], [0.32, 0.92], [0.54, 1.02, 0.02], [0.56, 1.13, 0.02], [0, 1.13]], gun), turned([[0.3, 0.76], [0.4, 0.76, 0.02], [0.4, 0.88, 0.02], [0.3, 0.88]], brass), fine(paint(around(move(cyl(0.036, 0.6, 0.66, "y"), 0, 0, 0.52), "y", 10), steel), 1),
  )), 0, BEARING[1], 0), { mat: gun, h: 0.022, name: "float bearing" });
  hand(b, { k: 1.1, mat: frame, back: teal, pad: rubber, knuckle: brass });
}

const THIGH = ribbed([hexa(0.3, 0.3, 0.56, 0.5, 0.42, 0.25, 0.52, 0.28), hexa(-0.45, 0.46, 0.9, 0.98, 0.7, 0.42, 0.84, 0.42), hexa(-1.4, 0.48, 0.94, 0.98, 0.74, 0.44, 0.9, 0.44), hexa(-2.5, 0.4, 0.74, 0.78, 0.64, 0.34, 0.7, 0.36), hexa(-3.0, 0.34, 0.6, 0.62, 0.54, 0.28, 0.56, 0.3)]);
function thighs(b: Blueprint): void {
  b.armor("hip", pare(add(
    paint(THIGH.body({ out: -0.05 }), deep), lames(THIGH, 0.12, -2.92, 5, -1.94, 1.94, (i) => (i === 4 ? salt : teal), 0.1, 0.03), panel(THIGH, [-0.5, -1.4, -2.5, -2.8], 3.05, 3.95, teal, 0.05), panel(THIGH, [-0.4, -1.4, -2.5, -2.8], 2.08, 2.95, deep, 0.05), panel(THIGH, [-0.4, -1.4, -2.5, -2.8], 4.05, 4.92, deep, 0.05),
  ), [-1.95, -1.0], [-3.1, 0.12], [-1, 0], gun), { mat: teal, h: 0.025, name: "thigh planks" });
  const stick = rail3([[1.06, 0.1, 0.0], [1.24, -0.9, 0.0], [1.18, -1.9, 0.0], [0.9, -2.9, 0.0]]);
  b.frame("hip", add(
    bough(stick, 0.13, 0.11, [0.3, 0.62], 10, 0.8), ...[0.16, 0.48, 0.82].map((t, i) => aim(whip(0.12, 0.26, 3, i === 1 ? cover : cord), stick.dir(t), stick.at(t))), aim(turned([[0, -0.12], [0.17, -0.12, 0.02], [0.17, 0.06, 0.02], [0.08, 0.12, 0.02], [0.06, 0.18], [0, 0.18]], brass), [0, 1, 0], stick.at(0)), aim(turned([[0, -0.1], [0.15, -0.1, 0.02], [0.15, 0.1, 0.02], [0, 0.1]], brass), stick.dir(1), stick.at(1)),
    ...[-0.38, -1.0, -1.6, -2.2].map((y) => rivets(THIGH, level(y, 7.02, 7.98, 5), 0.118, 0.028)), pin(THIGH, louvre(0.24, 0.42, 6), -1.3, 3.5, 0.05), ...[-0.62, -1.98].flatMap((y) => [3.2, 3.8].map((a) => pin(THIGH, nut(0.03), y, a, 0.05))),
  ), { mat: cane, h: 0.02, name: "thigh pole and rivets" });
  b.frame("hip", add(paint(ball(0.6), frame), cylm(0.34, -3.5, -2.9, frame), aim(add(turned([[0, -0.1], [0.44, -0.1], [0.44, 0.05, 0.02], [0.32, 0.12, 0.02], [0.15, 0.12], [0.13, 0.17, 0.012], [0, 0.17]], brass), fine(paint(around(move(cyl(0.032, 0, 0.085, "y"), 0, 0, 0.38), "y", 8), gun), 0)), [1, 0, 0], [0.62, 0.02, 0])), { mat: frame, h: 0.025, name: "hip joint" });
}

const CALF = ribs([-3.25, -2.7, -2.1, -1.3, -0.5, 0.2], [
  [[0.5, 0.64, 0.8, 0.94, 0.94, 0.78], [0.2, 0.22, 0.26, 0.3, 0.3, 0.24]], [[0.42, 0.58, 0.76, 0.9, 0.9, 0.74], [-0.2, -0.36, -0.52, -0.62, -0.58, -0.42]], [[0.05, 0.05, 0.05, 0.05, 0.05, 0.05], [-0.5, -0.86, -1.16, -1.36, -1.24, -0.92]], [[-0.4, -0.52, -0.66, -0.76, -0.74, -0.62], [-0.2, -0.36, -0.52, -0.62, -0.58, -0.42]], [[-0.46, -0.58, -0.7, -0.78, -0.76, -0.64], [0.2, 0.22, 0.26, 0.3, 0.3, 0.24]],
]);
function shins(b: Blueprint): void {
  const laps: readonly Lap[] = [[0, 0, 0.02, salt], [0, 0.3, 0.05, dark], [0, 0.3, 0, teal], [0, 0.92, 0.045, salt], [0, 1, 0.05, salt], [1, 0.1, 0.05, dark], [1, 0.1, 0, teal], [1, 0.8, 0.05, dark], [1, 0.8, 0, coral], [1, 1, 0.03, coral], [2, 0.2, 0.0, dark], [2, 0.2, 0.05, teal], [2, 0.9, 0, dark], [2, 0.9, 0.05, salt], [2, 1, 0.05, salt], [3, 0.08, 0.045, teal], [3, 0.7, 0, dark], [3, 0.7, 0.05, salt], [3, 1, 0.02, salt]];
  b.armor("knee", pare(paint(clad(CALF, laps, [[(y) => [-0.4, CALF[0]!(y)[1] + 0.12], deep], [(y) => [0.4, CALF[0]!(y)[1] + 0.12], deep]], spread(0.2, -3.25, 8), coral, 0.025), teal), [0.35, -0.1], [-0.75, -1.5], [-2, 0], gun), { mat: teal, h: 0.025, name: "calf hull" });
  const canes = [-0.62, -0.31, 0, 0.31, 0.62], top = [0.18, 0.5, 0.72, 0.5, 0.18];
  b.armor("knee", add(...canes.map((x, i) => {
    const z = 0.86 - x * x * 0.62;
    return aim(add(turned([[0, -1.72], [0.15, -1.72, 0.01], [0.17, -1.0], [0.18, 0.6], [0.175, 1.55 + top[i]! - 0.05, 0.02], [0.12, 1.55 + top[i]!, 0.02], [0, 1.55 + top[i]!]], cane), move(joint(0.176, 0.95), 0, 0.62 + (i % 2) * 0.3, 0), move(joint(0.176, 0.95), 0, -0.62 + (i % 2) * 0.24, 0)), unit([x * 0.05, 1, 0.045]), [x, -1.5, z]);
  })), { mat: cane, h: 0.025, name: "bamboo greave" });
  const tie = (y: number, r: number, coat: number): Solid => paint(tube(Array.from({ length: 25 }, (_, i) => {
    const x = mix(-0.84, 0.84, i / 24), w = 0.02 * Math.cos((x / 0.31) * TAU);
    return [x * 0.98, y, 0.84 - (x * x) * 0.62 + 0.185 + w + (y + 1.5) * 0.045 - (Math.abs(x) > 0.75 ? 0.18 : 0)] as V3;
  }), r), coat);
  b.frame("knee", add(
    ...[-0.42, -0.35, -0.28].map((y) => tie(y, 0.036, cover)), ...[-1.62, -1.55].map((y) => tie(y, 0.036, cord)), ...[-2.72, -2.65, -2.58].map((y) => tie(y, 0.036, cover)),
    ...([1, 2] as const).flatMap((s) => spread(0.0, -3.0, 10).map((y) => lie(nut(0.026), facing(CALF, s)(y, s === 1 ? 0.18 : 0.82, 0.01)))), ...spread(-0.1, -2.9, 12).map((y) => lie(paint(box(0.055, 0.012, 0.016), cord), facing(CALF, 0)(y, 0.3, 0.05))),
    ...[-0.75, -1.75].map((y) => lie(paint(box(0.34, 0.007, 0.014), deep), facing(CALF, 1)(y, 0.46, 0.028))), lie(louvre(0.24, 0.32, 5), facing(CALF, 1)(-1.24, 0.46, 0.03)),
  ), { mat: cover, h: 0.018, name: "greave lashings" });
  const JET: V3 = [0.05, -2.32, -0.92], jet = unit([0, -0.74, -0.67]);
  b.frame("knee", aim(add(turned([[0.18, -0.3], [0.32, -0.3], [0.34, 0.1, 0.02], [0.4, 0.2, 0.02], [0.4, 0.44, 0.02], [0.33, 0.46, 0.015], [0.29, 0.2], [0.18, 0.12]], steel), cylm(0.3, 0.04, 0.1, heat), turned([[0.37, 0.26], [0.42, 0.26, 0.01], [0.42, 0.35, 0.01], [0.37, 0.35]], coral), fine(paint(around(move(box(0.014, 0.12, 0.05, 0.004), 0, 0.32, 0.31), "y", 8), gun), 1)), jet, JET), { mat: steel, h: 0.02, name: "calf jet" });
  b.nozzle("knee", step(JET, jet, 0.46), jet, 0.3, "leg");
  b.frame("knee", add(turnX(turned([[0, -0.62], [0.42, -0.62, 0.03], [0.5, -0.54, 0.03], [0.5, 0.54, 0.03], [0.42, 0.62, 0.03], [0, 0.62]], frame)), turnX(whip(0.48, 0.66, 6, cover)), ...[1, -1].map((s) => aim(add(turned([[0, -0.04], [0.38, -0.04], [0.38, 0.05, 0.02], [0.28, 0.11, 0.02], [0.13, 0.11], [0.11, 0.15, 0.012], [0, 0.15]], steel), paint(ring(0.29, 0.03), brass)), [s, 0, 0], [s * 0.62, 0, 0])), cylm(0.3, -3.9, -3.0, frame)), { mat: frame, h: 0.025, name: "knee joint" });
}

const PONTOON = ribs([-2.86, -2.4, -1.9, -1.1, -0.2, 0.8, 1.5], [
  [[-0.42, -0.2, -0.06, 0, 0, 0, 0.02], [0.03, 0.19, 0.27, 0.31, 0.32, 0.31, 0.26]], [[-0.3, 0.06, 0.22, 0.32, 0.34, 0.34, 0.3], [0.035, 0.21, 0.31, 0.36, 0.37, 0.36, 0.3]], [[-0.22, 0.32, 0.56, 0.68, 0.7, 0.68, 0.6], [0.025, 0.12, 0.18, 0.22, 0.23, 0.22, 0.18]], [[-0.22, 0.32, 0.56, 0.68, 0.7, 0.68, 0.6], [-0.025, -0.12, -0.18, -0.22, -0.23, -0.22, -0.18]], [[-0.3, 0.06, 0.22, 0.32, 0.34, 0.34, 0.3], [-0.035, -0.21, -0.31, -0.36, -0.37, -0.36, -0.3]], [[-0.42, -0.2, -0.06, 0, 0, 0, 0.02], [-0.03, -0.19, -0.27, -0.31, -0.32, -0.31, -0.26]],
]);
function feet(b: Blueprint): void {
  const DECKY = -0.44, X = [-0.42, 0.46] as const;
  const put = (s: Solid, x: number, y = 0, z = 0): Solid => pose(s, [0, -1, 0], [0, 0, -1], [1, 0, 0], [x, DECKY - y, -z]);
  const laps = (g: number, line: number, side: number, low: number): readonly Lap[] => [[0, 0, 0.0, g], [0, 0.62, 0.02, line], [0, 1, 0.03, dark], [1, 0, 0.0, side], [1, 0.8, 0.03, low], [2, 0, 0.0, rubber], [2, 1, 0.0, low], [3, 0.2, 0.03, side], [3, 1, 0.0, dark], [4, 0, 0.03, line], [4, 0.38, 0.02, g], [4, 1, 0, node]];
  const hullOf = (ys: readonly number[], tip: boolean): Solid => (tip ? paint(clad(PONTOON, laps(coral, sun, coral, coral), [], ys, coral, 0.012), coral) : paint(clad(PONTOON, laps(salt, coral, teal, deep), [], ys, coral, 0.02), teal));
  b.armor("ankle", add(...X.map((x) => put(hullOf([1.5, 1.1, 0.5, -0.1, -0.7, -0.98], false), x))), { mat: teal, h: 0.025, name: "foot hulls" });
  b.armor("toe", add(...X.flatMap((x) => [put(hullOf([-1.14, -1.5, -1.9, -2.12], false), x, TOE[1], TOE[2]), put(hullOf([-2.15, -2.4, -2.62, -2.86], true), x, TOE[1], TOE[2])])), { mat: teal, h: 0.025, name: "toe hulls" });
  const spot = (i: number, x: number, y: number, q: number, out: number, front = false): ((s: Solid) => Solid) => (s) => put(lie(s, facing(PONTOON, i)(y, q, out)), x, front ? TOE[1] : 0, front ? TOE[2] : 0);
  const cross1 = (z: number, y: number, l: number, coat: number): Solid => add(move(aim(pole(0.1, l, [-0.02, 0.0].slice(0, 1), salt, 0.85), [1, 0, 0], [0.02, 0, 0]), 0, y, z), ...X.map((x) => move(aim(whip(0.1, 0.3, 4, coat), [1, 0, 0], [0, 0, 0]), x, y, z)));
  b.frame("ankle", add(
    cross1(0.72, -0.35, 0.92, cover), cross1(-0.86, -0.35, 0.92, cover), move(paint(box(0.12, 0.12, 1.05, 0.02), frame), 0.02, -0.62, -0.1),
    ...X.flatMap((x, i) => spread(1.2, -0.8, 7).map((y) => spot(i ? 1 : 3, x, y, 0.42, 0.012)(nut(0.026)))), ...X.map((x, i) => spot(i ? 1 : 3, x, 0.2, 0.42, 0.014)(paint(extrude(rect(0.1, 0.26, 0.05), "y", -0.02, 0.014, 0.006), salt))),
  ), { mat: cane, h: 0.02, name: "foot crossbeams" });
  b.armor("ankle", add(
    ...[-1, 1].map((s) => move(paint(extrude(poly([[-0.62, -0.5], [0.52, -0.5], [0.4, 0.06, 0.1], [0.24, 0.34, 0.12], [-0.24, 0.34, 0.12], [-0.42, 0.06, 0.1]]), "x", -0.07, 0.07, 0.025), deep), 0.02 + s * 0.44, 0, 0)), paint(extrude(poly([[-0.62, -0.52], [0.52, -0.52], [0.52, -0.38], [-0.62, -0.38]]), "x", -0.45, 0.49, 0.03), gun),
    move(paint(extrude(poly([[-1.36, -1.0], [-2.02, -1.12, 0.04], [-2.16, -0.7, 0.05], [-2.04, -0.14, 0.08], [-1.76, -0.08, 0.08], [-1.54, -0.42], [-1.34, -0.5]]), "x", -0.055, 0.055, 0.02), coral), 0.02, 0, 0), move(paint(extrude(poly([[-1.74, -0.22], [-1.72, -0.02, 0.05], [-2.08, -0.08, 0.05], [-2.15, -0.44]]), "x", -0.062, 0.062, 0.015), salt), 0.02, 0, 0),
  ), { mat: deep, h: 0.025, name: "ankle cheeks and rudder" });
  b.frame("ankle", add(
    paint(ball(0.4), frame), move(turnX(cylm(0.27, -0.58, 0.58, steel)), 0.02, 0, 0), ...[-1, 1].map((s) => aim(turned([[0, 0], [0.2, 0], [0.2, 0.05, 0.02], [0.1, 0.08], [0, 0.08]], brass), [s, 0, 0], [0.02 + s * 0.56, 0, 0])), move(paint(tube([[0, 0.1, -1.36], [0, -0.38, -1.42], [0, -1.02, -1.42]], 0.06), steel), 0.02, 0, 0),
  ), { mat: frame, h: 0.025, name: "ankle joint" });
  b.frame("toe", add(
    cross1(0.72, 0.42, 0.82, cord), turnX(turned([[0, -0.8], [0.14, -0.8, 0.02], [0.17, -0.74, 0.02], [0.17, 0.78, 0.02], [0.14, 0.84, 0.02], [0, 0.84]], steel)),
    ...X.flatMap((x, i) => spread(-1.24, -2.0, 3).map((y) => spot(i ? 1 : 3, x, y, 0.42, 0.012, true)(nut(0.026)))),
  ), { mat: steel, h: 0.02, name: "toe hinge and beam" });
}

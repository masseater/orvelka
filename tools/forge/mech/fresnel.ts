import { Blueprint } from "../blueprint.ts";
import { HARD, KIND, M, above, aim, below, between, blades, fromFront, fromSide, hand, hose, hub, land, louver, piston, probe, squash } from "../kit.ts";
import { type Shape, type Slice, type Solid, type V2, type V3, add, around, ball, box, circle, curve, cut, cut2, cyl, extrude, fine, groove, grow, half, lathe, limb, loft, meet, mirrored, move, none, only, paint, plate, poly, prism, ring, sink, spin, spline, stud, swirl, sym, tint, tube, turn, views } from "../sdf.ts";

const { main, second, accent, frame, steel, rubber, eye, heat, trim, dark, glass, gun, extra: warm, more: chalk, iron, copper, inner } = M;

export const FRESNEL = {
  ...HARD,
  [main]: { color: 0x1c2d56, rough: 0.28, metal: 0 },
  [second]: { color: 0xcfc8b9, rough: 0.66, metal: 0, kind: KIND.stone },
  [accent]: { color: 0xd97f1f, rough: 0.38, metal: 0 },
  [frame]: { color: 0x2d3038, rough: 0.5, metal: 0.45 },
  [steel]: { color: 0xb9bcbd, rough: 0.2, metal: 1 },
  [rubber]: { color: 0x1e1f23, rough: 0.82, metal: 0 },
  [eye]: { color: 0xffd98a, rough: 0.1, metal: 0, glow: 1, kind: KIND.prism },
  [trim]: { color: 0xba9150, rough: 0.24, metal: 1 },
  [glass]: { color: 0xa4e2d3, rough: 0.05, metal: 1, kind: KIND.prism },
  [warm]: { color: 0xffcb7c, rough: 0.06, metal: 1, glow: 0.6, kind: KIND.prism },
  [chalk]: { color: 0xe2dccd, rough: 0.42, metal: 0 },
  [gun]: { color: 0x3b424e, rough: 0.38, metal: 0.65 },
  [copper]: { color: 0xb06a42, rough: 0.28, metal: 1 },
  [inner]: { color: 0x2b5952, rough: 0.55, metal: 0 },
};

export default function fresnel(): Blueprint {
  const b = new Blueprint("fresnel", 20.4, FRESNEL);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 10, 0]);
  b.joint("waist", "pelvis", [0, 0.9, 0]);
  b.joint("chest", "waist", [0, 1.25, 0]);
  b.joint("neck", "chest", [0, 3.35, 0]);
  b.joint("head", "neck", [0, 0.5, 0.05]);
  b.pair("pauldron", "chest", [1.95, 2.55, -0.05]);
  b.pair("shoulder", "chest", [2.75, 2.15, -0.05]);
  b.pair("elbow", "shoulder", [0.12, -2.85, 0]);
  b.pair("wrist", "elbow", [0, -2.8, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.2, -0.4, 0]);
  b.pair("knee", "hip", [0.05, -4.05, 0.05]);
  b.pair("cuff", "hip", [0.05, -4.05, 0.05]);
  b.pair("ankle", "knee", [0.05, -4.35, -0.1]);
  b.pair("toe", "ankle", [0, -0.8, 0.95]);
  b.pair("skirtF", "pelvis", [0.8, 0.5, 1]);
  b.pair("skirtS", "pelvis", [1.6, 0.45, 0]);
  b.joint("skirtB", "pelvis", [0, 0.45, -0.95]);
  b.joint("lens", "chest", [0, 3.05, -2.35]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  hips(b);
  coat(b);
  chest(b);
  gallery(b);
  lantern(b);
  lens(b);
  engine(b);
  shoulders(b);
  arm(b);
  thigh(b);
  knee(b);
  shin(b);
  foot(b);
  rifle(b);
  b.muzzles.lens = { bone: "lens", at: [0, 0, 0.6] };
  b.muzzles.packL = { bone: "chest", at: [1.0, 2.6, -2.0] };
  b.muzzles.packR = { bone: "chest", at: [-1.0, 2.6, -2.0] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  return b;
}

const polar = (r: number, y: number, a: number, k = 1): V3 => [Math.sin(a) * r, y, Math.cos(a) * r * k];
const EIGHT = Math.PI / 8;
const wheelwise = (s: Solid, n: number, phase = 0): Solid => around(spin(s, 0, 0, -90), "z", n, phase + Math.PI / 2);
const oct = (at: number, r: number, k = 1, x = 0, z = 0): Slice => ({
  at,
  p: Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 2 + EIGHT - (i * Math.PI) / 4, q = r / Math.cos(EIGHT);
    return [x + Math.cos(a) * q, z + Math.sin(a) * q * k, 1] as const;
  }),
});
type Dot = [number, number, number?, number?];
const teeth = (r: number, y0: number, y1: number, n: number, high: number, up: boolean): Dot[] => Array.from({ length: n }, (_, i): Dot[] => {
  const a = y0 + ((y1 - y0) * i) / n, c = y0 + ((y1 - y0) * (i + 1)) / n, bow = (c - a) * 0.09;
  return up ? [[r, a], [r + high, a + (c - a) * 0.12, 0, bow], [r, c]] : [[r, a, 0, bow], [r + high, c - (c - a) * 0.12], [r, c]];
}).flat();
const drum = (r: number, y0: number, y1: number, n: number, high: number, belt = 0.36): Solid => {
  const m = (y0 + y1) / 2, h = ((y1 - y0) * belt) / 2;
  return add(
    fine(paint(add(lathe(poly([[0, y0], ...teeth(r, y0, m - h, n, high, false), [0, m - h]]), "y"), lathe(poly([[0, m + h], ...teeth(r, m + h, y1, n, high, true), [0, y1]]), "y")), glass), 1),
    paint(cyl(r - 0.02, y0, y1, "y"), glass),
    paint(lathe(poly([[0, m - h], [r + high * 0.3, m - h], [r + high * 0.86, m - h * 0.5, 0, 0.012], [r + high * 1.08, m, 0, 0.012], [r + high * 0.86, m + h * 0.5], [r + high * 0.3, m + h], [0, m + h]]), "y"), eye),
  );
};
const arch = (w: number, y0: number, y1: number, k = 1.5): Shape => mirrored([[0, y0], [w, y0], ...Array.from({ length: 7 }, (_, i): V2 => {
  const t = i / 7;
  return [w * (1 - t ** k), y1 - w * 1.7 * (1 - t)];
}), [0, y1]]);

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -0.76], [0.46, -0.76, 0.12], [0.92, -0.3, 0.1], [0.98, 0.3, 0.1], [0.8, 0.9], [0, 0.9]]), side: poly([[-0.72, -0.5, 0.15], [0, -0.78, 0.1], [0.68, -0.4, 0.15], [0.72, 0.88], [-0.72, 0.88]]) }, 0.06),
    move(cyl(0.32, -1.5, 1.5, "x", 0.03), 0, -0.4, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(hub(0.62, 0.36, { mat: frame, cap: trim, n: 8 }), 0.88, -0.4, 0)), { name: "sockets" });
  const k = 0.88;
  const dial = add(
    paint(lathe(poly([[1.0, 0.3], [1.38, 0.3, 0.03], [1.56, 0.4, 0.03], [1.56, 0.5, 0.02], [1.48, 0.52], [1.48, 0.82], [1.56, 0.84, 0.02], [1.56, 0.92, 0.03], [1.38, 1.02, 0.03], [1.0, 1.02]]), "y"), trim),
    paint(lathe(poly([[1.4, 0.5], [1.505, 0.5], [1.505, 0.84], [1.4, 0.84]]), "y"), chalk),
    paint(add(around(move(box(0.026, 0.075, 0.03), 0, 0.605, 1.486), "y", 72), around(move(box(0.034, 0.135, 0.032), 0, 0.665, 1.486), "y", 12)), dark),
  );
  b.armor("pelvis", squash(dial, k), { mat: trim, h: 0.02, name: "azimuth ring" });
  let t: Solid = views({
    front: mirrored([[0, -2.62], [0.16, -2.5, 0.05], [0.42, -2.05, 0.1], [0.4, -0.6], [0.46, 0.42, 0.04], [0, 0.42]]),
    side: poly([[0.5, 0.42], [1.34, 0.42, 0.05], [1.42, 0.1, 0.15], [1.32, -1.0, 0.5], [1.44, -2.05, 0.2], [1.36, -2.62, 0.05], [1.06, -2.62], [0.96, -1.2, 0.3], [0.42, -0.6]]),
  }, 0.05);
  t = plate(t, only(below(-1.92), half(0, 0, -1, -1.0)), 0.05, { c: 0.035, mat: trim });
  const slit = (y: number): Solid => fromFront(arch(0.1, y - 0.26, y + 0.26));
  t = sink(t, only(add(slit(-0.42), slit(-1.32)), half(0, 0, -1, -1)), 0.13, { mat: dark, c: 0.012 });
  b.armor("pelvis", t, { mat: second, name: "tabard" });
}

interface Leaf {
  at: number;
  l: number;
  r: number;
  out: number;
  in: number;
  d: number;
}
const face = (v: Leaf): Slice => ({ at: v.at, p: [[(v.l + v.r) / 2, v.out], [v.r, v.out - v.d, 1], [v.r, v.in - v.d, 1], [(v.l + v.r) / 2, v.in], [v.l, v.in - v.d, 1], [v.l, v.out - v.d, 1]] });
const flank = (v: Leaf): Slice => ({ at: v.at, p: [[v.out - v.d, v.r, 1], [v.out, (v.l + v.r) / 2], [v.out - v.d, v.l, 1], [v.in - v.d, v.l, 1], [v.in, (v.l + v.r) / 2], [v.in - v.d, v.r, 1]] });
const leaf = (at: number, l: number, r: number, out: number, inside: number, d: number): Leaf => ({ at, l, r, out, in: inside, d });

function tails(leaves: readonly Leaf[], cast: (v: Leaf) => Slice, slope: (d: number, flip?: boolean) => Solid, o: { white: readonly [number, number]; belt: readonly [number, number]; frames: readonly number[]; spine: Solid; split?: Solid }): Solid {
  const sign = leaves[0]!.out > leaves[0]!.in ? 1 : -1;
  const lining = loft("y", leaves.map((v) => cast({ ...v, l: v.l - 0.3, r: v.r + 0.3, out: v.out - sign * 0.13, in: v.in - sign * 0.6 })));
  const out = none(lining);
  let s: Solid = loft("y", leaves.map(cast), { c: 0.05 });
  s = meet(s, slope(0), 0.05);
  if (o.split) s = cut(s, o.split, { c: 0.05 });
  s = plate(s, only(slope(-0.26, true), out), 0.06, { c: 0.04, mat: trim });
  s = tint(s, only(slope(-o.white[0]), slope(-o.white[1], true), out), chalk);
  s = groove(s, o.white.map((d) => slope(-d)), { on: out, w: 0.05, deep: 0.035 });
  s = plate(s, only(between(...o.belt), out), 0.055, { c: 0.035, mat: trim });
  s = tint(s, lining, inner);
  return plate(s, only(add(...o.frames.map((y) => between(y - 0.06, y + 0.06)), o.spine), lining, slope(-0.3)), 0.06, { c: 0.03, mat: gun });
}

function coat(b: Blueprint): void {
  const lean = (x: number, y: number, z: number, d: number) => (k: number, flip = false): Solid => (flip ? half(-x, -y, -z, -(d + k)) : half(x, y, z, d + k));
  b.armor("skirtF", tails(
    [leaf(-5.0, 0.5, 1.62, 1.12, 0.76, 0.24), leaf(-3.7, 0.12, 1.34, 0.86, 0.48, 0.24), leaf(-2.2, -0.2, 0.98, 0.5, 0.12, 0.19), leaf(-0.9, -0.42, 0.66, 0.28, -0.1, 0.1), leaf(0.16, -0.47, 0.47, 0.06, -0.2, 0.05)],
    face, lean(-0.8095, -0.5873, 0, 1.623), { white: [0.52, 1.12], belt: [-0.42, -0.16], frames: [-0.9, -1.8, -2.7, -3.6], spine: turn(half2(0.055), 0, 0, 0.16) },
  ), { mat: main, name: "front" });
  b.frame("skirtF", add(paint(move(cyl(0.12, -0.42, 0.42, "x", 0.02), 0, 0.12, -0.08), frame), paint(add(...[-0.24, 0.24].map((x) => move(cyl(0.075, -0.05, 0.05, "z", 0.02), x, -0.29, 0.17))), steel)), { h: 0.022, name: "hinge" });

  b.armor("skirtS", tails(
    [leaf(-6.4, -1.2, 1.0, 1.64, 1.24, 0.22), leaf(-4.4, -1.06, 0.94, 1.18, 0.78, 0.2), leaf(-2.4, -0.9, 0.82, 0.8, 0.42, 0.15), leaf(-0.9, -0.72, 0.68, 0.52, 0.14, 0.1), leaf(0.2, -0.57, 0.57, 0.32, 0, 0.04)],
    flank, lean(0, -0.872, 0.489, 4.781), { white: [0.52, 1.12], belt: [-0.46, -0.2], frames: [-1.0, -2.0, -3.0, -4.0], spine: turn(turn(half2(0.055), 0, Math.PI / 2, 0), 0, 0, 0) },
  ), { mat: main, name: "side", marks: [{ key: "num/w/05", at: [0.86, -2.35, -0.02], n: [1, 0.2, 0], w: 0.86 }] });
  b.frame("skirtS", add(paint(move(cyl(0.13, -0.46, 0.46, "z", 0.02), 0.12, 0.12, 0), frame), paint(add(...[-0.32, 0.32].map((z) => move(cyl(0.08, -0.05, 0.05, "x", 0.02), 0.46, -0.33, z))), steel)), { h: 0.022, name: "hinge" });

  const tail = lean(0.5623, -0.8269, 0, 5.803);
  b.armor("skirtB", tails(
    [leaf(-7.2, -1.42, 1.42, -1.3, -1.7, -0.3), leaf(-5.6, -1.34, 1.34, -0.9, -1.3, -0.28), leaf(-3.4, -1.14, 1.14, -0.44, -0.86, -0.22), leaf(-0.9, -0.88, 0.88, -0.06, -0.46, -0.13), leaf(0.2, -0.7, 0.7, 0.06, -0.24, -0.05)].map((v) => ({ ...v, out: v.in, in: v.out })),
    face, (k, flip) => (flip ? sym(tail(k, true)) : sym(tail(k))), {
      white: [0.52, 1.12], belt: [-0.98, -0.66], frames: [-1.6, -2.8, -4.0, -5.0], spine: sym(move(half2(0.055), 0.6, 0, 0)),
      split: fromFront([[-0.035, -2.9, 0.035], [0.035, -2.9, 0.035], [0.17, -9], [-0.17, -9]]),
    },
  ), { mat: main, name: "tail" });
  b.frame("skirtB", add(
    paint(add(move(cyl(0.13, -0.6, 0.6, "x", 0.02), 0, 0.14, -0.06)), frame),
    sym(aim(paint(add(cyl(0.1, 0, 0.06, "y", 0.02), cyl(0.05, 0, 0.1, "y", 0.02)), steel), [0, 0.17, -1], [0.44, -0.82, -0.47])),
  ), { h: 0.022, name: "half belt" });
}
const half2 = (w: number): Solid => meet(half(1, 0, 0, w), half(-1, 0, 0, w));

const torso = (at: number, f: number, a: number, w: number, s: number, t: number, c: number, k: number): Slice => ({ at, p: [[0, f, 1], [a, f - 0.05, 1], [w, s, 1], [w, -t, 1], [c, -k, 1], [0, -k, 1]] });

function chest(b: Blueprint): void {
  b.frame("waist", add(
    paint(squash(lathe(poly([[0, -0.1], [0.92, -0.1], [0.92, 0.02, 0.02], ...[0, 1, 2, 3].flatMap((i) => [[0.8, 0.08 + i * 0.3, 0.03], [0.9, 0.16 + i * 0.3, 0.03], [0.9, 0.27 + i * 0.3, 0.03], [0.8, 0.34 + i * 0.3, 0.03]] as [number, number, number][]), [0.8, 1.36], [0, 1.36]]), "y"), 0.86), frame),
    paint(squash(around(tube([[0.96, -0.08, 0], [0.98, 1.3, 0.28]], 0.05), "y", 10), 0.86), steel),
    sym(piston([0.62, -0.05, 0.62], [0.74, 1.3, 0.72], 0.1)),
  ), { name: "helix" });
  let c: Solid = loft("y", [
    torso(-0.36, 0.98, 0.4, 0.92, 0.42, 0.46, 0.5, 0.86),
    torso(0.4, 1.2, 0.5, 1.12, 0.48, 0.54, 0.62, 1.0),
    torso(1.3, 1.54, 0.64, 1.48, 0.58, 0.68, 0.82, 1.14),
    torso(2.05, 1.66, 0.72, 1.7, 0.62, 0.76, 0.92, 1.18),
    torso(2.5, 1.44, 0.68, 1.6, 0.54, 0.72, 0.9, 1.14),
    torso(2.88, 1.08, 0.58, 1.22, 0.44, 0.62, 0.8, 1.04),
  ], { mirror: "u", c: 0.07 });
  const front = half(0, 0, -1, -0.3);
  c = plate(c, only(fromFront(mirrored([[0, -0.1], [0.3, -0.1, 0.03], [0.42, 0.6, 0.2], [0.64, 1.42, 0.1], [0.3, 1.7], [0, 1.7]])), front), 0.075, { c: 0.045 });
  c = sink(c, only(fromFront(mirrored([[0, 1.3], [0.66, 3.1], [0, 3.1]])), front), 0.2, { mat: second, c: 0.03 });
  const lapel: V2[] = [[0, 1.3], [0, 0.98], [0.5, 1.46], [1.06, 2.2], [0.88, 2.34], [1.1, 2.6], [1.02, 3.1], [0.66, 3.1]];
  const flapR = fromFront(poly(lapel)), flapL = fromFront(poly(lapel.map(([x, y]): V2 => [-x, y]).reverse()));
  c = plate(c, only(add(flapR, flapL), front), 0.13, { c: 0.05 });
  c = tint(c, only(add(...[1, -1].map((s) => cut(s > 0 ? flapR : flapL, rimmed(s > 0 ? flapR : flapL, 0.07)))), front), trim);
  c = plate(c, between(-0.12, 0.1), 0.06, { c: 0.035, mat: trim });
  c = plate(c, only(fromSide([[-2, 3.2], [-0.55, 3.2], [-0.55, 1.2, 0.1], [-0.8, 0.6, 0.1], [-2, 0.6]])), 0.08, { c: 0.05 });
  c = louver(c, only(fromSide([[-0.42, 0.52, 0.06], [0.3, 0.52, 0.06], [0.36, 1.2, 0.06], [-0.5, 1.2, 0.06]]), sym(half(-1, 0, 0, -0.9))), sym(move(blades([0, 0, 0], [0.5, 0.016, 0.7], 0.17, 4, 0), 1.3, 0.86, 0)), { deep: 0.2, inset: 0.035, slat: trim });
  c = cut(c, sym(move(cyl(0.74, 1.4, 5, "x"), 0, 2.15, -0.05)), { c: 0.06, mat: dark, hollow: true });
  c = cut(c, squash(cyl(0.98, -1, -0.02, "y"), 0.88), { c: 0.05, mat: dark });
  b.armor("chest", c, { mat: main, name: "greatcoat" });

  const lancet = (d: number): Shape => arch(0.13 + d, 1.72 - d, 2.62 + d * 1.6);
  const bay = extrude(cut2(lancet(0.07), lancet(0)), "z", 0.9, 1.5, 0.02);
  b.frame("chest", add(
    paint(turn(bay, 0, 0, 0), trim), paint(extrude(lancet(0), "z", 0.9, 1.36), eye),
    paint(add(...[1.98, 2.26].map((y) => move(box(0.13, 0.018, 0.03, 0.008), 0, y, 1.38)), move(box(0.016, 0.42, 0.03, 0.008), 0, 2.14, 1.38)), trim),
  ), { h: 0.018, name: "lancet" });
  const { dist } = probe(c);
  const dog = add(paint(cyl(0.125, -0.03, 0.045, "y", 0.02), steel), paint(add(cyl(0.07, 0, 0.1, "y", 0.02), move(box(0.155, 0.03, 0.036, 0.014), 0, 0.105, 0)), trim));
  b.frame("chest", add(...([[0.34, 0.22, 0], [0.42, 0.68, 12], [0.55, 1.16, 24]] as const).flatMap(([x, y, a]) => [1, -1].map((s) => {
    const [at, n] = land(dist, [s * x, y, 3], [0, 0, -1]);
    return aim(dog, n, at, [0, 1, 0], s * a);
  }))), { h: 0.018, name: "dogs" });
  b.frame("chest", add(
    sym(move(add(paint(cyl(0.64, 1.34, 1.94, "x", 0.05), main), paint(cyl(0.67, 1.72, 1.84, "x", 0.03), trim), paint(cyl(0.36, 1.6, 2.7, "x", 0.03), steel), paint(cyl(0.5, 1.98, 2.12, "x", 0.03), trim)), 0, 2.15, -0.05)),
  ), { h: 0.025, name: "shoulder shafts" });
}
const rimmed = (s: Solid, d: number): Solid => grow(s, -d);

function gallery(b: Blueprint): void {
  const k = 0.95;
  b.armor("chest", squash(lathe(poly([[0.7, 2.72], [1.12, 2.72], [1.22, 2.98, 0.06], [1.5, 3.12], [1.64, 3.15, 0.03], [1.64, 3.29, 0.03], [0.98, 3.31], [0.94, 3.42, 0.02], [0.7, 3.42]]), "y"), k), { mat: main, h: 0.022, name: "gallery" });
  const console3 = extrude(poly([[1.04, 2.62], [1.16, 2.62, 0.03], [1.24, 2.84, 0.08], [1.52, 3.02, 0.05], [1.58, 3.15], [1.04, 3.15]]), "x", -0.06, 0.06, 0.02);
  b.frame("chest", squash(add(
    paint(around(turn(console3, 0, 0, 0), "y", 14, EIGHT / 2), trim),
    paint(move(ring(1.64, 0.035, "y"), 0, 3.22, 0), trim),
  ), k), { h: 0.02, name: "consoles" });
  const post = add(cyl(0.036, 3.28, 3.86, "y"), move(ball(0.058), 0, 3.88, 0), cyl(0.06, 3.28, 3.34, "y", 0.015));
  b.frame("chest", squash(paint(add(
    around(move(post, 0, 0, 1.54), "y", 14, EIGHT / 2),
    move(ring(1.54, 0.032, "y"), 0, 3.82, 0), move(ring(1.54, 0.024, "y"), 0, 3.57, 0),
  ), trim), k), { h: 0.018, slack: 1.5, name: "railing" });
  b.frame("neck", add(
    paint(lathe(poly([[0, -0.4], [0.86, -0.4], [0.86, 0.02, 0.03], [0.74, 0.06], [0.74, 0.14], [0.82, 0.18, 0.02], [0.82, 0.28, 0.02], [0.74, 0.32], [0.7, 0.46], [0, 0.46]]), "y"), frame),
    paint(around(move(cyl(0.09, 0.13, 0.33, "y", 0.02), 0, 0, 0.8), "y", 10), trim),
  ), { h: 0.022, name: "chariot" });
}

function lantern(b: Blueprint): void {
  b.armor("head", lathe(poly([[0.6, -0.12], [1.0, -0.08, 0.04], [1.2, 0.08, 0.05], [1.2, 0.3, 0.03], [1.1, 0.4, 0.03], [0.7, 0.42]]), "y"), { mat: chalk, h: 0.022, name: "murette" });
  b.frame("head", add(
    paint(around(move(cyl(0.075, 1.08, 1.235, "z", 0.02), 0, 0.19, 0), "y", 12), trim),
    paint(lathe(poly([[0.9, 0.38], [1.1, 0.38], [1.1, 0.47, 0.02], [0.9, 0.47]]), "y"), trim),
    drum(0.76, 0.44, 1.56, 3, 0.1, 0.34),
  ), { h: 0.02, name: "drum lens" });
  const r = 1.02, n = 10;
  const at = (i: number, y: number): V3 => polar(r, y, ((i + 0.5) / n) * Math.PI * 2);
  const upright = (v: V3): Solid => move(cyl(0.042, -0.56, 0.56, "y"), ...v);
  b.frame("head", paint(add(...Array.from({ length: n }, (_, i) => i).filter((i) => i < 3 || i > 5).flatMap((i) => {
    const m: V3 = polar(r, 1.0, ((i + 1) / n) * Math.PI * 2);
    return [tube([at(i, 0.44), m, at(i + 1, 1.56)], 0.034), tube([at(i, 1.56), m, at(i + 1, 0.44)], 0.034), upright(at(i, 1.0))];
  }), upright(at(3, 1.0)), upright(at(5, 1.0))), trim), { h: 0.018, name: "astragals" });
  let blind: Solid = lathe(poly([[0.93, 0.44], [1.04, 0.44], [1.04, 1.56], [0.93, 1.56]]), "y");
  blind = groove(only(blind, half(0, 0, 1, -0.32)), around(half(1, 0, 0, 0), "y", 5));
  b.armor("head", stud(blind, [half(0, 1, 0, 0.58), half(0, 1, 0, 1.42)], "x", 0.2, { r: 0.035, phase: 0.1, mat: trim, on: half(0, 0, 1, -0.3) }), { mat: main, h: 0.022, name: "blinds" });

  const line = spline([[1.24, 1.72], [1.12, 1.86], [0.94, 2.06], [0.7, 2.26], [0.44, 2.4], [0.3, 2.46]], false, 4);
  const eave = (s: Solid): Solid => only(s, half(0.84, 0, -0.54, 0), half(-0.84, 0, -0.54, 0));
  b.armor("head", add(
    paint(lathe(poly([[0, 1.46], [1.18, 1.46], [1.34, 1.52, 0.03], [1.38, 1.6, 0.03], [1.36, 1.7, 0.03], ...line, [0.26, 2.56], [0, 2.56]]), "y"), main),
    paint(eave(lathe(poly([[1.0, 1.72], [1.3, 1.735, 0.03], [1.68, 1.45, 0.02], [1.68, 1.37, 0.02], [1.28, 1.5], [1.0, 1.5]]), "y")), main),
    paint(eave(lathe(poly([[1.6, 1.36], [1.73, 1.33, 0.02], [1.75, 1.42, 0.02], [1.67, 1.48]]), "y")), trim),
  ), { mat: main, h: 0.022, name: "cupola" });
  b.frame("head", paint(around(tube(line.map(([q, y]): V3 => [0, y + 0.012, q + 0.012]), 0.042), "y", 10, Math.PI / 10), trim), { h: 0.02, name: "ribs" });
  b.frame("head", add(
    paint(lathe(poly([[1.2, 1.43], [1.33, 1.43, 0.02], [1.4, 1.5, 0.03], [1.4, 1.56, 0.02], [1.2, 1.56]]), "y"), trim),
    paint(lathe(poly([[0, 2.48], [0.32, 2.48, 0.02], [0.32, 2.58, 0.02], [0.2, 2.62], [0.2, 2.7], [0, 2.7]]), "y"), trim),
    paint(move(ball(0.31), 0, 2.94, 0), trim),
    paint(around(move(cyl(0.045, 0.24, 0.34, "z"), 0, 2.94, 0), "y", 10), dark),
    paint(lathe(poly([[0, 3.2], [0.13, 3.2, 0.02], [0.1, 3.32, 0.02], [0.045, 3.4], [0.04, 3.9], [0, 4.06]]), "y"), steel),
  ), { h: 0.02, name: "ventilator" });
  const arrow = extrude(poly([[-0.72, -0.2, 0.02], [-0.5, -0.06, 0.02], [0.4, -0.035], [0.38, -0.15, 0.02], [0.82, 0, 0.02], [0.38, 0.15, 0.02], [0.4, 0.035], [-0.5, 0.06, 0.02], [-0.72, 0.2, 0.02], [-0.6, 0]]), "x", -0.032, 0.032, 0.01);
  b.frame("head", move(spin(add(paint(arrow, accent), paint(add(ball(0.075), cyl(0.06, -0.1, 0.1, "y", 0.015)), trim)), 0, 28, 0), 0, 3.62, 0), { h: 0.018, name: "vane" });
}

export function optic(r: number, o: { deep?: number; ribs?: number } = {}): Solid {
  const k = r / 2.74, z = (o.deep ?? 1) * k;
  const tooth = (a: number, c: number, high: number): Solid => lathe(poly([[a, -high * z, 0, 0.022 * k], [c, -0.07 * z], [c, 0.07 * z, 0, 0.022 * k], [a, high * z]]), "z");
  const band = (from: number, to: number, n: number, high: number): Solid => add(...Array.from({ length: n }, (_, i) => tooth((from + ((to - from) * i) / n) * k, (from + ((to - from) * (i + 1)) / n) * k, high + i * 0.02)));
  return add(
    fine(paint(add(band(1.78, 2.44, 4, 0.25), band(1.04, 1.72, 4, 0.17)), glass), 1),
    paint(lathe(poly([[1.0 * k, -0.07 * z], [2.44 * k, -0.07 * z], [2.44 * k, 0.07 * z], [1.0 * k, 0.07 * z]]), "z"), glass),
    paint(lathe(poly([[0, -0.46 * z], [0.24 * k, -0.45 * z, 0, 0.01], [0.42 * k, -0.4 * z], [0.44 * k, -0.33 * z], [0.7 * k, -0.24 * z, 0, 0.012], [0.95 * k, -0.08 * z], [0.95 * k, 0.08 * z], [0.7 * k, 0.24 * z, 0, 0.012], [0.44 * k, 0.33 * z], [0.42 * k, 0.4 * z], [0.24 * k, 0.45 * z, 0, 0.01], [0, 0.46 * z]]), "z"), warm),
    paint(lathe(poly([[0.92 * k, -0.28 * z], [1.05 * k, -0.28 * z, 0.02], [1.05 * k, 0.28 * z, 0.02], [0.92 * k, 0.28 * z]]), "z"), trim),
    paint(lathe(poly([[1.7 * k, -0.27 * z], [1.8 * k, -0.27 * z, 0.02], [1.8 * k, 0.27 * z, 0.02], [1.7 * k, 0.27 * z]]), "z"), trim),
    paint(wheelwise(move(box(0.04 * k + 0.008, 0.72 * k, 0.31 * z, 0.012), 0, 1.74 * k, 0), o.ribs ?? 8), trim),
  );
}

function hoop(k: number): Solid {
  const cut2d = (list: readonly (readonly [number, number, number?])[]): Solid => lathe(poly(list.map(([r, z, c = 0]) => [r * k, z * k, c] as const)), "z");
  const half1: [number, number, number?][] = [[2.4, 0.26], [2.46, 0.33, 0.02], [2.5, 0.33], [2.5, 0.29], [2.68, 0.29], [2.68, 0.33], [2.71, 0.33, 0.02], [2.8, 0.23, 0.03], [2.8, 0.14], [2.755, 0.14]];
  const band = (a: number, c: number, y0: number, y1: number): Solid => cut2d([[a, y0], [c, y0], [c, y1], [a, y1]]);
  return add(
    paint(cut2d([...half1.map(([r, z, c = 0]): [number, number, number] => [r, -z, c]), ...half1.slice().reverse()]), trim),
    paint(add(band(2.48, 2.7, 0.2, 0.302), band(2.48, 2.7, -0.302, -0.2), band(2.7, 2.767, -0.16, 0.16)), main),
    fine(paint(add(...[1, -1].map((s) => wheelwise(move(ball(0.055), 0, 2.59 * k, s * 0.3 * k), 32))), trim)),
  );
}
const racks = (k: number): Solid => paint(wheelwise(move(box(0.055, 0.05, 0.1), 0, 2.8 * k - 0.01, 0), Math.round(56 * k)), steel);
function truck(k: number): Solid {
  let t: Solid = views({
    front: poly([[-0.4, 2.44, 0.05], [0.4, 2.44, 0.05], [0.48, 2.84, 0.1], [0.22, 3.32, 0.1], [-0.22, 3.32, 0.1], [-0.48, 2.84, 0.1]]),
    side: poly([[-0.45, 2.44, 0.06], [0.45, 2.44, 0.06], [0.45, 2.92, 0.1], [0.3, 3.32, 0.08], [-0.3, 3.32, 0.08], [-0.45, 2.92, 0.1]]),
  }, 0.05);
  t = plate(t, only(fromFront([[-0.3, 2.5, 0.04], [0.3, 2.5, 0.04], [0.34, 2.72, 0.04], [-0.34, 2.72, 0.04]])), 0.035, { c: 0.02, mat: trim });
  t = cut(t, move(box(0.32, 0.5, 0.2, 0.03), 0, 3.26, 0), { mat: dark, c: 0.02 });
  return wheelwise(move(t, 0, 2.8 * (k - 1), 0), 3);
}
const wheels = (k: number): Solid => wheelwise(move(add(
  paint(cyl(0.27, -0.13, 0.13, "z", 0.04), trim), paint(cyl(0.09, -0.53, 0.53, "z", 0.02), steel), paint(cyl(0.16, -0.49, 0.49, "z", 0.02), trim),
), 0, 3.08 + 2.8 * (k - 1), 0), 3);

function lens(b: Blueprint): void {
  b.frame("lens", optic(2.74), { h: 0.02, name: "optic" });
  b.armor("lens", hoop(1), { mat: trim, name: "hoop" });
  b.frame("lens", racks(1), { h: 0.022, name: "gear" });
  b.armor("lens", truck(1), { mat: accent, name: "trucks" });
  b.frame("lens", wheels(1), { h: 0.022, name: "wheels" });
  const strut = tube([[0, 2.44, 0.28], [0, 1.4, 0.5], [0, 0.3, 0.74]], 0.075);
  b.frame("lens", add(paint(wheelwise(strut, 3, Math.PI / 3), trim), paint(cyl(0.38, 0.56, 0.86, "z", 0.05), trim), paint(cyl(0.24, 0.8, 1.02, "z", 0.04), steel)), { h: 0.022, name: "spider" });
}
const between3 = (a: number, c: number): Solid => meet(half(0, 0, -1, -a), half(0, 0, 1, c));

function engine(b: Blueprint): void {
  let p: Solid = views({
    front: mirrored([[0, 0.5], [0.74, 0.5, 0.12], [1.06, 1.1, 0.2], [1.04, 2.2, 0.2], [0.62, 2.84, 0.16], [0, 2.84]]),
    side: poly([[-0.8, 0.5], [-1.5, 0.62, 0.14], [-1.74, 1.2, 0.2], [-1.66, 2.1, 0.2], [-1.3, 2.84, 0.1], [-0.8, 2.84]]),
  }, 0.08);
  p = sink(p, only(prism(circle(0.6, 0, 1.52), "z", -9, 0)), 0.2, { mat: dark, c: 0.03 });
  p = plate(p, only(prism(cut2(circle(0.74, 0, 1.52), circle(0.58, 0, 1.52)), "z", -9, 0)), 0.05, { c: 0.025, mat: trim });
  b.armor("chest", p, { mat: main, name: "clock case" });
  const gear = (r: number, n: number): Solid => add(
    cut(cyl(r, -0.045, 0.045, "z", 0.012), wheelwise(move(cyl(r * 0.24, -1, 1, "z"), 0, r * 0.56, 0), 5)),
    wheelwise(move(box(0.034, 0.045, 0.045, 0.01), 0, r + 0.02, 0), n), cyl(0.07, -0.09, 0.09, "z", 0.015));
  b.frame("chest", paint(add(move(gear(0.3, 20), -0.18, 1.62, -1.62), move(gear(0.2, 14), 0.3, 1.48, -1.58), move(gear(0.15, 11), 0.08, 1.16, -1.62)), trim), { h: 0.018, name: "clockwork" });
  b.frame("chest", add(
    paint(tube([[0, 2.5, -1.2], [0, 2.86, -1.3], [0, 3.05, -1.52]], 0.26), frame),
    paint(move(aim(add(cyl(0.44, -0.12, 0.14, "y", 0.05), cyl(0.5, -0.02, 0.05, "y", 0.02)), [0, 0, -1], [0, 0, 0]), 0, 3.05, -1.36), trim),
    sym(hose([[0.86, 1.3, -1.46], [1.34, 0.9, -1.62], [1.5, 0.42, -1.2], [1.16, 0.2, -0.62]], 0.1)),
  ), { h: 0.022, name: "pedestal" });
  const out: V3 = [0, -0.87, -0.48];
  b.frame("chest", sym(aim(reflector(0.5, 0.96), [0, 0.87, 0.48], [0.72, 0.185, -1.4])), { h: 0.02, name: "reflectors" });
  b.nozzle("chest", [0.72, -0.65, -1.86], out, 0.42, "back");
  b.nozzle("chest", [-0.72, -0.65, -1.86], out, 0.42, "back");
}

function reflector(r: number, l: number): Solid {
  const outer = spline([[r * 0.5, 0.02], [r * 0.66, -l * 0.16], [r * 0.84, -l * 0.42], [r * 0.95, -l * 0.7], [r, -l]], false, 4);
  const inside = spline([[r * 0.4, -l * 0.18], [r * 0.7, -l * 0.44], [r * 0.84, -l * 0.72], [r * 0.9, -l]], false, 4);
  return add(
    paint(lathe(poly([[0, l * 0.34], [r * 0.42, l * 0.34, 0.03], [r * 0.52, l * 0.2, 0.03], [r * 0.5, 0.02], [0, 0.02]]), "y"), gun),
    paint(lathe(poly([[0, 0.02], ...outer, ...inside.slice().reverse(), [0, -l * 0.12]]), "y"), copper),
    paint(lathe(poly([[0, -l * 0.1], ...inside.map(([q, y]): V2 => [q + 0.012, y + 0.004]), ...inside.map(([q, y]): V2 => [q - 0.024, y]).reverse(), [0, -l * 0.16]]), "y"), steel),
    paint(lathe(poly([[0, -l * 0.11], [r * 0.38, -l * 0.17], [r * 0.4, -l * 0.22], [0, -l * 0.2]]), "y"), heat),
    paint(add(move(ring(r * 0.99, 0.045, "y"), 0, -l + 0.03, 0), around(tube(outer.map(([q, y]): V3 => [0, y, q + 0.01]), 0.03), "y", 8)), trim),
    paint(add(cyl(r * 0.12, -l * 0.78, -l * 0.1, "y", 0.02), move(ball(r * 0.17), 0, -l * 0.78, 0)), heat),
  );
}

function shoulders(b: Blueprint): void {
  const lean = (s: Solid): Solid => move(spin(s, 0, 0, -13), 0.95, -0.08, 0);
  const line = spline([[0.24, 0.7], [0.5, 0.58], [0.78, 0.36], [0.98, 0.08], [1.12, -0.16], [1.3, -0.35], [1.42, -0.44]], false, 4);
  const r = add(
    paint(lathe(poly([[0, 0.78], [0.2, 0.76], ...line, [1.42, -0.52, 0.02], [1.2, -0.56], [1.0, -0.56], [1.0, -0.42], [0, -0.42]]), "y"), main),
    paint(lathe(poly([[1.1, -0.33], [1.31, -0.325, 0.02], [1.47, -0.42, 0.025], [1.47, -0.52, 0.025], [1.22, -0.585, 0.02], [1.1, -0.57]]), "y"), trim),
    paint(lathe(poly([[1.0, -1.02], [1.22, -1.02], [1.26, -1.09, 0.03], [1.26, -1.23, 0.04], [1.18, -1.29, 0.03], [1.0, -1.29]]), "y"), main),
  );
  b.armor("pauldron", meet(lean(r), half(-1, 0, 0, -0.08)), { mat: main, h: 0.022, name: "roof" });
  let g: Solid = lathe(poly([[0.99, -1.04], ...teeth(1.07, -1.04, -0.88, 2, 0.1, false), ...teeth(1.07, -0.7, -0.54, 2, 0.1, true), [0.99, -0.54]]), "y");
  g = add(paint(g, glass), paint(lathe(poly([[0.99, -0.88], [1.09, -0.88], [1.16, -0.84, 0, 0.012], [1.18, -0.79, 0, 0.01], [1.16, -0.74], [1.09, -0.7], [0.99, -0.7]]), "y"), eye));
  const keep = half(-1, 0, 0, -0.1);
  b.frame("pauldron", meet(lean(g), keep), { h: 0.02, name: "prisms" });
  b.frame("pauldron", meet(lean(add(
    paint(around(tube(line.map(([q, y]): V3 => [0, y + 0.012, q + 0.012]), 0.045), "y", 12, Math.PI / 12), trim),
    paint(around(move(box(0.035, 0.28, 0.04, 0.012), 0, -0.79, 1.19), "y", 12, Math.PI / 12), trim),
    paint(lathe(poly([[0, 0.7], [0.29, 0.68, 0.02], [0.29, 0.78, 0.03], [0.13, 0.84], [0.12, 0.92], [0, 0.92]]), "y"), trim),
    paint(move(ball(0.19), 0, 1.06, 0), trim), paint(cyl(0.05, 1.2, 1.32, "y", 0.02), steel),
    paint(add(move(ring(1.26, 0.033, "y"), 0, -1.05, 0), move(ring(1.25, 0.033, "y"), 0, -1.26, 0)), trim),
  )), keep), { h: 0.02, name: "ribs" });
  b.frame("pauldron", paint(move(cyl(0.4, -0.2, 0.7, "x", 0.04), 0, -0.4, 0), frame), { name: "boss" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(lathe(poly([[0, -0.56], [0.34, -0.56, 0.05], [0.56, -0.26, 0.16], [0.58, 0.08, 0.16], [0.46, 0.42, 0.1], [0, 0.5]]), "x"), frame),
    paint(limb([{ y: -2.78, w: 0.25, f: 0.29, b: -0.29, c: 0.1, x: 0.11 }, { y: -1.4, w: 0.29, f: 0.32, b: -0.32, c: 0.1, x: 0.07 }, { y: -0.2, w: 0.36, f: 0.37, b: -0.37, c: 0.12 }]), frame),
    piston([-0.26, -0.7, -0.3], [-0.12, -2.56, -0.36], 0.085),
  ), { name: "bone" });
  let u: Solid = loft("y", [oct(-2.42, 0.49, 1.08, 0.11), oct(-1.7, 0.51, 1.08, 0.09), oct(-0.8, 0.42, 1.04, 0.05)], { linear: true, c: 0.05 });
  u = plate(u, add(between(-2.42, -2.24), between(-1.02, -0.86)), 0.05, { c: 0.03, mat: trim });
  u = plate(u, only(fromSide(turnedArch(0.2, -2.08, -1.3)), half(-1, 0, 0, -0.1)), 0.05, { c: 0.025, mat: main });
  b.armor("shoulder", u, { mat: chalk, name: "shaft" });

  b.frame("elbow", add(
    hub(0.48, 0.98, { mat: frame, cap: trim, n: 8 }),
    paint(limb([{ y: -2.72, w: 0.26, f: 0.29, b: -0.29, c: 0.1 }, { y: -0.4, w: 0.31, f: 0.35, b: -0.35, c: 0.12 }, { y: 0.1, w: 0.24, f: 0.28, b: -0.28, c: 0.1 }]), frame),
  ), { name: "bone" });
  let e: Solid = loft("y", [oct(-2.62, 0.82, 1.08, 0.04), oct(-2.3, 0.73, 1.08, 0.04), oct(-1.2, 0.56, 1.1, 0.03), oct(-0.3, 0.49, 1.08, 0.02, -0.03)], { linear: true, c: 0.05 });
  e = meet(e, half(0, 0.95, 0.3, -0.46), 0.05);
  e = plate(e, only(below(-1.86)), 0.09, { c: 0.05, mat: chalk });
  e = plate(e, only(below(-2.5)), 0.13, { c: 0.05, mat: trim });
  e = plate(e, add(...[-0.98, -1.26, -1.54].map((y) => between(y - 0.055, y + 0.055))), 0.045, { c: 0.028, mat: trim });
  e = meet(e, half(-1, 0, 0.35, 0.72), 0.05);
  e = cut(e, loft("y", [oct(-3, 0.66, 1.08, 0.04), oct(-1.9, 0.48, 1.08, 0.04), oct(-0.9, 0.36, 1.08), oct(0.6, 0.36, 1.08)], { linear: true }), { mat: dark });
  b.armor("elbow", e, { mat: main, name: "sleeve" });
  let cop: Solid = lathe(poly([[0.5, -0.36], [0.62, -0.32, 0.04], [0.68, -0.1, 0.1], [0.68, 0.14, 0.1], [0.62, 0.4, 0.04], [0.5, 0.44]]), "x");
  cop = meet(meet(cop, half(0, 0.5, 0.86, -0.1), 0.04), half(0, 1, 0, 0.42), 0.04);
  b.armor("elbow", plate(cop, only(half(0, -0.5, -0.86, 0.24)), 0.035, { c: 0.02, mat: trim }), { mat: main, h: 0.022, name: "cop" });
  b.frame("elbowL", move(add(
    aim(add(
      paint(lathe(poly([[0, -0.1], [0.36, -0.1], [0.42, -0.02, 0.03], [0.42, 0.08, 0.02], [0.35, 0.08], [0.33, 0.02], [0, 0.02]]), "y"), trim),
      paint(lathe(poly([[0, 0.0], [0.34, 0.0], [0.26, 0.07], [0.25, 0.02], [0.16, 0.1], [0.15, 0.05], [0, 0.12]]), "y"), glass),
      ...[0, 1, 2].map((i) => paint(move(cyl(0.035, -0.02, 0.11, "y", 0.01), ...polar(0.385, 0, (i * Math.PI * 2) / 3)), steel)),
    ), [1, 0.14, 0], [0.18, 0, 0]),
    paint(box(0.22, 0.12, 0.12, 0.03), gun),
  ), 0.78, -2.16, 0), { h: 0.018, name: "heliograph" });
  hand(b, { k: 1, back: main, knuckle: trim });
}
const turnedArch = (w: number, y0: number, y1: number): Shape => arch(w, y0, y1);

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(lathe(poly([[0, -0.48], [0.38, -0.48, 0.05], [0.56, -0.2, 0.14], [0.58, 0.14, 0.14], [0.46, 0.42, 0.1], [0, 0.48]]), "x"), frame),
    paint(limb([{ y: -3.95, w: 0.36, f: 0.42, b: -0.4, c: 0.12, x: 0.04 }, { y: -2.2, w: 0.38, f: 0.42, b: -0.4, c: 0.14, x: 0.03 }, { y: -0.25, w: 0.38, f: 0.42, b: -0.42, c: 0.14 }]), frame),
    sym(piston([0.4, -2.5, -0.3], [0.36, -3.8, -0.16], 0.085)),
  ), { name: "bone" });
  let t: Solid = loft("y", [oct(-3.24, 0.62, 1.12, 0.05, 0.05), oct(-2.8, 0.56, 1.14, 0.05, 0.05), oct(-0.9, 0.64, 1.14, 0.04, 0.04), oct(-0.42, 0.56, 1.1, 0.02, 0.02)], { linear: true, c: 0.06 });
  t = meet(t, half(0, -0.94, -0.34, 2.78), 0.05);
  t = plate(t, half(0, 0.94, 0.34, -2.46), 0.07, { c: 0.045, mat: main });
  t = plate(t, above(-0.92), 0.07, { c: 0.045, mat: main });
  const pane = (s: number): Solid => only(fromSide([[-0.3, -2.44, 0.06], [0.42, -2.6, 0.06], [0.4, -1.14, 0.06], [-0.32, -1.14, 0.06]]), half(-s, 0, 0, -0.2));
  t = sink(t, add(pane(1), pane(-1)), 0.17, { mat: dark, c: 0.03 });
  t = cut(t, move(cyl(0.68, -9, 9, "x"), 0, 0.04, 0), { c: 0.05, mat: dark });
  t = cut(t, loft("y", [oct(-4, 0.5, 1.14, 0.05, 0.05), oct(-2.4, 0.44, 1.14, 0.05, 0.05)], { linear: true }), { mat: dark });
  b.armor("hip", t, { mat: chalk, name: "shaft" });
  b.frame("hip", add(...[1, -1].map((s) => {
    const x = 0.05 + s * 0.6;
    return add(
      paint(add(tube([[x, -1.2, -0.28], [x - s * 0.02, -2.5, 0.38]], 0.038), tube([[x, -1.2, 0.38], [x - s * 0.02, -2.38, -0.26]], 0.038)), steel),
      paint(move(ring(0.13, 0.04, "x"), x - s * 0.01, -1.83, 0.05), trim),
    );
  })), { h: 0.018, name: "tie rods" });
}

function knee(b: Blueprint): void {
  const x = 0.03, z = 0.14, keep = half(0, 0, -1, 0.12);
  const put = (s: Solid): Solid => move(s, x, 0, z);
  const line = spline([[0.2, 0.9], [0.44, 0.8], [0.66, 0.6], [0.82, 0.34], [0.9, 0.18]], false, 4);
  let d: Solid = lathe(poly([[0, 0.94], ...line, [0.95, 0.12, 0.02], [0.93, 0.02, 0.02], [0, 0.02]]), "y");
  d = plate(d, below(0.14), 0.03, { c: 0.02, mat: trim });
  b.armor("knee", meet(put(d), keep, 0.05), { mat: main, h: 0.022, name: "dome" });
  b.frame("knee", meet(put(add(
    drum(0.66, -0.5, 0.04, 2, 0.08, 0.42),
    paint(around(tube(line.map(([q, y]): V3 => [0, y + 0.01, q + 0.01]), 0.036), "y", 10, Math.PI / 10), trim),
    paint(around(add(tube([[-0.21, -0.5, 0.8], [0, -0.23, 0.835], [0.21, 0.04, 0.8]], 0.028), tube([[0.21, -0.5, 0.8], [0, -0.23, 0.835], [-0.21, 0.04, 0.8]], 0.028), move(cyl(0.034, -0.52, 0.06, "y"), 0.258, 0, 0.794)), "y", 10), trim),
  )), keep), { h: 0.018, name: "range light" });
  const low = half(0, 0, -1, 0.5);
  b.armor("knee", meet(put(add(
    paint(lathe(poly([[0.5, -0.8], [0.9, -0.8], [0.9, -0.52, 0.03], [0.82, -0.46, 0.02], [0.5, -0.46]]), "y"), chalk),
    paint(lathe(poly([[0.5, -1.12], [0.7, -1.1], [0.86, -0.96, 0.05], [1.02, -0.92, 0.02], [1.02, -0.79, 0.03], [0.5, -0.77]]), "y"), main),
  )), low, 0.04), { mat: main, h: 0.022, name: "balcony" });
  b.frame("knee", meet(put(paint(move(add(ring(0.96, 0.028, "y"), move(ring(1.03, 0.032, "y"), 0, -0.27, 0), around(move(cyl(0.03, -0.3, 0, "y"), 0, 0, 0.96), "y", 12)), 0, -0.56, 0), trim)), low), { h: 0.018, name: "rail" });
}

function shin(b: Blueprint): void {
  b.frame("knee", add(
    hub(0.5, 1.0, { mat: frame, cap: trim, n: 8 }),
    paint(limb([{ y: -4.2, w: 0.32, f: 0.34, b: -0.46, c: 0.1, x: 0.04 }, { y: -1.4, w: 0.38, f: 0.38, b: -0.46, c: 0.12 }, { y: 0.1, w: 0.28, f: 0.32, b: -0.32, c: 0.1 }]), frame),
  ), { name: "bone" });
  const z = -0.12, x = 0.05;
  let s: Solid = move(lathe(poly([[0, -4.14], [1.0, -4.14], [0.92, -3.9, 0, 0.02], [0.8, -3.4, 0, 0.03], [0.71, -2.7, 0, 0.02], [0.655, -1.9], [0.63, -1.1], [0.63, -0.5], [0, -0.5]]), "y"), x, 0, z);
  s = meet(s, half(0, 0.968, -0.25, -0.7), 0.04);
  s = tint(s, only(swirl("y", 1, 2.3, 0.46, 0.3, [z, x]), above(-3.36)), main);
  s = plate(s, below(-3.36), 0.07, { c: 0.045, mat: second });
  s = plate(s, below(-3.94), 0.12, { c: 0.045, mat: gun });
  const slot = (y: number, k = 0): Shape => arch(0.1 + k, y - 0.2 - k, y + 0.22 + k * 1.6);
  s = plate(s, only(prism(cut2(slot(-2.0, 0.055), slot(-2.0)), "z", 0, 9)), 0.05, { c: 0.02, mat: trim });
  s = sink(s, only(prism(slot(-2.0), "z", 0, 9)), 0.13, { mat: dark, c: 0.012 });
  s = plate(s, only(prism(cut2(arch(0.27, -3.98, -3.02), arch(0.19, -4.2, -3.13)), "z", 0, 9)), 0.12, { c: 0.03, mat: trim });
  s = sink(s, only(prism(arch(0.19, -3.94, -3.13), "z", 0, 9)), 0.06, { mat: main, c: 0.015 });
  s = cut(s, move(lathe(poly([[0, -5], [0.86, -5], [0.78, -3.92], [0.6, -3.3], [0.5, -2.4], [0.5, 1], [0, 1]]), "y"), x, 0, z), { mat: dark });
  const out: V3 = [0, -0.95, -0.3];
  s = cut(s, aim(cyl(0.4, -0.7, 1.4, "y"), out, [0, -2.86, -1.02]), { mat: dark, c: 0.04 });
  b.armor("knee", s, { mat: chalk, name: "tower" });
  b.frame("knee", add(
    paint(add(...[1, -1].map((k) => tube([[x + k * 0.17, -1.0, -0.8], [x + k * 0.17, -2.46, -0.85]], 0.034)), ...[0, 1, 2, 3, 4, 5, 6].map((i) => tube([[x - 0.17, -1.1 - i * 0.21, -0.803 - i * 0.008], [x + 0.17, -1.1 - i * 0.21, -0.803 - i * 0.008]], 0.03))), steel),
  ), { h: 0.018, name: "ladder" });
  b.frame("knee", aim(reflector(0.32, 0.6), [0, 0.95, 0.3], [0, -2.73, -1.0]), { h: 0.018, name: "reflector" });
  b.nozzle("knee", [0, -3.3, -1.18], out, 0.28, "leg");
}

function foot(b: Blueprint): void {
  b.frame("ankle", add(
    paint(lathe(poly([[0, -0.46], [0.3, -0.46, 0.04], [0.38, -0.16, 0.1], [0.38, 0.16, 0.1], [0.3, 0.46, 0.04], [0, 0.46]]), "x"), frame),
    paint(limb([{ y: -0.7, w: 0.34, f: 0.4, b: -0.5, c: 0.12 }, { y: 0.24, w: 0.32, f: 0.38, b: -0.38, c: 0.12 }]), frame),
  ), { name: "bone" });
  let h: Solid = views({
    side: poly([[-0.86, -0.3, 0.1], [-0.5, -0.02, 0.12], [0.34, -0.02, 0.1], [0.72, -0.36, 0.2], [0.76, -1.2, 0.03], [0.56, -1.2, 0.03], [0.4, -0.86, 0.3], [0.04, -0.66, 0.3], [-0.3, -0.62, 0.1], [-0.86, -0.62, 0.1]]),
    top: mirrored([[0, 0.8], [0.6, 0.8, 0.06], [0.58, 0.2], [0.5, -0.4, 0.2], [0.36, -0.88, 0.15], [0, -0.92]]),
    front: mirrored([[0, -1.24], [0.64, -1.24, 0.03], [0.58, -0.5], [0.46, 0.0, 0.08], [0, 0.0]]),
  }, 0.05);
  const rib = (d: number): Shape => poly([[0.3, 0.1], [0.62 + d, -0.32, 0.2], [0.66 + d, -1.4], [2, -1.4], [2, 0.1]]);
  h = plate(h, only(fromSide(cut2(rib(-0.1), rib(0.02)))), 0.045, { c: 0.03, mat: trim });
  h = sink(h, only(fromSide([[-0.6, -0.5, 0.08], [0.04, -0.5, 0.1], [0.3, -0.58, 0.05], [0.36, -0.36, 0.08], [0.16, -0.16, 0.06], [-0.5, -0.16, 0.08]]), sym(half(-1, 0, 0, -0.2))), 0.07, { mat: gun, c: 0.02 });
  h = cut(h, squash(cyl(0.42, -0.42, 1, "y"), 1.1), { c: 0.04, mat: dark });
  b.armor("ankle", h, { mat: main, h: 0.022, name: "buttress" });
  b.frame("ankle", sym(add(...[-0.36, -0.06].map((z) => aim(paint(add(cyl(0.075, -0.05, 0.05, "y", 0.02), cyl(0.04, 0, 0.09, "y", 0.015)), trim), [1, 0.1, 0], [0.45, -0.33, z])))), { h: 0.018, name: "bosses" });
  const pile = add(
    paint(add(cyl(0.19, -1.08, -0.5, "y"), lathe(poly([[0, -1.21], [0.05, -1.21], [0.2, -1.06], [0, -1.0]]), "y")), steel),
    paint(meet(lathe(poly([[0, -1.18], [0.3, -1.15], [0.48, -1.05, 0.02], [0.52, -0.92], [0.5, -0.72], [0, -0.68]]), "y"), swirl("y", 1, 0.36, 0.25)), iron),
    paint(lathe(poly([[0, -0.7], [0.3, -0.7, 0.02], [0.34, -0.62, 0.03], [0.34, -0.54], [0, -0.54]]), "y"), trim),
  );
  b.frame("ankle", move(pile, 0, 0, -0.58), { h: 0.018, name: "screw pile" });

  const span = (z: number, w: number, top: number): Slice => ({ at: z, p: [[0, top, 1], [w * 0.52, top * 0.5 - 0.02], [w, -0.17, 1], [w, -0.4, 1], [0, -0.4, 1]] });
  let t: Solid = loft("z", [span(-0.05, 0.6, 0.38), span(0.45, 0.66, 0.3), span(0.95, 0.54, 0.14), span(1.45, 0.3, -0.04), span(1.86, 0.05, -0.19)], { mirror: "u", c: 0.035 });
  const chevron = (d: number): Solid => sym(half(0.447, 0, 0.894, d));
  t = plate(t, only(chevron(0.98), above(-0.15)), 0.05, { c: 0.03 });
  t = plate(t, only(chevron(0.5), above(-0.15)), 0.1, { c: 0.035 });
  t = tint(t, only(add(only(chevron(0.98), sym(half(-0.447, 0, -0.894, -0.9))), only(chevron(0.5), sym(half(-0.447, 0, -0.894, -0.42)))), above(-0.17)), trim);
  t = plate(t, only(sym(half(1, 0, 0, 0.05)), half(0, 0, -1, -0.1), above(-0.24)), 0.035, { c: 0.02, mat: steel });
  t = tint(t, below(-0.24), gun);
  t = groove(t, half(0, 1, 0, -0.24), { w: 0.05, deep: 0.035 });
  b.armor("toe", t, { mat: main, h: 0.022, name: "starling" });
  b.frame("toe", add(
    paint(cyl(0.24, -0.62, 0.62, "x", 0.04), steel), paint(sym(cyl(0.16, 0.6, 0.72, "x", 0.03)), trim),
  ), { h: 0.02, name: "axle" });
}

function rifle(b: Blueprint): void {
  const held = (s: Solid): Solid => turn(move(s, 0, 0.55, 0), Math.PI / 2, 0, 0);
  let r: Solid = views({
    side: poly([[-1.9, -0.36, 0.1], [-2.0, 0.24, 0.12], [-1.2, 0.5, 0.2], [1.6, 0.5, 0.08], [2.1, 0.32, 0.1], [2.1, -0.32, 0.1], [1.4, -0.44, 0.1], [-0.9, -0.44, 0.1]]),
    front: mirrored([[0, -0.44], [0.22, -0.44, -0.08], [0.32, -0.24, 0.05], [0.32, 0.3, 0.07], [0.18, 0.5, 0.06], [0, 0.5]]),
  }, 0.05);
  const window = (d: number): Solid => prism(circle(0.27 + d, -0.6, 0.06), "x");
  r = plate(r, only(prism(cut2(circle(0.37, -0.6, 0.06), circle(0.26, -0.6, 0.06)), "x")), 0.05, { c: 0.025, mat: trim });
  r = sink(r, window(-0.01), 0.14, { mat: dark, c: 0.01 });
  r = plate(r, only(fromSide([[0.0, -0.22, 0.06], [1.56, -0.22, 0.06], [1.56, 0.28, 0.06], [0.0, 0.28, 0.06]]), sym(half(-1, 0, 0, -0.2))), 0.04, { c: 0.025, mat: chalk });
  r = groove(r, fromSide([[1.72, -9], [1.72, 9], [9, 9], [9, -9]]));
  b.armor("gun", held(r), { mat: main, h: 0.02, name: "receiver", marks: [{ key: "text/b/FRESNEL", at: [0.4, -0.78, 0.58], n: [1, 0, 0], w: 1.12, turn: 90 }, { key: "text/b/FRESNEL", at: [-0.4, -0.78, 0.58], n: [-1, 0, 0], w: 1.12, turn: -90 }] });
  const wheel = (q: number, n: number): Solid => add(cut(cyl(q, -0.36, 0.36, "x"), add(cyl(9, -0.26, 0.26, "x"), around(move(cyl(q * 0.24, -1, 1, "x"), 0, q * 0.56, 0), "x", 5))), around(move(box(0.31, 0.026, 0.03), 0, q + 0.01, 0), "x", n));
  const governor = add(
    paint(cyl(0.055, 0.4, 1.12, "y", 0.01), steel), paint(cyl(0.12, 0.46, 0.56, "y", 0.02), trim), paint(cyl(0.1, 1.06, 1.16, "y", 0.02), trim),
    ...[1, -1].map((k) => add(paint(tube([[0, 1.1, 0], [k * 0.3, 0.8, 0], [0, 0.56, 0]], 0.03), steel), paint(move(ball(0.125), k * 0.33, 0.78, 0), trim))),
  );
  b.frame("gun", held(add(
    paint(add(move(wheel(0.17, 13), 0, 0.1, -0.68), move(wheel(0.1, 9), 0, -0.06, -0.46)), trim),
    move(governor, 0, 0, -1.1),
    paint(extrude(poly([[-0.24, -0.34], [0.2, -0.34], [0.1, -0.94, 0.06], [0.04, -1.2, 0.08], [-0.34, -1.2, 0.08], [-0.3, -0.86, 0.08]]), "x", -0.15, 0.15, 0.05), rubber),
    paint(tube(curve([[0, -0.38, 0.62], [0, -0.74, 0.56], [0, -0.8, 0.34], [0, -0.76, 0.14]], 5), 0.04), trim),
    paint(lathe(poly([[0, 0.5], [0.2, 0.5, 0.02], [0.2, 0.62, 0.02], [0.13, 0.66], [0.13, 1.0], [0.22, 1.06, 0.02], [0.18, 1.16, 0.02], [0, 1.2]]), "y"), chalk),
    paint(add(...[0.72, 0.84, 0.96].map((y) => move(ring(0.14, 0.022, "y"), 0, y, 0))), trim),
  )), { h: 0.018, name: "governor and grip" });
  b.armor("gun", held(add(
    paint(lathe(poly([[0, -3.5], [0.26, -3.46, 0.05], [0.4, -3.3, 0.08], [0.4, -2.16, 0.08], [0.26, -2.0, 0.05], [0, -1.96]]), "z"), accent),
    paint(add(...[-3.2, -2.28].map((z) => lathe(poly([[0.36, z - 0.06], [0.45, z - 0.06, 0.02], [0.45, z + 0.06, 0.02], [0.36, z + 0.06]]), "z"))), trim),
  )), { mat: accent, h: 0.022, name: "oil tank" });
  b.frame("gun", held(add(
    paint(extrude(poly([[-3.86, -0.62, 0.08], [-3.62, -0.68, 0.08], [-3.44, -0.2, 0.2], [-3.46, 0.34, 0.08], [-3.72, 0.38, 0.08], [-3.76, -0.18, 0.3]]), "x", -0.19, 0.19, 0.05), rubber),
    paint(sym(tube(curve([[0.26, 0.2, -1.8], [0.44, 0.3, -2.2], [0.44, 0.24, -3.0], [0.16, 0.1, -3.6]], 6), 0.045)), steel),
    paint(move(add(cyl(0.12, -0.1, 0.14, "y", 0.02), move(box(0.14, 0.03, 0.03, 0.01), 0, 0.18, 0)), 0, 0.4, -2.7), trim),
  )), { h: 0.018, name: "stock" });

  const rods = wheelwise(tube([[0, 0.66, 1.9], [0, 0.66, 7.5]], 0.055), 3);
  b.frame("gun", held(add(
    paint(rods, trim),
    paint(add(...[2.0, 7.4].map((z) => lathe(poly([[0.56, z - 0.07], [0.74, z - 0.07, 0.02], [0.74, z + 0.07, 0.02], [0.56, z + 0.07]]), "z"))), trim),
    paint(lathe(poly([[0, 1.9], [0.6, 1.9, 0.03], [0.62, 2.1, 0.03], [0.44, 2.24], [0.3, 2.9, 0.06], [0.22, 3.1], [0.14, 3.12], [0.12, 2.6], [0, 2.6]]), "z"), gun),
    paint(cyl(0.12, 2.6, 2.7, "z"), eye),
  )), { h: 0.02, name: "bench" });
  const pane = (z: number, q: number, mat: number): Solid => move(add(
    paint(lathe(poly([[q * 0.72, -0.05], [q, -0.05], [q, 0.05], [q * 0.72, 0.13]]), "z"), mat), paint(lathe(poly([[q * 0.42, -0.05], [q * 0.74, -0.05], [q * 0.74, 0.05], [q * 0.42, 0.13]]), "z"), mat), paint(lathe(poly([[0, -0.05], [q * 0.44, -0.05], [q * 0.44, 0.05], [0, 0.15]]), "z"), mat),
    paint(lathe(poly([[q - 0.02, -0.09], [q + 0.06, -0.09, 0.015], [q + 0.06, 0.09, 0.015], [q - 0.02, 0.09]]), "z"), trim),
  ), 0, 0, z);
  b.frame("gun", held(add(pane(3.7, 0.42, glass), pane(5.0, 0.49, glass), pane(6.3, 0.56, glass), ...[3.7, 5.0, 6.3].map((z, i) => paint(wheelwise(move(cyl(0.085, z - 0.09, z + 0.09, "z", 0.015), 0, 0.66, 0), 3), i % 2 ? gun : steel)))), { h: 0.018, name: "panes" });
  let d: Solid = lathe(poly([[0.5, 7.3], [0.78, 7.36, 0.03], [0.96, 7.6, 0.05], [1.0, 7.8, 0.04], [1.0, 8.66, 0.03], [0.9, 8.72, 0.02], [0.84, 8.6], [0.84, 7.9], [0.5, 7.7]]), "z");
  d = tint(d, between3(7.96, 8.4), chalk);
  d = plate(d, add(between3(7.8, 7.96), between3(8.4, 8.8)), 0.05, { c: 0.03, mat: trim });
  b.armor("gun", held(stud(d, between3(8.18, 20), "z", 12, { r: 0.04, ring: [0, 0], mat: steel })), { mat: main, h: 0.02, name: "drum" });
  b.frame("gun", held(move(turn(optic(0.86, { deep: 1.2, ribs: 6 }), 0, 0, 0.3), 0, 0, 8.42)), { h: 0.016, name: "bullseye" });
  b.muzzles.gun = { bone: "gun", at: [0, -8.7, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.6, 0] };
}

export function relay(b: Blueprint): void {
  const k = 1.1;
  b.frame("lens", optic(2.74 * k), { h: 0.024, name: "optic" });
  b.armor("lens", hoop(k), { mat: trim, h: 0.03, name: "hoop" });
  b.frame("lens", racks(k), { h: 0.028, name: "gear" });
  b.armor("lens", truck(k), { mat: accent, h: 0.03, name: "trucks" });
  b.frame("lens", wheels(k), { h: 0.028, name: "wheels" });
  const yoke = cut(views({
    front: mirrored([[0, -3.86, 0.1], [0.42, -3.7, 0.1], [0.62, -3.2, 0.1], [1.5, -2.72, 0.1], [1.36, -2.44], [0, -2.9]]),
    side: poly([[-0.42, -2.4, 0.08], [0.42, -2.4, 0.08], [0.46, -3.3, 0.15], [0.34, -3.86, 0.08], [-0.34, -3.86, 0.08], [-0.46, -3.3, 0.15]]),
  }, 0.06), prism(circle(2.8 * k + 0.02), "z"));
  b.armor("lens", plate(yoke, only(below(-3.58)), 0.05, { c: 0.03, mat: trim }), { mat: main, h: 0.03, name: "yoke" });
  b.frame("lens", move(reflector(0.46, 0.6), 0, -3.8, 0), { h: 0.026, name: "reflector" });
}

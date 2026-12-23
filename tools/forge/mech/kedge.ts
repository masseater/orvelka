import { Blueprint } from "../blueprint.ts";
import { nut as hexNut } from "../joinery.ts";
import { HARD, KIND, M, above, aim, bellows, below, between, blades, bolt, bolts, cord, eyebolt, fromFront, fromSide, hand, hatch, hose, hub, kort, lamp, land, lay, louver, piston, probe, squash, stout, wing } from "../kit.ts";
import { type Shape, type Slice, type Solid, type V2, type V3, add, around, ball, box, circle, curve, cut, cut2, cyl, egg, extrude, groove, grow, half, lathe, limb, link, loft, meet, mirrored, move, ngon, only, paint, plate, poly, prism, rect, ring, sink, spin, spline, stud, sym, sym2, tint, tube, turn, turn2, views, weld, wire2 } from "../sdf.ts";
import { mix, oct, strip, turnZ, turned } from "../turnery.ts";

const { main, second, accent, frame, steel, rubber, eye, trim, dark, glass, gun, rope, cloth, extra: lead, more: hide, lamp: glow, star: amber } = M;

export const KEDGE = {
  ...HARD,
  [main]: { color: 0x2a625d, rough: 0.4, metal: 0, kind: KIND.works },
  [second]: { color: 0xc9ba92, rough: 0.5, metal: 0 },
  [accent]: { color: 0xc94d2a, rough: 0.42, metal: 0 },
  [frame]: { color: 0x45433f, rough: 0.5, metal: 0.4 },
  [steel]: { color: 0x9b9a94, rough: 0.34, metal: 1 },
  [rubber]: { color: 0x201e1e, rough: 0.82, metal: 0 },
  [eye]: { color: 0x9ff0cc, rough: 0.2, metal: 0, glow: 1 },
  [trim]: { color: 0xa67d3c, rough: 0.34, metal: 1 },
  [lead]: { color: 0x565c62, rough: 0.62, metal: 0.35, kind: KIND.cast },
  [hide]: { color: 0x4b3023, rough: 0.76, metal: 0 },
  [cloth]: { color: 0xa78e60, rough: 0.9, metal: 0, kind: KIND.cloth },
  [rope]: { color: 0xd8caa2, rough: 0.92, metal: 0 },
  [gun]: { color: 0x474b4e, rough: 0.4, metal: 0.6 },
  [amber]: { color: 0xffa528, rough: 0.2, metal: 0, glow: 1 },
};

const DRUM: V3 = [0, 1.55, -2.75];
const BOOM: V3 = [1.5, 2.85, -1.1];
const TIP: V3 = [0.6, 5.35, 2.9];

export default function kedge(): Blueprint {
  const b = new Blueprint("kedge", 17.6, KEDGE);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.7, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0, 2.35, 0.3]);
  b.joint("head", "neck", [0, 0.52, 0.05]);
  b.pair("pauldron", "chest", [1.75, 2.0, -0.05]);
  b.pair("shoulder", "chest", [2.5, 1.7, -0.05]);
  b.pair("elbow", "shoulder", [0.14, -2.35, 0]);
  b.pair("wrist", "elbow", [0, -2.4, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.12, -0.4, 0]);
  b.pair("knee", "hip", [0.05, -3.55, 0.05]);
  b.pair("cuff", "hip", [0.05, -3.55, 0.05]);
  b.pair("ankle", "knee", [0.05, -3.65, -0.08]);
  b.pair("toe", "ankle", [0, -0.72, 1.0]);
  b.pair("skirtF", "pelvis", [0.62, 0.45, 0.9]);
  b.pair("skirtS", "pelvis", [1.5, 0.4, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -0.85]);
  b.joint("drum", "chest", DRUM);
  b.joint("boom", "chest", BOOM);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("long", "gun", [0, 0, 0]);
  b.joint("short", "gun", [0, 0, 0]);
  hips(b);
  skirts(b);
  stern(b);
  hull(b);
  corselet(b);
  helmet(b);
  bed(b);
  drum(b);
  derrick(b);
  kedging(b);
  shoulder(b);
  arm(b);
  thigh(b);
  joints(b);
  boot(b);
  sole(b);
  cannon(b);
  b.muzzles.packL = { bone: "chest", at: [1.2, 0.6, -3.6] };
  b.muzzles.packR = { bone: "chest", at: [-1.2, 0.6, -3.6] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  return b;
}

const wide = (s: Solid, k: number): Solid => ({ ...squash(s, k) });
const round = (n: number, make: (a: number, i: number) => Solid, from = 0): Solid => add(...Array.from({ length: n }, (_, i) => make(from + (i / n) * Math.PI * 2, i)));

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -0.72], [0.42, -0.72, 0.12], [0.86, -0.3, 0.1], [0.9, 0.3, 0.1], [0.72, 0.8], [0, 0.8]]), side: poly([[-0.66, -0.5, 0.15], [0, -0.74, 0.1], [0.62, -0.4, 0.15], [0.66, 0.78], [-0.66, 0.78]]) }, 0.06),
    move(cyl(0.32, -1.4, 1.4, "x", 0.03), 0, -0.4, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(hub(0.62, 0.36, { mat: frame, cap: trim, n: 8 }), 0.82, -0.4, 0)), { name: "sockets" });

  const oval = (a: number, k: number, y0: number, y1: number, c = 0): Solid => wide(cyl(a, y0, y1, "y", c), k);
  let belt: Solid = oval(1.26, 0.88, 0.34, 0.84, 0.05);
  belt = cut(belt, oval(1.04, 0.88, 0.62, 3), { mat: dark, c: 0.05 });
  b.armor("pelvis", belt, { mat: hide, name: "belt" });
  const block = add(
    paint(extrude(poly([[-0.17, -0.19, -0.05], [0.17, -0.19, -0.05], [0.17, 0.19, -0.05], [-0.17, 0.19, -0.05]]), "z", -0.05, 0.13, 0.045), lead),
    paint(move(box(0.055, 0.22, 0.03, 0.012), 0, 0, 0.13), hide),
  );
  b.armor("pelvis", round(12, (a) => aim2(block, [1.25 * Math.sin(a), 0.59, 1.25 * 0.88 * Math.cos(a)], [Math.sin(a), 0, Math.cos(a) / 0.88]), Math.PI / 12), { mat: lead, h: 0.022, name: "weights" });

  let stem: Solid = views({
    front: mirrored([[0, -1.06], [0.18, -1.02, 0.08], [0.36, -0.32, 0.25], [0.46, 0.2, 0.1], [0.42, 0.46, 0.1], [0, 0.46]]),
    side: poly([[0.3, 0.4], [1.2, 0.46, 0.06], [1.5, 0.3, 0.16], [1.46, -0.26, 0.4], [0.98, -1.06, 0.12], [0.5, -1.06], [0.3, -0.2]]),
    top: mirrored([[0, 1.54], [0.18, 1.5, 0.1], [0.46, 1.06, 0.14], [0.46, 0.2], [0, 0.2]]),
  }, 0.06);
  stem = tint(stem, fromSide([[-9, -0.62], [9, -0.42], [9, -9], [-9, -9]]), accent);
  stem = plate(stem, only(prism(rect(0.075, 9), "z"), half(0, 0, -1, -0.8)), 0.05, { c: 0.03, mat: steel });
  b.armor("pelvis", stem, { mat: main, name: "stem" });
}

const aim2 = (s: Solid, at: V3, n: V3): Solid => {
  const l = Math.hypot(n[0], n[2]);
  return move(turn(s, 0, Math.atan2(n[0] / l, n[2] / l), 0), ...at);
};

const shackle = (w: number, h: number, r: number, mat: number = steel): Solid => paint(add(
  tube(curve([[-w * 0.55, 0, 0], [-w * 0.92, -h * 0.42, 0], [-w * 0.6, -h * 0.86, 0], [0, -h, 0], [w * 0.6, -h * 0.86, 0], [w * 0.92, -h * 0.42, 0], [w * 0.55, 0, 0]], 6), r),
  ...[-1, 1].map((k) => move(cyl(r * 1.75, -r * 1.2, r * 1.2, "x", 0.01), k * w * 0.55, 0, 0)),
  cyl(r * 0.95, -w * 0.55 - r * 3.4, w * 0.55 + r * 2.6, "x", 0.01),
), mat);

function skirts(b: Blueprint): void {
  let f: Solid = views({
    front: poly([[-0.42, 0.2, 0.08], [0.58, 0.2, 0.08], [0.76, -0.5, 0.25], [0.68, -1.3, 0.3], [0.36, -1.74, 0.22], [-0.1, -1.74, 0.2], [-0.4, -1.3, 0.25], [-0.46, -0.5, 0.25]]),
    side: poly([[-0.1, 0.2], [0.12, 0.2, 0.06], [0.3, -0.4, 0.35], [0.28, -1.2, 0.35], [0.06, -1.74, 0.05], [-0.06, -1.74], [-0.06, -0.5]]),
  }, 0.07);
  f = plate(f, only(fromFront([[-0.3, 0.02, 0.06], [0.46, 0.02, 0.06], [0.6, -0.5, 0.2], [0.55, -1.0, 0.16], [-0.28, -1.0, 0.16], [-0.34, -0.5, 0.2]]), half(0, 0, -1, 0)), 0.07, { c: 0.035 });
  f = sink(f, only(prism(rect(0.24, 0.1, 0.09, 0.14, -1.2), "z"), half(0, 0, -1, 0)), 0.16, { mat: dark, c: 0.03 });
  f = tint(f, below(-1.42), accent);
  f = tint(f, half(0, 0, 1, -0.02), frame);
  const lie = (s: Solid): Solid => move(turn(s, 0.1, 0.2, 0), 0.02, 0, 0.06);
  b.armor("skirtF", lie(f), { mat: main, name: "front" });
  b.frame("skirtF", add(
    lie(add(...[-0.02, 0.14, 0.3].map((x) => paint(move(cyl(0.035, -1.32, -1.08, "y"), x, 0, 0.27), steel)))),
    paint(move(cyl(0.12, -0.46, 0.56, "x", 0.02), 0, 0.12, -0.02), frame),
  ), { h: 0.02, name: "scuppers" });

  let c: Solid = views({
    side: poly([[-0.66, 0.32, 0.12], [0.66, 0.32, 0.12], [0.84, -0.5, 0.3], [0.68, -1.46, 0.3], [0.28, -1.84, 0.2], [-0.28, -1.84, 0.2], [-0.72, -1.46, 0.3], [-0.84, -0.5, 0.3]]),
    front: poly([[0, 0.32], [0.24, 0.32, 0.06], [0.44, -0.3, 0.3], [0.5, -1.3, 0.3], [0.36, -1.84, 0.08], [0.16, -1.84], [0.1, -0.6]]),
  }, 0.07);
  c = plate(c, only(fromSide([[-0.5, 0.14, 0.1], [0.5, 0.14, 0.1], [0.64, -0.5, 0.25], [0.56, -1.2, 0.2], [-0.58, -1.2, 0.2], [-0.64, -0.5, 0.25]]), half(-1, 0, 0, -0.2)), 0.06, { c: 0.03 });
  c = tint(c, below(-1.42), accent);
  c = tint(c, half(1, 0, 0, 0.12), frame);
  b.armor("skirtS", c, { mat: main, name: "side" });
  b.frame("skirtS", paint(move(cyl(0.14, -0.5, 0.5, "z", 0.02), 0.08, 0.14, 0), frame), { name: "hinge" });
  const coil = move(spin(add(lay(0.38, 0.085, [0], { mat: rubber, turns: 6 }), paint(add(...[0.0, 0.15].map((y, i) => move(ring(0.4 - i * 0.02, 0.085, "y"), 0, y + 0.02, 0)), move(ring(0.24, 0.08, "y"), 0, 0.03, 0)), accent)), 0, 0, -90), 0.56, -0.46, 0);
  b.frame("skirtSL", add(
    coil,
    paint(move(box(0.14, 0.05, 0.1, 0.02), 0.62, 0.06, 0), hide),
    ...[1, -1].map((k) => move(turn(paint(box(0.19, 0.035, 0.09, 0.015), hide), k * 1.05, 0, 0), 0.6, -0.46 - 0.2, k * 0.36)),
  ), { h: 0.02, name: "umbilical" });
  b.frame("skirtSR", add(
    paint(tube(curve([[-0.4, -0.12, -0.44], [-0.66, -0.13, -0.42], [-0.68, -0.13, 0], [-0.66, -0.13, 0.42], [-0.4, -0.12, 0.44]], 6), 0.05), steel),
    move(spin(shackle(0.24, 0.62, 0.062), 0, 90, 0), -0.68, -0.2, 0.2),
    move(spin(shackle(0.24, 0.62, 0.062), 0, 90, 0), -0.68, -0.2, -0.22),
  ), { h: 0.02, name: "shackles" });
}

function stern(b: Blueprint): void {
  let s: Solid = views({
    front: mirrored([[0, 0.34], [0.86, 0.34, 0.12], [1.12, -0.2, 0.3], [1.06, -1.0, 0.35], [0.62, -1.66, 0.3], [0, -1.78]]),
    side: poly([[-0.06, 0.34], [-0.42, 0.34, 0.08], [-0.78, -0.1, 0.35], [-0.8, -0.9, 0.4], [-0.42, -1.7, 0.12], [-0.16, -1.72], [-0.1, -0.6]]),
  }, 0.08);
  s = tint(s, below(-1.24), accent);
  s = plate(s, only(between(-1.22, -1.04), half(0, 0, 1, -0.05)), 0.11, { c: 0.07, mat: rubber });
  s = groove(s, sym(fromFront([[0.62, -9], [0.62, 9], [9, 9], [9, -9]])), { on: above(-1.0) });
  s = tint(s, half(0, 0, -1, 0.1), frame);
  b.armor("skirtB", s, { mat: main, name: "transom", marks: [{ key: "text/w/KEDGE", at: [0, -0.86, -0.8], n: [0, 0, -1], w: 1.0 }] });
  const jaw = extrude(poly([[-0.14, 0.2, 0.06], [0.14, 0.2, 0.06], [0.2, -0.1, 0.1], [0.24, -0.4, 0.2], [0.04, -0.66, 0.2], [-0.3, -0.68, 0.2], [-0.54, -0.44, 0.12], [-0.54, -0.18, 0.06], [-0.4, -0.18, 0.05], [-0.33, -0.36, 0.1], [-0.14, -0.42, 0.1], [-0.02, -0.28, 0.12], [-0.1, -0.06, 0.1]]), "x", -0.12, 0.12, 0.05);
  b.frame("skirtB", move(add(
    paint(jaw, accent),
    paint(sym(extrude(circle(0.2, 0, 0.06), "x", 0.14, 0.22, 0.02)), steel),
    paint(move(cyl(0.09, -0.28, 0.28, "x", 0.015), 0, 0.06, 0), steel),
    paint(sym(move(box(0.05, 0.2, 0.3, 0.03), 0.26, 0.06, 0.24)), gun),
    paint(tube([[0.2, 0.1, -0.06], [0.24, 0.16, -0.3], [0.22, -0.2, -0.56]], 0.035), steel),
  ), 0, 0.12, -1.0), { h: 0.02, name: "tow hook" });
  b.frame("skirtB", sym(move(aim(lamp(0.1, { bezel: gun, lens: amber }), [0, 0.1, -1], [0, 0, 0]), 0.74, 0.02, -0.72)), { h: 0.018, name: "towing lights" });
}

const slice = (at: number, f: number, k: number, mid: readonly (readonly [number, number])[]): Slice => ({ at, p: [[0, f], ...mid, [0, -k]] });
const barrel = (d = 0): Solid => loft("y", [
  slice(-0.34, 1.0, 0.94, [[0.6, 0.86], [0.94, 0.4], [0.96, -0.48], [0.6, -0.86]]),
  slice(0.2, 1.32, 1.02, [[0.78, 1.12], [1.2, 0.5], [1.22, -0.58], [0.76, -0.94]]),
  slice(0.9, 1.62, 1.12, [[0.98, 1.34], [1.5, 0.58], [1.52, -0.68], [0.96, -1.04]]),
  slice(1.5, 1.64, 1.14, [[1.02, 1.34], [1.6, 0.56], [1.62, -0.72], [1.02, -1.06]]),
  slice(2.05, 1.32, 1.1, [[0.96, 1.08], [1.52, 0.48], [1.54, -0.72], [1.0, -1.02]]),
  slice(2.42, 0.98, 0.96, [[0.7, 0.82], [1.12, 0.36], [1.14, -0.62], [0.74, -0.88]]),
].map((q) => (d ? { at: q.at, p: q.p.map(([u, v]) => [u + Math.sign(u) * d, v + Math.sign(v) * d] as const) } : q)), { mirror: "u", steps: 7, c: 0.1 });

function hull(b: Blueprint): void {
  b.frame("waist", add(
    bellows(0.86, -0.06, 0.94, 4, { squash: 0.88 }),
    paint(wide(add(cyl(0.98, -0.2, -0.04, "y", 0.03), cyl(0.9, -0.06, 0.02, "y", 0.02)), 0.88), steel),
    paint(wide(around(move(cyl(0.045, -0.06, 0.0, "y", 0.01), 0, 0, 0.94), "y", 18), 0.88), trim),
    sym(add(piston([0.8, -0.04, 0.44], [0.84, 0.92, 0.46], 0.1), piston([0.76, -0.04, -0.48], [0.8, 0.92, -0.5], 0.1))),
  ), { name: "gaiter" });

  let c: Solid = barrel();
  const seam = (y: number, h: number): Solid => meet(half(0, 1, 0.2, y + h / 2), half(0, -1, -0.2, -y + h / 2));
  c = plate(c, seam(0.42, 0.3), 0.085, { c: 0.045, mat: second });
  c = groove(c, half(0, 1, 0.2, 0.42), { w: 0.05, deep: 0.04 });
  c = groove(c, sym(fromFront([[1.02, -9], [1.02, 9], [9, 9], [9, -9]])), { on: meet(half(0, 0, -1, 0), half(0, -1, -0.2, -0.64)) });
  c = cut(c, sym(move(cyl(0.72, 1.36, 5, "x"), 0, 1.7, -0.05)), { c: 0.06, mat: dark, hollow: true });
  c = cut(c, wide(cyl(0.94, -1, 0.0, "y"), 0.9), { c: 0.05, mat: dark });
  b.armor("chest", stud(c, half(0, 1, 0.2, 0.42), "y", 26, { r: 0.045, off: 0.09, ring: [0, 0], mat: steel }), { mat: main, name: "hull" });
  b.frame("chest", sym(move(add(
    paint(cyl(0.62, 1.3, 1.7, "x", 0.04), frame),
    paint(cyl(0.36, 1.4, 2.5, "x", 0.03), steel),
    paint(cyl(0.5, 1.78, 1.92, "x", 0.03), frame),
  ), 0, 1.7, -0.05)), { name: "trunnions" });

  const valve = (n: V3, at: V3): Solid => aim(add(
    paint(add(cyl(0.2, -0.2, 0.12, "y", 0.03), cyl(0.12, 0.1, 0.26, "y", 0.02)), trim),
    paint(move(add(ring(0.17, 0.035, "y"), box(0.16, 0.02, 0.03), box(0.03, 0.02, 0.16), cyl(0.05, -0.1, 0.04)), 0, 0.3, 0), accent),
    paint(move(cyl(0.075, 0, 0.32, "x", 0.015), 0.08, 0.02, 0), trim),
  ), n, at);
  b.frame("chest", add(
    valve([0.62, 0, 0.78], [1.06, 0.98, 1.26]),
    hose([[1.3, 0.98, 1.02], [1.62, 1.2, 0.7], [1.6, 1.9, 0.5], [1.24, 2.5, 0.28], [0.98, 2.74, -0.2]], 0.1),
  ), { h: 0.02, name: "air valve" });
}

const bib = (d: number): Shape => mirrored([[0, 0.98 + d, 0.6], [0.66 - d * 0.6, 1.1 + d, 0.4], [1.22 - d, 1.74 + d * 0.5, 0.5], [1.4 - d, 2.4, 0.2], [1.4 - d, 9], [0, 9]]);

function corselet(b: Blueprint): void {
  const inner = barrel();
  let c: Solid = meet(grow(inner, 0.09), only(prism(bib(0), "z"), above(0.9)), 0.045);
  c = plate(c, only(prism(cut2(bib(0.05), bib(0.2)), "z"), above(0.9)), 0.045, { c: 0.02, mat: trim });
  c = cut(c, grow(inner, -0.08));
  c = cut(c, sym(move(cyl(0.72, 1.36, 5, "x"), 0, 1.7, -0.05)), { c: 0.04, mat: dark, hollow: true });
  c = plate(c, only(prism(rect(0.42, 0.13, 0.03, 0, 1.94), "z"), half(0, 0, -1, 0)), 0.035, { c: 0.015, mat: trim });
  b.armor("chest", c, { mat: second, name: "corselet", marks: [{ key: "text/k/OCEAN SALVAGE", at: [0, 1.94, 1.62], n: [0, 0.2, 1], w: 0.66 }] });
  const { dist } = probe(inner);
  const nuts: V2[] = [[0, 1.105], [0.44, 1.14], [0.86, 1.4], [1.16, 1.86]];
  b.frame("chest", add(...nuts.flatMap(([x, y]) => (x ? [1, -1] : [1]).map((k) => {
    const [at, n] = land(dist, [k * x, y, 3], [0, 0, -1]);
    return aim(wing(1.15), n, [at[0] + n[0] * 0.135, at[1] + n[1] * 0.135, at[2] + n[2] * 0.135], [0, 1, 0]);
  }))), { h: 0.018, name: "wing nuts" });
  b.armor("chest", add(
    paint(move(squash(lathe(poly([[0.8, 2.12], [1.1, 2.12], [1.2, 2.24, 0.04], [1.2, 2.4, 0.04], [1.1, 2.5, 0.03], [1.06, 2.62, 0.03], [0.86, 2.62, 0.02], [0.8, 2.5]]), "y"), 0.96), 0, 0, 0.2), trim),
  ), { mat: trim, h: 0.02, name: "collar" });

  const heart = mirrored([[0, 0.02, 0.12], [0.36, 0.16, 0.25], [0.54, 0.52, 0.2], [0.46, 0.84, 0.12], [0, 0.9]]);
  let w: Solid = cut(meet(grow(inner, 0.3), prism(heart, "z", 0, 9), 0.09), grow(inner, 0.02));
  w = plate(w, only(prism(cut2(heart, mirrored([[0, 0.13, 0.08], [0.28, 0.23, 0.2], [0.43, 0.52, 0.16], [0.37, 0.75, 0.08], [0, 0.8]])), "z", 0, 9)), 0.035, { c: 0.02 });
  b.armor("chest", w, { mat: lead, h: 0.022, name: "weight", marks: [{ key: "anchor/w", at: [0, 0.46, 1.8], n: [0, -0.16, 1], w: 0.34 }] });
  b.frame("chest", sym(add(
    cord([[0.4, 1.14, 1.78], [0.38, 1.0, 1.92], [0.34, 0.8, 1.94]], 0.05),
    paint(move(turn(ring(0.075, 0.03, "z"), -0.1, 0, 0), 0.34, 0.82, 1.94), steel),
  )), { h: 0.018, name: "lanyards" });
}

function helmet(b: Blueprint): void {
  b.frame("neck", add(
    paint(lathe(poly([[0, -0.42], [0.94, -0.42], [0.94, 0.0, 0.03], [0.88, 0.06, 0.03], [0.88, 0.4], [0, 0.4]]), "y"), frame),
    paint(lathe(poly([[0.8, 0.12], [1.02, 0.12, 0.03], [1.04, 0.3, 0.03], [0.8, 0.36]]), "y"), trim),
    paint(around(move(box(0.09, 0.07, 0.05, 0.015), 0, 0.22, 1.04), "y", 8, 0.39), trim),
  ), { h: 0.02, name: "neck ring" });

  const line = spline([[0.98, 0.0], [1.04, 0.28], [1.13, 0.66], [1.12, 1.02], [0.96, 1.42], [0.66, 1.7], [0.32, 1.83], [0, 1.86]], false, 8);
  const at = (s: Solid): Solid => move(turn(s, 0.04, 0, 0), 0, 0.78, 0);
  let d: Solid = squash(lathe(poly([[0, 0], ...line]), "y"), 1.05);
  d = weld(0.1, d, at(lathe(poly([[0, 0.4], [0.8, 0.4], [0.74, 1.0], [0.68, 1.26], [0, 1.26]]), "z")));
  d = weld(0.08, d, sym(move(turn(lathe(poly([[0, 0.5], [0.52, 0.5], [0.46, 1.14], [0, 1.14]]), "x"), 0, 0.1, 0.08), 0, 0.8, -0.06)));
  d = plate(d, between(0.02, 0.2), 0.06, { c: 0.035, mat: trim });
  d = cut(d, at(cyl(0.5, 1.0, 3, "z")), { mat: dark });
  d = cut(d, sym(move(turn(cyl(0.3, 0.98, 3, "x"), 0, 0.1, 0.08), 0, 0.8, -0.06)), { mat: dark });
  d = groove(d, half(0, 0, 1, -0.34), { on: above(0.24) });
  b.armor("head", d, { mat: second, h: 0.022, name: "bonnet" });

  const face = add(
    paint(lathe(poly([[0.5, 1.12], [0.7, 1.12], [0.76, 1.2, 0.03], [0.77, 1.36, 0.05], [0.68, 1.45, 0.05], [0.58, 1.45, 0.04], [0.5, 1.36]]), "z"), accent),
    paint(around(move(aim(bolt(0.062, 0.07, trim), [0, 0, 1], [0, 0, 1.42]), 0.655, 0, 0), "z", 8, 0.39), trim),
  );
  b.armor("head", at(face), { mat: accent, h: 0.018, name: "front light" });
  const bar = (x: number): Solid => tube(curve([[x, -Math.sqrt(0.36 - x * x), 1.42], [x * 1.04, -0.34, 1.6], [x * 1.06, 0, 1.66], [x * 1.04, 0.34, 1.6], [x, Math.sqrt(0.36 - x * x), 1.42]], 5), 0.042);
  b.frame("head", at(add(
    paint(cyl(0.52, 1.0, 1.2, "z"), glass),
    paint(extrude(rect(0.36, 0.085, 0.085), "z", 1.18, 1.235, 0.01), eye),
    paint(add(bar(-0.27), bar(0), bar(0.27)), trim),
  )), { h: 0.016, name: "grille" });
  b.frame("head", sym(move(turn(add(
    paint(lathe(poly([[0.3, 1.0], [0.42, 1.0], [0.44, 1.18, 0.03], [0.4, 1.25, 0.03], [0.32, 1.25, 0.02], [0.3, 1.18]]), "x"), trim),
    paint(cyl(0.32, 0.9, 1.13, "x"), glass),
    paint(add(tube([[1.22, -0.36, 0], [1.31, -0.18, 0], [1.31, 0.18, 0], [1.22, 0.36, 0]], 0.036), tube([[1.22, 0, -0.36], [1.31, 0, -0.18], [1.31, 0, 0.18], [1.22, 0, 0.36]], 0.036)), trim),
    paint(around(move(cyl(0.042, 1.16, 1.25, "x", 0.01), 0, 0.37, 0), "x", 6, 0.52), trim),
  ), 0, 0.1, 0.08), 0, 0.8, -0.06)), { h: 0.016, name: "side lights" });

  const path = spline([[0.8, 1.42], [0.74, 1.8], [0.4, 2.1], [-0.1, 2.18], [-0.6, 1.98], [-0.98, 1.52], [-1.08, 1.12]], false, 7);
  let bail: Solid = extrude(wire2(path, 0.075), "x", -0.13, 0.13, 0.035);
  bail = add(bail, ...[[0.78, 1.42, -0.5], [-1.06, 1.12, 0.6]].map(([z, y, a]) => move(turn(box(0.2, 0.05, 0.14, 0.03), a!, 0, 0), 0, y!, z!)));
  b.armor("head", bail, { mat: accent, h: 0.02, name: "bail" });
  b.frame("head", add(
    move(add(
      aim(lamp(0.15, { bezel: trim }), [0, 0.02, 1], [0, 0, 0.12]),
      paint(add(cyl(0.18, -0.24, 0.12, "z", 0.04), cyl(0.07, -0.3, 0, "y")), gun),
    ), 0, 1.94, 0.36),
    paint(tube(curve([[-0.4, 0.86, -0.86], [-0.42, 0.86, -1.22], [-0.44, 0.66, -1.36]], 5), 0.12), trim),
    paint(aim(cyl(0.17, -0.08, 0.08, "y", 0.02), [0, 0, 1], [-0.4, 0.86, -1.0]), trim),
    hose([[-0.44, 0.7, -1.36], [-0.48, 0.3, -1.4], [-0.52, -0.16, -1.3], [-0.5, -0.55, -1.06]], 0.115),
    paint(tube(curve([[0.38, 0.72, -0.9], [0.4, 0.72, -1.14], [0.42, 0.54, -1.24]], 5), 0.075), trim),
    paint(tube(curve([[0.42, 0.56, -1.24], [0.46, 0.2, -1.26], [0.52, -0.2, -1.16], [0.5, -0.5, -0.98]], 6), 0.06), rubber),
    aim(add(
      paint(add(cyl(0.19, -0.12, 0.08, "y", 0.02), cyl(0.15, 0.06, 0.24, "y", 0.02)), trim),
      paint(around(move(box(0.02, 0.05, 0.02), 0, 0.17, 0.15), "y", 14), trim),
      paint(lathe(poly([[0, 0.22], [0.17, 0.22], [0.14, 0.32, 0.03], [0, 0.34]]), "y"), steel),
    ), [-0.84, -0.12, 0.5], [-0.92, 0.36, 0.58]),
    aim(add(paint(cyl(0.09, -0.1, 0.16, "y", 0.02), trim), paint(move(box(0.14, 0.03, 0.03, 0.01), 0, 0.16, 0), trim)), [0.8, -0.1, 0.58], [0.9, 0.36, 0.62]),
  ), { h: 0.018, name: "fittings" });
}

function bed(b: Blueprint): void {
  b.frame("chest", views({ front: mirrored([[0, -0.3], [0.96, -0.3, 0.1], [1.1, 0.4], [1.1, 2.0, 0.25], [0.7, 2.46, 0.1], [0, 2.46]]), side: poly([[-1.32, -0.2, 0.05], [-0.7, -0.3], [-0.7, 2.46], [-1.1, 2.46, 0.1], [-1.32, 2.1, 0.1]]) }, 0.05), { mat: frame, name: "mount" });
  const plan = poly([[-1.1, -0.5, 0.1], [-1.06, 1.5, 0.3], [-1.0, 2.5, 0.2], [-1.3, 2.86, 0.2], [-1.9, 2.72, 0.3], [-2.9, 2.34, 0.5], [-3.5, 1.7, 0.5], [-3.3, 0.84, 0.5], [-3.5, 0.3, 0.3], [-4.24, -0.02, 0.12], [-4.24, -0.5, 0.06]]);
  let k: Solid = extrude(plan, "x", 1.92, 2.12, 0.04);
  k = plate(k, prism(cut2(plan, poly([[-1.3, -0.24, 0.08], [-1.28, 1.5, 0.2], [-1.24, 2.4, 0.2], [-1.4, 2.6, 0.15], [-1.9, 2.5, 0.25], [-2.78, 2.14, 0.4], [-3.24, 1.62, 0.4], [-3.04, 0.8, 0.4], [-3.3, 0.14, 0.3], [-3.98, -0.18, 0.08], [-3.98, -0.26, 0.04]])), "x"), 0.06, { c: 0.03 });
  k = cut(k, add(prism(poly([[-1.5, 0.18, 0.12], [-1.46, 0.74, 0.16], [-2.16, 0.74, 0.2], [-2.36, 0.18, 0.12]]), "x"), prism(poly([[-1.46, 1.96, 0.14], [-1.48, 2.36, 0.14], [-1.9, 2.3, 0.14], [-1.96, 1.96, 0.16]]), "x")), { c: 0.03 });
  k = cut(k, move(cyl(0.4, -9, 9, "x"), ...DRUM), { mat: dark });
  b.armor("chest", sym(k), { mat: main, name: "cheeks", marks: [1, -1].map((s) => ({ key: "text/w/SWL 40T", at: [s * 2.12, -0.04, -2.5] as V3, n: [s, 0, 0] as V3, w: 1.24 })) });
  const cap = move(add(
    paint(cyl(0.52, 2.06, 2.3, "x", 0.06), trim),
    paint(cyl(0.28, 2.26, 2.4, "x", 0.04), steel),
    paint(around(move(cyl(0.06, 2.26, 2.36, "x", 0.012), 0, 0.4, 0), "x", 6), steel),
  ), 0, DRUM[1], DRUM[2]);
  b.frame("chest", sym(add(
    cap,
    paint(add(
      move(box(0.13, 0.13, 1.5, 0.03), 1.78, -0.36, -2.66),
      ...[-1.32, -4.02].map((z) => move(cyl(0.12, 0, 1.94, "x", 0.02), 0, -0.36, z)),
    ), frame),
  )), { name: "bearings" });

  b.frame("chest", add(
    paint(move(cyl(0.065, -1.96, 1.96, "x"), 0, 0.1, -4.4), steel),
    paint(move(add(cyl(0.07, -1.96, 1.96, "x"), tube(Array.from({ length: 97 }, (_, i): V3 => [-1.8 + (i * 3.6) / 96, Math.sin(i * 0.785) * 0.075, Math.cos(i * 0.785) * 0.075]), 0.038)), 0, -0.2, -4.36), steel),
    paint(sym(move(box(0.07, 0.3, 0.16, 0.04), 1.98, -0.06, -4.36)), gun),
    move(add(
      paint(views({ front: poly([[-0.34, -0.34, 0.08], [0.34, -0.34, 0.08], [0.34, 0.26, 0.08], [-0.34, 0.26, 0.08]]), side: poly([[-0.14, -0.34, 0.05], [0.12, -0.34], [0.12, 0.26], [-0.14, 0.26, 0.05]]) }, 0.03), accent),
      paint(add(...[-0.15, 0.15].map((x) => move(cyl(0.085, 0.24, 0.92, "y", 0.02), x, 0, -0.02))), steel),
      paint(move(box(0.32, 0.05, 0.12, 0.03), 0, 0.95, -0.02), accent),
    ), 0.34, -0.04, -4.4),
  ), { h: 0.02, name: "level wind" });

  b.frame("chest", sym(aim(kort(0.5, 0.62, { mat: second, pod: gun, lip: steel, blade: trim, dome: 0.3 }), [0, 0.85, 0.52], [0.75, -0.19, -1.88])), { h: 0.02, slack: 1.6, name: "thrusters" });
  b.nozzle("chest", [0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");
  b.nozzle("chest", [-0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");

  const a0 = -0.6, a1 = 4.2;
  const arc = (r: number): V2[] => Array.from({ length: 25 }, (_, i): V2 => {
    const a = a0 + ((a1 - a0) * i) / 24;
    return [DRUM[2] - Math.cos(a) * r, DRUM[1] + Math.sin(a) * r];
  });
  const end = (a: number, r: number): V2 => [DRUM[2] - Math.cos(a) * r, DRUM[1] + Math.sin(a) * r];
  const [z0, y0] = end(a0, 1.99), [z1, y1] = end(a0, 2.2);
  b.frame("chest", add(
    paint(extrude(wire2(arc(1.96), 0.035), "x", 1.58, 1.82, 0.01), steel),
    ...[0.2, 1.3, 2.4, 3.5].map((a) => {
      const [z, y] = end(a, 1.99);
      return paint(move(turn(box(0.14, 0.06, 0.1, 0.02), -a - Math.PI / 2, 0, 0), 1.7, y, z), gun);
    }),
    paint(move(turn(box(0.12, 0.14, 0.05, 0.02), -a0, 0, 0), 1.7, (y0 + y1) / 2, (z0 + z1) / 2), steel),
  ), { h: 0.02, name: "brake band" });
  b.frame("chest", move(add(
    paint(cyl(0.3, -1.88, -1.56, "x", 0.02), steel),
    paint(around(move(box(0.15, 0.06, 0.055, 0.012), -1.72, 0.31, 0), "x", 12), steel),
    paint(cyl(0.36, -1.9, -1.1, "x", 0.06), second),
    paint(add(cyl(0.38, -1.52, -1.44, "x", 0.02), cyl(0.38, -1.24, -1.16, "x", 0.02)), gun),
  ), 0, 0.02, -1.22), { h: 0.022, name: "pinion and motor" });
}

function drum(b: Blueprint): void {
  const spokes = [0, 1, 2].map((i) => turn2(rect(0.13, 2), (i * Math.PI) / 3));
  const well = prism(cut2(circle(1.5), circle(0.72), ...spokes), "x");
  let s: Solid = cyl(1.84, 1.62, 1.8, "x", 0.04);
  s = sink(s, well, 0.055, { c: 0.03 });
  s = plate(s, prism(circle(0.62), "x"), 0.05, { c: 0.03 });
  b.armor("drum", sym(s), { mat: accent, name: "flanges" });
  b.frame("drum", paint(around(move(box(0.07, 0.085, 0.062, 0.014), -1.71, 1.88, 0), "x", 48), steel), { h: 0.02, name: "gear" });
  const p = 0.345, big = 1.18;
  const low = Array.from({ length: 9 }, (_, i) => (i - 4) * p), top = [0, 1, 2, 3, 4].map((i) => (i - 3.5) * p);
  b.frame("drum", spin(add(
    paint(cyl(big + 0.02, -1.62, 1.62), rope),
    lay(big, 0.17, low, { turns: 21, trace: accent, step: 0.5 }),
    lay(big + 0.293, 0.17, top, { turns: 24, trace: accent, step: 0.5 }),
  ), 0, 0, -90), { h: 0.025, slack: 3, name: "hawser" });
}

function derrick(b: Blueprint): void {
  const l = Math.hypot(...TIP);
  const up: V3 = [0, 0, -1];
  const lie = (s: Solid): Solid => aim(s, TIP, [0, 0, 0], up);
  const girth = (y: number): [number, number] => {
    const t = Math.min(1, Math.max(0, (y - 2.2) / (l - 0.9 - 2.2)));
    return [0.29 - t * 0.12, 0.29 - t * 0.1];
  };
  const y0 = 0.72, y1 = l - 0.62, bays = 7;
  const ys = Array.from({ length: bays + 1 }, (_, i) => y0 + ((y1 - y0) * i) / bays);
  const at = (i: number, sx: number, sz: number): V3 => {
    const [w, d] = girth(ys[i]!);
    return [sx * w, ys[i]!, sz * d];
  };
  const chords = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([sx, sz]) => tube(ys.map((_, i) => at(i, sx, sz)), 0.07));
  const lace = 0.042;
  const web: Solid[] = [];
  for (let i = 0; i < bays; i++) {
    const k = i % 2 ? 1 : -1;
    for (const s of [1, -1] as const) {
      web.push(tube([at(i, -k, s), at(i + 1, k, s)], lace));
      web.push(tube([at(i, s, k), at(i + 1, s, -k)], lace));
    }
  }
  b.armor("boom", lie(stout(add(...chords, ...web), 0.035)), { mat: second, h: 0.022, slack: 1.8, name: "lattice" });

  let foot: Solid = views({
    front: mirrored([[0, -0.24], [0.36, -0.24, 0.1], [0.37, 0.4], [0.35, 0.9, 0.05], [0, 0.9]]),
    side: poly([[-0.26, 0, 0.0], [-0.18, -0.2, 0.1], [0.18, -0.2, 0.1], [0.26, 0], [0.35, 0.4], [0.35, 0.9, 0.05], [-0.35, 0.9, 0.05], [-0.35, 0.4]]),
  }, 0.04);
  foot = cut(foot, prism(rect(0.15, 0.2, 0.12, 0, 0.5), "z"), { c: 0.03, mat: dark });
  foot = cut(foot, prism(rect(0.17, 0.2, 0.12, 0, 0.52), "x"), { c: 0.03, mat: dark });
  foot = tint(foot, above(0.76), accent);
  const topY = l - 0.7;
  let headBox: Solid = views({
    front: mirrored([[0, topY - 0.06], [0.24, topY - 0.06, 0.04], [0.27, l + 0.12, 0.1], [0.24, l + 0.36, 0.1], [0, l + 0.36]]),
    side: poly([[-0.24, topY - 0.06, 0.04], [0.24, topY - 0.06, 0.04], [0.44, l + 0.02, 0.2], [0.3, l + 0.36, 0.16], [-0.22, l + 0.36, 0.16], [-0.36, l, 0.2]]),
  }, 0.04);
  headBox = cut(headBox, move(box(0.15, 0.6, 2), 0, l + 0.2, 0), { c: 0.02, mat: dark });
  b.armor("boom", lie(add(paint(foot, main), paint(headBox, main))), { mat: main, h: 0.022, name: "boom ends" });
  const sheave = (r: number): Solid => lathe(poly([[0, -0.11], [r, -0.11, 0.02], [r - 0.07, -0.03], [r - 0.07, 0.03], [r, 0.11, 0.02], [0, 0.11]]), "x");
  b.frame("boom", add(
    lie(add(
      paint(cyl(0.13, -0.46, 0.46, "x", 0.02), trim),
      paint(move(sheave(0.36), 0, l + 0.06, 0.05), accent),
      paint(move(cyl(0.1, -0.34, 0.34, "x", 0.015), 0, l + 0.06, 0.05), steel),
      ...[2.2, 2.9, 3.6].map((y) => {
        const [, d] = girth(y);
        return add(aim(lamp(0.11, { bezel: gun, lens: glow }), [0, 0, -1], [0, y, -d - 0.16]), paint(move(add(box(0.12, 0.12, 0.08, 0.03), move(box(girth(y)[0], 0.035, 0.03), 0, 0, 0.09)), 0, y, -d - 0.1), gun));
      }),
    )),
  ), { h: 0.02, name: "sheaves and lights" });

  const drop: V3 = [TIP[0], TIP[1], TIP[2] + 0.42];
  const hookLine = spline([[0, 0.1], [0, -0.16], [0.16, -0.32], [0.22, -0.56], [0.04, -0.78], [-0.2, -0.72], [-0.3, -0.5]], false, 6);
  b.frame("boom", add(
    paint(tube([[-1.16, 0.12, -2.92], lieAt(TIP, 0, l + 0.36, -0.2)], 0.042), steel),
    paint(add(tube([[drop[0] - 0.07, drop[1] + 0.12, drop[2]], [drop[0] - 0.07, drop[1] - 1.1, drop[2]]], 0.036), tube([[drop[0] + 0.07, drop[1] + 0.12, drop[2]], [drop[0] + 0.07, drop[1] - 1.1, drop[2]]], 0.036)), steel),
    move(add(
      paint(extrude(poly([[-0.2, -0.16, 0.12], [0.2, -0.16, 0.12], [0.26, 0.16, 0.14], [0, 0.34, 0.2], [-0.26, 0.16, 0.14]]), "x", -0.13, 0.13, 0.04), accent),
      paint(cyl(0.09, -0.18, 0.18, "x", 0.02), trim),
      paint(cyl(0.075, -0.34, -0.1, "y", 0.015), steel),
      paint(add(...hookLine.slice(1).map((p, i, all) => (i ? tube([[0, all[i - 1]![1] - 0.3, all[i - 1]![0]], [0, p[1] - 0.3, p[0]]], 0.085 - i * 0.0008) : null))), steel),
    ), drop[0], drop[1] - 1.26, drop[2]),
  ), { h: 0.02, name: "tackle" });

  b.armor("chest", move(add(
    paint(cut(views({ front: poly([[-0.42, -0.72, 0.1], [0.66, -0.72, 0.1], [0.62, 0.0, 0.1], [0.54, 0.2, 0.12], [-0.5, 0.2, 0.12], [-0.52, -0.1, 0.1]]), side: poly([[-0.42, -0.72, 0.08], [0.34, -0.72, 0.08], [0.26, 0.1, 0.16], [0.06, 0.22, 0.12], [-0.14, 0.2, 0.12], [-0.34, -0.1, 0.12]]) }, 0.05), box(0.385, 2, 2), {}), main),
  ), ...BOOM), { mat: main, name: "boom step" });
}

const lieAt = (tip: V3, x: number, y: number, z: number): V3 => {
  const l = Math.hypot(...tip);
  const n: V3 = [tip[0] / l, tip[1] / l, tip[2] / l];
  const w = Math.hypot(n[1], n[0]);
  const r: V3 = [n[1] / w, -n[0] / w, 0];
  const u: V3 = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
  return [0, 1, 2].map((k) => r[k]! * x + n[k]! * y - u[k]! * z) as unknown as V3;
};

function kedging(b: Blueprint): void {
  const crescent = cut2(circle(1.72, 0, 0.06), circle(1.5, 0, 0.26), sym2(poly([[0, -0.5], [1.26, -0.06], [1.86, 0.56], [3, 0.56], [3, 3], [0, 3]])));
  const arms = meet(extrude(crescent, "z", -0.2, 0.2, 0.09), prism(mirrored([[0, 0.2], [0.5, 0.2], [1.72, 0.1], [1.72, -0.1], [0.5, -0.2], [0, -0.2]]), "y", -2, 1));
  const palm = extrude(poly([[0, 0.5, 0.04], [0.3, 0.12, 0.12], [0.25, -0.34, 0.06], [-0.25, -0.34, 0.06], [-0.3, 0.12, 0.12]]), "y", -0.05, 0.07, 0.035);
  let a: Solid = add(
    weld(0.14, arms, limb([{ y: -1.62, w: 0.2, f: 0.2, b: -0.2, c: 0.08 }, { y: 0.4, w: 0.16, f: 0.17, b: -0.17, c: 0.07 }, { y: 2.86, w: 0.13, f: 0.14, b: -0.14, c: 0.05 }], { cap: 0.05 })),
    sym(aim(palm, [-0.966, 0.26, 0], [1.44, -0.1, 0], [-0.26, -0.966, 0])),
  );
  a = tint(a, below(-1.5), steel);
  const hang = (s: Solid): Solid => move(spin(spin(s, 0, -58, 0), 9, 0, 6), -3.1, 1.36, -2.66);
  b.armor("chest", hang(a), { mat: accent, name: "kedge anchor" });
  b.frame("chest", hang(add(
    move(paint(add(
      cyl(0.085, -1.44, 1.2, "z"), tube(curve([[0, 0, 1.16], [0, 0.02, 1.36], [0, 0.18, 1.5], [0, 0.4, 1.52]], 5), 0.085), move(ball(0.17), 0, 0, -1.48), move(ball(0.17), 0, 0.46, 1.52),
      cyl(0.13, 0.18, 0.28, "z", 0.02), cyl(0.13, -0.28, -0.18, "z", 0.02),
    ), second), 0, 2.32, 0),
    move(spin(shackle(0.22, 0.56, 0.065), 180, 90, 0), 0, 2.7, 0),
    lay(0.23, 0.06, [0.5, 0.62, 0.74, 1.62, 1.74, 1.86], { turns: 3 }),
  )), { h: 0.022, slack: 1.8, name: "stock and shackle" });
  b.frame("chest", paint(add(
    tube([[-2.1, 1.98, -2.66], [-2.96, 2.02, -2.64]], 0.1), tube([[-2.1, 3.0, -2.2], [-2.96, 3.1, -2.52]], 0.1), tube([[-2.1, 2.3, -1.6], [-2.96, 2.9, -2.5]], 0.075),
    move(box(0.05, 0.62, 0.2, 0.03), -2.14, 2.5, -2.2),
  ), gun), { h: 0.022, name: "anchor bracket" });
}

const pipe = (at: number, xo: number, xi: number, f: number, k: number, x = 0, z = 0): Slice => ({
  at,
  p: [[x, z + f], [x + xo * 0.72, z + f * 0.72], [x + xo, z], [x + xo * 0.72, z - k * 0.72], [x, z - k], [x - xi * 0.72, z - k * 0.72], [x - xi, z], [x - xi * 0.72, z + f * 0.72]],
});

function shoulder(b: Blueprint): void {
  const lip = (d: number): Solid => half(-0.362, -0.932, 0, d);
  const over = (d: number): Solid => half(0.362, 0.932, 0, d);
  const side: V3 = [0.932, 0.362, 0];
  const port: V3 = [1.845, 0.18, 0];
  let s: Solid = move(egg(1.2, 1.06, 1.36), 0.84, -0.12, 0);
  s = meet(s, half(-1, 0, 0, -0.14), 0.08);
  s = meet(s, meet(half(0.2, 0.25, 0.947, 1.33), half(0.2, 0.25, -0.947, 1.33)), 0.1);
  s = meet(s, half(...side, 1.775), 0.1);
  s = meet(s, lip(0.27), 0.05);
  s = plate(s, over(0.0), 0.11, { c: 0.08, mat: rubber });
  s = tint(s, meet(lip(-0.12), over(0.25)), second);
  s = groove(s, [lip(-0.12), lip(-0.25)]);
  s = groove(s, prism(circle(0.5, 0.78, 0), "y", 0, 3));
  s = groove(s, [half(0, 0, 1, 0.74), half(0, 0, 1, -0.74)], { on: meet(lip(-0.25), half(0.5, 0.86, 0, 1.12)) });
  s = sink(s, aim(prism(rect(0.36, 0.17, 0.17), "y", -0.2, 2), side, port), 0.2, { mat: dark });
  s = cut(s, move(egg(0.98, 0.86, 1.12), 0.84, -0.4, 0), { mat: dark });
  b.armor("pauldron", s, { mat: main, name: "dome", marks: [{ key: "num/w/04", at: [1.03, 0.2, 1.18], n: [0.2, 0.25, 0.947], w: 0.46 }] });
  b.armor("pauldron", aim(extrude(cut2(rect(0.5, 0.31, 0.31), rect(0.34, 0.15, 0.15)), "y", -0.12, 0.13, -0.075), side, port), { mat: steel, h: 0.022, name: "chock" });
  b.frame("pauldron", add(
    paint(move(cyl(0.42, -0.2, 0.5, "x", 0.04), 0, -0.3, 0), frame),
    move(eyebolt(0.12, steel), 0.78, 0.92, 0),
    bolts([0, 1, 0], [[0.44, 0.88, 0], [1.12, 0.89, 0], [0.78, 0.88, 0.38], [0.78, 0.88, -0.38]], 0.055, 0.045),
  ), { h: 0.02, name: "crown" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(lathe(poly([[0, -0.56], [0.34, -0.56, 0.05], [0.58, -0.26, 0.16], [0.6, 0.08, 0.16], [0.46, 0.42, 0.1], [0, 0.5]]), "x"), frame),
    paint(limb([{ y: -2.25, w: 0.27, f: 0.3, b: -0.3, c: 0.1, x: 0.12 }, { y: -1.2, w: 0.3, f: 0.32, b: -0.32, c: 0.1, x: 0.07 }, { y: -0.2, w: 0.4, f: 0.4, b: -0.4, c: 0.12 }]), frame),
  ), { name: "bone" });
  const tilt = (k: number, y: number, h: number): Solid => meet(half(k, 1, 0, y + h / 2), half(-k, -1, 0, -y + h / 2));
  let u: Solid = loft("y", [pipe(-2.0, 0.5, 0.46, 0.5, 0.5, 0.11), pipe(-1.5, 0.55, 0.5, 0.55, 0.55, 0.09), pipe(-0.62, 0.44, 0.42, 0.46, 0.46, 0.04)], { c: 0.07 });
  u = tint(u, meet(half(0.32, 1, 0, -0.9), half(0.32, -1, 0, 1.52)), main);
  u = plate(u, add(tilt(0.32, -0.9, 0.2), tilt(-0.32, -1.52, 0.2)), 0.06, { c: 0.03, mat: steel });
  u = groove(u, [half(0.32, 1, 0, -0.9), half(-0.32, 1, 0, -1.52)], { w: 0.06, deep: 0.07, mat: rubber });
  u = tint(u, below(-1.86), accent);
  b.armor("shoulder", u, { mat: second, name: "oblique rings" });

  b.frame("elbow", add(
    hub(0.47, 0.92, { mat: frame, cap: trim, n: 8 }),
    paint(limb([{ y: -2.36, w: 0.27, f: 0.3, b: -0.3, c: 0.1 }, { y: -0.4, w: 0.32, f: 0.36, b: -0.36, c: 0.12 }, { y: 0.1, w: 0.24, f: 0.28, b: -0.28, c: 0.1 }]), frame),
    paint(move(lathe(poly([[0, -2.32], [0.44, -2.32, 0.03], [0.5, -2.2, 0.04], [0.52, -2.0], [0, -2.0]]), "y"), 0.02, 0, 0), rubber),
  ), { name: "bone" });
  let e: Solid = loft("y", [pipe(-2.12, 0.6, 0.52, 0.6, 0.6, 0.02), pipe(-1.84, 0.68, 0.56, 0.68, 0.68, 0.03), pipe(-1.2, 0.62, 0.52, 0.62, 0.66, 0.02), pipe(-0.28, 0.46, 0.42, 0.46, 0.5, 0)], { c: 0.07 });
  e = meet(e, half(0, 0.94, 0.34, -0.44), 0.05);
  e = plate(e, meet(half(0, 0.94, 0.34, -0.5), half(0, -0.94, -0.34, 0.72)), 0.05, { c: 0.03, mat: second });
  e = plate(e, between(-2.02, -1.82), 0.055, { c: 0.035, mat: trim });
  e = plate(e, only(fromSide([[-0.44, -0.96, 0.1], [0.3, -0.96, 0.1], [0.36, -1.66, 0.1], [-0.4, -1.66, 0.1]]), half(-1, 0, 0, -0.1)), 0.075, { c: 0.04 });
  e = tint(e, only(fromSide([[-9, -1.5], [9, -1.5], [9, -1.62], [-9, -1.62]]), half(-1, 0, 0, -0.1), prism(rect(0.6, 9), "z")), main);
  e = cut(e, cyl(0.3, -3, 1, "y"), { mat: dark });
  b.armor("elbow", e, { mat: main, name: "gauntlet", marks: [{ key: "line/w", at: [0.7, -1.3, -0.03], n: [1, 0.05, 0], w: 0.38 }] });
  b.frame("elbowL", add(...[[0.02, -1.0, 0.61], [0.02, -1.42, 0.67]].map(([x, y, z], i) => aim(add(
    paint(lathe(poly([[0, -0.1], [0.2 - i * 0.03, -0.1], [0.2 - i * 0.03, 0.07, 0.02], [0.155 - i * 0.03, 0.07], [0.15 - i * 0.03, 0.03], [0, 0.03]]), "y"), trim),
    paint(cyl(0.15 - i * 0.03, 0, 0.035, "y"), second),
    paint(move(turn(box(0.012, 0.012, 0.06), 0, 0.7 + i, 0), 0.03, 0.045, -0.03), dark),
  ), [0, 0.1, 1], [x!, y!, z!]))), { h: 0.016, name: "gauges" });
  hand(b, { k: 1, back: main, knuckle: trim });
}

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(lathe(poly([[0, -0.48], [0.38, -0.48, 0.05], [0.58, -0.2, 0.14], [0.6, 0.14, 0.14], [0.46, 0.42, 0.1], [0, 0.48]]), "x"), frame),
    paint(limb([{ y: -3.45, w: 0.36, f: 0.42, b: -0.4, c: 0.12, x: 0.04 }, { y: -2.0, w: 0.44, f: 0.5, b: -0.46, c: 0.14, x: 0.03 }, { y: -0.25, w: 0.4, f: 0.44, b: -0.44, c: 0.14 }]), frame),
  ), { name: "bone" });
  const hem = (d: number): Solid => half(0, -0.931, -0.366, d);
  const past = (d: number): Solid => half(0, 0.931, 0.366, d);
  let t: Solid = loft("y", [pipe(-2.7, 0.8, 0.7, 0.9, 0.78, 0.05, 0.02), pipe(-2.0, 0.76, 0.66, 0.84, 0.74, 0.05, 0.02), pipe(-1.1, 0.82, 0.64, 0.9, 0.8, 0.04), pipe(-0.36, 0.6, 0.52, 0.66, 0.6, 0.02)], { c: 0.09 });
  t = meet(t, hem(2.07), 0.05);
  t = plate(t, past(-1.82), 0.06, { c: 0.04, mat: second });
  t = groove(t, hem(1.94), { w: 0.05 });
  t = plate(t, only(prism(poly([[-0.42, -0.62, 0.12], [0.5, -0.62, 0.12], [0.6, -1.1, 0.2], [0.46, -1.86, 0.2], [-0.36, -1.72, 0.2], [-0.5, -1.1, 0.2]]), "z"), half(0, 0, -1, -0.1)), 0.075, { c: 0.04 });
  t = groove(t, fromSide([[-0.1, -9], [-0.1, 9], [9, 9], [9, -9]]), { on: meet(half(-1, 0, 0, -0.3), hem(1.8)) });
  t = louver(t, only(prism(rect(0.36, 0.23, 0.07, 0.03, -1.27), "z"), half(0, 0, 1, 0)), blades([0.03, -1.27, -0.7], [0.5, 0.014, 0.16], 0.145, 3, 34), { deep: 0.16, inset: 0.03, slat: gun });
  t = cut(t, move(cyl(0.7, -9, 9, "x"), 0, 0.04, 0), { c: 0.05, mat: dark });
  t = cut(t, move(squash(cyl(0.56, -4, -1.6, "y", 0, 0.5), 1.08), 0.05, 0, 0.02), { mat: dark });
  b.armor("hip", t, { mat: main, name: "thigh" });
  b.frame("hip", move(spin(hatch(0.25, 0.32, { mat: second, dog: steel, wheel: trim }), 0, 90, 0), 0.87, -1.24, -0.08), { h: 0.018, name: "hatch" });
  const bar = poly([[-0.3, -1.72, 0.06], [0.36, -1.72, 0.06], [0.36, -2.06, 0.08], [0.2, -2.36, 0.12], [0.24, -3.2, 0.2], [0.36, -3.5, 0.1], [0.34, -3.74, 0.1], [0.16, -3.9, 0.1], [-0.06, -3.9, 0.1], [-0.24, -3.74, 0.1], [-0.26, -3.5, 0.1], [-0.14, -3.2, 0.2], [-0.12, -2.36, 0.12], [-0.3, -2.06, 0.08]]);
  let q: Solid = extrude(bar, "x", 0.8, 0.99, 0.035);
  q = sink(q, only(prism(poly([[-0.02, -2.42, 0.05], [0.12, -2.42, 0.05], [0.14, -3.14, 0.05], [-0.04, -3.14, 0.05]]), "x"), half(-1, 0, 0, -0.9)), 0.06, { c: 0.02, mat: dark });
  b.armor("hip", add(
    move(q, 0.05, 0, 0),
    ...[[-0.17, -1.86], [0.23, -1.86], [0.03, -2.06]].map(([z, y]) => aim(bolt(0.06, 0.05, steel), [1, 0, 0], [1.04, y!, z!])),
  ), { mat: gun, h: 0.022, name: "links" });
}


const fold = (y: number, r: number, h = 0.17): Solid => paint(squash(lathe(poly([[0, y - h], [r * 0.8, y - h], [r * 0.96, y - h * 0.7, 0.04], [r, y, 0, 0.02], [r * 0.96, y + h * 0.7, 0.04], [r * 0.8, y + h], [0, y + h]]), "y"), 1.08), rubber);

function joints(b: Blueprint): void {
  const lie = (s: Solid): Solid => move(s, 0.04, 0, 0.02);
  b.frame("hip", lie(add(fold(-2.18, 0.56), fold(-2.45, 0.6), fold(-2.72, 0.68), fold(-2.99, 0.75), fold(-3.26, 0.79))), { name: "bellows" });
  b.frame("cuff", lie(add(fold(0.16, 0.8, 0.14), fold(-0.16, 0.8, 0.14), paint(squash(cyl(0.82, -0.06, 0.06, "y", 0.025), 1.08), steel))), { name: "bellows" });
  b.frame("knee", lie(add(fold(-0.33, 0.79), fold(-0.6, 0.75), fold(-0.87, 0.66), fold(-1.12, 0.56))), { name: "bellows" });
}

function boot(b: Blueprint): void {
  b.frame("knee", add(
    hub(0.5, 1.0, { mat: frame, cap: frame, n: 8 }),
    paint(limb([{ y: -3.5, w: 0.34, f: 0.36, b: -0.46, c: 0.1 }, { y: -1.2, w: 0.4, f: 0.4, b: -0.5, c: 0.12 }, { y: 0.1, w: 0.3, f: 0.34, b: -0.34, c: 0.1 }]), frame),
  ), { name: "bone" });
  let k: Solid = move(lathe(poly([[0, 0.5], [0.6, 0.5], [0.66, 0.7, 0.05], [0.64, 0.86, 0.06], [0.5, 0.92, 0.04], [0.36, 1.04, 0, 0.03], [0, 1.1]]), "z"), 0.03, -0.02, 0.06);
  k = weld(0.1, k, views({ front: poly([[-0.42, -0.02], [0.48, -0.02], [0.4, -0.86, 0.16], [-0.34, -0.86, 0.16]]), side: poly([[0.4, -0.02], [0.9, -0.02], [0.9, -0.86, 0.06], [0.6, -0.9]]) }, 0.05));
  k = groove(k, move(cyl(0.45, 0, 3, "z"), 0.03, -0.02, 0));
  b.armor("knee", k, { mat: trim, name: "knee boss" });
  b.frame("knee", move(add(
    paint(cyl(0.23, 1.1, 1.23, "x", 0.035), trim),
    paint(cut(extrude(ngon(0.13, 6), "x", 1.2, 1.31, 0.02), cyl(0.06, 1.27, 2, "x")), steel),
    ...[[-0.22, -1.22, 0.97], [0.22, -1.16, 0.985]].map(([z, y, x]) => aim(bolt(0.06, 0.05, steel), [0.966, -0.26, 0], [x! + 0.05, y!, z!])),
  ), 0, 0, 0.05), { h: 0.018, name: "knee pin" });
  b.frame("knee", move(around(move(aim(bolt(0.055, 0.05, steel), [0, 0, 1], [0, 0, 0.89]), 0.55, 0, 0), "z", 8, Math.PI / 8), 0.03, -0.02, 0.06), { h: 0.018, name: "knee bolts" });

  const sheer = (d: number): Solid => half(0, 0.969, -0.248, d);
  const under = (d: number): Solid => half(0, -0.969, 0.248, d);
  let c: Solid = loft("y", [
    pipe(-3.34, 1.02, 0.94, 1.14, 1.2, 0.04, -0.06), pipe(-2.7, 0.96, 0.9, 1.08, 1.14, 0.04, -0.06), pipe(-1.9, 0.8, 0.74, 0.88, 0.98, 0.03, -0.06), pipe(-1.2, 0.77, 0.71, 0.8, 0.88, 0.03, -0.04), pipe(-0.5, 0.9, 0.82, 0.92, 0.94, 0.03, -0.04),
  ], { c: 0.08 });
  c = meet(c, sheer(-0.78), 0.05);
  c = plate(c, under(1.0), 0.06, { c: 0.045, mat: second });
  c = plate(c, only(prism(rect(0.07, 9, 0, 0.03), "z"), half(0, 0, -1, -0.3), sheer(-1.0)), 0.05, { c: 0.03, mat: steel });
  c = plate(c, meet(sheer(-2.22), under(2.48)), 0.12, { c: 0.09, mat: rubber });
  c = tint(c, below(-2.86), accent);
  c = tint(c, between(-2.86, -2.78), second);
  c = sink(c, only(add(...[0.36, -0.04, -0.44].map((z) => prism(rect(0.13, 0.055, 0.05, z, -1.84 + z * 0.256), "x"))), half(-1, 0, 0, -0.2)), 0.12, { mat: dark, c: 0.02 });
  const lace = only(prism(poly([[-0.25, -1.0], [0.31, -1.0], [0.27, -1.98, 0.1], [-0.21, -1.98, 0.1]]), "z"), half(0, 0, 1, -0.3));
  c = sink(c, lace, 0.1, { mat: cloth, c: 0.03 });
  c = cut(c, move(lathe(poly([[0, -1.5], [0.5, -1.4], [0.6, -1.1], [0.72, -0.86], [0.74, 1], [0, 1]]), "y"), 0.03, 0, -0.02), { mat: dark, c: 0.04 });
  c = cut(c, squash(move(cyl(0.78, -5, -3.0, "y"), 0.04, 0, -0.06), 1.1), { mat: dark, c: 0.05 });
  const ear = views({
    side: poly([[-0.42, -1.5, 0.1], [0.44, -1.38, 0.1], [0.46, -0.9, 0.2], [0.37, -0.04, 0.24], [0.2, 0.28, 0.16], [-0.1, 0.28, 0.16], [-0.27, -0.04, 0.24], [-0.44, -0.9, 0.2]]),
    front: poly([[0.7, -1.54], [0.92, -1.54, 0.03], [1.17, -0.62, 0.1], [1.17, 0.4], [1.05, 0.4], [1.05, -0.56, 0.1], [0.8, -0.96]]),
  }, 0.035);
  c = add(c, paint(sink(ear, only(prism(poly([[-0.24, -1.02, 0.08], [0.26, -0.96, 0.08], [0.16, -0.42, 0.08], [-0.08, -0.42, 0.08]]), "x"), half(-1, 0, 0, -0.9)), 0.05, { c: 0.02, mat: dark }), main));
  const out: V3 = [0, -0.92, -0.39];
  c = cut(c, aim(cyl(0.43, -0.7, 1.4, "y"), out, [0, -2.42, -1.2]), { mat: dark, c: 0.04 });
  b.armor("knee", c, { mat: main, name: "hull", marks: [{ key: "draft/w/6", at: [0.52, -1.6, 0.6], n: [0.62, 0, 0.78], w: 0.18 }] });
  const row = [-1.16, -1.36, -1.56, -1.76, -1.94];
  const { dist } = probe(c);
  const spot = (x: number, y: number, lift: number): V3 => {
    const [p, n] = land(dist, [x, y, -3], [0, 0, 1]);
    return [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift];
  };
  b.frame("knee", add(
    ...row.slice(0, -1).flatMap((y, i) => [1, -1].map((s) => {
      const a = spot(0.03 + s * 0.36, y, 0.05), d = spot(0.03 - s * 0.36, row[i + 1]!, 0.05);
      const m: V3 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2 - 0.02 - (s > 0 ? 0.03 : 0)];
      return paint(tube(curve([a, m, d], 5), 0.042), rope);
    })),
    ...row.flatMap((y) => [1, -1].map((s) => {
      const [p, n] = land(dist, [0.03 + s * 0.38, y, -3], [0, 0, 1]);
      return aim(paint(add(ring(0.06, 0.03, "y"), cyl(0.05, -0.05, 0.02, "y")), trim), n, p);
    })),
  ), { h: 0.018, name: "lacing" });
  b.frame("knee", aim(kort(0.34, 0.42, { mat: second, pod: gun, lip: steel, blade: trim, dome: 0.2 }), [0, 0.92, 0.39], [0, -2.264, -1.136]), { h: 0.018, name: "thruster" });
  b.nozzle("knee", [0, -2.65, -1.3], out, 0.26, "leg");
}

function sole(b: Blueprint): void {
  b.frame("ankle", add(
    paint(lathe(poly([[0, -0.46], [0.3, -0.46, 0.04], [0.4, -0.16, 0.1], [0.4, 0.16, 0.1], [0.3, 0.46, 0.04], [0, 0.46]]), "x"), frame),
    paint(limb([{ y: -0.7, w: 0.42, f: 0.6, b: -0.6, c: 0.14 }, { y: 0.24, w: 0.34, f: 0.4, b: -0.4, c: 0.12 }]), frame),
  ), { name: "bone" });
  let h: Solid = views({
    top: poly([[-0.72, 0.8], [0.72, 0.8], [0.86, 0.3, 0.12], [0.86, -0.5, 0.14], [0.56, -1.3, 0.12], [-0.56, -1.3, 0.12], [-0.86, -0.5, 0.14], [-0.86, 0.3, 0.12]]),
    side: poly([[-1.42, -1.1, 0.06], [0.72, -1.1, 0.05], [0.72, -0.66, 0.1], [0.36, -0.36, 0.1], [-0.72, -0.36, 0.1], [-1.06, -0.62, 0.16], [-1.42, -0.8, 0.08]]),
    front: mirrored([[0, -1.1], [0.84, -1.1, 0.05], [0.86, -0.72, 0.1], [0.68, -0.34, 0.08], [0, -0.34]]),
  }, 0.07);
  h = groove(h, half(0, 1, 0, -0.94), { w: 0.07, deep: 0.06 });
  h = groove(h, sym(half(-1, 0, 0, -0.34)), { on: half(0, -0.6, 0.8, -0.2), w: 0.06, deep: 0.06 });
  h = cut(h, cyl(0.31, -0.6, 0.6, "x"), {});
  b.armor("ankle", h, { mat: lead, name: "crown" });
  let g: Solid = views({
    top: poly([[-0.56, 0.62, 0.2], [0.56, 0.62, 0.2], [0.72, 0.2, 0.2], [0.7, -0.52, 0.2], [0.44, -0.94, 0.16], [-0.44, -0.94, 0.16], [-0.7, -0.52, 0.2], [-0.72, 0.2, 0.2]]),
    side: poly([[-0.96, -0.44], [0.6, -0.44], [0.42, -0.02, 0.1], [0.3, 0.1, 0.06], [-0.6, 0.18, 0.06], [-0.82, 0.12, 0.08]]),
  }, 0.06);
  g = plate(g, below(-0.22), 0.06, { c: 0.04, mat: second });
  g = groove(g, half(0, 0, 1, -0.2));
  g = cut(g, squash(cyl(0.5, -0.5, 1, "y"), 1.12), { c: 0.05, mat: dark });
  b.armor("ankle", stud(g, half(0, 1, 0, -0.33), "z", 0.3, { r: 0.045, off: 0.06, phase: 0.1, mat: steel, on: sym(half(-1, 0, 0, -0.4)) }), { mat: main, name: "guard" });

  let t: Solid = views({
    top: poly([[0.13, 0.08], [0.82, 0.08], [0.88, 0.4, 0.08], [0.56, 1.38, 0.06], [0.42, 1.38, 0.06], [0.15, 0.62, 0.1]]),
    side: poly([[0.08, -0.38], [1.4, -0.38], [1.4, -0.28, 0.03], [0.34, 0.3, 0.08], [0.08, 0.3]]),
    front: poly([[0.1, -0.38], [0.9, -0.38], [0.9, -0.24, 0.04], [0.52, 0.32, 0.03], [0.46, 0.32, 0.03], [0.1, -0.2, 0.04]]),
  }, 0.045);
  t = tint(t, half(0, 0.25, -0.97, -1.16), steel);
  b.armor("toe", sym(t), { mat: lead, name: "flukes" });
  b.frame("toe", add(
    paint(cyl(0.29, -0.52, 0.52, "x", 0.05), steel),
    paint(views({ top: poly([[-0.8, -0.1], [0.8, -0.1], [0.8, 0.2, 0.1], [-0.8, 0.2, 0.1]]), side: poly([[-0.12, -0.3], [0.2, -0.36], [0.2, 0.2, 0.06], [-0.12, 0.22, 0.1]]) }, 0.03), gun),
    paint(sym(cyl(0.17, 0.72, 0.92, "x", 0.03)), trim),
  ), { h: 0.022, name: "crown pin" });
}

const spring = (r: number, wire: number, from: number, to: number, turns: number): Solid => tube(Array.from({ length: turns * 14 + 1 }, (_, i): V3 => {
  const a = (i / 14) * Math.PI * 2;
  return [Math.cos(a) * r, Math.sin(a) * r, from + ((to - from) * i) / (turns * 14)];
}), wire);

function cannon(b: Blueprint): void {
  const held = (s: Solid): Solid => turn(move(s, 0, 0.55, 0), Math.PI / 2, 0, 0);
  let r: Solid = views({
    side: poly([[-1.42, -0.26, 0.06], [-1.5, 0.12, 0.1], [-1.26, 0.42, 0.12], [1.36, 0.46, 0.06], [1.74, 0.3, 0.1], [1.8, -0.2, 0.1], [1.1, -0.38, 0.1], [-0.9, -0.36, 0.1]]),
    front: mirrored([[0, -0.38], [0.2, -0.38, -0.08], [0.3, -0.2, 0.04], [0.3, 0.3, 0.06], [0.18, 0.46, 0.05], [0, 0.46]]),
  }, 0.05);
  r = sink(r, only(fromSide([[0.14, 0.02, 0.05], [0.86, 0.02, 0.05], [0.86, 0.24, 0.05], [0.14, 0.24, 0.05]]), half(1, 0, 0, 0)), 0.1, { mat: dark, c: 0.02 });
  r = plate(r, only(fromSide([[-1.16, -0.16, 0.05], [-0.1, -0.16, 0.05], [-0.1, 0.24, 0.05], [-1.02, 0.24, 0.05]])), 0.035, { c: 0.02, mat: main });
  r = groove(r, fromSide([[1.16, -9], [1.16, 9], [9, 9], [9, -9]]));
  b.armor("gun", held(r), { mat: gun, h: 0.02, name: "receiver" });
  const mag = move(add(
    paint(cyl(0.62, -0.26, 0.26, "x", 0.04), second),
    paint(sym(plate(cyl(0.66, 0.2, 0.32, "x", 0.03), prism(cut2(circle(0.52), circle(0.24), ...[0, 1, 2, 3].map((i) => turn2(rect(0.05, 2), (i * Math.PI) / 4))), "x"), 0.03, { c: 0.02 })), accent),
    paint(around(move(box(0.2, 0.03, 0.035, 0.01), 0, 0.63, 0), "x", 20), gun),
    paint(cyl(0.15, -0.42, 0.42, "x", 0.03), trim),
    paint(add(move(cyl(0.05, 0.4, 0.5, "x", 0.01), 0, 0, 0), move(box(0.03, 0.26, 0.05, 0.015), 0.5, 0.2, 0), move(cyl(0.05, 0.48, 0.72, "x", 0.015), 0, 0.42, 0)), steel),
  ), 0, 1.06, 0.5);
  b.armor("gun", held(mag), { mat: second, h: 0.02, name: "drum magazine" });
  b.frame("gun", held(add(
    paint(extrude(poly([[-0.22, -0.26], [0.2, -0.26], [0.1, -0.86, 0.06], [0.04, -1.14, 0.08], [-0.32, -1.14, 0.08], [-0.28, -0.8, 0.08]]), "x", -0.14, 0.14, 0.05), rubber),
    paint(tube(curve([[0, -0.32, 0.66], [0, -0.66, 0.6], [0, -0.74, 0.36], [0, -0.7, 0.16]], 5), 0.04), steel),
    paint(add(...[-0.13, 0.13].map((x) => tube(curve([[x, 0.1, -1.3], [x, -0.04, -2.0], [x, -0.14, -2.6]], 5), 0.055)), move(box(0.16, 0.06, 0.06, 0.02), 0, -0.04, -2.0)), steel),
    paint(extrude(poly([[-2.86, -0.62, 0.08], [-2.62, -0.66, 0.08], [-2.52, -0.2, 0.3], [-2.56, 0.26, 0.08], [-2.76, 0.28, 0.08], [-2.72, -0.18, 0.3]]), "x", -0.17, 0.17, 0.05), rubber),
    paint(add(move(box(0.13, 0.2, 0.2, 0.03), 0, 0.5, 0.5), move(cyl(0.06, -0.3, 0.02, "x", 0.01), -0.24, 0.34, -0.7)), frame),
    paint(add(move(box(0.03, 0.26, 0.04, 0.01), 0.36, 0.62, 1.42), move(cyl(0.05, 0.24, 0.42, "x"), 0, 0.4, 1.42)), steel),
    move(add(paint(ring(0.3, 0.032, "z"), steel), paint(ring(0.14, 0.024, "z"), steel), paint(add(cyl(0.02, -0.3, 0.3, "x"), cyl(0.02, -0.3, 0.3, "y")), steel), paint(ball(0.05), eye)), 0.36, 1.14, 1.42),
    paint(move(cyl(0.115, 1.7, 3.0, "z", 0.03), 0, -0.55, 0), rubber),
    paint(add(...[1.8, 2.9].map((z) => move(add(box(0.07, 0.24, 0.06, 0.02), move(cyl(0.14, -0.06, 0.06, "z", 0.02), 0, -0.23, 0)), 0, -0.32, z))), steel),
    paint(lathe(poly([[0, 1.6], [0.36, 1.6, 0.03], [0.36, 1.86, 0.03], [0.28, 1.94], [0, 1.94]]), "z"), steel),
  )), { h: 0.018, name: "furniture" });

  b.armor("short", held(add(
    paint(lathe(poly([[0, 1.9], [0.19, 1.9], [0.19, 3.2, 0.03], [0.13, 3.28], [0.12, 3.86], [0.15, 3.9], [0.27, 4.5, 0.03], [0.24, 4.58, 0.02], [0.2, 4.52], [0.1, 4.0], [0, 4.0]]), "z"), gun),
    paint(spring(0.24, 0.05, 1.98, 3.06, 8), steel),
    paint(lathe(poly([[0.14, 3.04], [0.31, 3.04, 0.03], [0.31, 3.18, 0.03], [0.14, 3.18]]), "z"), accent),
  )), { mat: gun, h: 0.018, slack: 1.6, name: "short barrel" });

  let l: Solid = lathe(poly([[0, 1.9], [0.34, 1.9, 0.03], [0.34, 3.3, 0.04], [0.27, 3.4], [0.2, 6.9, 0.2], [0.24, 7.0], [0.38, 7.1, 0.03], [0.38, 7.86, 0.05], [0.16, 7.94, 0.03], [0.14, 7.2], [0, 7.2]]), "z");
  l = sink(l, only(around(row3(cyl(0.085, 0, 1, "x"), 2.16, 0.26, 5), "z", 6), prism(rect(9, 9), "z", 1.9, 3.3)), 0.1, { mat: dark, c: 0.015 });
  l = cut(l, sym(add(...[7.32, 7.6].map((z) => move(box(0.6, 0.15, 0.08, 0.03), 0.6, 0, z)))), { mat: dark, c: 0.02 });
  l = tint(l, prism(rect(9, 9), "z", 3.42, 3.72), accent);
  b.armor("long", held(l), { mat: gun, h: 0.02, name: "long barrel" });
  b.frame("long", held(add(
    paint(add(...[4.3, 5.7].map((z) => lathe(poly([[0.1, z - 0.09], [0.31, z - 0.09, 0.02], [0.31, z + 0.09, 0.02], [0.1, z + 0.09]]), "z"))), steel),
    paint(add(...[1, -1].map((k) => tube([[k * 0.2, -0.34, 1.8], [k * 0.12, -0.3, 4.3], [k * 0.05, -0.24, 5.7]], 0.05))), steel),
    paint(add(...[2.4, 4.3].map((z) => move(box(0.2, 0.05, 0.05, 0.02), 0, -0.32, z))), steel),
    paint(tube(curve([[0, 0.3, 2.2], [0, 0.56, 2.3], [0, 0.6, 2.7], [0, 0.56, 3.1], [0, 0.3, 3.2]], 5), 0.055), accent),
  )), { h: 0.02, name: "stays" });
  b.muzzles.gun = { bone: "gun", at: [0, -4.6, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.5, -0.1] };
  b.muzzles.gunLong = { bone: "gun", at: [0, -8.0, 0.55] };
}
const row3 = (s: Solid, z: number, pitch: number, n: number): Solid => add(...Array.from({ length: n }, (_, i) => move(s, 0, 0, z + i * pitch)));

export function barge(b: Blueprint): void {
  let h: Solid = views({
    side: poly([[-2.75, 0.44], [2.8, 0.44], [2.8, 0.06, 0.1], [2.1, -0.52, 0.2], [-2.05, -0.52, 0.2], [-2.75, 0.02, 0.1]]),
    top: rect(1.5, 2.8, 0.3),
    front: mirrored([[0, -0.52], [1.3, -0.52, 0.12], [1.5, -0.26, 0.1], [1.5, 0.44], [0, 0.44]]),
  }, 0.06);
  h = plate(h, above(0.1), 0.07, { c: 0.04, mat: main });
  h = tint(h, meet(below(-0.02), above(-0.14)), accent);
  h = plate(h, meet(above(0.24), below(0.36)), 0.06, { c: 0.045, mat: rubber });
  h = sink(h, only(prism(rect(1.34, 2.6, 0.2), "y"), above(0.3)), 0.12, { c: 0.03, mat: gun });
  h = groove(h, [half(0, 0, 1, 1.35), half(0, 0, 1, -1.35), half(1, 0, 0, 0)], { on: only(prism(rect(1.3, 2.56), "y"), above(0.2)), w: 0.06, deep: 0.04 });
  b.armor("drone", h, { mat: dark, name: "hull" });
  const tyre = (z: number): Solid => add(paint(move(spin(cut(ring(0.27, 0.13, "x"), cyl(0.2, -1, 1, "x")), 0, 0, 0), 1.63, -0.04, z), rubber), paint(tube([[1.52, 0.42, z], [1.6, 0.14, z]], 0.035), steel));
  b.frame("drone", sym(add(...[-1.75, -0.35, 1.05].map(tyre))), { name: "tyres" });
  const bitt = move(add(paint(add(move(cyl(0.085, -0.1, 0.24, "y", 0.02), 0, 0, 0.14), move(cyl(0.085, -0.1, 0.24, "y", 0.02), 0, 0, -0.14)), steel), paint(move(box(0.13, 0.03, 0.27, 0.015), 0, 0, 0), gun)), 1.08, 0.36, 0);
  b.frame("drone", add(
    sym(add(move(bitt, 0, 0, 2.05), move(bitt, 0, 0, -2.05))),
    paint(lathe(poly([[0, 0.3], [0.82, 0.3], [0.82, 0.42, 0.03], [0.66, 0.48, 0.02], [0, 0.48]]), "y"), second),
    move(add(
      paint(cyl(0.05, 0, 0.9, "y", 0.01), steel),
      paint(add(cyl(0.13, 0.84, 0.92, "y", 0.02), cyl(0.13, 1.1, 1.18, "y", 0.03)), gun),
      paint(cyl(0.095, 0.9, 1.12, "y"), amber),
      paint(add(tube([[0, 0.7, 0], [0.32, 0, 0.1]], 0.025), tube([[0, 0.7, 0], [-0.32, 0, 0.1]], 0.025)), steel),
    ), 0, 0.32, -2.1),
    cord([[-1.2, 0.3, 2.88], [-0.8, -0.2, 3.04], [0, -0.46, 3.1], [0.8, -0.2, 3.04], [1.2, 0.3, 2.88]], 0.08),
    paint(sym(move(ring(0.09, 0.035, "z"), 1.2, 0.3, 2.86)), steel),
    move(kort(0.46, 0.46, { mat: gun, lip: steel, blade: trim, dome: 0.2, n: 4 }), 0, -0.56, 0),
  ), { name: "deck gear" });
  let t: Solid = views({
    front: mirrored([[0, 0.46], [0.6, 0.46, 0.06], [0.66, 0.74, 0.1], [0.5, 1.28, 0.1], [0, 1.32]]),
    side: poly([[-0.86, 0.46, 0.08], [0.66, 0.46, 0.08], [0.82, 0.82, 0.12], [0.44, 1.32, 0.14], [-0.6, 1.32, 0.14], [-0.92, 0.98, 0.14]]),
  }, 0.06);
  t = groove(t, half(0, 0, 1, -0.32));
  t = plate(t, only(fromSide([[-0.2, 0.62, 0.06], [0.5, 0.62, 0.06], [0.6, 0.84, 0.08], [0.36, 1.12, 0.08], [-0.2, 1.12, 0.06]]), sym(half(-1, 0, 0, -0.3))), 0.05, { c: 0.03 });
  t = tint(t, below(0.56), second);
  t = cut(t, move(box(0.17, 0.26, 1), 0, 0.96, 1.1), { c: 0.03, mat: dark });
  b.armor("drone", t, { mat: accent, name: "gunhouse" });
  b.frame("drone", move(add(
    paint(lathe(poly([[0, 0.1], [0.16, 0.1], [0.15, 1.9, 0.03], [0.22, 1.98, 0.02], [0.22, 2.36, 0.04], [0.09, 2.4], [0.08, 2.0], [0, 2.0]]), "z"), gun),
    paint(move(cyl(0.07, 0.2, 1.3, "z", 0.02), 0, -0.18, 0), steel),
    paint(move(box(0.07, 0.13, 0.05, 0.02), 0, -0.1, 1.24), steel),
    paint(add(...[0.7, 1.05].map((z) => lathe(poly([[0.1, z - 0.05], [0.2, z - 0.05, 0.02], [0.2, z + 0.05, 0.02], [0.1, z + 0.05]]), "z"))), steel),
  ), 0, 0.96, 0.2), { name: "gun" });
  b.frame("drone", add(
    move(add(paint(cyl(0.22, 0, 0.08, "y", 0.02), second), paint(cyl(0.15, 0.06, 0.13, "y", 0.03), second), paint(tube(curve([[-0.1, 0.1, 0], [-0.08, 0.2, 0], [0.08, 0.2, 0], [0.1, 0.1, 0]], 4), 0.022), steel)), 0.2, 1.3, -0.14),
    move(add(paint(box(0.1, 0.12, 0.09, 0.03), gun), paint(move(box(0.07, 0.05, 0.02, 0.01), 0, 0.03, 0.09), eye)), -0.24, 1.4, 0.16),
    paint(sym(tube(curve([[0.56, 1.02, -0.78], [0.72, 1.06, -0.78], [0.72, 1.06, -0.46], [0.56, 1.02, -0.46]], 4), 0.03)), steel),
    move(lay(0.27, 0.075, [0.05, 0.18], { turns: 6 }), 0.72, 0.36, -1.6),
    move(add(paint(box(0.42, 0.09, 0.3, 0.03), main), paint(move(box(0.34, 0.03, 0.22, 0.015), 0, 0.09, 0), second)), -0.66, 0.42, -1.5),
  ), { h: 0.02, name: "fittings" });
}

export function flukeShot(b: Blueprint): void {
  const arc = strip(Array.from({ length: 13 }, (_, i): V2 => {
    const a = mix(-0.2, Math.PI + 0.2, i / 12);
    return [Math.cos(a) * 0.62, 0.34 + Math.sin(a) * 0.62];
  }), (t) => 0.12 * Math.sin(Math.PI * mix(0.14, 0.86, t)) ** 0.7);
  const palm = move(turn(paint(extrude(poly([[0, 0.34], [0.2, 0.06, 0.03], [0.16, -0.18, 0.03], [-0.16, -0.18, 0.03], [-0.2, 0.06, 0.03]]), "x", -0.05, 0.05, 0.015), accent), 0, 0, 0.18), 0.6, 0.28, 0);
  b.frame("fluke", turnZ(add(
    paint(extrude(poly(arc), "z", -0.1, 0.1, 0.025), lead), sym(palm), paint(loft("y", [oct(-1.0, 0.07, 0.07, 0.08, 0.08, 0.02), oct(0.9, 0.12, 0.12, 0.13, 0.13, 0.04)], { c: 0.015, linear: true }), main),
    turned([[0, 0.82], [0.22, 0.82, 0.02], [0.2, 0.98, 0.03], [0.06, 1.16, 0.02], [0, 1.16]], steel), paint(add(move(cyl(0.06, -0.6, 0.6, "z", 0.01), 0, -0.72, 0), ...[-0.6, 0.6].map((z) => move(ball(0.105), 0, -0.72, z))), second),
    turned([[0.05, -0.84], [0.14, -0.84, 0.02], [0.14, -0.6, 0.02], [0.05, -0.6]], trim), paint(move(ring(0.14, 0.042, "x"), 0, -1.1, 0), trim),
  )), { h: 0.03, name: "fluke shot" });
}

export function buoyMine(b: Blueprint): void {
  const horn = add(turned([[0, 1.5], [0.27, 1.5], [0.27, 1.66, 0.02], [0.2, 1.7, 0.01], [0, 1.7]], gun), turned([[0, 1.68], [0.15, 1.68], [0.12, 2.02, 0.05], [0, 2.1, 0.05]], trim));
  const horns = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3, e = i % 2 ? 0.52 : -0.46;
    return aim(horn, [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], [0, 0, 0]);
  });
  b.frame("mine", add(
    turned([[0, -1.6, 0, 0.427], [1.594, -0.13], [0, -0.13]], main), turned([[1.594, 0.13, 0, 0.427], [0, 1.6], [0, 0.13]], accent), turned([[1.2, -0.15], [1.61, -0.15], [1.61, 0.15], [1.2, 0.15]], second),
    turned([[1.4, -0.07], [1.76, -0.07, 0.02], [1.76, 0.07, 0.02], [1.4, 0.07]], steel), around(move(hexNut(0.075), 0, 0.075, 1.69), "y", 12), ...horns,
    turned([[0, 1.5], [0.46, 1.5, 0.02], [0.42, 1.68, 0.03], [0.28, 1.74], [0, 1.74]], gun), turned([[0, 1.7], [0.13, 1.7], [0.13, 2.36], [0.27, 2.4, 0.02], [0.27, 2.48], [0, 2.48]], frame), turned([[0, 2.44], [0.21, 2.44], [0.24, 2.62, 0.08], [0.16, 2.84], [0, 2.84]], amber),
    paint(around(tube([[0, 1.62, 0.4], [0, 2.3, 0.36], [0, 2.86, 0.27]], 0.034), "y", 4, Math.PI / 4), steel), turned([[0, 2.8], [0.36, 2.8, 0.02], [0.34, 2.88, 0.02], [0.07, 3.06, 0.02], [0, 3.06]], trim),
    ...[1, -1].map((k) => paint(move(ring(0.17, 0.05, "x"), k * 0.7, 1.5, 0), steel)), turned([[0, -1.78], [0.2, -1.78, 0.02], [0.3, -1.56], [0, -1.5]], gun),
    paint(add(move(turn(link(0.1, 0.12, 0.05), 0, 0, Math.PI / 2), 0, -1.96, 0), move(turn(link(0.1, 0.12, 0.05), 0, Math.PI / 2, Math.PI / 2), 0, -2.3, 0)), steel),
  ), { h: 0.03, name: "buoy mine" });
}

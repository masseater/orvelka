import { Blueprint } from "../blueprint.ts";
import { tracer } from "../joinery.ts";
import { type Dots, HARD, KIND, M, above, aim, anchor, bell, bellows, below, between, blades, chain, cowl, fromFront, fromSide, hand, hatch, hose, hub, louver, piston, porthole, volute } from "../kit.ts";
import { type Knot, type Shape, type Slice, type Solid, type V2, type V3, add, add2, around, ball, box, circle, cut, cut2, cyl, deg, extrude, flip, groove, grow, half, lathe, limb, link, loft, meet, mirrored, move, none, only, paint, plate, poly, pose, prism, rect, ring, row, scale, sink, spin, stud, sym, tint, tube, turn, views, wire2 } from "../sdf.ts";
import { mix, oct, strip, turnZ, turned } from "../turnery.ts";

const { main, second, accent, frame, steel, rubber, eye, trim, dark, glass, iron, copper, red, extra, more, rope } = M;

export const CUTWATER = {
  ...HARD,
  [main]: { color: 0x5d2b4d, rough: 0.36, metal: 0 },
  [second]: { color: 0x3d363b, rough: 0.52, metal: 0.1 },
  [accent]: { color: 0xe6d6b0, rough: 0.46, metal: 0 },
  [frame]: { color: 0x4a4346, rough: 0.5, metal: 0.4 },
  [eye]: { color: 0xff7a30, rough: 0.2, metal: 0, glow: 1 },
  [extra]: { color: 0xc48d3c, rough: 0.5, metal: 0 },
  [more]: { color: 0xa67c3e, rough: 0.44, metal: 1, kind: KIND.cast },
  [copper]: { color: 0xd8956f, rough: 0.36, metal: 0.94, kind: KIND.sheath },
  [steel]: { color: 0xb6b9bb, rough: 0.32, metal: 1 },
  [rope]: { color: 0x54402d, rough: 0.9, metal: 0 },
};

export default function cutwater(): Blueprint {
  const b = new Blueprint("cutwater", 16.4, CUTWATER);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 9, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 1, 0.05]);
  b.joint("neck", "chest", [0, 3.7, 1.0]);
  b.joint("head", "neck", [0, 0.62, 0.55]);
  b.pair("pauldron", "chest", [2.25, 2.3, -0.1]);
  b.pair("shoulder", "chest", [3.25, 1.95, -0.1]);
  b.pair("elbow", "shoulder", [0.15, -2.45, 0]);
  b.pair("wrist", "elbow", [0, -2.6, 0.02]);
  b.pair("fingers", "wrist", [-0.074, -1.116, 0]);
  b.pair("tips", "fingers", [0, -0.868, 0]);
  b.pair("hip", "pelvis", [1.5, -0.4, 0]);
  b.pair("knee", "hip", [0.1, -3.45, 0.08]);
  b.pair("ankle", "knee", [0.08, -3.75, -0.12]);
  b.pair("toe", "ankle", [0, -0.82, 0.98]);
  b.pair("skirtF", "pelvis", [0.8, 0.4, 1.05]);
  b.pair("skirtS", "pelvis", [1.75, 0.35, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -1.05]);
  b.joint("bow", "pauldronL", [1.35, 0.2, 0]);
  b.joint("blade", "wristR", [0.62, -0.769, 0]);
  waist(b);
  chest(b);
  upperworks(b);
  boilers(b);
  head(b);
  hips(b);
  skirts(b);
  stern(b);
  paddlebox(b);
  barbette(b);
  prow(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  sword(b);
  return b;
}

const waterline = (s: Solid, y: number, o: { band?: number; high?: number } = {}): Solid => {
  const w = o.band ?? 0.14;
  return plate(tint(s, below(y), copper), between(y - 0.02, y + w), o.high ?? 0.045, { c: 0.02, mat: accent });
};

const scrolls = (k: number, dir: 1 | -1 = 1): Shape => {
  const curl = (x: number, y: number, r: number, turns: number, start: number, way: number): Shape => wire2(volute(r, r * 0.2, turns, start).map(([u, v]): V2 => [(x + u * way) * dir * k, (y + v) * k]), 0.052 * k);
  return add2(
    curl(0.34, 0.0, 0.34, 1.35, Math.PI, 1),
    curl(1.06, -0.2, 0.26, 1.3, Math.PI, -1),
    curl(1.66, 0.02, 0.18, 1.25, Math.PI, 1),
    wire2(([[0, 0], [0.02, 0.24], [0.3, 0.42], [0.72, 0.3], [1.02, 0.12], [1.32, -0.02], [1.48, 0.02]] as V2[]).map(([u, v]): V2 => [u * dir * k, v * k]), 0.058 * k),
    wire2(([[1.8, 0.06], [2.0, -0.04], [2.3, -0.06]] as V2[]).map(([u, v]): V2 => [u * dir * k, v * k]), 0.045 * k),
  );
};

const portHole = (n: V3, at: V3, w: number, deep: number): Solid => aim(box(w, deep, w, 0.03), n, at);
const portGear = (n: V3, at: V3, w: number, lean: number): Solid => aim(add(
  paint(cut(add(cyl(w * 0.62, -0.5, 0.0, "y", 0.03), cyl(w * 0.5, -0.1, 0.24, "y", 0.03), cyl(w * 0.6, 0.12, 0.27, "y", 0.03)), cyl(w * 0.32, 0.02, 1, "y")), steel),
  paint(move(spin(add(move(box(w * 1.12, w * 1.05, 0.045, 0.02), 0, w * 1.05, 0), sym(move(box(0.045, w * 0.9, 0.03, 0.01), w * 0.6, w * 0.95, -0.06))), lean), 0, 0.04, -w * 1.16), main),
  paint(move(cyl(0.05, -w * 1.1, w * 1.1, "x", 0.01), 0, 0.04, -w * 1.16), iron),
), n, at);

function waist(b: Blueprint): void {
  b.frame("waist", move(bellows(0.94, -0.05, 1.1, 5, { squash: 0.84 }), 0, 0, 0));
  b.frame("waist", sym(add(piston([0.82, -0.1, 0.42], [1.06, 1.12, 0.52], 0.14), piston([0.74, -0.1, -0.6], [0.92, 1.12, -0.7], 0.14))));
  const hoop = (y: number, w: number, z: number): Solid => views({
    front: mirrored([[0, y - 0.22], [w * 0.7, y - 0.22], [w, y - 0.04, 0.06], [w * 0.98, y + 0.2, 0.05], [0, y + 0.24]]),
    top: mirrored([[0, z], [0.44, z - 0.08, 0.2, 0.02], [w, 0.34], [w - 0.18, 0.18], [0.4, z - 0.42], [0, z - 0.34]]),
  }, 0.05);
  const all = add(hoop(0.16, 1.1, 1.16), hoop(0.5, 1.0, 1.16), hoop(0.8, 0.9, 1.12));
  b.armor("waist", stud(all, [above(0.16), above(0.5), above(0.8)], "x", 0.3, { r: 0.05, on: half(0, 0, -1, -0.4) }), { mat: second, name: "hoops" });
}

function chest(b: Blueprint): void {
  const hull = views({
    front: mirrored([[0, -0.28], [0.84, -0.28, -0.1], [1.34, 0.46, 0.3, 0.04], [2.08, 1.22, 0.2, 0.02], [2.2, 2.14, 0.3], [1.66, 2.84, 0.25, 0.02], [0.8, 3.12, 0.2], [0, 3.14]]),
    side: poly([[-1.2, -0.28, 0.1], [0.86, -0.28, 0.1], [1.74, 0.6, 0.35, 0.06], [2.42, 1.3, 0.14], [2.42, 1.94, 0.14], [1.7, 2.58, 0.3, 0.03], [0.7, 3.06, 0.2], [-1.1, 3.14, 0.25], [-1.56, 2.3, 0.2], [-1.5, 0.5, 0.25]]),
    top: mirrored([[0, 2.5], [0.86, 2.36, 0.25, 0.03], [1.8, 1.54, 0.35, 0.06], [2.2, 0.5, 0.3, 0.02], [2.16, -0.96, -0.3], [1.3, -1.5, 0.12], [0, -1.56]]),
  }, 0.08);
  let c = plate(hull, meet(between(1.2, 2.06), half(0, 0, -1, 0.9)), 0.13, { c: 0.06 });
  c = waterline(c, 0.52);
  c = groove(c, [
    fromFront([[-0.92, -9], [-0.92, 9], [0.92, 9], [0.92, -9]], 0, 4),
    fromSide([[-0.2, 2.06], [-0.2, 9], [9, 9], [9, 2.06]], -4, 4),
    fromFront([[-9, 2.5], [-1.2, 2.5], [-1.2, 9], [1.2, 9], [1.2, 2.5], [9, 2.5], [9, -9], [-9, -9]], -4, 0.4),
  ], { on: above(0.7) });
  c = stud(c, [above(1.3), above(1.96)], "x", 0.27, { r: 0.062, on: meet(half(1, 0, 0, 1.72), half(-1, 0, 0, 1.72)) });
  c = stud(c, [above(1.3), above(1.96)], "z", 0.27, { r: 0.062, on: none(meet(half(1, 0, 0, 1.76), half(-1, 0, 0, 1.76))) });
  c = stud(c, fromFront([[-0.92, -9], [-0.92, 9], [0.92, 9], [0.92, -9]], 0, 4), "y", 0.24, { r: 0.05, off: 0.1, on: above(2.1) });
  c = plate(c, meet(extrude(rect(0.1, 9), "z", 0.3, 9), below(1.24)), 0.1, { c: 0.045, mat: trim });
  const ports: [V3, V3][] = [[[0.12, 0, 1], [0.58, 1.6, 2.5]], [[0.66, 0, 0.76], [1.46, 1.6, 2.02]]];
  c = cut(c, sym(add(...ports.map(([n, at]) => portHole(n, at, 0.27, 0.4)))), { mat: dark, c: 0.03 });
  c = cut(c, sym(move(cyl(0.84, 1.6, 4, "x"), 0, 1.95, -0.1)), { c: 0.06, mat: dark, hollow: true });
  c = cut(c, move(cyl(0.72, 2.3, 4, "y"), 0, 0, 0.95), { c: 0.05, mat: dark, hollow: true });
  c = cut(c, prism(rect(1.06, 1.08, 0.34), "y", -1, 0.56), { mat: dark, c: 0.04 });
  b.armor("chest", c, {
    mat: main, name: "casemate", marks: [
      { key: "draft/w/4", at: [0.3, 0.1, 1.5], n: [0.1, -0.5, 0.9], w: 0.18 },
      { key: "tri/y", at: [2.1, 0.96, 0.3], n: [1, -0.4, 0.1], w: 0.22 },
    ],
  });
  b.frame("chest", sym(add(...ports.map(([n, at]) => portGear(n, at, 0.27, 24)))), { h: 0.02, name: "ports" });
  b.frame("chest", add(
    aim(paint(lathe(poly([[0.62, -0.2], [0.8, -0.2], [0.8, 0.02], [0.9, 0.06, 0.02], [0.9, 0.17, 0.03], [0.62, 0.17, 0.03]]), "y"), trim), [0, 0.94, 0.34], [0, 2.94, 0.95]),
    sym(paint(add(
      move(add(cyl(0.74, 1.4, 1.8, "x", 0.05), cyl(0.46, 1.4, 2.9, "x", 0.05), cyl(0.6, 2.06, 2.26, "x", 0.05), cyl(0.6, 2.42, 2.58, "x", 0.05)), 0, 1.95, -0.1),
    ), frame)),
    sym(hose([[0.66, 2.7, 1.3], [0.9, 3.1, 1.32], [0.62, 3.36, 1.1], [0.36, 3.3, 0.9]], 0.085)),
  ), { name: "collar" });
}

function upperworks(b: Blueprint): void {
  const wall = (r: number): Shape => circle(r, 0, 0.3);
  const top = fromSide([[-1.6, 3.72], [-0.7, 3.8, 0.4], [0.36, 3.2, 0.1], [0.36, 2.4], [-1.6, 2.4]]);
  let s: Solid = only(prism(cut2(wall(1.46), wall(1.34)), "y", 2.5, 4), top, half(0, 0, 1, 0.36));
  s = stud(s, half(0, 0, 1, 0.26), "y", 0.2, { r: 0.04 });
  b.armor("chest", s, { mat: accent, h: 0.022, name: "screen", marks: [{ key: "text/k/CUTWATER", at: [0, 3.42, -1.2], n: [0, 0, -1], w: 1.0 }] });
  const lip = only(prism(cut2(wall(1.5), wall(1.3)), "y", 2.5, 4), fromSide([[-1.6, 3.7], [-0.7, 3.78, 0.4], [0.36, 3.18, 0.1], [0.42, 3.24], [-0.66, 3.88, 0.4], [-1.6, 3.8]]), half(0, 0, 1, 0.4));
  b.frame("chest", add(
    paint(lip, trim),
    paint(add(...[-1, -0.5, 0, 0.5, 1].map((k) => move(cyl(0.045, 2.8, 3.76, "y"), Math.sin(k * 1.3) * 1.5, k ** 2 * -0.24, 0.3 - Math.cos(k * 1.3) * 1.5))), trim),
  ), { h: 0.02, name: "rail" });
  b.frame("chest", sym(move(cowl(0.36, 0.92, { mat: extra }), 0.52, 3.05, -1.42)), { h: 0.022, name: "cowls" });
}

const funnel = (): Solid => {
  const l = 2.42;
  const shaft = lathe(poly([[0, -0.3], [0.6, -0.3], [0.6, 0.06], [0.5, 0.3, 0.05], [0.46, 0.44], [0.46, l - 0.1], [0.53, l - 0.06, 0.02], [0.53, l + 0.02, 0.02], [0.36, l + 0.02], [0.36, l - 0.9], [0, l - 0.9]]), "y");
  let s = tint(paint(shaft, extra), above(l - 0.62), iron);
  s = tint(s, lathe(poly([[0, l - 0.9], [0.4, l - 0.9], [0.4, 9], [0, 9]]), "y"), dark);
  s = tint(s, between(1.26, 1.42), accent);
  s = plate(s, between(0.95, 1.05), 0.04, { c: 0.018, mat: trim });
  s = plate(s, between(1.73, 1.83), 0.04, { c: 0.018, mat: trim });
  return add(
    s,
    paint(lathe(poly([[0, -0.4], [0.72, -0.4], [0.72, 0.02, 0.04], [0.64, 0.12, 0.03], [0, 0.12]]), "y"), second),
    paint(add(...Array.from({ length: 10 }, (_, i) => spin(move(cyl(0.05, 0.0, 0.15, "y", 0.015), 0.64, 0, 0), 0, i * 36))), iron),
    paint(add(...[0, 1, 2].map((i) => spin(tube([[0.5, l - 0.36, 0], [0.76, 0.5, 0], [0.86, -0.1, 0]], 0.034), 0, i * 120 + 40))), steel),
    paint(add(tube([[0, 0.2, -0.56], [0, l - 0.3, -0.56], [0, l + 0.12, -0.54]], 0.085), move(cyl(0.11, l + 0.02, l + 0.2, "y", 0.02), 0, 0, -0.54), move(box(0.05, 0.05, 0.12, 0.01), 0, 0.9, -0.48), move(box(0.05, 0.05, 0.12, 0.01), 0, 1.8, -0.48)), trim),
  );
};

function boilers(b: Blueprint): void {
  const drum = move(cyl(0.76, 0.24, 2.7, "y", 0.24), 1.22, 0, -2.36);
  let s: Solid = drum;
  for (const y of [0.62, 1.44, 2.26]) s = plate(s, between(y - 0.1, y + 0.1), 0.05, { c: 0.02, mat: second });
  s = groove(s, meet(half(0, 0, 1, -2.4), half(-1, 0, 0, -1.72)), { w: 0.05, deep: 0.04 });
  s = stud(s, [above(0.62), above(1.44), above(2.26)], "y", 20, { r: 0.056, ring: [1.22, -2.36] });
  b.armor("chest", sym(s), { mat: main, name: "boilers", marks: [
    { key: "text/w/CUTWATER", at: [1.22, 1.85, -3.12], n: [0, 0, -1], w: 0.86 },
    { key: "num/w/02", at: [1.22, 1.04, -3.12], n: [0, 0, -1], w: 0.42 },
  ] });
  b.frame("chest", sym(aim(funnel(), [0.05, 1, -0.26], [1.22, 2.66, -2.34])), { h: 0.022, name: "funnels" });
  b.frame("chest", sym(aim(add(bell(0.58, 1.05, { lip: more, hoops: 2 }), paint(add(cyl(0.44, 0, 0.5, "y", 0.05), cyl(0.58, 0.14, 0.34, "y", 0.04)), frame)), [0, 0.96, 0.28], [1.3, -0.1, -2.2])), { name: "engines" });
  b.nozzle("chest", [1.3, -1.1, -2.5], [0, -0.96, -0.28], 0.55, "back");
  b.nozzle("chest", [-1.3, -1.1, -2.5], [0, -0.96, -0.28], 0.55, "back");
  let house = views({
    side: poly([[-1.3, 0.1], [-1.3, 3.02], [-1.9, 3.02, 0.12], [-2.16, 2.8, 0.05], [-2.16, 1.94], [-2.96, 1.94, 0.05], [-2.96, 1.72, 0.05], [-2.36, 1.62], [-2.3, 0.4, 0.15], [-1.9, 0.1, 0.1]]),
    front: mirrored([[0, 0.1], [0.42, 0.1, 0.06], [0.5, 0.5], [0.5, 2.9, 0.1], [0, 3.02]]),
  }, 0.05);
  house = louver(house, fromFront([[-0.32, 0.46, 0.05], [0.32, 0.46, 0.05], [0.32, 1.4, 0.05], [-0.32, 1.4, 0.05]], -3, -1.6), blades([0, 0.93, -2.24], [0.5, 0.028, 0.3], 0.15, 6, -30), { deep: 0.2, slat: steel });
  b.armor("chest", house, { mat: second, name: "casing" });
  const wind = move(add(
    paint(lathe(poly([[0, 0], [0.4, 0, 0.03], [0.4, 0.1, 0.03], [0.24, 0.2, 0, -0.04], [0.24, 0.56, 0, -0.03], [0.4, 0.72, 0.03], [0.42, 0.88, 0.05], [0.2, 0.98, 0.04], [0, 0.98]]), "y"), trim),
    paint(around(move(box(0.05, 0.22, 0.06, 0.015), 0, 0.38, 0.26), "y", 6), iron),
    paint(add(...[0, 1, 2, 3].map((i) => spin(move(box(0.05, 0.05, 0.03), 0, 0.79, 0.41), 0, i * 90))), dark),
  ), 0, 1.92, -2.56);
  b.frame("chest", add(
    wind,
    chain([[0.36, 2.2, -2.4], [0.1, 2.22, -2.92], [-0.3, 2.24, -2.78], [-0.38, 2.26, -2.46]], 1),
    chain([[0.36, 2.2, -2.4], [0.38, 1.98, -2.7], [0.3, 1.5, -3.02], [0.12, 1.0, -2.76], [0.06, 0.4, -2.44]], 1),
    paint(sym(add(
      tube([[0.46, 0.44, -2.2], [0.3, 0.2, -2.6], [0.3, -0.16, -2.5], [0.56, -0.2, -2.2]], 0.09),
      tube([[0.5, 2.5, -2.0], [0.3, 2.62, -2.3], [0.72, 2.56, -2.64]], 0.07),
    )), trim),
    paint(move(cyl(0.15, -0.1, 0.12, "y", 0.03), 0.06, 0.4, -2.44), iron),
  ), { h: 0.02, name: "capstan" });
}

const SKULL = 0.92;
const small = (s: Solid): Solid => scale(s, SKULL);

function head(b: Blueprint): void {
  b.frame("neck", spin(add(
    paint(lathe(poly([[0, -1.15], [0.52, -1.15], [0.52, -0.5], [0.46, -0.45], [0.46, -0.3], [0.52, -0.24], [0.52, -0.1], [0.46, -0.04], [0.46, 0.1], [0.52, 0.16], [0.52, 0.6], [0, 0.6]]), "y"), rubber),
    sym(piston([0.44, -0.9, 0.4], [0.38, 0.5, 0.46], 0.09)),
  ), 20), { h: 0.022 });
  const plan = (at: number, k: number, z = 0): Slice => ({ at, p: ([[0, 1.0], [0.4, 0.93], [0.78, 0.56], [0.92, 0], [0.8, -0.62], [0.42, -1.02], [0, -1.12]] as V2[]).map(([u, v]): Knot => [u * k, v * k + z]) });
  const tower = meet(
    loft("y", [plan(-0.2, 0.98), plan(0.62, 1), plan(0.92, 0.985), plan(1.6, 0.88, -0.02)], { mirror: "u", steps: 5 }),
    fromSide([[-9, 0.02], [9, 0.02], [9, 1.0], [0.94, 1.02, 0.08], [0.72, 1.26, 0.16, 0.02], [-0.4, 1.4, 0.3, 0.02], [-1.2, 1.04, 0.1], [-9, 0.9]]),
    0.045,
  );
  let k = plate(tower, only(above(0.78), fromSide([[-0.2, 0.7], [0.1, 0.9], [9, 0.72], [9, 9], [-9, 9], [-9, 0.96], [-0.3, 0.96]])), 0.09, { c: 0.045 });
  k = groove(k, [half(0, 0, 1, -0.44)], { w: 0.045, deep: 0.035 });
  k = sink(k, meet(between(0.5, 0.72), half(0, 0, -1, 0.02)), 0.16, { mat: glass, c: 0.025 });
  k = stud(k, above(0.98), "y", 26, { r: 0.042, ring: [0, -0.1] });
  b.armor("head", small(k), { mat: main, h: 0.018, name: "tower" });
  const slit = only(grow(tower, -0.09), between(0.565, 0.66), half(0, 0, -1, -0.16));
  const posts = only(grow(tower, -0.01), between(0.48, 0.74), sym(turn(move(box(0.04, 2, 1), 0, 0, 0.9), 0, deg(62), 0)));
  b.frame("head", small(add(paint(slit, eye), paint(posts, main))), { h: 0.016, name: "slit" });
  const cheek = (at: number, z: number, a: V2, c: V2, d: V2): Slice => ({ at, p: [[0, z], [a[0], a[1]], [c[0], c[1]], [d[0], d[1], 1], [0, d[1], 1]] });
  const jaw = loft("y", [
    cheek(-0.74, 0.98, [0.12, 0.76], [0.28, 0.36], [0.34, -0.1]),
    cheek(-0.34, 1.36, [0.28, 0.98], [0.62, 0.36], [0.72, -0.4]),
    cheek(0.06, 1.52, [0.36, 1.1], [0.8, 0.42], [0.92, -0.56]),
    cheek(0.46, 1.42, [0.38, 1.08], [0.84, 0.44], [0.95, -0.56]),
  ], { mirror: "u", c: 0.05 });
  let j = waterline(jaw, -0.3, { band: 0.09, high: 0.03 });
  j = groove(j, half(0, 0, 1, 0.3), { w: 0.045, deep: 0.035 });
  j = sink(j, sym(add(...[0, 1, 2].map((i) => aim(cyl(0.07, -0.5, 0.5, "y"), [0.8, 0, 0.6], [0.6 - i * 0.11, 0.0, 0.76 + i * 0.2])))), 0.1, { mat: dark, c: 0.015 });
  j = stud(j, above(0.31), "z", 0.19, { r: 0.042 });
  j = plate(j, meet(extrude(rect(0.055, 9), "z", 0.4, 9), above(-0.7)), 0.05, { c: 0.02, mat: trim });
  b.armor("head", small(j), { mat: main, h: 0.018, name: "ram" });
  const spiral = volute(0.96, 0.3, 1.18, deg(62), 34);
  const horn = tube(spiral.map(([u, v], i): V3 => {
    const t = i / (spiral.length - 1);
    return [0.76 + 0.8 * t ** 0.8, v + 0.34, u - 0.42];
  }), 0.28, { taper: 0.07, pitch: 0.125, amp: 0.013 });
  b.armor("head", small(sym(horn)), { mat: trim, h: 0.02, name: "horns" });
  b.frame("head", small(sym(add(
    paint(aim(add(cyl(0.34, -0.2, 0.12, "y", 0.03), cyl(0.39, -0.06, 0.04, "y", 0.02)), [0.5, 0.5, -0.86], [0.78, 1.16, 0.03]), iron),
    paint(move(add(cyl(0.3, 0.7, 0.98, "x", 0.04), cyl(0.18, 0.7, 1.1, "x", 0.03)), 0, 0.34, -0.42), iron),
  ))), { h: 0.02, name: "sockets" });
}

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -1.0], [0.44, -1.0, 0.1], [0.84, -0.5], [1.1, 0.2, 0.1], [0.96, 0.9], [0, 0.9]]), side: poly([[-0.86, -0.6, 0.15], [0.3, -1.0, 0.1], [0.84, -0.4, 0.15], [0.84, 0.85], [-0.86, 0.85]]) }, 0.06),
    move(cyl(0.4, -1.6, 1.6, "x", 0.04), 0, -0.4, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(hub(0.7, 0.36, { mat: frame, cap: frame }), 0.98, -0.4, 0)), { name: "sockets" });
  const stem = views({
    front: mirrored([[0, -1.52], [0.16, -1.48, 0.05], [0.46, -0.5, 0.15, 0.03], [0.58, 0.3, 0.1], [0.74, 0.5], [0.74, 0.84], [0, 0.84]]),
    side: poly([[0.4, 0.5], [1.06, 0.54], [1.4, 0.72, 0.06], [1.76, 0.36, 0.15, 0.02], [1.62, -0.5, 0.2, 0.05], [1.0, -1.52, 0.06], [0.68, -1.46], [0.4, -0.5]]),
    top: mirrored([[0, 1.8], [0.1, 1.76, 0.05], [0.74, 1.12, 0, 0.05], [0.74, 0.3], [0, 0.3]]),
  }, 0.055);
  let s = waterline(stem, -0.24, { band: 0.12 });
  s = stud(s, above(0.44), "x", 0.22, { r: 0.05, on: half(0, 0, -1, -0.9) });
  s = groove(s, above(0.32), { w: 0.05, deep: 0.04 });
  b.armor("pelvis", s, { mat: main, name: "stem" });
  const belt = views({
    front: mirrored([[0, 0.4], [1.4, 0.4, 0.08], [1.48, 0.62], [1.32, 0.9, 0.06], [0, 0.9]]),
    top: mirrored([[0, 1.26], [0.84, 1.16, 0.18], [1.46, 0.46, 0.25], [1.46, -0.7, 0.3], [0.84, -1.18, 0.18], [0, -1.24]]),
  }, 0.06);
  let t = groove(belt, sym(fromFront([[0.8, -9], [0.8, 9], [9, 9], [9, -9]])));
  t = stud(t, above(0.63), "x", 0.26, { r: 0.055, on: meet(half(1, 0, 0, 1.1), half(-1, 0, 0, 1.1)) });
  t = stud(t, above(0.63), "z", 0.26, { r: 0.055, on: none(meet(half(1, 0, 0, 1.12), half(-1, 0, 0, 1.12))) });
  b.armor("pelvis", cut(t, prism(circle(0.98), "y", 0.5, 3), { mat: dark }), { mat: second, name: "belt" });
}

function skirts(b: Blueprint): void {
  const front = views({
    front: poly([[-0.52, 0.16, 0.05], [0.7, 0.22, 0.06], [0.92, -0.56, 0.12, 0.02], [0.76, -1.86, 0.14, 0.02], [0.2, -2.5, 0.07], [-0.36, -1.94, 0.12], [-0.54, -0.5, 0.1]]),
    top: poly([[-0.58, 0.04, 0.05], [-0.14, 0.26, 0.2, 0.02], [0.4, 0.22, 0.2, 0.03], [0.94, -0.14, 0.05], [0.88, -0.32, 0.04], [0.34, -0.02, 0.2, -0.02], [-0.14, 0.02, 0.2], [-0.56, -0.14, 0.04]]),
  }, 0.05);
  let f = plate(front, fromFront([[-0.4, -0.28, 0.06], [0.74, -0.24, 0.06], [0.72, -1.14, 0.06], [-0.36, -1.14, 0.06]], -0.05, 2), 0.1, { c: 0.05 });
  f = waterline(f, -1.62, { band: 0.13 });
  f = stud(f, [above(-0.36), above(-1.06)], "x", 0.25, { r: 0.05, on: meet(half(0, 0, -1, 0.02), half(-1, 0, 0, 0.42)) });
  f = tint(f, half(0, 0, 1, -0.02), frame, false);
  b.armor("skirtF", turn(f, 0.1, 0.1, 0), { mat: main, name: "front", marks: [{ key: "line/w", at: [0.2, -0.7, 0.36], n: [0, 0.08, 1], w: 0.4 }] });
  b.frame("skirtF", add(
    paint(add(move(cyl(0.15, -0.44, 0.6, "x", 0.03), 0, 0.12, -0.06), move(box(0.4, 0.05, 0.05, 0.02), 0.1, -1.4, -0.1)), frame),
    paint(turn(add(...[-0.18, 0.52].map((x) => move(add(box(0.07, 0.3, 0.05, 0.02), move(cyl(0.08, -0.09, 0.09, "x", 0.02), 0, 0.2, 0.03)), x, -0.02, 0.24))), 0.1, 0.1, 0), iron),
  ), { name: "hinge" });

  const slab = (y0: number, y1: number, x: number, w0: number, w1: number): Solid => views({
    side: poly([[-w0, y0, 0.08], [w0 * 0.9, y0, 0.08], [w1, y1 + 0.3, 0.1], [w1 * 0.82, y1, 0.08], [-w1 * 0.86, y1 - 0.12, 0.08], [-w1 * 1.04, y1 + 0.3, 0.1]]),
    front: poly([[x - 0.14, y0 + 0.1], [x + 0.06, y0 + 0.02, 0.05], [x + 0.2 + (y0 - y1) * 0.1, y1 + 0.16, 0.08], [x + 0.14 + (y0 - y1) * 0.1, y1 - 0.2], [x - 0.02 + (y0 - y1) * 0.08, y1 - 0.2]]),
    top: poly([[-1, 1.2], [x + 0.1, 1.2, 0.2], [x + 0.36, 0.5, 0.3], [x + 0.36, -0.5, 0.3], [x + 0.1, -1.3, 0.2], [-1, -1.3]]),
  }, 0.055);
  let up = slab(0.42, -0.9, 0.34, 0.92, 1.16);
  up = stud(up, [above(0.26), above(-0.84)], "z", 0.27, { r: 0.058, on: half(-1, 0, 0, -0.36) });
  up = groove(up, fromSide([[0.1, -9], [0.1, 9], [9, 9], [9, -9]]), { w: 0.05, deep: 0.04 });
  let low = slab(-0.7, -2.36, 0.4, 1.02, 0.84);
  low = waterline(low, -1.74, { band: 0.13 });
  low = groove(low, fromSide([[-0.3, -9], [-0.3, 9], [9, 9], [9, -9]]), { w: 0.05, deep: 0.04 });
  const both = tint(add(up, low), extrude(rect(9, 9), "x", -3, 0.28), frame, true);
  b.armor("skirtS", both, { mat: main, name: "belt", marks: [
    { key: "text/w/CTW 02", at: [0.66, -0.3, -0.42], n: [1, 0.1, 0], w: 0.6 },
    { key: "arrow/y", at: [0.72, -1.2, 0.4], n: [1, 0.1, 0], w: 0.24, turn: 90 },
  ] });
  b.frame("skirtS", paint(add(move(cyl(0.2, -0.56, 0.56, "z", 0.03), 0.04, 0.1, 0), move(box(0.1, 1.0, 0.5, 0.03), 0.18, -1.0, 0)), frame), { name: "rack" });
}

const blade = (r: number, w: number): Solid => {
  const petal = poly([[-0.09, 0.1], [0.09, 0.1], [w, r * 0.62, r * 0.2, 0.03], [w * 0.62, r, 0.1, 0.02], [-w * 0.5, r * 0.96, 0.12, 0.02], [-w * 0.8, r * 0.5, r * 0.2, 0.02]]);
  return spin(extrude(petal, "z", -0.045, 0.045, 0.03), 0, 36, 0);
};

function stern(b: Blueprint): void {
  const deckline = (at: number, back: number, w: number, z: number): Slice => ({ at, p: [[0, back], [w * 0.34, back * 0.99 + 0.0], [w * 0.8, back * 0.76 + 0.06], [w, z], [w * 0.98, 0.3, 1], [0, 0.3, 1]] });
  const tail = loft("y", [
    deckline(-1.6, -0.34, 0.14, -0.1),
    deckline(-0.95, -0.62, 0.72, -0.1),
    deckline(-0.4, -1.0, 1.3, -0.24),
    deckline(0.08, -1.22, 1.5, -0.32),
    deckline(0.42, -1.12, 1.42, -0.3),
  ], { mirror: "u", c: 0.07 });
  let t: Solid = meet(tail, fromSide([[-9, 9], [-0.3, 9], [-0.12, 0.3], [-0.2, -1.0], [-0.24, -9], [-9, -9]]));
  t = plate(t, between(0.0, 0.12), 0.05, { c: 0.025, mat: trim });
  t = waterline(t, -0.52, { band: 0.12 });
  t = stud(t, above(0.22), "x", 0.26, { r: 0.05, on: half(0, 0, 1, -0.2) });
  b.armor("skirtB", t, { mat: main, name: "counter", marks: [{ key: "text/y/ORVELKA", at: [0, -0.2, -1.12], n: [0, 0, -1], w: 0.8 }] });
  const screw = move(add(
    ...[0, 1, 2, 3].map((i) => spin(blade(0.78, 0.3), 0, 0, i * 90 + 45)),
    lathe(poly([[0, -0.2], [0.12, -0.17, 0.05], [0.18, 0.0], [0.19, 0.24, 0.02], [0, 0.24]]), "z"),
  ), 0, -1.24, -1.12);
  b.frame("skirtB", add(
    paint(screw, more),
    paint(add(tube([[0, -1.24, -1.0], [0, -1.24, -0.3]], 0.12), move(cyl(0.18, -0.9, -0.62, "z", 0.03), 0, -1.24, 0), sym(tube([[0, -1.24, -0.76], [0.5, -0.7, -0.6]], 0.06))), frame),
  ), { h: 0.02, name: "screw" });
}

const arch = (r: number, low: number): Dots => [[-r, low, 0.06], [r, low, 0.06], [r, -0.28, 0, r], [-r, -0.28]];

function paddlebox(b: Blueprint): void {
  let s: Solid = views({
    side: poly(arch(1.66, -0.86)),
    front: poly([[0.08, -0.9], [1.98, -0.9, 0.08], [2.22, -0.5, 0.15], [2.18, 0.86, 0.3], [1.86, 1.42, 0.25], [0.36, 1.42, 0.25], [0.08, 1.1, 0.1]]),
  }, 0.07);
  s = plate(s, only(extrude(cut2(poly(arch(1.62, -2)), poly(arch(1.46, -2))), "x", 1.7, 4), above(-0.34)), 0.07, { c: 0.035, mat: trim });
  s = plate(s, meet(between(-0.8, -0.34), half(-1, 0, 0, -1.6)), 0.08, { c: 0.04, mat: accent });
  const slots = add(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const a = deg(13 + i * 22), w = deg(7.4);
    const p = (r: number, q: number): V2 => [Math.cos(q) * r, Math.sin(q) * r - 0.28];
    return fromSide([[...p(0.58, a - w * 0.9), 0.03], [...p(1.32, a - w), 0.03], [...p(1.32, a + w), 0.03], [...p(0.58, a + w * 0.9), 0.03]], 1.4, 4);
  }));
  s = sink(s, slots, 0.3, { mat: dark, c: 0.03 });
  s = plate(s, only(extrude(circle(0.5, 0, -0.28), "x", 1.6, 4), above(-0.34)), 0.08, { c: 0.04, mat: trim });
  s = plate(s, only(extrude(circle(0.3, 0, -0.28), "x", 1.6, 4), above(-0.34)), 0.16, { c: 0.05, mat: red });
  s = groove(s, [half(-1, 0, 0, -0.62), half(-1, 0, 0, -1.42)], { on: above(-0.3) });
  s = stud(s, [half(-1, 0, 0, -0.62), half(-1, 0, 0, -1.42)], "x", 36, { r: 0.058, off: 0.13, ring: [-0.28, 0], on: above(-0.2) });
  s = tint(s, meet(half(-1, 0, 0, -0.62), half(1, 0, 0, 1.42)), second, true);
  s = cut(s, move(box(0.98, 1.2, 1.04, 0.25), 0.94, -1.1, 0), { c: 0.04, mat: dark });
  b.armor("pauldronR", flip(s), {
    mat: main, name: "paddlebox", marks: [
      { key: "text/k/CUTWATER", at: [-2.2, -0.57, 0], n: [-1, 0, 0], w: 1.9 },
      { key: "num/w/02", at: [-1.0, 1.2, 0.72], n: [0, 0.6, 0.6], w: 0.5 },
      { key: "num/w/02", at: [-1.0, 1.2, -0.72], n: [0, 0.6, -0.6], w: 0.5 },
    ],
  });
  b.frame("pauldronR", flip(add(
    paint(add(move(cyl(0.56, 0.0, 0.36, "x", 0.05), 0, -0.34, 0), move(box(0.78, 0.14, 0.7, 0.04), 1.0, 0.24, 0)), frame),
    paint(add(...[-1.02, 1.02].map((z) => move(box(0.6, 0.05, 0.05, 0.02), 1.0, -0.5, z))), iron),
  )), { name: "axle" });
}

function barbette(b: Blueprint): void {
  let s: Solid = views({
    side: poly(arch(1.34, -0.62)),
    front: poly([[0.06, -0.66], [1.5, -0.66, 0.08], [1.72, -0.34, 0.12], [1.68, 0.5, 0.3], [1.32, 1.08, 0.25], [0.34, 1.1, 0.25], [0.06, 0.8, 0.1]]),
  }, 0.07);
  s = plate(s, meet(between(-0.56, -0.26), half(-1, 0, 0, -0.9)), 0.07, { c: 0.035, mat: accent });
  s = groove(s, [half(-1, 0, 0, -0.52), half(-1, 0, 0, -1.12)], { on: above(-0.22) });
  s = stud(s, [half(-1, 0, 0, -0.52), half(-1, 0, 0, -1.12)], "x", 30, { r: 0.056, off: 0.12, ring: [-0.28, 0], on: above(-0.1) });
  s = tint(s, meet(half(-1, 0, 0, -0.52), half(1, 0, 0, 1.12)), second, true);
  s = cut(s, move(box(0.8, 1.1, 0.94, 0.22), 0.86, -1.0, 0), { c: 0.04, mat: dark });
  b.armor("pauldronL", s, { mat: main, name: "sponson" });
  b.frame("pauldronL", add(
    paint(add(move(cyl(0.56, 0.0, 0.36, "x", 0.05), 0, -0.34, 0), move(box(0.6, 0.12, 0.6, 0.04), 0.9, 0.14, 0)), frame),
    ...[-0.62, 0.62].map((z) => paint(move(extrude(poly([[1.1, -0.1, 0.1], [1.3, 0.52, 0.15], [1.86, 0.62, 0.25], [2.2, 0.3, 0.25], [1.9, -0.06, 0.2]]), "z", -0.15, 0.15, 0.05), 0, 0, z), iron)),
    paint(move(cyl(0.2, -0.92, 0.92, "z", 0.03), 1.9, 0.28, 0), steel),
    paint(ends(move(cyl(0.3, 0.8, 0.98, "z", 0.03), 1.9, 0.28, 0)), more),
  ), { name: "yoke" });
}
const ends = (s: Solid): Solid => add(s, pose(s, [1, 0, 0], [0, 1, 0], [0, 0, -1], [0, 0, 0]));

const PHI = deg(24);
const swing = (s: Solid): Solid => turn(s, 0, -PHI, 0);
const swung = (x: number, y: number, z: number): V3 => [x * Math.cos(PHI) - z * Math.sin(PHI), y, x * Math.sin(PHI) + z * Math.cos(PHI)];

const hullLine = (at: number, stem: number, a: V2, c: V2, wing: V2): Slice => ({ at, p: [[stem, 0], [a[0], a[1]], [c[0], c[1]], [wing[0], wing[1], 1], [-0.5, wing[1] * 0.7, 1], [-0.5, 0, 1]] });
const holdLine = (at: number, stem: number, a: V2, c: V2, wing: V2): Slice => ({ at, p: [[stem, 0], [a[0], a[1]], [c[0], c[1]], [wing[0], wing[1], 1], [-4, wing[1] + 0.4, 1], [-4, 0, 1]] });
const HULL: Slice[] = [
  hullLine(-5.5, 0.74, [0.68, 0.1], [0.6, 0.22], [0.46, 0.36]),
  hullLine(-3.9, 1.66, [1.34, 0.42], [0.96, 0.9], [0.44, 1.38]),
  hullLine(-2.6, 2.36, [1.76, 0.54], [1.2, 1.22], [0.42, 1.9]),
  hullLine(-1.7, 3.5, [2.24, 0.6], [1.38, 1.4], [0.42, 2.18]),
  hullLine(-0.7, 2.46, [1.88, 0.6], [1.3, 1.5], [0.44, 2.4]),
  hullLine(0.6, 2.08, [1.7, 0.6], [1.2, 1.62], [0.48, 2.58]),
  hullLine(2.4, 2.0, [1.56, 0.6], [1.08, 1.66], [0.54, 2.7]),
  hullLine(4.2, 2.16, [1.5, 0.6], [1.0, 1.72], [0.6, 2.82]),
];
const HOLD: Slice[] = [
  holdLine(-4.9, 0.72, [0.64, 0.1], [0.54, 0.22], [0.3, 0.42]),
  holdLine(-3.9, 1.02, [0.88, 0.32], [0.62, 0.7], [0.14, 1.12]),
  holdLine(-2.6, 1.3, [1.1, 0.42], [0.8, 1.0], [0.1, 1.64]),
  holdLine(-1.7, 1.44, [1.2, 0.46], [0.88, 1.14], [0.1, 1.9]),
  holdLine(-0.7, 1.46, [1.22, 0.5], [0.88, 1.26], [0.1, 2.12]),
  holdLine(0.6, 1.44, [1.16, 0.52], [0.8, 1.38], [0.12, 2.3]),
  holdLine(2.4, 1.38, [1.06, 0.52], [0.7, 1.44], [0.16, 2.42]),
  holdLine(4.4, 1.34, [1.0, 0.52], [0.62, 1.48], [0.2, 2.54]),
];

function prow(b: Blueprint): void {
  const sheer = (drop: number): Dots => [[-3.4, 2.72 - drop], [-2.7, 3.04 - drop, 0, -0.14], [0, 4.1 - drop, 0, -0.14], [2.7, 3.04 - drop], [3.4, 2.72 - drop], [3.4, -9], [-3.4, -9]];
  const over = (drop: number): Solid => none(fromSide(sheer(drop), -9, 9));
  const lap = (y: number): Solid => fromSide([[-9, y - 0.5], [-2.6, y - 0.2, 2], [0, y + 0.16, 3], [2.6, y - 0.2, 2], [9, y - 0.5], [9, 9], [-9, 9]], -4, 4);
  const base = meet(loft("y", HULL, { mirror: "v", c: 0.06 }), fromSide(sheer(0), -9, 9), 0.05);
  let s: Solid = plate(base, lap(0.3), 0.055, { c: 0.035 });
  s = plate(s, lap(1.36), 0.055, { c: 0.035 });
  s = plate(s, lap(2.36), 0.055, { c: 0.035 });
  s = stud(s, [lap(0.45), lap(1.51)], "z", 0.25, { r: 0.056 });
  s = waterline(s, -0.72, { band: 0.2, high: 0.05 });
  s = plate(s, over(0.3), 0.11, { c: 0.05, mat: trim });
  s = plate(s, meet(extrude(rect(0.11, 9), "x", 1, 9), above(-0.72)), 0.09, { c: 0.045, mat: trim });
  const trail = (d: 1 | -1): Solid => extrude(scrolls(0.86, d), "x", 0.4, 9);
  s = plate(s, add(move(turn(trail(1), -0.26, 0, 0), 0, 2.86, 0.26), move(turn(trail(-1), 0.26, 0, 0), 0, 2.86, -0.26)), 0.07, { c: 0.035, mat: trim });
  const casting = fromFront([[1.8, -0.8], [1.56, -1.5], [1.6, -2.3], [1.2, -3.1], [9, -3.6], [9, -0.8]], -9, 9);
  s = plate(s, casting, 0.09, { c: 0.05, mat: more });
  s = groove(s, fromFront([[2.62, -9], [2.62, 9], [9, 9], [9, -9]]), { w: 0.07, deep: 0.06, on: only(casting) });
  s = stud(s, casting, "y", 0.27, { r: 0.075, off: 0.2, on: casting });
  const hold = loft("y", HOLD, { mirror: "v" });
  s = cut(s, hold, { mat: second, c: 0.03 });
  const pits = add(...[-1.75, -0.6, 0.6, 1.75].flatMap((z) => [-2.5, -1.3, -0.1, 1.1, 2.3].map((y) => fromSide([[z - 0.45, y - 0.48, 0.08], [z + 0.45, y - 0.48, 0.08], [z + 0.45, y + 0.48, 0.08], [z - 0.45, y + 0.48, 0.08]], -9, 9))));
  s = sink(s, only(pits, grow(hold, 0.12), half(-1, 0, 0, -0.66)), 0.18, { mat: dark, c: 0.04 });
  const lean = (t: number): V3 => [0.9, 0, 0.43 * Math.sign(t)];
  s = cut(s, [1.14, -1.14].map((t) => aim(cyl(0.2, -0.8, 0.5, "y"), lean(t), [1.34, 1.84, t])), { mat: dark });
  const flank = (t: number): V3 => {
    const v = swung(0.9, 0, 0.43 * Math.sign(t));
    return [v[0], 0.03, v[2]];
  };
  b.armor("bow", swing(s), {
    mat: main, name: "prow", marks: [
      { key: "oculus/w", at: swung(1.38, 1.84, 1.14), n: flank(1), w: 1.5 },
      { key: "oculus/w", at: swung(1.38, 1.84, -1.14), n: flank(-1), w: 1.5 },
      { key: "text/w/CUTWATER", at: swung(1.36, 0.72, -1.36), n: flank(-1), w: 1.6 },
      { key: "draft/w/8", at: swung(1.94, 0.1, 0.42), n: flank(1), w: 0.24 },
      { key: "draft/w/8", at: swung(1.94, 0.1, -0.42), n: flank(-1), w: 0.24 },
    ],
  });
  const curl = volute(0.46, 0.1, 1.5, deg(-150), 30).map(([u, v]): V3 => [2.42 - u, v + 4.26, 0]);
  b.frame("bow", swing(add(
    paint(tube(curl, 0.13, { taper: 0.07 }), trim),
    paint(tube([[2.06, 3.4, 0], [2.0, 3.8, 0], [1.98, 4.14, 0]], 0.13), trim),
    paint(move(ball(0.13), 2.42, 4.26, 0), trim),
    ...[1.14, -1.14].map((t) => aim(paint(lathe(poly([[0.17, -0.1], [0.31, -0.1], [0.31, 0.04], [0.26, 0.11, 0.03], [0.17, 0.09, 0.03]]), "y"), trim), lean(t), [1.36, 1.84, t])),
  )), { h: 0.02, name: "billethead" });
  const yaw = Math.atan2(0.9, 0.43);
  b.frame("bow", swing(add(
    move(turn(anchor(1.7), 0, yaw, 0), 1.56, 0.3, 1.5),
    chain([[1.36, 1.84, 1.14], [1.68, 1.76, 1.28], [1.7, 1.5, 1.42], [1.58, 1.16, 1.5]], 1.1),
  )), { h: 0.02, name: "bower" });
  b.frame("bow", swing(add(
    paint(add(...[0.1, -1.5].map((y) => move(cyl(0.15, -1.5, 1.5, "z", 0.03), 0.62, y, 0)), ...[-0.62, 0.62].map((z) => move(box(0.12, 1.24, 0.13, 0.04), 0.66, -0.7, z)), move(cyl(0.15, -1.2, 1.2, "z", 0.03), 0.62, 1.7, 0)), frame),
    paint(tube([[0.7, -2.3, -0.5], [0.36, -2.3, -0.4], [0.36, -2.3, 0.4], [0.7, -2.3, 0.5]], 0.09), steel),
  )), { name: "frames" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(lathe(poly([[0, -0.66], [0.48, -0.66, 0.05], [0.72, -0.32, 0.12], [0.76, 0.1, 0.12], [0.58, 0.48, 0.08], [0, 0.56]]), "x"), frame),
    paint(limb([{ y: -2.3, w: 0.36, f: 0.4, b: -0.4, c: 0.12, x: 0.12 }, { y: -1.3, w: 0.44, f: 0.46, b: -0.46, c: 0.14, x: 0.08 }, { y: -0.2, w: 0.46, f: 0.48, b: -0.48, c: 0.16 }]), frame),
    piston([0.1, -0.5, -0.6], [0.15, -2.24, -0.58], 0.11),
  ), { name: "bone" });
  let u: Solid = views({
    front: poly([[-0.44, -1.98, 0.08], [0.66, -1.98, 0.1], [0.78, -1.5], [0.72, -0.8, 0.22], [0.42, -0.54, 0.14], [-0.3, -0.54, 0.12], [-0.5, -0.8, 0.14], [-0.52, -1.5]]),
    side: poly([[-0.54, -1.98, 0.08], [0.56, -1.98, 0.08], [0.7, -1.5], [0.66, -0.84, 0.22], [0.36, -0.54, 0.12], [-0.36, -0.54, 0.12], [-0.6, -0.84, 0.18], [-0.66, -1.5]]),
    top: poly([[-0.52, -0.42, 0.14], [-0.28, -0.66, 0.14], [0.46, -0.66, 0.24], [0.78, -0.32, 0.24], [0.78, 0.34, 0.24], [0.46, 0.7, 0.24], [-0.28, 0.7, 0.14], [-0.52, 0.42, 0.14]]),
  }, 0.055);
  u = stud(u, [above(-1.6), above(-0.84)], "z", 0.22, { r: 0.046, on: half(-1, 0, 0, -0.5) });
  u = stud(u, [above(-1.6), above(-0.84)], "x", 0.22, { r: 0.046 });
  u = tint(u, below(-1.72), copper);
  b.armor("shoulder", cut(u, prism(rect(0.42, 0.44, 0.1, 0.1), "y"), { mat: dark }), { mat: accent, name: "sleeve" });
  b.frame("shoulder", aim(porthole(0.2), [1, 0, 0], [0.76, -1.22, 0]), { h: 0.018, name: "port" });

  b.frame("elbow", add(
    hub(0.54, 1.02, { mat: frame, cap: more }),
    paint(limb([{ y: -2.5, w: 0.32, f: 0.36, b: -0.36, c: 0.08 }, { y: -0.5, w: 0.4, f: 0.44, b: -0.44, c: 0.1 }, { y: 0, w: 0.3, f: 0.34, b: -0.34, c: 0.1 }]), frame),
    hose([[-0.36, 0.3, -0.46], [-0.46, 0.0, -0.72], [-0.36, -0.5, -0.7]], 0.09),
  ), { name: "bone" });
  let e: Solid = lathe(poly([[0, -0.1], [0.68, -0.1, 0.05], [0.92, -0.3, 0.12, 0.02], [0.95, -1.02, 0.05], [0.86, -1.1, 0.03], [0.84, -1.62, 0.05], [0.76, -1.7, 0.03], [0.72, -2.2, 0, 0.0], [0.8, -2.28, 0.03], [0.8, -2.46, 0.04], [0, -2.46]]), "y");
  e = move(e, 0.06, 0, -0.04);
  e = cut(e, [half(1, 0, 0, -0.71), half(0.707, 0, -0.707, -0.57)], { c: 0.06 });
  e = plate(e, between(-0.62, -0.46), 0.05, { c: 0.025, mat: trim });
  e = tint(e, between(-1.62, -1.06), second);
  e = tint(e, below(-1.66), main);
  e = tint(e, below(-2.24), trim);
  e = stud(e, [above(-0.76), above(-1.24), above(-1.52)], "y", 24, { r: 0.054, ring: [0.06, -0.04] });
  e = plate(e, fromSide([[-0.44, -1.9, 0.06], [0.36, -1.9, 0.06], [0.36, -0.94, 0.06], [-0.44, -0.94, 0.06]], 0.3, 9), 0.1, { c: 0.05, mat: main });
  e = cut(e, prism(rect(0.44, 0.46, 0.1, 0.03, -0.02), "y"), { mat: dark });
  e = cut(e, move(box(2, 0.46, 0.66, 0.1), 0, 0.04, 0.8), { c: 0.04, mat: dark });
  b.armor("elbow", e, { mat: main, name: "barrel", marks: [{ key: "text/w/CTW 02", at: [1.08, -1.42, -0.04], n: [1, 0, 0], w: 0.56 }] });
  b.frame("elbow", add(...[-0.28, 0.4].map((x) => add(
    paint(move(add(cyl(0.16, -1.86, -0.72, "y", 0.03), cyl(0.2, -0.98, -0.82, "y", 0.02), cyl(0.2, -1.78, -1.62, "y", 0.02)), x, 0, -1.0), iron),
    paint(move(cyl(0.09, -2.36, -1.8, "y"), x, 0, -1.0), steel),
    paint(move(box(0.09, 0.08, 0.2, 0.02), x, -2.3, -0.84), iron),
  ))), { h: 0.022, name: "recoil" });
  hand(b, { k: 1.24, back: second, knuckle: more });
  const lens = move(aim(add(
    paint(lathe(poly([[0, -0.2], [0.27, -0.2], [0.3, 0.02], [0.3, 0.1, 0.02], [0.21, 0.13, 0.02], [0.2, 0.02], [0, 0.02]]), "y"), trim),
    paint(lathe(poly([[0, 0], [0.2, 0], [0.18, 0.06], [0, 0.09]]), "y"), eye),
  ), [-1, 0, 0], [0, 0, 0]), -0.24, -0.6, 0);
  b.frame("wrist", lens, { h: 0.018, name: "palmgun" });
  b.muzzles.palm = { bone: "wristL", at: [-0.75, -0.75, 0] };
  b.muzzles.palmR = { bone: "wristR", at: [0.75, -0.75, 0] };
}

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(lathe(poly([[0, -0.56], [0.46, -0.56, 0.06], [0.72, -0.22, 0.12], [0.74, 0.18, 0.12], [0.54, 0.5, 0.06], [0, 0.56]]), "x"), frame),
    paint(limb([{ y: -3.3, w: 0.42, f: 0.5, b: -0.44, c: 0.12, x: 0.08 }, { y: -2, w: 0.54, f: 0.6, b: -0.54, c: 0.16, x: 0.06 }, { y: -0.2, w: 0.5, f: 0.52, b: -0.52, c: 0.16 }]), frame),
    sym(piston([0.28, -2.0, -0.62], [0.26, -3.24, -0.56], 0.12)),
  ), { name: "bone" });
  const ribs = (at: number, k: number, z = 0): Slice => ({ at, p: ([[0.1, 1.14], [0.66, 1.0], [0.98, 0.5], [1.02, -0.2], [0.78, -0.78], [0.1, -0.94], [-0.5, -0.8], [-0.76, -0.2], [-0.74, 0.5], [-0.46, 1.0]] as V2[]).map(([u, v]): Knot => [u * k, v * k + z]) });
  let t: Solid = meet(
    loft("y", [ribs(-3.0, 0.82, -0.02), ribs(-2.2, 0.96), ribs(-1.3, 1.04), ribs(-0.6, 0.96), ribs(-0.2, 0.78)], { steps: 4 }),
    fromSide([[-2, -1.4], [-0.86, -1.98, 0.3], [-0.24, -2.84, 0.4], [2, -2.98], [2, 0], [0.5, -0.24], [-0.6, -0.3], [-2, -0.9]]),
    0.07,
  );
  t = plate(t, fromSide([[0.3, -2.2, 0.08], [2, -2.32], [2, -0.6], [0.24, -0.6, 0.08]]), 0.09, { c: 0.05 });
  t = stud(t, [above(-0.78), above(-2.08)], "x", 0.24, { r: 0.052, on: half(0, 0, -1, -0.6) });
  const hem = (k: number): Dots => [[-9, 4.8 + k], [-0.86, -1.6 + k, 0.4], [-0.1, -2.38 + k, 0.6], [9, -2.52 + k]];
  t = plate(t, fromSide([...hem(0.1), [9, -9], [-9, -9]]), 0.04, { c: 0.02, mat: trim });
  t = tint(t, fromSide([...hem(0), [9, -9], [-9, -9]]), main);
  t = groove(t, [fromSide([[-0.5, -9], [-0.5, 9], [9, 9], [9, -9]])], { on: above(-2.3) });
  t = groove(t, above(-1.62), { on: half(0, 0, 1, 0.2) });
  t = cut(t, prism(rect(0.5, 0.54, 0.1, 0.08, 0.04), "y"), { mat: dark });
  t = cut(t, move(cyl(0.84, -9, 9, "x"), 0, 0.02, 0), { c: 0.05, mat: dark });
  b.armor("hip", t, { mat: accent, name: "deckhouse", marks: [{ key: "text/k/CTW 02", at: [0.98, -2.16, 0.36], n: [1, 0, 0.2], w: 0.5 }] });
  b.frame("hip", move(turn(hatch(0.36, 0.52, { mat: accent, wheel: trim }), -0.05, 0.02, 0), 0.12, -1.42, 1.26), { h: 0.018, name: "door" });
}

const athlit = (w: number, h: number, l: number): Solid => {
  const fin = (y: number, k: number): Solid => views({
    top: mirrored([[0, l], [w * 0.22, l], [w * 0.3, l * 0.9, 0.02], [w * k, 0.1, 0, -0.04], [w * k, -0.3], [0, -0.3]]),
    side: poly([[-0.3, y - h * 0.15], [l * 0.8, y - h * 0.09], [l, y - h * 0.08], [l, y + h * 0.08], [l * 0.8, y + h * 0.09], [-0.3, y + h * 0.15]]),
  }, 0.035);
  const post = views({
    side: poly([[-0.3, -h * 0.56, 0.05], [0.1, -h * 0.56, 0.05], [l * 0.94, -h * 0.34, 0.05], [l * 0.94, h * 0.34, 0.05], [0.1, h * 0.56, 0.05], [-0.3, h * 0.56]]),
    top: mirrored([[0, l * 0.94], [w * 0.16, l * 0.94], [w * 0.34, 0.2, 0, -0.03], [w * 0.7, -0.3], [0, -0.3]]),
  }, 0.03);
  return add(post, fin(-h * 0.36, 0.86), fin(0, 1), fin(h * 0.36, 0.86));
};

function shin(b: Blueprint): void {
  b.frame("knee", add(
    hub(0.6, 1.1, { mat: frame, cap: more }),
    paint(limb([{ y: -3.45, w: 0.36, f: 0.34, b: -0.46, c: 0.1, x: 0.06 }, { y: -1.5, w: 0.48, f: 0.46, b: -0.64, c: 0.14, x: 0.03 }, { y: 0.0, w: 0.36, f: 0.4, b: -0.4, c: 0.1 }]), frame),
  ), { name: "bone" });
  let cap = views({
    front: mirrored([[0, -0.94], [0.32, -0.86, 0.08], [0.64, -0.3, 0.25, 0.03], [0.62, 0.42, 0.25, 0.02], [0.34, 0.9, 0.1], [0, 0.96]]),
    side: poly([[0.44, -0.94], [0.98, -0.86, 0.1], [1.2, -0.3, 0.2, 0.02], [1.18, 0.36, 0.2, 0.02], [0.96, 0.92, 0.08], [0.74, 0.92, 0.05], [0.66, 0.4], [0.44, 0.1]]),
    top: mirrored([[0, 1.24], [0.3, 1.18, 0.15], [0.62, 0.86, 0.2, 0.02], [0.68, 0.3], [0, 0.3]]),
  }, 0.06);
  cap = stud(cap, [fromFront([[-0.46, -9], [-0.46, 9], [0.46, 9], [0.46, -9]])], "y", 0.24, { r: 0.05, on: half(0, 0, -1, -0.8) });
  b.armor("knee", cap, { mat: main, name: "kneecap" });
  b.armor("knee", move(athlit(0.4, 0.98, 0.68), 0, 0.0, 1.16), { mat: more, h: 0.022, name: "kneeram" });
  const plan = (at: number, p: V2[]): Slice => ({ at, p: p.map(([u, v], i): Knot => [u, v, i === 0 || i === 4 || i === 5 ? 1 : 0]) });
  const hull = loft("y", [
    plan(-3.52, [[0.07, 0.8], [0.4, 0.42], [0.66, -0.1], [0.6, -0.5], [0.42, -0.76], [-0.28, -0.76], [-0.46, -0.5], [-0.52, -0.1], [-0.27, 0.42]]),
    plan(-2.3, [[0.06, 1.04], [0.52, 0.52], [0.9, -0.24], [0.86, -0.86], [0.62, -1.28], [-0.5, -1.28], [-0.73, -0.86], [-0.77, -0.24], [-0.4, 0.52]]),
    plan(-1.36, [[0.06, 1.22], [0.58, 0.62], [1.06, -0.28], [1.04, -0.98], [0.74, -1.48], [-0.6, -1.48], [-0.88, -0.98], [-0.9, -0.28], [-0.46, 0.62]]),
    plan(-0.4, [[0.06, 1.0], [0.5, 0.56], [0.88, -0.14], [0.84, -0.62], [0.56, -0.86], [-0.42, -0.86], [-0.7, -0.62], [-0.74, -0.14], [-0.38, 0.56]]),
  ], { c: 0.06 });
  const belt = fromSide([[-9, -0.6], [9, -0.54], [9, -9], [-9, -9]]);
  let s: Solid = plate(hull, meet(belt, fromSide([[-9, -1.74], [-0.8, -1.82, 1.5], [9, -1.6], [9, 9], [-9, 9]])), 0.07, { c: 0.04 });
  s = stud(s, [move(belt, 0, -0.14, 0), fromSide([[-9, -1.6], [-0.8, -1.68, 1.5], [9, -1.46], [9, 9], [-9, 9]])], "z", 0.24, { r: 0.052, on: meet(half(0, 0, -1, 1.3), half(0, 0, 1, 0.94)) });
  s = waterline(s, -2.36, { band: 0.15 });
  s = plate(s, meet(prism(rect(0.085, 5, 0, 0.06, 5.35), "y"), above(-2.3)), 0.07, { c: 0.035, mat: trim });
  s = louver(s, prism(rect(0.36, 0.42, -0.07, 0.07, -1.14), "z", -3, -0.8), blades([0.07, -1.14, -1.66], [0.6, 0.03, 0.36], 0.16, 5, -32), { deep: 0.2, slat: steel, inset: 0.02 });
  s = cut(s, move(cyl(0.44, -9, 9, "y"), 0.06, 0, -0.08), { mat: dark });
  s = cut(s, move(cyl(0.8, -9, 9, "x"), 0, 0.04, 0.0), { c: 0.05, mat: dark });
  b.armor("knee", s, {
    mat: main, name: "shin", marks: [
      { key: "draft/w/6", at: [0.56, -1.17, 0.64], n: [0.8, 0, 0.6], w: 0.17 },
      { key: "line/w", at: [1.1, -1.17, -0.4], n: [1, 0, 0], w: 0.36 },
    ],
  });
  b.frame("knee", add(...[-0.32, 0.42].map((x) => aim(add(bell(0.3, 0.62, { petals: 8, hoops: 1, lip: more }), paint(add(cyl(0.24, 0, 0.7, "y", 0.04), cyl(0.3, 0.1, 0.26, "y", 0.03)), frame)), [0, 0.88, 0.48], [x, -2.28, -1.04]))), { name: "verniers" });
  b.nozzle("knee", [0.05, -2.8, -1.35], [0, -0.88, -0.48], 0.34, "leg");
}

function foot(b: Blueprint): void {
  b.frame("ankle", add(
    paint(lathe(poly([[0, -0.6], [0.36, -0.6, 0.05], [0.5, -0.24, 0.08], [0.5, 0.24, 0.08], [0.36, 0.6, 0.05], [0, 0.6]]), "x"), frame),
    paint(limb([{ y: -1.05, w: 0.48, f: 0.8, b: -0.8, c: 0.1 }, { y: -0.5, w: 0.42, f: 0.56, b: -0.56, c: 0.12 }, { y: 0, w: 0.36, f: 0.36, b: -0.36, c: 0.1 }]), frame),
    sym(piston([0.42, -0.72, -0.7], [0.3, 0.2, -0.46], 0.085)),
  ), { h: 0.022, name: "bone" });
  let cuff: Solid = views({
    side: poly([[0.1, -0.54], [0.24, 0.16, 0.06], [0.56, 0.36, 0.1], [1.06, -0.04, 0.12, 0.04], [1.16, -0.54]]),
    front: mirrored([[0, -0.6], [0.72, -0.6], [0.66, 0.0, 0.14], [0.36, 0.42, 0.1], [0, 0.44]]),
  }, 0.055);
  cuff = stud(cuff, above(-0.28), "x", 0.22, { r: 0.045, on: half(0, 0, -1, -0.5) });
  b.armor("ankle", cuff, { mat: copper, name: "cuff" });
  let heel: Solid = views({
    side: poly([[-1.22, -1.38, 0.06], [1.02, -1.38], [1.02, -0.5, 0.05], [0.5, -0.36, 0.1], [-0.5, -0.4, 0.15], [-1.14, -0.7, 0.15, 0.03], [-1.36, -1.1, 0.1]]),
    front: mirrored([[0, -1.38], [0.72, -1.38, 0.1], [0.84, -1.0, 0.1], [0.76, -0.5, 0.12], [0.48, -0.34, 0.06], [0, -0.32]]),
    top: mirrored([[0, 1.04], [0.82, 1.04], [0.86, 0.0, 0.4, 0.02], [0.68, -0.9, 0.25, 0.04], [0.42, -1.3, 0.1], [0, -1.36]]),
  }, 0.06);
  heel = plate(heel, between(-1.04, -0.86), 0.06, { c: 0.03, mat: more });
  heel = cut(heel, prism(rect(0.46, 0.7, 0.1, 0, -0.04), "y", -0.8, 1), { mat: dark, c: 0.04 });
  b.armor("ankle", heel, { mat: copper, name: "heel" });
  const claw = views({
    side: poly([[-0.9, -1.0, 0.1], [-1.2, -0.62, 0.15], [-1.62, -0.86, 0.12, 0.04], [-2.0, -1.44, 0.04, 0.03], [-1.7, -1.44], [-1.36, -1.16, 0.1], [-1.0, -1.3]]),
    front: mirrored([[0, -1.5], [0.12, -1.5], [0.27, -1.1, 0.1], [0.24, -0.6, 0.1], [0, -0.58]]),
  }, 0.045);
  b.armor("ankle", claw, { mat: iron, h: 0.022, name: "spur" });
  b.frame("ankle", paint(row(move(box(0.62, 0.08, 0.1, 0.02), 0, -1.42, -0.1), "z", 0.3, -3, 3), rubber), { name: "treads" });
  const fluke = (l: number): Solid => {
    let s: Solid = views({
      side: poly([[-0.14, -0.6], [-0.14, 0.32, 0.08], [0.44, 0.24, 0.2, 0.02], [l - 0.34, -0.1, 0.1, 0.03], [l, -0.6, 0.03, 0.02], [l - 0.44, -0.6, 0.05], [0.7, -0.52]]),
      front: mirrored([[0, -0.62], [0.23, -0.62, 0.05], [0.29, -0.3, 0.06], [0.22, 0.2, 0.06], [0, 0.34]]),
      top: mirrored([[0, l + 0.02], [0.05, l], [0.29, l * 0.56, 0.1, 0.02], [0.27, -0.2], [0, -0.2]]),
    }, 0.045);
    s = groove(s, half(0, 0, 1, l * 0.5), { w: 0.05, deep: 0.04 });
    return tint(s, half(0, 0, -1, -l * 0.5), iron);
  };
  b.armor("toe", add(fluke(1.66), ...[-1, 1].map((k) => move(spin(fluke(1.34), 0, k * 9), k * 0.56, 0, 0))), { mat: copper, h: 0.022, name: "flukes" });
  b.frame("toe", paint(add(move(cyl(0.2, -0.76, 0.76, "x", 0.03), 0, 0.0, 0.0)), frame), { h: 0.022, name: "pin" });
}

export function sword(b: Blueprint, away = 0): void {
  const lie = (z: number): number => (z < 8.6 ? 0 : (z - 8.6) ** 2 * 0.06);
  const outline: Dots = [[1.5, -1.0, 0.1], [2.4, -1.56, 0.3], [8.8, -1.86, 1.5, 0.02], [11.4, -1.4, 1.2, 0.05], [12.7, -0.5, 0.6, 0.03], [13.15, 0.56, 0.03, -0.04], [11.8, 0.42, 0.6], [9.6, 0.62, 1.5, 0.04], [2.5, 1.14, 0.2], [1.5, 1.1, 0.1]];
  let s: Solid = views({
    side: poly(outline),
    front: mirrored([[0, -1.94], [0.035, -1.92], [0.23, -1.12, 0.1], [0.3, -0.9, 0.05], [0.3, 0.9, 0.05], [0.2, 1.2], [0, 1.2]]),
    top: mirrored([[0, 1.3], [0.32, 1.3], [0.32, 9.4, 1], [0.05, 13.0], [0, 13.2]]),
  }, 0.045);
  const edge: Dots = [[1.0, -1.02], [9.2, -1.18, 1.4], [11.0, -0.82, 1], [12.2, -0.05, 0.4], [12.7, 0.6], [14, 0.6], [14, -3], [1, -3]];
  s = tint(s, fromSide(edge), steel);
  s = groove(s, fromSide(edge), { w: 0.06, deep: 0.05 });
  const windows = [0, 1, 2, 3, 4, 5].map((i): Dots => {
    const z = 3.5 + i * 1.28, low = -0.74 + lie(z + 0.8), high = 0.42 - i * 0.05;
    return [[z, low, 0.1], [z + 0.86, low + lie(z + 1.6) * 0.3, 0.1], [z + 1.06, high - 0.03, 0.1], [z + 0.2, high, 0.1]];
  });
  s = cut(s, add(...windows.map((w) => fromSide(w, -1, 1))), { c: 0.05, mat: dark });
  s = plate(s, fromSide([[2.4, 0.66], [9.6, 0.24, 1.5], [12.4, 0.2], [12.4, 2], [1, 2], [1, 0.72]]), 0.09, { c: 0.045, mat: main });
  s = stud(s, fromSide([[1, 0.84], [9.6, 0.4], [9.6, -9], [1, -9]]), "z", 0.3, { r: 0.05, on: half(0, 0, 1, 9.5) });
  s = stud(s, fromSide([[1, -0.88], [9.4, -1.0], [9.4, -9], [1, -9]]), "z", 0.3, { r: 0.05, on: half(0, 0, 1, 9.3) });
  s = tint(s, fromSide([[1, -1.0], [3.1, -1.1], [3.3, 0.6], [1, 0.72]]), copper);
  b.armor("blade", move(s, 0, 0, away), { mat: second, name: "keel", marks: away ? [] : [
    { key: "draft/k/6", at: [0.3, -1.3, 9.4], n: [1, -0.2, 0], w: 0.2 },
    { key: "text/w/CUTWATER", at: [0.36, 0.86, 5.0], n: [1, 0, 0], w: 1.3, turn: 3.4 },
    { key: "text/w/CUTWATER", at: [-0.36, 0.86, 5.0], n: [-1, 0, 0], w: 1.3, turn: -3.4 },
  ] });
  let guard: Solid = views({
    side: poly([[0.72, -1.2, 0.1], [1.06, -1.56, 0.15], [1.6, -1.1, 0.15], [1.66, 0.9, 0.2], [1.34, 1.72, 0.2], [0.8, 1.4, 0.15], [0.94, 0.1, 0.3]]),
    front: mirrored([[0, -1.6], [0.28, -1.5, 0.1], [0.46, -0.6, 0.3], [0.46, 0.6, 0.3], [0.28, 1.7, 0.1], [0, 1.8]]),
  }, 0.06);
  guard = groove(guard, [above(0.95), above(-0.85)], { w: 0.06 });
  guard = tint(guard, [above(0.95), below(-0.85)], more);
  b.armor("blade", move(guard, 0, 0, away), { mat: main, name: "sternpost" });
  const curl = (cy: number, cz: number, r: number, start: number, way: 1 | -1): Solid => paint(tube(volute(r, r * 0.24, 1.3, start, 26).map(([u, v]): V3 => [0, cy + v * way, cz + u]), 0.12, { taper: 0.06 }), trim);
  b.frame("blade", move(add(
    paint(add(cyl(0.24, -1.7, 0.8, "z", 0.03), cyl(0.3, 0.6, 0.84, "z", 0.03)), rope),
    paint(add(...Array.from({ length: 13 }, (_, i) => move(ring(0.245, 0.03, "z"), 0, 0, -1.6 + i * 0.17))), rope),
    paint(add(...[-1.72, 0.5].map((z) => cyl(0.29, z - 0.06, z + 0.06, "z", 0.02))), trim),
    paint(lathe(poly([[0, -2.36], [0.16, -2.32, 0.05], [0.34, -2.06, 0.1], [0.32, -1.82, 0.05], [0.22, -1.74], [0, -1.74]]), "z"), more),
    curl(2.02, 1.02, 0.42, deg(-90), 1),
    curl(-1.86, 0.98, 0.36, deg(-90), -1),
  ), 0, 0, away), { h: 0.02, name: "tiller" });
  b.muzzles.blade = { bone: "blade", at: [0, -0.4, 13] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, -0.4, 2] };
}

export function ramShot(b: Blueprint): void {
  const rib = (y: number, tall: number, w: number, k: number): Slice => ({ at: y, p: [[0, tall, 1], [w * k, tall * 0.7, 1], [w, 0, 1], [w * k, -tall * 0.7, 1], [0, -tall, 1], [-w * k, -tall * 0.7, 1], [-w, 0, 1], [-w * k, tall * 0.7, 1]] });
  const beak = paint(loft("y", [rib(0.46, 0.45, 0.45, 0.7), rib(0.9, 0.53, 0.33, 0.72), rib(1.36, 0.5, 0.15, 0.7), rib(1.66, 0.34, 0.045, 0.7), rib(1.8, 0.16, 0.012, 0.7)], { c: 0.006, linear: true }), steel);
  b.frame("shell", turnZ(add(
    beak, turned([[0, -1.1], [0.36, -1.1, 0.02], [0.5, -1.02, 0.03], [0.5, -0.9, 0.02], [0.41, -0.86], [0.41, -0.78], [0, -0.78]], trim),
    tracer(0.13, -1.1), turned([[0, -0.8], [0.46, -0.8, 0.01], [0.46, 0.3], [0, 0.3]], main),
    ...[-0.6, -0.34].map((y) => turned([[0.4, y - 0.08], [0.505, y - 0.06, 0.01], [0.505, y + 0.06, 0.01], [0.4, y + 0.08]], copper)),
    turned([[0.3, 0.26], [0.5, 0.26, 0.015], [0.5, 0.44, 0.02], [0.44, 0.52], [0.3, 0.52]], extra),
  )), { h: 0.03, name: "ram shot" });
}

export function dragAnchor(b: Blueprint): void {
  const arc = strip(Array.from({ length: 17 }, (_, i): V2 => {
    const a = mix(-0.24, Math.PI + 0.24, i / 16);
    return [Math.cos(a) * 1.24, 0.16 + Math.sin(a) * 1.2];
  }), (t) => 0.21 * Math.sin(Math.PI * mix(0.1, 0.9, t)) ** 0.7);
  const palm = move(turn(add(
    paint(extrude(poly([[0, 0.52], [0.3, 0.1, 0.04], [0.24, -0.26, 0.04], [-0.24, -0.26, 0.04], [-0.3, 0.1, 0.04]]), "x", -0.06, 0.05, 0.02), steel),
    paint(extrude(poly([[0, 0.34], [0.05, -0.2], [-0.05, -0.2]]), "x", -0.13, 0, 0.015), more),
  ), 0, 0, 0.2), 1.16, 0.08, 0);
  const stock = extrude(poly([[-1.24, -0.08], [-0.24, -0.15], [0.24, -0.15], [1.24, -0.08], [1.24, 0.08], [0.24, 0.15], [-0.24, 0.15], [-1.24, 0.08]]), "x", -0.12, 0.12, 0.025);
  b.frame("hook", turnZ(add(
    paint(extrude(poly(arc), "z", -0.16, 0.16, 0.035), more), palm, flip(palm), paint(loft("y", [oct(-1.86, 0.1, 0.1, 0.12, 0.12, 0.04), oct(0.6, 0.15, 0.15, 0.2, 0.2, 0.06), oct(1.36, 0.22, 0.22, 0.24, 0.24, 0.08)], { c: 0.02, linear: true }), main),
    turned([[0, 1.24], [0.34, 1.24, 0.03], [0.32, 1.44, 0.04], [0.1, 1.74, 0.03], [0, 1.74]], steel), move(paint(stock, accent), 0, -1.34, 0),
    ...[-1.08, -0.3, 0.3, 1.08].map((z) => paint(move(box(0.14, 0.17 - Math.abs(z) * 0.06, 0.06, 0.015), 0, -1.34, z), trim)),
    paint(add(move(ring(0.19, 0.055, "x"), 0, -2.0, 0), move(turn(link(0.09, 0.12, 0.05), 0, 0, Math.PI / 2), 0, -2.3, 0), move(turn(link(0.09, 0.12, 0.05), 0, Math.PI / 2, Math.PI / 2), 0, -2.62, 0)), steel),
  )), { h: 0.03, name: "drag anchor" });
}

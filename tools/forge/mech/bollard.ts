import { Blueprint } from "../blueprint.ts";
import { HARD, KIND, M, above, aim, archFender, bell, bellows, below, between, blades, bolt, bolts, chain, cord, eyebolt, fromFront, fromSide, fromTop, hand, hose, hub, lay, louver, mooringRing, mushroom, piston } from "../kit.ts";
import { nut as hexNut, tracer, wrapped } from "../joinery.ts";
import { type Knot, type Slice, type Solid, type V2, type V3, add, around, ball, box, circle, cut, cut2, cyl, deg, extrude, groove, grow, half, lathe, limb, loft, meet, mirrored, move, none, only, paint, plate, poly, prism, rect, ring, shell, sink, spin, sym, tint, tube, turn, views, weld } from "../sdf.ts";
import { turnZ, turned } from "../turnery.ts";

const { main, second, accent, frame, steel, rubber, eye, heat, trim, dark, glass, iron, gun, red, rope, lamp: glow } = M;

export const BOLLARD = {
  ...HARD,
  [main]: { color: 0xc98a1f, rough: 0.44, metal: 0, kind: KIND.works },
  [second]: { color: 0xaaa395, rough: 0.92, metal: 0, kind: KIND.concrete },
  [accent]: { color: 0xe6e0d0, rough: 0.6, metal: 0 },
  [frame]: { color: 0x43423f, rough: 0.5, metal: 0.4 },
  [steel]: { color: 0x9c9a94, rough: 0.36, metal: 1 },
  [trim]: { color: 0x83878a, rough: 0.52, metal: 0.85, kind: KIND.cast },
  [iron]: { color: 0x242527, rough: 0.56, metal: 0.4, kind: KIND.cast },
  [gun]: { color: 0x4b4f52, rough: 0.4, metal: 0.6 },
  [rubber]: { color: 0x1f1e1d, rough: 0.86, metal: 0 },
  [rope]: { color: 0xb99a63, rough: 0.95, metal: 0 },
  [eye]: { color: 0x46dcae, rough: 0.2, metal: 0, glow: 1 },
  [red]: { color: 0xa52c2a, rough: 0.5, metal: 0 },
};

export default function bollard(): Blueprint {
  const b = new Blueprint("bollard", 16.2, BOLLARD);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 7.3, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 0.9, 0]);
  b.joint("neck", "chest", [0, 2.7, 1.25]);
  b.joint("head", "neck", [0, 0.62, 0.1]);
  b.pair("pauldron", "chest", [3.2, 2.35, -0.05]);
  b.pair("shoulder", "chest", [4.1, 1.7, -0.05]);
  b.pair("elbow", "shoulder", [0.25, -2.3, 0]);
  b.pair("wrist", "elbow", [0, -2.65, 0.02]);
  b.pair("fingers", "wrist", [-0.078, -1.17, 0]);
  b.pair("tips", "fingers", [0, -0.91, 0]);
  b.pair("cannon", "chest", [3.6, 6.05, -1.5]);
  b.pair("pack", "chest", [1.35, 3.1, -2.35]);
  b.pair("hip", "pelvis", [1.85, -0.45, 0]);
  b.pair("knee", "hip", [0.15, -2.55, 0.05]);
  b.pair("gaiter", "knee", [0, 0, 0]);
  b.pair("ankle", "knee", [0.1, -2.85, -0.05]);
  b.pair("toe", "ankle", [0, -0.85, 1.35]);
  b.pair("skirtF", "pelvis", [1.0, 0.35, 1.34]);
  b.pair("skirtS", "pelvis", [2.15, 0.3, 0]);
  b.joint("skirtB", "pelvis", [0, 0.35, -1.25]);
  racer(b);
  casemate(b);
  cupola(b);
  head(b);
  hips(b);
  skirts(b);
  turret(b);
  arm(b);
  carriage(b);
  battery(b);
  caisson(b);
  mortar(b);
  thigh(b);
  shin(b);
  quay(b);
  tetrapod(b);
  return b;
}

const facing = (s: Solid, yaw: number): Solid => spin(s, 0, yaw, 0);

const cleat = (l: number, k = 1): Solid => paint(add(
  tube([[-l, 0.3 * k, 0], [-l * 0.62, 0.23 * k, 0], [l * 0.62, 0.23 * k, 0], [l, 0.3 * k, 0]], 0.075 * k),
  sym(move(cyl(0.085 * k, -0.05, 0.24 * k, "y", 0.01), l * 0.34, 0, 0)),
  box(l * 0.62, 0.05, 0.13 * k, 0.02),
), iron);

function racer(b: Blueprint): void {
  b.frame("pelvis", add(
    paint(cyl(1.6, 0.58, 0.76, "y", 0.03), trim),
    paint(around(move(box(0.055, 0.09, 0.075, 0.015), 0, 0.67, 1.62), "y", 46), gun),
    paint(cyl(1.06, 0.6, 1.1, "y"), frame),
    paint(around(move(cyl(0.1, -0.15, 0.15, "z", 0.015), 0, 0.86, 1.34), "y", 20), steel),
  ), { h: 0.022, name: "racer" });
  b.frame("waist", add(
    paint(cyl(1.56, 0.16, 0.34, "y", 0.03), gun),
    fine8(1.42, 0.34, 16),
    bellows(1.18, 0.3, 1.2, 3, { squash: 0.9 }),
    sym(add(piston([1.24, 0.3, 0.62], [1.4, 1.12, 0.74], 0.16), piston([1.2, 0.3, -0.62], [1.36, 1.12, -0.78], 0.16))),
  ), { name: "ring" });
}
const fine8 = (r: number, y: number, n: number): Solid => paint(around(move(cyl(0.065, -0.05, 0.05, "y", 0.012), 0, y, r), "y", n), steel);

const TANK = [0.26, -0.5] as const;
const saddle = (r: number): Solid[] => [0, -0.17, -0.34, -0.5].flatMap((a) => [1, -1].map((k) => move(turn(move(cyl(r, -2.3, 3), k * TANK[0], 0, TANK[1]), a, 0, 0), k * 1.35, 3.1, -2.35)));

function casemate(b: Blueprint): void {
  const wall = views({
    front: mirrored([[0, -0.36], [1.2, -0.36, -0.12], [1.72, 0.02], [2.86, 0.74, 0.12], [3.06, 1.24, 0.1], [3.06, 1.72], [0, 1.72]]),
    side: poly([[-1.46, -0.36, -0.1], [1.42, -0.36, -0.1], [2.62, 0.4, 0.12], [2.72, 0.7, 0.1], [2.72, 1.72], [-2.02, 1.72], [-2.02, 0.5, 0.12]]),
    top: mirrored([[0, 2.72], [1.78, 2.62, 0.06], [2.86, 1.5, 0.1], [3.06, 0.9, 0.12], [3.06, -1.24, -0.3], [2.3, -2.02, 0.1], [0, -2.02]]),
  }, 0.09);
  const port = (w: number, h: number, deep: number): Solid => move(box(w, h, deep), 0, 1.06, 2.76);
  let s: Solid = cut(wall, port(1.5, 0.5, 0.16), { c: 0.03 });
  s = cut(s, port(1.22, 0.36, 0.34), { c: 0.03 });
  s = cut(s, port(0.94, 0.22, 0.9), { c: 0.03, mat: dark });
  s = cut(s, sym(move(cyl(1.06, 2.5, 5, "x"), 0, 1.7, -0.05)), { c: 0.07, mat: dark, hollow: true });
  s = cut(s, prism(rect(1.62, 1.36, 0.5), "y", -1, 0.62), { c: 0.05, mat: dark });
  const mouth = (k: number): Solid => fromFront([[-1.22 - k, 0.7 - k, -0.03], [1.22 + k, 0.7 - k, -0.03], [1.22 + k, 1.42 + k, -0.03], [-1.22 - k, 1.42 + k, -0.03]], 2, 9);
  s = tint(s, only(mouth(0.02), half(0, 0, -1, -2.36)), trim);
  s = cut(s, saddle(1.02), { c: 0.05, mat: frame });
  b.armor("chest", s, {
    mat: second, name: "casemate", marks: [
      { key: "text/k/BOLLARD", at: [0, 0.16, 2.1], n: [0, -0.5, 0.86], w: 1.24 },
      { key: "tri/k", at: [2.4, 0.98, 1.9], n: [0.7, 0, 0.7], w: 0.3 },
    ],
  });
  b.frame("chest", add(
    paint(move(cyl(0.2, 2.05, 2.36, "z", 0.03), -0.34, 1.06, 0), gun),
    paint(move(cyl(0.155, 2.2, 2.4, "z", 0.03), -0.34, 1.06, 0), glow),
    paint(move(add(cyl(0.085, 1.9, 2.62, "z", 0.015), cyl(0.12, 1.9, 2.3, "z", 0.02)), 0.36, 1.06, 0), gun),
    paint(move(box(0.94, 0.03, 0.03), 0, 0.92, 2.3), steel),
  ), { h: 0.018, name: "searchlight" });
  b.frame("chest", sym(move(add(
    paint(cyl(1.0, 2.2, 2.86, "x", 0.06), frame),
    paint(cyl(0.62, 2.4, 4.1, "x", 0.05), steel),
    paint(cyl(0.78, 2.98, 3.2, "x", 0.05), frame),
    bolts([1, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7].map((i): V3 => [2.86, Math.sin((i * Math.PI) / 4) * 0.84, Math.cos((i * Math.PI) / 4) * 0.84]), 0.08, 0.06),
  ), 0, 1.7, -0.05)), { name: "trunnions" });

}

function cupola(b: Blueprint): void {
  const visor = views({
    front: mirrored([[0, 1.6], [3.22, 1.6, -0.05], [3.22, 1.94, -0.06], [0, 1.94]]),
    top: mirrored([[0, 2.98], [1.84, 2.86, 0.06], [3.02, 1.62, 0.1], [3.22, 0.96, 0.12], [3.22, -1.3, -0.3], [2.4, -2.16, 0.1], [0, -2.16]]),
  }, 0.05);
  const socket = sym(move(cyl(1.06, 2.5, 5, "x"), 0, 1.7, -0.05));
  let v: Solid = tint(visor, none(prism(mirrored([[0, 2.86], [1.8, 2.74], [2.92, 1.58], [3.1, 0.96], [3.1, -1.3], [2.36, -2.04], [0, -2.04]]), "y")), trim);
  v = cut(v, socket, { c: 0.07, mat: dark, hollow: true });
  b.armor("chest", cut(v, saddle(1.02), { c: 0.05, mat: frame }), { mat: second, name: "coping" });
  b.frame("chest", add(
    bolts([0, 0, 1], [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x): V3 => [x, 1.77, 2.99 - Math.abs(x) * 0.065]), 0.075, 0.05),
    sym(bolts([0.72, 0, 0.69], [[2.14, 1.77, 2.55], [2.66, 1.77, 2.0]], 0.075, 0.05)),
  ), { h: 0.02, name: "coping bolts" });

  let c: Solid = views({
    front: mirrored([[0, 1.9], [2.92, 1.9], [2.96, 2.26, 0.12], [2.58, 2.96, 0.2, 0.03], [1.92, 3.36, 0.14], [0, 3.36]]),
    side: poly([[-1.92, 1.9], [2.62, 1.9], [2.6, 2.06, 0.1], [0.62, 3.14, 0.35], [-0.2, 3.36, 0.1], [-1.6, 3.36, 0.18], [-1.96, 2.86, 0.18]]),
    top: mirrored([[0, 2.56], [1.5, 2.42, 0.2], [2.58, 1.3, 0.3, 0.03], [2.92, 0.5, 0.2], [2.9, -1.2, -0.28], [2.14, -1.9, 0.12], [0, -1.92]]),
  }, 0.08);
  c = plate(c, fromTop([[-0.86, -9], [0.86, -9], [0.86, 0.02, 0.1], [-0.86, 0.02, 0.1]], 3, 9), 0.07, { c: 0.035 });
  c = groove(c, sym(fromFront([[1.34, -9], [1.34, 9], [9, 9], [9, -9]])), { on: half(0, 0, -1, 0.3) });
  c = groove(c, half(0, 0, 1, -0.62), { on: none(fromFront([[-0.95, -9], [0.95, -9], [0.95, 9], [-0.95, 9]])) });
  const grillAt = fromTop([[1.62, -0.1, 0.06], [2.22, -0.1, 0.06], [2.22, 0.94, 0.06], [1.62, 1.16, 0.06]], 2, 9);
  c = louver(c, sym(grillAt), sym(blades([1.92, 2.9, 0.5], [0.5, 0.3, 0.028], 0.155, 9, 30, "z")), { deep: 0.24, slat: steel, inset: 0.03 });
  c = cut(c, move(cyl(1.08, 1.9, 4), 0, 0, 1.25), { c: 0.06, mat: dark, hollow: true });
  c = cut(c, socket, { c: 0.07, mat: dark, hollow: true });
  c = plate(c, prism(circle(1.27, 0, 1.25), "y"), 0.09, { c: 0.045, mat: accent });
  c = cut(c, move(cyl(1.08, 1.9, 4), 0, 0, 1.25), { c: 0.04, mat: dark, hollow: true });
  b.armor("chest", cut(c, saddle(1.02), { c: 0.05, mat: frame }), { mat: main, name: "cupola" });
  b.frame("chest", add(
    move(mushroom(0.34, 0.46, { mat: main, cap: main }), 1.62, 3.34, -0.34),
    move(mushroom(0.34, 0.46, { mat: main, cap: main }), -1.62, 3.34, -0.34),
    aim(cleat(0.4, 1.05), [0, 0.88, 0.48], [1.02, 2.46, 1.98], [0, 0, 1], 24),
    cord([[0.72, 2.9, 1.76], [0.94, 2.74, 1.98], [0.84, 2.6, 2.14], [1.18, 2.58, 1.98], [1.02, 2.5, 2.18], [0.82, 2.64, 2.0], [1.26, 2.62, 1.84], [1.1, 2.62, 1.98]], 0.075),
    cord([[1.1, 2.62, 1.98], [1.32, 2.22, 2.36], [1.42, 2.02, 2.72], [1.5, 1.8, 3.02], [1.52, 1.4, 3.02], [1.5, 0.94, 2.96]], 0.085),
    paint(move(lathe(poly([[0, -0.14], [0.11, -0.14, 0.03], [0.125, 0.1, 0.03], [0.09, 0.15, 0.02], [0, 0.15]]), "y"), 1.5, 0.9, 2.96), accent),
  ), { h: 0.02, name: "deck gear" });
  let back: Solid = views({
    front: mirrored([[0, -0.1], [0.5, -0.1, 0.08], [0.66, 0.3, 0.1], [0.66, 2.5, 0.1], [0.5, 2.9, 0.08], [0, 2.9]]),
    side: poly([[-1.8, -0.1], [-1.8, 2.9], [-2.2, 2.9, 0.1], [-2.5, 2.4, 0.12], [-2.5, 0.4, 0.12], [-2.2, -0.1, 0.1]]),
  }, 0.06);
  back = louver(back, fromFront([[-0.4, 0.2, 0.06], [0.4, 0.2, 0.06], [0.4, 1.0, 0.06], [-0.4, 1.0, 0.06]], -4, -2), blades([0, 0.6, -2.44], [0.5, 0.03, 0.2], 0.16, 5, -34), { deep: 0.2, slat: steel });
  b.armor("chest", cut(back, saddle(0.99)), { mat: main, name: "spine" });
}

function head(b: Blueprint): void {
  b.frame("neck", add(
    paint(lathe(poly([[0, -0.86], [1.0, -0.86], [1.0, -0.6], [0.94, -0.52, 0.03], [0.74, -0.42, 0.08], [0.7, 0.36], [0, 0.36]]), "y"), iron),
    paint(add(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => move(bolt(0.075, 0.06, steel), Math.sin(((i + 0.5) * Math.PI) / 4) * 0.87, -0.58, Math.cos(((i + 0.5) * Math.PI) / 4) * 0.87))), steel),
  ), { h: 0.022, name: "base" });
  b.frame("neck", add(lay(0.9, 0.165, [-0.32, 0.0]), move(turn(lay(0.86, 0.165, [0]), 0.09, 0, -0.06), 0.02, 0.3, 0.02)), { h: 0.018, name: "hawser" });

  const plan = (at: number, f: number, s: number, k: number): Slice => ({ at, p: ([[0, f], [s * 0.62, f * 0.8], [s, 0.06], [s * 0.7, -k * 0.74], [0, -k]] as V2[]).map(([u, v]): Knot => [u, v]) });
  const horn = loft("y", [
    plan(-0.3, 0.72, 0.72, 0.72),
    plan(0.5, 0.74, 0.7, 0.7),
    plan(0.74, 0.92, 0.76, 0.74),
    plan(1.0, 1.66, 1.16, 1.0),
    plan(1.32, 1.8, 1.24, 1.1),
    plan(1.6, 1.52, 1.06, 0.98),
    plan(1.82, 0.86, 0.6, 0.62),
  ], { mirror: "u", steps: 7, c: 0.1 });
  let s: Solid = tint(paint(horn, iron), above(0.92), main);
  s = tint(s, fromSide([[-9, 1.14], [9, 1.02], [9, 1.3], [-9, 1.42]]), accent);
  s = groove(s, fromSide([[-9, 1.52], [9, 1.44], [9, 9], [-9, 9]]), { w: 0.07, deep: 0.05 });
  s = sink(s, only(between(0.28, 0.5), prism(poly([[-9, 9], [9, 9], [0.4, -0.1], [-0.4, -0.1]]), "y")), 0.17, { mat: dark, c: 0.02 });
  s = cut(s, move(cyl(0.3, -3, 3, "x"), 0, 0.7, -0.3), { c: 0.02, mat: dark });
  b.armor("head", s, { mat: iron, h: 0.018, name: "bollard", marks: [{ key: "text/k/100T", at: [0, 1.22, 1.8], n: [0, 0, 1], w: 0.6 }] });
  const slit = only(prism(cut2(circle(0.64, 0, 0), circle(0.5, 0, 0)), "y"), between(0.335, 0.445), prism(poly([[-1.35, 1.35], [1.35, 1.35], [0.0, -0.1]]), "y"));
  b.frame("head", add(
    paint(slit, eye),
    paint(sym(only(prism(cut2(circle(0.76, 0, 0.01), circle(0.6, 0, 0)), "y"), between(0.24, 0.54), turn(move(box(0.05, 2, 1), 0, 0, 0.9), 0, deg(27), 0))), iron),
  ), { h: 0.016, name: "slit" });
  const end = (k: number): Solid => move(add(
    paint(cut(box(0.3, 0.29, 0.32, 0.09), move(box(0.17, 0.14, 0.24, 0.02), 0, 0, 0.32)), main),
    paint(move(box(0.17, 0.14, 0.05), 0, 0, 0.16), glass),
    paint(move(box(0.24, 0.04, 0.16, 0.015), 0, 0.25, 0.36), main),
    paint(move(cyl(0.18, 0.27 * k, 0.4 * k, "x", 0.03), 0, 0, 0), steel),
  ), k * 1.78, 0, 0);
  b.frame("head", move(add(
    paint(cyl(0.18, -1.6, 1.6, "x"), gun),
    paint(sym(add(cyl(0.235, 0.66, 0.92, "x", 0.02), cyl(0.21, 1.3, 1.42, "x", 0.02))), steel),
    end(1), end(-1),
  ), 0, 0.7, -0.3), { h: 0.018, name: "rangefinder" });
  b.frame("head", move(eyebolt(0.13, iron), 0, 1.84, -0.06), { h: 0.018, name: "lifting eye" });
}

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -1.0], [0.62, -1.0, 0.15], [1.2, -0.4], [1.4, 0.2, 0.1], [1.2, 0.66], [0, 0.66]]), side: poly([[-0.98, -0.6, 0.2], [0.4, -1.0, 0.15], [1.0, -0.4, 0.2], [1.0, 0.64], [-0.98, 0.64]]) }, 0.07),
    move(cyl(0.5, -2.1, 2.1, "x", 0.04), 0, -0.45, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(hub(0.88, 0.42, { mat: frame, cap: frame, n: 10 }), 1.3, -0.45, 0)), { name: "sockets" });
  const belt = views({
    front: mirrored([[0, 0.08], [1.42, 0.08, 0.1], [1.72, 0.28], [1.64, 0.58, 0.06], [0, 0.58]]),
    top: mirrored([[0, 1.56], [0.95, 1.4, 0.2], [1.62, 0.62, 0.25], [1.7, -0.7, 0.3], [1.05, -1.4, 0.2], [0, -1.5]]),
  }, 0.07);
  b.armor("pelvis", cut(belt, prism(circle(1.2), "y", 0.3, 3), { mat: dark }), { mat: main, name: "belt" });
  let stem: Solid = views({
    front: mirrored([[0, -1.62], [0.22, -1.58, 0.08], [0.38, -0.72, 0.2], [0.42, 0.1, 0.1], [0.46, 0.4], [0.46, 0.76, 0.08], [0, 0.76]]),
    side: poly([[0.5, 0.62], [1.2, 0.76, 0.05], [1.86, 0.7, 0.12], [2.02, 0.3, 0.2], [1.92, -0.6, 0.25], [1.3, -1.6, 0.12], [0.86, -1.6], [0.5, -0.5]]),
    top: mirrored([[0, 2.04], [0.3, 1.98, 0.14], [0.46, 1.6, 0.1], [0.46, 0.4], [0, 0.4]]),
  }, 0.07);
  stem = tint(stem, fromSide([[-9, -0.82], [9, -0.58], [9, -9], [-9, -9]]), accent);
  stem = plate(stem, only(fromFront([[-0.33, 0.56, 0.05], [0.33, 0.56, 0.05], [0.28, -0.5, 0.08], [-0.28, -0.5, 0.08]]), half(0, 0, -1, -1.2)), 0.07, { c: 0.035 });
  b.armor("pelvis", stem, { mat: main, name: "stem" });
  b.frame("pelvis", move(spin(mooringRing(0.3, 0.075, { lean: 0.1 }), 4), 0, 0.2, 2.12), { h: 0.02, name: "buckle" });
}

function skirts(b: Blueprint): void {
  let f: Solid = views({
    front: poly([[-0.52, 0.24, 0.1], [0.84, 0.24, 0.1], [1.04, -0.46, 0.2], [0.94, -1.3, 0.15], [0.6, -1.84, 0.12], [-0.3, -1.84, 0.12], [-0.56, -1.3, 0.15], [-0.56, -0.46, 0.2]]),
    side: poly([[-0.14, 0.24], [0.16, 0.24, 0.08], [0.36, -0.4, 0.3], [0.34, -1.3, 0.3], [0.1, -1.84, 0.06], [-0.1, -1.84], [-0.1, -0.6]]),
  }, 0.07);
  f = groove(f, above(-1.24), { on: half(0, 0, -1, 0) });
  f = tint(f, below(-1.24), accent);
  f = plate(f, fromFront([[-0.38, 0.02, 0.08], [0.68, 0.02, 0.08], [0.8, -0.5, 0.1], [0.74, -1.04, 0.08], [-0.38, -1.04, 0.08]], 0, 9), 0.09, { c: 0.045 });
  f = tint(f, half(0, 0, 1, -0.02), frame);
  const lie = (s: Solid): Solid => turn(s, 0.14, 0.22, 0);
  b.armor("skirtF", lie(f), { mat: main, name: "front" });
  b.frame("skirtF", add(
    lie(bolts([0, 0.02, 1], [[-0.24, -0.13, 0.42], [0.58, -0.13, 0.42], [-0.24, -0.89, 0.46], [0.62, -0.89, 0.46]], 0.075, 0.05)),
    paint(add(move(cyl(0.17, -0.56, 0.72, "x", 0.03), 0, 0.14, -0.08), move(box(0.5, 0.06, 0.06, 0.02), 0.1, -1.3, -0.16)), frame),
  ), { h: 0.02, name: "hinge" });

  let c: Solid = views({
    side: poly([[-1.3, 0.44, -0.12], [1.22, 0.44, -0.12], [1.56, -0.36], [1.34, -1.72, -0.16], [-1.22, -1.86, -0.16], [-1.62, -0.46]]),
    front: poly([[0.02, 0.44], [0.4, 0.44, -0.1], [0.9, -0.5, 0.1], [1.0, -1.56], [0.94, -1.8, 0.08], [0.62, -1.9], [0.5, -0.6]]),
  }, 0.1);
  c = sink(c, fromSide([[-0.62, -0.1, 0.08], [0.5, -0.1, 0.08], [0.5, -1.08, 0.08], [-0.62, -1.08, 0.08]], 0, 9), 0.2, { mat: second, c: 0.04 });
  c = plate(c, add(above(0.2), below(-1.5)), 0.05, { c: 0.025, mat: trim });
  c = tint(c, fromSide([[-9, -1.2], [9, -1.14], [9, -1.38], [-9, -1.46]]), accent);
  b.armor("skirtS", c, { mat: second, name: "curb" });
  b.frame("skirtS", add(
    move(spin(facing(mooringRing(0.34, 0.08, { lean: 0.24 }), 90), 0, 0, -18), 0.68, -0.24, -0.06),
    paint(move(cyl(0.24, -0.7, 0.7, "z", 0.03), 0.02, 0.12, 0), steel),
  ), { h: 0.02, name: "ring" });

  let k: Solid = views({
    front: mirrored([[0, 0.3], [1.44, 0.3, 0.12], [1.86, -0.5, 0.25], [1.4, -1.5, 0.16], [0, -1.62]]),
    side: poly([[-0.1, 0.34], [-0.5, 0.32, 0.1], [-0.96, -0.5, 0.3], [-1.02, -1.3, 0.15], [-0.8, -1.62, 0.08], [-0.5, -1.62], [-0.34, -0.6]]),
  }, 0.08);
  k = groove(k, sym(fromFront([[0.66, -9], [0.66, 9], [9, 9], [9, -9]])), { on: half(0, 0, 1, -0.4) });
  k = tint(k, below(-1.18), accent);
  k = groove(k, above(-1.18), { on: half(0, 0, 1, -0.4) });
  k = louver(k, fromFront([[-0.42, -0.04, 0.05], [0.42, -0.04, 0.05], [0.42, -0.72, 0.05], [-0.42, -0.72, 0.05]], -3, -0.3), move(spin(blades([0, 0, 0], [0.5, 0.03, 0.2], 0.16, 4, -30), 26), 0, -0.38, -0.84), { deep: 0.2, slat: steel });
  b.armor("skirtB", k, { mat: main, name: "rear" });
  b.frame("skirtB", sym(aim(add(bell(0.42, 0.7, { hoops: 1, petals: 10, lip: trim }), paint(add(cyl(0.34, 0, 0.5, "y", 0.04), cyl(0.44, 0.1, 0.26, "y", 0.03)), frame)), [0, 0.862, 0.507], [0.72, -1.1, -0.6])), { h: 0.022, name: "engines" });
  b.nozzle("skirtB", [0.72, -1.7, -0.95], [0, -0.85, -0.5], 0.42, "back");
  b.nozzle("skirtB", [-0.72, -1.7, -0.95], [0, -0.85, -0.5], 0.42, "back");
}

function turret(b: Blueprint): void {
  let s: Solid = views({
    front: poly([[0.14, -1.2], [0.5, -1.64, 0.08], [2.16, -1.64, 0.1], [2.44, -1.2, 0.1], [2.42, -0.3, 0.3], [2.0, 0.72, 0.4, 0.03], [1.3, 1.24, 0.3], [0.4, 1.26, 0.2], [0.14, 1.0]]),
    side: poly([[-1.6, -1.64, 0.1], [1.52, -1.64, 0.1], [1.86, -1.1, 0.15], [1.8, -0.3, 0.2], [0.98, 1.08, 0.2], [0.6, 1.26, 0.12], [-0.8, 1.26, 0.2], [-1.6, 0.8, 0.35, 0.03], [-1.94, -0.2, 0.3], [-1.92, -1.2, 0.15]]),
    top: poly([[0.14, 1.7], [1.5, 1.86, 0.3], [2.3, 1.2, 0.4, 0.03], [2.46, 0.0], [2.3, -1.3, 0.45, 0.03], [1.3, -1.94, 0.3], [0.14, -1.7]]),
  }, 0.08);
  s = tint(s, between(-0.92, -0.62), accent);
  s = groove(s, [above(-0.55)], { w: 0.07 });
  s = plate(s, only(fromFront([[0.56, 0.9, 0.12], [1.5, 0.9, 0.12], [1.96, 0.0, 0.12], [1.9, -0.3, 0.08], [0.5, -0.3, 0.08]]), half(0, 0, -1, -0.3)), 0.11, { c: 0.055 });
  s = plate(s, only(fromSide([[-0.84, 0.76, 0.12], [0.7, 0.76, 0.12], [1.04, -0.3, 0.1], [-1.1, -0.3, 0.1]]), half(-1, 0, 0, -1.4)), 0.08, { c: 0.045 });
  s = groove(s, fromTop([[0.52, 0.42, 0.1], [1.24, 0.42, 0.1], [1.24, -0.62, 0.1], [0.52, -0.62, 0.1]], 1, 9));
  s = plate(s, between(-1.54, -1.04), 0.2, { c: 0.11, mat: rubber });
  s = groove(s, above(-1.29), { w: 0.1, deep: 0.05, on: between(-1.5, -1.1) });
  s = cut(s, move(box(1.08, 1.36, 1.26, 0.3), 0.98, -1.2, 0), { c: 0.05, mat: dark });
  b.armor("pauldron", s, { mat: main, name: "gunhouse", marks: [{ key: "num/k/03", at: [1.2, 0.36, 1.5], n: [0, 0.5, 0.86], w: 0.62 }] });
  b.frame("pauldron", add(
    paint(add(move(cyl(0.72, -0.1, 0.5, "x", 0.05), 0, -0.6, 0), move(box(0.86, 0.16, 0.86, 0.04), 1.06, 0.2, 0)), frame),
    ...[-0.62, 0.62].map((z) => paint(move(box(0.07, 0.5, 0.14, 0.03), 2.2, -0.9, z), frame)),
    bolts([0.9, 0.42, 0], [[2.29, 0.42, 0.5], [2.29, 0.42, -0.62]], 0.1, 0.06),
    bolts([0, 0.51, 0.86], [[0.78, 0.63, 1.38], [1.52, 0.63, 1.38]], 0.09, 0.06),
    bolts([0, 0.1, 1], [[0.74, -0.12, 1.93], [1.7, -0.12, 1.86]], 0.09, 0.06),
    move(spin(facing(mooringRing(0.36, 0.085, { lean: 0.1 }), 90), 0, 0, 12), 2.5, 0.12, -0.05),
  ), { h: 0.022, name: "fittings" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(lathe(poly([[0, -0.78], [0.56, -0.78, 0.05], [0.9, -0.36, 0.15], [0.94, 0.14, 0.15], [0.72, 0.58, 0.1], [0, 0.7]]), "x"), frame),
    paint(limb([{ y: -2.2, w: 0.5, f: 0.56, b: -0.56, c: 0.14, x: 0.2 }, { y: -1.2, w: 0.56, f: 0.62, b: -0.62, c: 0.16, x: 0.13 }, { y: -0.2, w: 0.58, f: 0.6, b: -0.6, c: 0.18 }]), frame),
    piston([0.12, -0.5, -0.82], [0.22, -2.1, -0.72], 0.14),
    hose([[-0.4, -0.6, -0.56], [-0.62, -1.1, -0.72], [-0.5, -1.7, -0.7], [-0.3, -2.1, -0.6]], 0.1),
  ), { name: "bone" });
  let u: Solid = lathe(poly([[0, -1.86], [0.84, -1.86, 0.06], [0.98, -1.68, 0.05], [0.98, -0.9, 0.1], [0.78, -0.66, 0.08], [0, -0.66]]), "y");
  u = plate(move(u, 0.14, 0, 0.02), between(-1.36, -1.14), 0.06, { c: 0.03, mat: trim });
  u = cut(u, prism(rect(0.6, 0.66, 0.14, 0.14, 0), "y"), { mat: dark });
  b.armor("shoulder", u, { mat: second, name: "column" });

  b.frame("elbow", add(
    hub(0.78, 1.5, { mat: frame, cap: gun, n: 10 }),
    paint(add(cyl(0.83, -0.14, 0.14, "x", 0.03), move(box(0.2, 0.1, 0.12, 0.02), 0, 0, -0.84)), gun),
    paint(limb([{ y: -2.55, w: 0.48, f: 0.52, b: -0.52, c: 0.12 }, { y: -0.5, w: 0.56, f: 0.6, b: -0.6, c: 0.14 }, { y: 0.1, w: 0.4, f: 0.46, b: -0.46, c: 0.12 }]), frame),
  ), { name: "bone" });
  let e: Solid = views({
    front: poly([[-0.86, -2.5, -0.08], [0.98, -2.5, -0.1], [1.22, -2.14, 0.05], [1.28, -0.96, 0.05], [1.02, -0.5, -0.12], [-0.66, -0.5, -0.12], [-0.92, -0.92], [-0.92, -2.1]]),
    side: poly([[-1.0, -2.5, -0.1], [0.92, -2.5, -0.1], [1.2, -2.0], [1.28, -1.0], [0.98, -0.5, -0.12], [-0.98, -0.5, -0.12], [-1.34, -1.0], [-1.24, -2.0]]),
    top: poly([[-0.6, 1.24], [0.82, 1.3], [1.3, 0.82], [1.3, -0.92], [0.82, -1.36], [-0.6, -1.3], [-0.92, -0.9], [-0.92, 0.86]]),
  }, 0.09);
  e = plate(e, between(-0.98, -0.62), 0.08, { c: 0.04, mat: second });
  e = tint(e, between(-0.9, -0.72), accent);
  e = plate(e, below(-2.16), 0.05, { c: 0.03, mat: trim });
  e = plate(e, only(add(prism(rect(0.13, 0.13, 0, 1.06, 1.06), "y"), prism(rect(0.13, 0.13, 0, 1.06, -1.14), "y")), between(-2.18, -0.98)), 0.05, { c: 0.02, mat: trim });
  e = cut(e, prism(rect(0.54, 0.6, 0.12, 0, -0.02), "y"), { mat: dark });
  e = cut(e, move(box(2, 0.6, 0.86, 0.1), 0, 0.02, 0.9), { c: 0.05, mat: dark });
  b.armor("elbow", e, { mat: second, name: "wharf", marks: [{ key: "arrow/k", at: [0.24, -1.56, 1.3], n: [0, 0, 1], w: 0.32, turn: 180 }] });
  const piles = [-0.72, 0, 0.62].map((z) => move(spin(facing(archFender(0.27, 0.56, { high: 0.36 }), 90), 0, 0, 3), 1.24, -1.56, z - 0.02));
  b.armor("elbow", add(...piles), { mat: rubber, h: 0.022, name: "fenders" });
  hand(b, { k: 1.3, back: main, knuckle: gun });
}

function carriage(b: Blueprint): void {
  const at = (s: Solid): Solid => move(s, 3.7, 6.05, -1.5);
  b.frame("chest", sym(add(
    paint(limb([{ y: 2.5, w: 0.74, f: -0.62, b: -1.9, c: 0.24, x: 2.24 }, { y: 3.2, w: 0.72, f: -0.66, b: -1.9, c: 0.24, x: 2.42 }, { y: 4.0, w: 0.68, f: -0.84, b: -2.1, c: 0.26, x: 3.24 }, { y: 4.42, w: 0.86, f: -0.68, b: -2.32, c: 0.3, x: 3.64 }], { round: true }), gun),
    paint(move(cyl(1.02, 4.36, 4.54, "y", 0.03), 3.7, 0, -1.5), trim),
    paint(move(around(move(cyl(0.06, 4.5, 4.6, "y", 0.012), 0, 0, 0.92), "y", 14), 3.7, 0, -1.5), steel),
    paint(move(cyl(0.84, 4.5, 4.76, "y", 0.03), 3.7, 0, -1.5), gun),
    ...[-1, 1].map((k) => at(paint(add(
      extrude(cut2(poly([[-0.66, -1.36, 0.06], [0.66, -1.36, 0.06], [0.3, 0.12, 0.1], [0.22, 0.28, 0.1], [-0.22, 0.28, 0.1], [-0.3, 0.12, 0.1]]), poly([[-0.3, -1.1, 0.06], [0.3, -1.1, 0.06], [0.14, -0.44, 0.08], [-0.14, -0.44, 0.08]])), "x", k * 0.8, k * 0.98, 0.03),
      cyl(0.3, k * 0.74, k * 1.06, "x", 0.03),
    ), gun))),
    hose([[1.96, 3.1, -1.86], [2.2, 3.9, -2.3], [2.74, 4.5, -2.5], [3.2, 4.72, -2.1]], 0.13),
  )), { name: "pedestal" });
}

const barrel = (): Solid => {
  const tubeLine = lathe(poly([[0, -1.24], [0.43, -1.24, 0.03], [0.43, 1.5, 0.03], [0.38, 1.6], [0.36, 2.62], [0.4, 2.68, 0.02], [0.4, 2.92, 0.02], [0.33, 2.98], [0.25, 6.3, 0.5], [0.27, 6.66, 0.1], [0.37, 6.94, 0.03], [0.37, 7.28, 0.04], [0.15, 7.28, 0.03], [0.15, 5.6], [0, 5.6]]), "z");
  let s: Solid = tint(paint(tubeLine, gun), lathe(poly([[0, 5.4], [0.17, 5.4], [0.17, 7.26], [0, 7.26]]), "z"), dark);
  s = tint(s, half(0, 0, -1, -6.93), iron);
  return tint(s, prism(rect(9, 9), "z", 2.66, 2.94), accent);
};

const breech = (k: number): Solid => add(
  paint(views({ front: poly([[-0.42, -0.36, -0.12], [0.42, -0.36, -0.12], [0.42, 0.4, -0.14], [-0.42, 0.4, -0.14]]), side: poly([[-1.72, -0.36], [-1.0, -0.36], [-1.0, 0.4], [-1.72, 0.4]]) }, 0.05), gun),
  paint(cyl(0.31, -1.86, -1.6, "z", 0.03), steel),
  paint(cyl(0.13, -1.98, -1.8, "z", 0.02), steel),
  paint(around(move(box(0.05, 0.03, 0.04), 0.27, 0, -1.86), "z", 6), dark),
  paint(add(move(cyl(0.05, -0.42, 0.42, "y", 0.01), k * 0.45, 0, -1.7), tube([[k * 0.1, 0.02, -1.94], [k * 0.34, -0.1, -2.0], [k * 0.36, -0.46, -2.02]], 0.045), move(ball(0.08), k * 0.36, -0.48, -2.02)), steel),
);

function battery(b: Blueprint): void {
  const two = (s: (k: number) => Solid): Solid => add(move(s(-1), -0.36, 0.4, 0), move(s(1), 0.56, 0.4, 0));
  b.armor("cannon", two(barrel), { mat: gun, h: 0.022, name: "barrels" });
  b.frame("cannon", two(breech), { h: 0.02, name: "breeches" });
  const outer = views({
    front: mirrored([[0, -0.86], [0.92, -0.86, 0.14], [1.14, -0.5, 0.2], [1.14, 0.74, 0.3, 0.02], [0.86, 1.34, 0.25], [0, 1.44]]),
    side: poly([[-9, -0.86], [1.12, -0.86, 0.12], [1.74, -0.14, 0.3, 0.02], [1.56, 0.8, 0.35, 0.03], [0.96, 1.36, 0.25], [0.2, 1.44], [-9, 1.44]]),
    top: mirrored([[0, 1.8], [0.62, 1.66, 0.25, 0.02], [1.14, 1.0, 0.3, 0.03], [1.14, -9], [0, -9]]),
  }, 0.06);
  const flank = fromSide([[-0.36, -0.86], [9, -0.86], [9, 9], [-1.24, 9], [-1.24, 1.0, 0.14], [-0.94, 0.62, 0.3], [-0.36, 0.1, 0.3]]);
  let s: Solid = meet(shell(outer, 0.13, accent), flank, 0.03);
  s = plate(s, only(fromSide([[0.3, -0.62, 0.1], [9, -0.62], [9, 1.02], [0.3, 1.02, 0.1]]), half(-1, 0, 0, -0.9)), 0.05, { c: 0.025 });
  s = cut(s, add(...[-0.46, 0.46].map((x) => move(box(0.5, 0.52, 2, 0.12), x, 0.4, 1.6))), { c: 0.03, mat: dark });
  s = cut(s, move(box(0.12, 0.05, 1, 0.02), 0, 1.12, 1.4), { mat: dark });
  s = tint(s, only(fromSide([[-0.62, 0.9], [-0.28, 0.9], [-0.28, 9], [-0.62, 9]]), none(grow(outer, -0.06))), accent);
  b.armor("cannon", move(s, 0.1, 0, 0), { mat: main, h: 0.022, name: "shield", marks: [{ key: "text/k/BLD 03", at: [1.24, 0.1, 0.78], n: [1, 0, 0], w: 0.6 }] });
  const teeth = Array.from({ length: 17 }, (_, i) => {
    const a = deg(-140 + i * 6.25);
    return move(turn(box(0.13, 0.05, 0.035), -a, 0, 0), 0.1, Math.sin(a) * 1.13, Math.cos(a) * 1.13);
  });
  b.frame("cannon", add(
    paint(cyl(0.19, -0.92, 1.12, "x", 0.03), steel),
    paint(views({ front: poly([[-0.72, -0.34, -0.1], [0.92, -0.34, -0.1], [0.92, 0.12], [-0.72, 0.12]]), side: poly([[-1.16, -0.1], [-0.9, -0.34], [1.9, -0.34, -0.1], [2.3, -0.1], [2.3, 0.12], [-1.16, 0.12]]) }, 0.05), frame),
    paint(only(extrude(cut2(circle(1.12), circle(0.86)), "x", 0.02, 0.18, 0.02), fromSide([[0, 0], [-1.2, -0.9], [-1.2, -9], [1.0, -9], [1.0, -1.05]])), gun),
    paint(add(...teeth), steel),
    ...[0.1].map((x) => paint(add(move(cyl(0.17, -0.7, 2.2, "z", 0.03), x, 0.86, 0), move(cyl(0.2, 2.0, 2.24, "z", 0.03), x, 0.86, 0), move(cyl(0.21, -0.72, -0.5, "z", 0.03), x, 0.86, 0)), frame)),
    paint(move(cyl(0.08, 2.2, 2.86, "z"), 0.1, 0.86, 0), steel),
    paint(move(box(0.5, 0.2, 0.1, 0.03), 0.1, 0.76, 2.8), gun),
    paint(add(move(cyl(0.14, -0.4, 2.3, "z", 0.03), -0.2, -0.36, 0), move(cyl(0.14, -0.4, 2.3, "z", 0.03), 0.4, -0.36, 0)), gun),
    move(facing(add(paint(ring(0.3, 0.035, "z"), steel), paint(around(move(box(0.14, 0.03, 0.025), 0.15, 0, 0), "z", 4), steel), paint(cyl(0.06, -0.3, 0.06, "z", 0.01), gun)), -90), -0.98, -0.12, -0.62),
  ), { h: 0.022, name: "cradle" });
  b.muzzles.cannonL = { bone: "cannonL", at: [0.1, 0.4, 7.3] };
  b.muzzles.cannonR = { bone: "cannonR", at: [-0.1, 0.4, 7.3] };
}

function caisson(b: Blueprint): void {
  const mid = (s: Solid): Solid => move(s, TANK[0], 0, TANK[1]);
  let s: Solid = lathe(poly([[0, -1.94], [0.7, -1.94], [1.04, -1.7, -0.08], [1.04, -1.32, -0.05], [0.96, -1.24], [0.96, 2.52, -0.08], [0, 2.52]]), "y");
  s = plate(s, between(1.86, 2.34), 0.07, { c: 0.035, mat: trim });
  s = tint(s, between(1.36, 1.7), accent);
  s = plate(s, between(-0.7, -0.44), 0.12, { c: 0.07, mat: rubber });
  s = cut(s, move(cyl(0.8, 2.36, 4), 0, 0, 0), { mat: dark, c: 0.04 });
  s = plate(s, only(prism(rect(0.11, 3, 0, -0.62, -3), "y"), between(-1.2, 1.9)), 0.04, { c: 0.02, mat: trim });
  b.armor("pack", mid(s), {
    mat: second, name: "caisson", marks: [
      { key: "text/k/BOLLARD", at: [TANK[0], 1.53, TANK[1] - 1], n: [0, 0, -1], w: 1.06 },
      { key: "draft/k/8", at: [TANK[0] + 0.02, 0.58, TANK[1] - 1], n: [0, 0, -1], w: 0.27 },
    ],
  });
  const cells = [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]] as const;
  b.frame("pack", mid(add(
    ...cells.map(([x, z]) => move(add(
      paint(cut(cyl(0.34, 2.2, 3.0, "y", 0.03), cyl(0.27, 2.3, 4, "y")), gun),
      paint(cyl(0.375, 2.68, 2.84, "y", 0.03), steel),
      paint(cut(cyl(0.34, 2.68, 3.02, "y", 0.03), cyl(0.27, 2.3, 4, "y")), gun),
      paint(lathe(poly([[0, 2.2], [0.23, 2.2], [0.23, 2.62], [0.14, 2.82, 0.08], [0.0, 2.92]]), "y"), accent),
      paint(lathe(poly([[0, 2.75], [0.17, 2.75], [0.12, 2.87, 0.08], [0.0, 2.94]]), "y"), red),
    ), x, 0, z)),
    paint(cyl(0.12, 2.3, 2.7, "y", 0.02), frame),
    around(move(paint(cyl(0.07, 2.02, 2.18, "z", 0.012), steel), 0, 0, 0), "y", 1),
  )), { h: 0.02, name: "tubes" });
  const rung = (i: number): Solid => move(box(0.2, 0.032, 0.032, 0.01), 0, -0.98 + i * 0.29, 0.22);
  const ladder = add(...Array.from({ length: 9 }, (_, i) => rung(i)), sym(add(
    move(box(0.035, 1.34, 0.045, 0.012), 0.22, 0.18, 0.22),
    ...[-0.86, 0.3, 1.4].map((y) => move(box(0.03, 0.045, 0.14, 0.01), 0.22, y, 0.1)),
  )));
  b.frame("pack", mid(facing(move(paint(ladder, steel), 0, 0, 0.94), 118)), { h: 0.02, name: "ladder" });
  b.frame("pack", add(
    aim(add(bell(0.58, 1.0, { lip: trim, hoops: 2 }), paint(add(cyl(0.44, 0, 0.5, "y", 0.05), cyl(0.58, 0.12, 0.32, "y", 0.04)), frame)), [0, 0.94, 0.34], [0.24, -1.9, -0.61]),
      ), { name: "engine" });
  b.nozzle("pack", [0.24, -2.85, -0.95], [0, -0.94, -0.34], 0.58, "back");
  b.muzzles.podL = { bone: "packL", at: [0.26, 3.2, -0.5] };
  b.muzzles.podR = { bone: "packR", at: [-0.26, 3.2, -0.5] };
}

function mortar(b: Blueprint): void {
  const lean = (s: Solid): Solid => aim(s, [0, 2.4, -0.43], [0, 3.02, -1.86]);
  let s: Solid = lathe(poly([[0, -0.5], [0.52, -0.5, 0.1], [0.6, -0.1], [0.6, 0.86], [0.54, 0.92], [0.54, 1.84], [0.6, 1.92, 0.03], [0.64, 2.06, 0.04], [0.64, 2.34, 0.05], [0.43, 2.4, 0.04], [0.4, 0.7], [0, 0.7]]), "y");
  s = plate(s, add(between(0.98, 1.1), between(1.5, 1.62)), 0.04, { c: 0.02, mat: steel });
  s = tint(s, lathe(poly([[0, 0.6], [0.44, 0.6], [0.45, 2.36], [0, 2.36]]), "y"), dark);
  s = tint(s, between(2.1, 2.3), accent);
  b.armor("chest", lean(s), { mat: iron, h: 0.022, name: "mortar" });
  b.frame("chest", add(
    lean(add(paint(cyl(0.2, -0.86, 0.86, "x", 0.03), steel), ...[-1, 1].map((k) => paint(move(box(0.07, 0.42, 0.34, 0.03), k * 0.72, -0.18, 0), frame)))),
    paint(sym(tube([[0.44, 3.0, -2.36], [0.5, 2.2, -2.62], [0.44, 1.5, -2.6]], 0.09)), gun),
    move(aim(add(lay(0.36, 0.09, [0, 0.15, 0.3], { turns: 4 }), move(lay(0.38, 0.09, [0.08, 0.23], { turns: 4 }), 0.03, 0, -0.03)), [0, 0.1, -1], [0, 0, 0]), 0, 1.66, -2.5),
    paint(move(add(cyl(0.09, -2.9, -2.2, "z", 0.02), move(cyl(0.15, -2.98, -2.88, "z", 0.02), 0, 0, 0)), 0, 1.98, 0), iron),
    chain([[-0.38, 2.36, -2.42], [-0.3, 1.2, -2.72], [0, 0.9, -2.76], [0.3, 1.2, -2.72], [0.38, 2.36, -2.42]], 1),
  ), { h: 0.02, name: "mortar bed" });
  b.muzzles.mortar = { bone: "chest", at: [0, 5.4, -2.3] };
}

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(lathe(poly([[0, -0.72], [0.56, -0.72, 0.06], [0.9, -0.3, 0.14], [0.92, 0.2, 0.14], [0.7, 0.58, 0.08], [0, 0.66]]), "x"), frame),
    paint(limb([{ y: -2.45, w: 0.54, f: 0.62, b: -0.56, c: 0.14, x: 0.12 }, { y: -1.4, w: 0.66, f: 0.74, b: -0.68, c: 0.18, x: 0.06 }, { y: -0.2, w: 0.66, f: 0.68, b: -0.68, c: 0.18 }]), frame),
    ...[-0.24, 0.42].map((x) => piston([x, -1.3, -0.8], [x, -2.36, -0.72], 0.14)),
  ), { name: "bone" });
  let t: Solid = views({
    front: poly([[-0.72, -1.9, 0.1], [0.92, -2.06, 0.12], [1.26, -1.5, 0.15], [1.28, -0.7, 0.2], [0.94, -0.28, 0.12], [-0.6, -0.28, 0.12], [-0.92, -0.7, 0.2], [-0.94, -1.5, 0.15]]),
    side: poly([[-0.76, -1.36, 0.2], [0.3, -1.9, 0.3], [1.02, -1.98, 0.12], [1.34, -1.5, 0.15], [1.36, -0.8, 0.25], [0.9, -0.28, 0.12], [-0.7, -0.28, 0.12], [-1.08, -0.6, 0.15], [-1.08, -1.1, 0.12]]),
    top: poly([[-0.66, 1.2, 0.1], [0.9, 1.34, 0.12], [1.28, 0.86, 0.12], [1.28, -0.7, 0.12], [0.84, -1.12, 0.12], [-0.66, -1.06, 0.1], [-0.96, -0.7, 0.1], [-0.96, 0.84, 0.1]]),
  }, 0.08);
  t = plate(t, only(fromFront([[-0.56, -0.56, 0.1], [0.8, -0.56, 0.1], [0.9, -1.1, 0.1], [0.72, -1.74, 0.1], [-0.52, -1.66, 0.1]]), half(0, 0, -1, -0.7)), 0.09, { c: 0.045 });
  t = groove(t, fromSide([[0.2, -9], [0.2, 9], [9, 9], [9, -9]]), { on: half(-1, 0, 0, -0.9) });
  t = tint(t, only(fromFront([[-9, -1.36], [9, -1.5], [9, -9], [-9, -9]]), half(-1, 0, 0, -1.16)), accent);
  t = cut(t, prism(rect(0.66, 0.72, 0.14, 0.08, 0.04), "y"), { mat: dark });
  t = cut(t, move(cyl(1.02, -9, 9, "x"), 0, 0.06, 0), { c: 0.05, mat: dark });
  b.armor("hip", t, { mat: main, name: "thigh" });
  b.frame("hip", add(
    aim(eyebolt(0.12), [1, 0.1, 0], [1.29, -0.92, 0.6], [0, 1, 0]),
    aim(eyebolt(0.12), [1, 0.1, 0], [1.29, -0.92, -0.42], [0, 1, 0]),
  ), { h: 0.02, name: "lugs" });
}

function shin(b: Blueprint): void {
  b.frame("knee", add(
    hub(0.84, 1.66, { mat: frame, cap: gun, n: 10 }),
    paint(limb([{ y: -2.6, w: 0.6, f: 0.62, b: -0.68, c: 0.14 }, { y: -1.0, w: 0.72, f: 0.82, b: -0.86, c: 0.18 }, { y: 0.1, w: 0.5, f: 0.55, b: -0.55, c: 0.14 }]), frame),
    ...[-0.44, 0.44].map((x) => piston([x, -0.4, -0.98], [x, -1.9, -0.94], 0.17)),
  ), { name: "bone" });
  const cone = aim(lathe(poly([[0, -0.1], [0.92, -0.1, 0.05], [0.92, 0.16, 0.05], [0.62, 1.12, -0.07], [0, 1.12]]), "y"), [0, 0.14, 1], [0.02, -0.04, 0.82]);
  let k: Solid = weld(0.2, cone, views({ front: mirrored([[0, -1.0], [0.6, -1.0, 0.1], [0.84, -0.4, 0.2], [0.84, 0.3, 0.2], [0.56, 0.72, 0.12], [0, 0.72]]), side: poly([[0.72, -1.0], [1.12, -0.96, 0.1], [1.26, -0.3, 0.2], [1.2, 0.4, 0.2], [0.98, 0.72, 0.1], [0.72, 0.7]]) }, 0.06));
  k = tint(k, half(0, -0.14, -1, -1.62), trim);
  b.armor("knee", k, { mat: second, name: "kneecap" });
  b.frame("knee", aim(add(paint(cyl(0.34, -0.1, 0.05, "y", 0.02), trim), paint(cut(cyl(0.2, 0, 0.1, "y", 0.02), cyl(0.1, 0.02, 1)), iron)), [0, 0.14, 1], [0.02, 0.115, 1.93]), { h: 0.018, name: "knee pin" });
  let g: Solid = views({
    front: mirrored([[0, -1.72], [0.56, -1.72, 0.08], [0.72, -1.1, 0.12], [0.7, -0.62, 0.1], [0, -0.62]]),
    side: poly([[0.6, -1.72], [0.92, -1.7, 0.08], [0.98, -1.1, 0.15], [0.94, -0.62, 0.08], [0.6, -0.62]]),
  }, 0.06);
  g = groove(g, half(1, 0, 0, 0));
  b.armor("knee", g, { mat: main, name: "greave" });
  b.frame("knee", add(...[1.0, -1.15].map((z) => aim(add(bell(0.32, 0.5, { petals: 8, hoops: 1 }), paint(cyl(0.26, 0, 0.6, "y", 0.03), frame)), [-0.2, 0.96, z * 0.1], [0.85, -2.52, z * 1.05]))), { h: 0.022, name: "verniers" });
  for (const z of [1.0, -1.15]) b.nozzle("knee", [0.95, -3.0, z], [0.2, -0.96, z * -0.1], 0.32, "leg");
}

function quay(b: Blueprint): void {
  const x = 0.12, w = 1.46;
  let s: Solid = views({
    front: poly([[x - w * 0.95, -2.46, -0.08], [x + w, -2.46, -0.08], [x + w * 0.96, -1.3], [x + w * 0.82, -0.9, -0.12], [x - w * 0.78, -0.9, -0.12], [x - w * 0.92, -1.3]]),
    side: poly([[-1.96, -2.46, -0.08], [0.72, -2.46], [1.64, -2.12, -0.06], [1.58, -1.3], [1.36, -0.9, -0.12], [-1.5, -0.9, -0.12], [-1.86, -1.3]]),
    top: poly([[x - w * 0.62, 1.66], [x + w * 0.66, 1.66], [x + w, 1.14], [x + w, -1.44], [x + w * 0.66, -1.96], [x - w * 0.62, -1.96], [x - w * 0.95, -1.5], [x - w * 0.95, 1.18]]),
  }, 0.1);
  s = plate(s, between(-1.34, -1.04), 0.1, { c: 0.05, mat: second });
  s = tint(s, between(-1.29, -1.1), accent);
  s = plate(s, fromSide([[-9, -2.26], [0.66, -2.26], [1.6, -1.93], [9, -1.93], [9, -9], [-9, -9]]), 0.07, { c: 0.035, mat: trim });
  const slit = (h: number): Solid => prism(rect(0.1, h, 0.06, 0, -1.46 - h), "x", -9, 9);
  const along = (axis: "x" | "z", u: number, h = 0.34): Solid => (axis === "x" ? move(slit(h), 0, 0, u) : move(facing(slit(h), 90), u, 0, 0));
  const flanks = only(add(...[-1.24, -0.88, -0.52, -0.16, 0.2, 0.56, 0.92].map((u) => along("x", u))), add(half(1, 0, 0, x - 1.08), half(-1, 0, 0, -x - 1.08)));
  const rear = only(add(...[-0.72, -0.36, 0, 0.36, 0.72].map((u) => along("z", u + x))), half(0, 0, 1, -1.5));
  const prow = only(add(...[-0.78, 0.78].map((u) => along("z", u + x, 0.2))), half(0, 0, -1, -1.2));
  s = sink(s, add(flanks, rear, prow), 0.17, { mat: dark, c: 0.035 });
  s = cut(s, prism(rect(0.92, 1.03, 0.36, 0.02, 0.0), "y", -1.7, 0), { mat: dark, c: 0.05 });
  s = cut(s, prism(rect(1.08, 1.42, 0.3, 0.08, -0.14), "y", -4, -1.6), { mat: dark, c: 0.05 });
  b.armor("gaiter", s, { mat: second, name: "slit caisson" });
  b.armor("gaiter", move(spin(archFender(0.4, 0.42, { high: 0.36 }), -4), x, -1.6, 1.59), { mat: rubber, h: 0.022, name: "bumper" });
  b.frame("gaiter", add(
    ...[[-0.86, 1.2], [1.0, 1.2], [-0.86, -1.44], [1.0, -1.44]].map(([u, v]) => aim(eyebolt(0.1), [0, 1, 0], [u! + 0.05, -0.9, v!], [1, 0, 0])),
  ), { h: 0.02, name: "lifting eyes" });
}

const leg = (l: number, r0: number, r1: number): Solid => lathe(poly([[0, -0.3], [r0 * 1.04, -0.3], [r1, l, -0.07], [0, l]]), "y");
const foreAxis = (k: number): [V3, V3] => [[k * 0.42, -0.03, 1], [k * 0.34, -0.06, 0.0]];

function tetrapod(b: Blueprint): void {
  b.frame("ankle", add(
    paint(lathe(poly([[0, -0.6], [0.4, -0.6, 0.06], [0.6, -0.26, 0.12], [0.6, 0.26, 0.12], [0.4, 0.6, 0.06], [0, 0.6]]), "x"), frame),
    paint(limb([{ y: -0.95, w: 0.6, f: 0.7, b: -0.7, c: 0.16 }, { y: -0.1, w: 0.5, f: 0.56, b: -0.56, c: 0.16 }], {}), frame),
    sym(add(piston([0.78, -0.3, 0.5], [0.72, 0.86, 0.38], 0.15), piston([0.78, -0.3, -0.56], [0.72, 0.86, -0.42], 0.15))),
  ), { name: "bone" });
  const up = lathe(poly([[0, -1.6], [1.2, -1.6], [1.18, -1.08], [0.92, -0.12, -0.08], [0, -0.12]]), "y");
  const back = aim(leg(1.92, 0.86, 0.58), [0, -0.02, -1], [0, -0.94, -0.24]);
  let h: Solid = meet(weld(0.14, up, back), meet(above(-1.44), half(0, 0, 1, 1.1)), 0.06);
  h = cut(h, prism(circle(0.68), "y", -0.8, 1), { mat: dark, c: 0.05 });
  h = plate(h, meet(half(0, 0, 1, -1.62), half(0, 0, -1, 1.9)), 0.05, { c: 0.025, mat: trim });
  h = plate(h, meet(between(-0.4, -0.22), prism(circle(1.12), "y")), 0.05, { c: 0.025, mat: trim });
  b.armor("ankle", h, { mat: second, name: "heel" });
  b.frame("ankle", paint(add(...[-1.6, -1.1, -0.5, 0.1, 0.7].map((z) => move(box(z < -1 ? 0.3 : 0.7, 0.07, 0.16, 0.03), 0, -1.45, z))), rubber), { h: 0.022, name: "soles" });
  const fore = (k: number): Solid => aim(leg(1.72, 0.7, 0.53), ...foreAxis(k));
  let t: Solid = meet(weld(0.12, fore(-1), fore(1)), meet(above(-0.59), half(0, 0, -1, 0.16)), 0.06);
  const band = (k: number): Solid => meet(aim(cyl(2, 1.14, 1.42), ...foreAxis(k)), half(-k, 0, 0, -0.08));
  t = plate(t, add(band(-1), band(1)), 0.05, { c: 0.025, mat: trim });
  t = groove(t, add(...[-1, 1].map((k) => aim(cyl(0.33, 1.5, 3), ...foreAxis(k)))), { w: 0.05, deep: 0.04 });
  b.armor("toe", t, { mat: second, name: "forelegs" });
  b.frame("toe", add(
    paint(move(cyl(0.28, -0.78, 0.78, "x", 0.04), 0, 0.04, 0.0), frame),
    ...[-1, 1].map((k) => paint(add(...[0.4, 0.85, 1.25].map((z) => move(box(0.28, 0.07, 0.15, 0.03), k * (0.36 + z * 0.42), -0.6, z))), rubber)),
  ), { h: 0.022, name: "pads" });
}

const strapped = (r: number, y: number, n = 6): Solid => add(turned([[r - 0.16, y - 0.09], [r + 0.03, y - 0.09, 0.015], [r + 0.03, y + 0.09, 0.015], [r - 0.16, y + 0.09]], trim), around(aim(hexNut(0.055), [0, 0, 1], [0, y, r + 0.03]), "y", n));

export function breaker(b: Blueprint): void {
  b.frame("bolt", turnZ(add(
    turned([[0, -1.9], [0.44, -1.9, 0.02], [0.66, -1.7, 0.03], [0.66, -1.42], [0, -1.42]], steel), tracer(0.17, -1.9),
    wrapped(0.68, -1.44, 0.66, { cols: 8, turns: 0.42, n: 3, ink: (c) => (c % 2 ? iron : main) }), strapped(0.68, -1.32), strapped(0.68, 0.56),
    turned([[0, 0.62], [0.68, 0.62], [0.68, 1.16, 0.14], [0.36, 2.2, 0.03], [0, 2.2]], second), turned([[0, 2.12], [0.27, 2.12], [0.27, 2.3, 0.02], [0.14, 2.48, 0.03], [0, 2.48]], trim),
  )), { h: 0.03, name: "breaker shell" });
}

export function roamer(b: Blueprint): void {
  b.frame("missile", turnZ(add(
    turned([[0, -1.46], [0.28, -1.46], [0.43, -1.1, 0.12], [0.43, 0.66], [0, 0.66]], main), turned([[0, 0.62], [0.43, 0.62], [0.43, 0.9], [0, 0.9]], accent), turned([[0, 0.88], [0.43, 0.88], [0.41, 1.3, 0.24], [0.25, 1.66, 0.02], [0, 1.66]], iron),
    turned([[0.17, 1.6], [0.27, 1.6], [0.26, 1.72, 0.02], [0.2, 1.76, 0.01], [0.17, 1.72]], steel), turned([[0, 1.6], [0.19, 1.6], [0.19, 1.7, 0, 0.04], [0, 1.86]], eye), turned([[0.36, -0.7], [0.455, -0.68, 0.01], [0.455, -0.54, 0.01], [0.36, -0.52]], iron),
    turned([[0.69, -1.68], [0.755, -1.68, 0.02], [0.8, -1.4, 0.02], [0.77, -1.02, 0.015], [0.73, -1.02, 0.015], [0.74, -1.4]], main), turned([[0.75, -1.3], [0.815, -1.29], [0.808, -1.17], [0.75, -1.16]], iron),
    paint(around(move(box(0.026, 0.2, 0.2, 0.01), 0, -1.32, 0.56), "y", 4, Math.PI / 4), frame), paint(around(extrude(poly([[0.4, -0.36], [0.58, -0.3, 0.02], [0.52, 0.42, 0.02], [0.4, 0.56]]), "x", -0.022, 0.022, 0.008), "y", 4), accent),
    turned([[0.16, -1.76], [0.25, -1.78, 0.01], [0.3, -1.42], [0.16, -1.42]], gun), turned([[0, -1.62], [0.2, -1.62], [0.2, -1.5], [0, -1.5]], heat),
  )), { h: 0.03, name: "roaming missile" });
}

export function keg(b: Blueprint): void {
  const end = add(turned([[0, 1.22], [0.56, 1.22], [0.56, 1.36, 0.02], [0.4, 1.4, 0.02], [0, 1.4]], trim), turned([[0, 1.36], [0.2, 1.36], [0.2, 1.52, 0.03], [0, 1.52]], steel), around(move(hexNut(0.06), 0, 1.37, 0.47), "y", 6));
  b.frame("lob", turnZ(add(
    turned([[0, -1.26], [0.84, -1.26], [0.88, -1.42, 0.02], [1.0, -1.42, 0.03], [1.06, -1.28, 0.05], [1.06, 1.28, 0.05], [1.0, 1.42, 0.03], [0.88, 1.42, 0.02], [0.84, 1.26], [0, 1.26]], main),
    ...[-0.72, 0.72].map((y) => turned([[0.98, y - 0.13], [1.13, y - 0.09, 0.04], [1.13, y + 0.09, 0.04], [0.98, y + 0.13]], iron)),
    wrapped(1.075, -0.38, 0.38, { cols: 16, turns: 0.1, n: 2, ink: (c) => (c % 2 ? iron : accent) }), end, turn(end, Math.PI, 0, 0),
    ...[1, -1].map((k) => paint(tube([[k * 1.02, -0.32, 0], [k * 1.3, -0.24, 0], [k * 1.36, 0, 0], [k * 1.3, 0.24, 0], [k * 1.02, 0.32, 0]], 0.055), steel)),
  )), { h: 0.03, name: "depth charge" });
}

export function boom(b: Blueprint): void {
  const posts = [-8.5, -2.86, 2.86, 8.5], bays = [-5.68, 0, 5.68];
  const beam = poly([[-0.56, -0.98], [0.56, -0.98], [0.56, -0.7], [0.17, -0.7], [0.17, 0.7], [0.56, 0.7], [0.56, 0.98], [-0.56, 0.98], [-0.56, 0.7], [-0.17, 0.7], [-0.17, -0.7], [-0.56, -0.7]]);
  const plank = extrude(poly([[-2.24, -2.12], [2.24, -2.12], [2.24, 2.12], [-2.24, 2.12]]), "z", -0.46, 0.46, 0.13);
  const pad = add(
    paint(extrude(poly([[-0.7, 0.4], [0.7, 0.4], [0.5, 0.92, 0.1], [-0.5, 0.92, 0.1]]), "y", 1.2, 15.4, 0.1), rubber),
    ...[3.2, 8.3, 13.4].map((y) => add(move(paint(box(0.62, 2.1, 0.08, 0.05), accent), 0, y, 0.98), ...[-1.5, 1.5].flatMap((v) => [-0.36, 0.36].map((x) => aim(hexNut(0.13), [0, 0, 1], [x, y + v, 1.06]))))),
  );
  const shore = (x: number): Solid => paint(add(
    tube([[x, 13.4, -0.9], [x, 0.3, -6.2]], 0.34), tube([[x, 6.6, -0.9], [x, 0.3, -3.6]], 0.24), move(box(0.9, 0.18, 1.7, 0.06), x, 0.18, -5.0), move(box(0.5, 0.7, 0.16, 0.04), x, 13.4, -0.98), move(box(0.42, 0.56, 0.16, 0.04), x, 6.6, -0.98),
  ), trim);
  const bitt = turned([[0, 18.7], [0.86, 18.7, 0.05], [0.86, 18.95, 0.05], [0.5, 19.06, 0.05], [0.44, 19.5, 0.1], [0.74, 19.78, 0.06], [0.7, 20.06, 0.12], [0, 20.16]], iron);
  b.frame("wall", add(
    paint(add(...posts.map((x) => move(extrude(beam, "y", 0, 17.7, 0.04), x, 0, 0))), main), ...bays.flatMap((x) => [0, 1, 2, 3].map((i) => paint(move(plank, x, 2.14 + i * 4.36, 0), second))),
    paint(move(box(8.4, 8.6, 0.2), 0, 8.7, 0), dark), paint(move(box(9.05, 0.62, 1.06, 0.1), 0, 18.16, 0), main),
    paint(add(...[1, -1].flatMap((s) => Array.from({ length: 9 }, (_, i) => {
      const x = -8.9 + i * 2.0;
      return extrude(poly([[x, 17.62], [x + 0.9, 17.62], [x + 1.7, 18.7], [x + 0.8, 18.7]]), "z", Math.min(s * 1.04, s * 1.085), Math.max(s * 1.04, s * 1.085));
    }))), iron),
    ...bays.map((x) => move(pad, x, 0, 0)), ...[4.18, 12.5].map((y) => paint(move(box(8.9, 0.32, 0.2, 0.05), 0, y, -0.86), trim)), ...[-5.68, 5.68].map(shore), ...[-5.68, 5.68].map((x) => move(bitt, x, 0, 0)),
    paint(add(...[-0.62, 0.62].map((x) => tube([[x, 0.4, -1.3], [x, 17.9, -1.3], [x, 19.2, -1.1], [x, 19.3, -0.5]], 0.09)), ...Array.from({ length: 13 }, (_, i) => move(cyl(0.065, -0.62, 0.62, "x"), 0, 1.2 + i * 1.32, -1.3))), accent),
    turned([[0, 18.7], [0.3, 18.7, 0.03], [0.24, 19.0], [0, 19.0]], gun), turned([[0, 18.96], [0.22, 18.96], [0.22, 19.36, 0.08], [0, 19.46]], eye),
  ), { h: 0.05, name: "boom" });
}

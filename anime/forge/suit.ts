import { Blueprint } from "../../tools/forge/blueprint.ts";
import { HARD, M, above, aim, bell, bellows, below, between, blades, bolts, fromFront, fromSide, fromTop, hand, hose, hub, louver, piston } from "../../tools/forge/kit.ts";
import { type Solid, type V3, add, around, ball, box, circle, cut, cut2, cyl, extrude, groove, half, lathe, limb, meet, mirrored, move, none, only, paint, plate, poly, prism, rect, ring, sink, spin, sym, tint, tube, turn, views, weld } from "../../tools/forge/sdf.ts";

const { main, second, accent, frame, steel, rubber, heat, trim, dark, gun, red, extra, inner, lamp } = M;

export const SUIT = {
  ...HARD,
  [main]: { color: 0xf2b21c, rough: 0.4, metal: 0 },
  [second]: { color: 0x3a3d46, rough: 0.5, metal: 0 },
  [accent]: { color: 0xeeeade, rough: 0.5, metal: 0 },
  [extra]: { color: 0xf2b21c, rough: 0.4, metal: 0 },
};

export default function suit(): Blueprint {
  const b = new Blueprint("suit", 16, SUIT);
  bones(b, false);
  torso(b);
  door(b);
  neck(b);
  head(b);
  engine(b);
  shoulders(b);
  arms(b);
  hips(b);
  legs(b);
  feet(b);
  return b;
}

export function bones(b: Blueprint, plain: boolean): void {
  b.joint("pelvis", "root", [0, 6.5, 0]);
  b.joint("chest", "pelvis", [0, 1.35, 0]);
  if (!plain) b.joint("hatch", "chest", [1.98, 2.3, 2.5]);
  b.joint("neck", "chest", [0, 5.5, 0.5]);
  b.joint("head", "neck", [0, 0.5, 0.1]);
  if (!plain) {
    b.joint("beacon", "head", [-0.95, 2.05, -0.5]);
    b.joint("wiperL", "head", [0.42, 1.8, 1.66]);
    b.joint("wiperR", "head", [-0.42, 1.8, 1.66]);
    b.joint("fan", "chest", [0, 2.6, -3.9]);
  }
  b.pair("pauldron", "chest", [3.9, 4.3, -0.1]);
  b.pair("shoulder", "chest", [4.15, 3.7, -0.1]);
  b.pair("elbow", "shoulder", [0.45, -2.75, 0]);
  b.pair("wrist", "elbow", [0.05, -3.0, 0.02]);
  b.pair("fingers", "wrist", [-0.096, -1.46, 0]);
  b.pair("tips", "fingers", [0, -1.1, 0]);
  if (!plain) b.joint("chisel", "elbowL", [1.95, -2.35, -0.1]);
  b.pair("hip", "pelvis", [1.62, -0.25, 0]);
  b.pair("knee", "hip", [0.2, -2.75, 0.15]);
  b.pair("ankle", "knee", [0.05, -2.45, -0.2]);
  b.pair("toe", "ankle", [0, -0.55, 1.25]);
  b.pair("rod", "hip", [0.98, -1.0, -0.85]);
  b.pair("sleeve", "knee", [0.98, -1.35, -0.75]);
}

function torso(b: Blueprint): void {
  let s: Solid = views({
    front: mirrored([[0, -0.95], [1.75, -0.95, 0.4], [2.85, 0.35, 0.7], [3.35, 2.9, 0.9], [3.05, 5.0, 0.8], [1.6, 5.75, 0.6], [0, 5.75]]),
    side: poly([[-2.4, -0.5, 0.4], [-1.3, -0.95, 0.3], [1.55, -0.95, 0.6], [2.7, 0.5, 1.0], [3.0, 2.4, 1.4], [2.55, 4.5, 1.0], [1.3, 5.75, 0.8], [-1.6, 5.75, 0.5], [-2.7, 4.9, 0.5]]),
    top: mirrored([[0, 3.05], [1.7, 2.85, 0.9], [3.05, 1.6, 1.2], [3.4, -0.2, 1.0], [2.9, -2.2, 0.8], [0, -2.7]]),
  }, 0.14);
  s = tint(s, below(0.35), second);
  s = groove(s, half(0, 1, 0, 0.35), { w: 0.09, deep: 0.06 });
  s = groove(s, half(0, 1, 0, 4.62), { w: 0.08, deep: 0.05 });
  s = plate(s, fromFront([[-1.5, 4.8, 0.12], [1.5, 4.8, 0.12], [1.25, 5.42, 0.12], [-1.25, 5.42, 0.12]], 0, 9), 0.08, { c: 0.04, mat: accent });
  s = sink(s, move(cyl(2.22, 0, 9, "z"), 0, 2.3, 0), 0.12, { c: 0.05 });
  s = cut(s, move(box(2.3, 2.2, 1.9, 0.3), 0, 2.45, 0.35), { mat: inner });
  s = cut(s, move(cyl(1.88, 0, 9, "z"), 0, 2.3, 0), { c: 0.05, mat: second });
  s = cut(s, sym(move(cyl(1.0, 2.2, 6, "x"), 0, 3.7, -0.1)), { c: 0.05, mat: dark, hollow: true });
  b.armor("chest", s, {
    mat: main, name: "hull", marks: [
      { key: "plate", at: [0, 5.1, 2.0], n: [0, 0.3, 1], w: 2.3, h: 0.5 },
      { key: "side", at: [-2.6, 1.1, 1.7], n: [-0.7, 0, 0.7], w: 1.0, h: 1.0 },
    ],
  });
  b.frame("chest", add(
    paint(move(cut(cyl(2.12, -0.2, 0.42, "z", 0.06), cyl(1.86, -1, 1, "z")), 0, 2.3, 2.62), gun),
    paint(move(box(1.05, 0.16, 0.95, 0.12), 0, 0.72, 0.1), second),
    paint(move(turn(box(1.05, 1.5, 0.2, 0.14), -0.12, 0, 0), 0, 2.3, -1.0), second),
    paint(sym(move(cyl(0.09, 0.4, 4.6, "y"), 2.1, 0, -1.2)), steel),
    paint(sym(move(cyl(0.07, 0.4, 4.6, "y"), 1.8, 0, -1.3)), red),
  ), { name: "cabin" });
  b.frame("chest", sym(move(turn(add(
    paint(cut(cyl(0.52, -0.6, 0.3, "z", 0.05), cyl(0.42, 0.1, 1, "z")), gun),
    paint(cyl(0.43, 0.0, 0.16, "z", 0.04), lamp),
    paint(add(box(0.02, 0.44, 0.02), box(0.44, 0.02, 0.02)), gun),
  ), -0.25, 0.32, 0), 2.18, 4.5, 2.05)), { name: "headlights" });
}

function door(b: Blueprint): void {
  const at = (s: Solid): Solid => move(s, -1.98, 0, 0);
  const leaf = lathe(poly([[1.42, 0.12], [1.42, 0.62, 0.06], [1.55, 0.74, 0.06], [1.98, 0.62, 0.1], [2.06, 0.4, 0.08], [1.98, 0.12]]), "z");
  let s: Solid = paint(leaf, extra);
  s = tint(s, prism(circle(1.6), "z"), second);
  b.armor("hatch", at(s), { mat: main, name: "door" });
  b.frame("hatch", add(
    at(paint(around(move(cyl(0.075, 0.6, 0.72, "z", 0.02), 1.82, 0, 0), "z", 12), steel)),
    paint(add(cyl(0.2, -0.75, 0.75, "y", 0.04), move(box(0.3, 0.28, 0.12, 0.04), -0.2, 0.45, 0.35), move(box(0.3, 0.28, 0.12, 0.04), -0.2, -0.45, 0.35)), gun),
    at(paint(tube([[-1.75, -0.6, 0.66], [-1.9, -0.6, 1.0], [-1.9, 0.6, 1.0], [-1.75, 0.6, 0.66]], 0.1), steel)),
  ), { name: "hinge" });
}

export function neck(b: Blueprint): void {
  b.frame("neck", add(
    paint(cyl(1.5, -0.4, 0.1, "y", 0.08), second),
    bellows(1.15, -0.1, 0.62, 3),
  ), { name: "collar" });
}

function head(b: Blueprint): void {
  let s: Solid = views({
    front: mirrored([[0, -0.15], [1.45, -0.15, 0.3], [1.95, 0.55, 0.35], [1.78, 1.95, 0.5], [0, 2.12]]),
    side: poly([[-1.7, -0.15, 0.3], [1.15, -0.15, 0.25], [1.75, 0.35, 0.2], [1.62, 1.62, 0.2], [1.1, 2.12, 0.4], [-1.3, 2.12, 0.5], [-1.95, 1.2, 0.5]]),
    top: mirrored([[0, 1.85], [1.3, 1.72, 0.45], [1.95, 1.0, 0.5], [1.95, -1.2, 0.6], [1.2, -2.0, 0.5], [0, -2.0]]),
  }, 0.1);
  const visor = mirrored([[0, 0.36], [1.42, 0.36, 0.24], [1.62, 0.9, 0.2], [1.46, 1.56, 0.26], [0, 1.6]]);
  s = groove(s, half(0, 0, -1, 0.62), { w: 0.07, deep: 0.05, on: above(0.1) });
  s = cut(s, prism(visor, "z", 1.0, 9), { c: 0.05, mat: dark });
  s = tint(s, only(below(0.24), half(0, 0, -1, -0.4)), second);
  s = sink(s, sym(move(cyl(0.62, 1.2, 9, "x"), 0, 0.95, -0.55)), 0.14, { c: 0.04, mat: second });
  b.armor("head", s, { mat: main, h: 0.02, name: "cab" });
  const brim = views({
    side: poly([[0.5, 1.72, 0.05], [1.95, 1.58, 0.06], [2.12, 1.74, 0.08], [1.55, 2.14, 0.2], [0.5, 2.24, 0.05]]),
    top: mirrored([[0, 2.2], [1.35, 2.05, 0.5], [2.08, 1.2, 0.5], [2.08, 0.5, 0.05], [0, 0.5]]),
  }, 0.05);
  b.armor("head", brim, { mat: main, h: 0.02, name: "brim" });
  b.frame("head", add(
    paint(sym(add(move(cyl(0.5, 1.7, 2.12, "x", 0.06), 0, 0.95, -0.55), move(cyl(0.24, 2.0, 2.24, "x", 0.04), 0, 0.95, -0.55))), gun),
    paint(move(cyl(0.46, 2.0, 2.2, "y", 0.04), -0.95, 0, -0.5), second),
    paint(tube([[1.35, 1.7, -1.1], [1.42, 3.2, -1.35], [1.52, 4.9, -1.75]], 0.055), gun),
    paint(move(ball(0.13), 1.52, 4.9, -1.75), red),
    paint(move(cyl(0.16, 1.7, 2.35, "y", 0.03), 1.35, 0, -1.1), gun),
  ), { h: 0.02, name: "fittings" });
  b.frame("beacon", add(
    paint(lathe(poly([[0, 0.1], [0.36, 0.1], [0.36, 0.5, 0.1], [0.26, 0.78, 0.12], [0, 0.82]]), "y"), lamp),
  ), { h: 0.02, name: "beacon" });
  const wiper = (k: number): Solid => add(
    paint(cyl(0.1, -0.1, 0.14, "z", 0.02), gun),
    paint(tube([[0, 0, 0.1], [k * 0.55, -0.06, 0.16], [k * 1.0, -0.05, 0.12]], 0.045), gun),
    paint(move(box(0.62, 0.05, 0.06, 0.02), k * 0.62, -0.1, 0.09), rubber),
  );
  b.frame("wiperL", wiper(1), { h: 0.02, name: "wiper" });
  b.frame("wiperR", wiper(-1), { h: 0.02, name: "wiper" });
}

function engine(b: Blueprint): void {
  let s: Solid = views({
    front: mirrored([[0, 0.1], [1.9, 0.1, 0.3], [2.25, 1.0, 0.4], [2.25, 4.3, 0.5], [1.5, 4.95, 0.4], [0, 4.95]]),
    side: poly([[-1.9, 0.4, 0.2], [-1.9, 4.8, 0.2], [-3.4, 4.95, 0.4], [-4.2, 4.2, 0.4], [-4.2, 0.9, 0.4], [-3.5, 0.1, 0.3]]),
  }, 0.1);
  s = groove(s, half(0, 0, -1, 2.7), { w: 0.08, deep: 0.05 });
  s = cut(s, move(cyl(1.42, -9, -3.55, "z"), 0, 2.6, 0), { c: 0.08, mat: dark });
  s = louver(s, sym(fromSide([[-3.5, 3.2, 0.06], [-2.9, 3.2, 0.06], [-2.9, 4.2, 0.06], [-3.5, 4.2, 0.06]], 1, 9)), sym(blades([2.1, 3.7, -3.2], [0.4, 0.03, 0.4], 0.2, 5, 0)), { deep: 0.15, slat: steel });
  b.armor("chest", s, { mat: main, name: "engine", marks: [{ key: "caution", at: [0, 0.75, -4.2], n: [0, 0, -1], w: 2.0, h: 0.4 }] });
  b.frame("chest", add(
    move(add(paint(cut(cyl(1.42, -0.12, 0.12, "z", 0.04), cyl(1.28, -1, 1, "z")), steel), paint(add(ring(0.9, 0.045, "z"), ring(0.5, 0.045, "z"), around(move(box(0.64, 0.045, 0.045), 0.66, 0, 0), "z", 6)), steel)), 0, 2.6, -4.18),
    sym(add(
      paint(add(move(cyl(0.34, 3.6, 6.4, "y", 0.04), 1.5, 0, -3.1), move(cyl(0.44, 4.9, 5.9, "y", 0.06), 1.5, 0, -3.1)), gun),
      paint(move(turn(cut(cyl(0.38, 0, 0.7, "y", 0.03), cyl(0.27, 0.2, 1, "y")), -0.5, 0, 0), 1.5, 6.3, -3.1), heat),
    )),
    sym(move(turn(bell(0.85, 1.5, { mat: gun, petals: 0, hoops: 2 }), 0.5, 0, 0.1), 1.2, 0.35, -3.0)),
  ), { name: "pipes" });
  b.frame("fan", add(
    paint(cyl(0.3, -0.25, 0.25, "z", 0.05), second),
    paint(around(move(turn(box(0.42, 0.3, 0.05, 0.02), 0, 0.6, 0), 0.75, 0, 0), "z", 5), accent),
  ), { name: "fan" });
  b.nozzle("chest", [1.2, -0.9, -3.75], [0.05, -0.85, -0.5], 0.85, "back");
}

export function shoulders(b: Blueprint, plain = false): void {
  const make = (): Solid => {
    let s: Solid = views({
      front: mirrored([[0, -1.6], [1.25, -1.6, 0.3], [1.62, -0.4, 0.5], [1.5, 1.2, 0.7], [0, 1.65]]),
      side: poly([[-1.9, -1.3, 0.4], [-1.2, -1.6, 0.2], [1.2, -1.6, 0.2], [1.9, -1.3, 0.4], [2.0, 0.4, 0.7], [1.3, 1.65, 0.7], [-1.3, 1.65, 0.7], [-2.0, 0.4, 0.7]]),
    }, 0.12);
    s = move(turn(s, 0, 0, -0.12), 1.05, -0.05, 0);
    s = cut(s, move(cyl(1.15, -9, 0.3, "x"), 0, -0.6, 0), { c: 0.05, mat: dark });
    s = cut(s, move(box(1.05, 1.2, 1.35, 0.2), 0.95, -1.7, 0), { c: 0.05, mat: dark });
    const tilt = (q: Solid): Solid => move(turn(q, 0, 0, -0.12), 1.05, -0.05, 0);
    s = groove(s, tilt(half(0, 1, 0, 0.98)), { w: 0.08, deep: 0.05 });
    s = groove(s, tilt(sym(fromSide([[-1.55, -0.95, 0.2], [1.55, -0.95, 0.2], [1.55, 0.72, 0.2], [-1.55, 0.72, 0.2]], 1.0, 3))), { w: 0.06, deep: 0.04 });
    s = tint(s, move(turn(prism(poly([[-9, -1.28], [9, -1.28], [9, -9], [-9, -9]]), "z"), 0, 0, -0.12), 0, -0.05, 0), extra);
    return s;
  };
  if (plain) {
    b.armor("pauldron", make(), { mat: main, name: "pauldron", marks: [{ key: "side", at: [2.5, 0.25, 0.0], n: [1, 0.12, 0], w: 2.4, h: 1.4 }] });
    return;
  }
  b.armor("pauldronL", make(), { mat: main, name: "pauldron", marks: [
    { key: "tally", at: [2.5, 0.25, 0.0], n: [1, 0.12, 0], w: 2.6, h: 1.5 },
    { key: "tallyf", at: [1.1, 0.25, 1.9], n: [0, 0, 1], w: 2.0, h: 1.15 },
  ] });
  b.frame("pauldron", add(
    paint(move(add(cyl(0.3, 1.45, 1.66, "y", 0.04), move(ring(0.26, 0.09, "x"), 0, 1.9, 0)), 0.75, 0, 0), steel),
    bolts([0.99, 0.12, 0], ([[2.62, 0.55, 1.3], [2.62, 0.55, -1.3], [2.5, -0.78, 1.3], [2.5, -0.78, -1.3]] as V3[]), 0.12, 0.06, steel),
  ), { name: "eye" });
  const right = make();
  const flipX = (s: Solid): Solid => mirrorX(s);
  b.armor("pauldronR", flipX(right), { mat: main, name: "pauldron", marks: [{ key: "logo", at: [-2.5, 0.25, 0], n: [-1, 0.12, 0], w: 2.4, h: 1.4 }, { key: "logof", at: [-1.1, 0.25, 1.9], n: [0, 0, 1], w: 1.7, h: 1.0 }] });
}

const mirrorX = (s: Solid): Solid => {
  const out = { ...s, lo: [-s.hi[0], s.lo[1], s.lo[2]] as V3, hi: [-s.lo[0], s.hi[1], s.hi[2]] as V3 } as Solid;
  return Object.assign(out, flipOf(s));
};
import { flip as flipOf } from "../../tools/forge/sdf.ts";

export function arms(b: Blueprint, plain = false): void {
  b.frame("shoulder", add(
    paint(ball(0.92), gun),
    paint(limb([{ y: -0.3, w: 0.62, f: 0.66, b: -0.66, c: 0.3 }, { y: -1.4, w: 0.7, f: 0.74, b: -0.74, c: 0.3 }, { y: -2.4, w: 0.6, f: 0.6, b: -0.6, c: 0.25 }], { round: true }), second),
    paint(move(cyl(0.7, -0.62, 0.62, "x", 0.08), 0.42, -2.75, 0), gun),
    piston([0.7, -0.5, 0.75], [0.6, -2.4, 0.95], 0.2),
  ), { name: "upper" });
  const fore = (r: boolean): Solid => {
    let s: Solid = limb([{ y: 0.55, w: 0.95, f: 0.95, b: -1.05, c: 0.4 }, { y: -0.2, w: 1.2, f: 1.15, b: -1.35, c: 0.5 }, { y: -1.7, w: 1.42, f: 1.35, b: -1.4, c: 0.55 }, { y: -2.6, w: 1.28, f: 1.2, b: -1.2, c: 0.5 }, { y: -2.95, w: 1.0, f: 0.95, b: -0.95, c: 0.4 }], { round: true, cap: 0.12 });
    s = cut(s, move(box(3, 0.85, 0.85, 0.1), 0, 0.55, 0.65), { c: 0.05, mat: dark });
    s = groove(s, half(0, 1, 0, -0.62), { w: 0.09, deep: 0.06 });
    s = tint(s, between(-1.02, -0.62), plain ? accent : r ? red : second);
    s = groove(s, half(0, 1, 0, -1.02), { w: 0.09, deep: 0.06 });
    s = tint(s, below(-2.42), second);
    s = groove(s, half(0, 1, 0, -2.42), { w: 0.08, deep: 0.05 });
    return s;
  };
  b.armor("elbowL", fore(false), { mat: main, name: "forearm", marks: [{ key: "31", at: [1.42, -1.72, 0], n: [1, 0, 0], w: 1.5, h: 1.0 }] });
  b.armor("elbowR", fore(true), { mat: main, name: "forearm", marks: plain ? [{ key: "31", at: [-1.42, -1.72, 0], n: [-1, 0, 0], w: 1.5, h: 1.0 }] : [{ key: "31", at: [-1.42, -1.72, 0], n: [-1, 0, 0], w: 1.5, h: 1.0 }, { key: "fly", at: [0, -1.72, 1.35], n: [0, 0, 1], w: 1.2, h: 0.8 }] });
  b.frame("elbow", add(
    paint(cyl(0.6, -1.0, 1.0, "x", 0.08), steel),
    move(bell(0.5, 0.6, { mat: gun, petals: 0, hoops: 1 }), 0, 0.9, -0.55),
    hose([[-0.7, 0.3, 0.9], [-0.95, -0.2, 1.3], [-0.9, -1.0, 1.45]], 0.12),
    paint(cyl(0.72, -3.2, -2.8, "y", 0.05), gun),
  ), { name: "joint" });
  if (!plain) b.frame("elbowL", add(
    paint(add(move(cyl(0.6, -2.35, 0.75, "y", 0.08), 1.95, 0, -0.1), move(cyl(0.46, 0.7, 1.05, "y", 0.06), 1.95, 0, -0.1)), second),
    paint(add(move(cyl(0.68, -2.45, -1.95, "y", 0.06), 1.95, 0, -0.1), move(cyl(0.68, -0.2, 0.2, "y", 0.06), 1.95, 0, -0.1)), gun),
    paint(add(move(box(0.5, 0.3, 0.5, 0.08), 1.35, -0.4, -0.1), move(box(0.5, 0.3, 0.5, 0.08), 1.35, -1.7, -0.1)), gun),
    hose([[1.95, 1.0, -0.1], [1.7, 1.6, -0.5], [0.9, 1.4, -1.0], [0.5, 0.6, -1.1]], 0.13),
  ), { name: "breaker" });
  if (!plain) b.frame("chisel", add(
    paint(cyl(0.3, -2.3, 0.4, "y", 0.03), steel),
    paint(lathe(poly([[0, -3.1], [0.05, -3.1], [0.3, -2.3], [0, -2.3]]), "y"), steel),
    paint(cyl(0.4, -0.35, 0.05, "y", 0.05), red),
  ), { name: "chisel" });
  hand(b, { k: 1.6, mat: gun, back: main, pad: rubber, knuckle: steel });
}

export function hips(b: Blueprint): void {
  let s: Solid = views({
    front: mirrored([[0, -1.15], [0.7, -1.15, 0.2], [1.5, -0.3, 0.3], [1.9, 0.35, 0.25], [1.6, 0.95, 0.2], [0, 0.95]]),
    side: poly([[-1.3, -0.4, 0.3], [-0.6, -1.15, 0.3], [0.7, -1.15, 0.3], [1.5, -0.2, 0.3], [1.5, 0.7, 0.25], [1.0, 0.95, 0.2], [-1.2, 0.95, 0.2]]),
  }, 0.1);
  s = cut(s, sym(move(cyl(0.98, 1.05, 5, "x"), 0, -0.25, 0)), { c: 0.05, mat: dark });
  s = tint(s, fromFront([[-0.62, -9], [0.62, -9], [0.62, 0.5], [-0.62, 0.5]], 0.4, 9), extra);
  s = groove(s, sym(half(1, 0, 0, 0.62)), { w: 0.07, deep: 0.05 });
  b.armor("pelvis", s, { mat: second, name: "pelvis" });
  b.frame("pelvis", add(
    paint(cyl(1.55, 0.8, 1.15, "y", 0.06), gun),
    bellows(1.4, 1.0, 1.5, 2),
    paint(cyl(0.6, -1.5, 1.5, "x", 0.05), steel),
  ), { name: "ring" });
}

export function legs(b: Blueprint): void {
  b.frame("hip", add(
    paint(ball(0.95), gun),
    paint(move(cyl(0.55, 0.2, 1.05, "x", 0.06), 0, 0, 0), steel),
  ), { name: "ball" });
  let t: Solid = limb([{ y: 0.35, w: 0.72, f: 0.9, b: -0.8, c: 0.35 }, { y: -0.6, w: 0.95, f: 1.08, b: -1.0, c: 0.4 }, { y: -1.7, w: 0.86, f: 0.95, b: -0.85, c: 0.35 }, { y: -2.3, w: 0.66, f: 0.72, b: -0.66, c: 0.3 }], { round: true, cap: 0.1 });
  t = move(t, 0.12, 0, 0.05);
  t = tint(t, above(-0.05), second);
  t = groove(t, half(0, 1, 0, -0.05), { w: 0.08, deep: 0.05 });
  t = tint(t, below(-1.78), second);
  t = groove(t, half(0, 1, 0, -1.78), { w: 0.08, deep: 0.05 });
  b.armor("hip", t, { mat: main, name: "thigh" });
  b.frame("knee", add(
    paint(cyl(0.78, -0.78, 0.98, "x", 0.08), gun),
    paint(cyl(0.44, -0.9, 1.1, "x", 0.05), steel),
    paint(limb([{ y: -0.2, w: 0.55, f: 0.5, b: -0.55, c: 0.2 }, { y: -2.5, w: 0.5, f: 0.5, b: -0.5, c: 0.2 }], { round: true }), second),
  ), { name: "knee" });
  let k: Solid = limb([{ y: 0.62, w: 0.66, f: 1.25, b: -0.2, c: 0.3 }, { y: -0.1, w: 0.95, f: 1.3, b: -0.5, c: 0.4 }, { y: -1.2, w: 1.15, f: 1.2, b: -0.85, c: 0.45 }, { y: -2.15, w: 1.3, f: 1.3, b: -1.05, c: 0.5 }], { round: true, cap: 0.12 });
  k = move(k, 0.05, 0, 0);
  k = cut(k, cyl(0.9, -9, 9, "x"), { c: 0.05, mat: dark });
  k = cut(k, move(box(0.4, 1.4, 0.8, 0.1), 1.2, -0.9, -0.95), { c: 0.05, mat: dark });
  k = tint(k, below(-1.72), extra);
  k = groove(k, half(0, 1, 0, -1.72), { w: 0.08, deep: 0.05 });
  b.armor("knee", k, { mat: main, name: "shin" });
  const cap = views({ side: poly([[0.6, -0.75, 0.2], [1.35, -0.6, 0.2], [1.62, 0.1, 0.4], [1.2, 0.95, 0.4], [0.5, 0.95, 0.2]]), front: mirrored([[0, -0.75], [0.6, -0.75, 0.2], [0.82, 0.1, 0.3], [0.62, 0.95, 0.3], [0, 0.95]]) }, 0.08);
  b.armor("knee", move(cap, 0.05, 0, 0), { mat: second, name: "cap" });
  b.frame("rod", add(paint(cyl(0.12, 0, 2.2, "y", 0.02), steel), paint(cyl(0.24, -0.24, 0.24, "x", 0.04), gun)), { name: "rod" });
  b.frame("sleeve", add(
    paint(cut(cyl(0.25, 0, 1.35, "y", 0.03), cyl(0.15, 0.9, 2, "y")), red),
    paint(cyl(0.3, 1.2, 1.4, "y", 0.03), gun),
    paint(cyl(0.27, -0.24, 0.24, "x", 0.04), gun),
    paint(add(...[0.2, 0.42, 0.64, 0.86, 1.08].map((y) => move(ring(0.32, 0.055, "y"), 0, y, 0))), accent),
  ), { name: "sleeve" });
}

export function feet(b: Blueprint): void {
  b.frame("ankle", add(paint(ball(0.6), gun), bellows(0.72, 0.05, 0.75, 3)), { name: "ankle" });
  let s: Solid = views({
    front: mirrored([[0, -0.98], [1.35, -0.98, 0.15], [1.42, -0.5, 0.35], [0.95, 0.32, 0.35], [0, 0.42]]),
    side: poly([[-1.75, -0.98, 0.15], [1.25, -0.98], [1.25, 0.2, 0.05], [0.7, 0.42, 0.25], [-0.9, 0.3, 0.4], [-1.8, -0.35, 0.35]]),
  }, 0.08);
  s = cut(s, move(ball(0.78), 0, 0.12, 0), { mat: dark });
  s = tint(s, below(-0.78), rubber);
  s = groove(s, half(0, 1, 0, -0.78), { w: 0.07, deep: 0.05 });
  b.armor("ankle", s, { mat: second, name: "boot" });
  let t: Solid = views({
    front: mirrored([[0, -0.43], [1.38, -0.43, 0.15], [1.45, 0.05, 0.35], [1.0, 0.62, 0.35], [0, 0.72]]),
    side: poly([[0.04, -0.43], [1.45, -0.43, 0.25], [1.7, 0.0, 0.35], [1.1, 0.55, 0.45], [0.04, 0.72, 0.05]]),
    top: mirrored([[0, 1.75], [0.9, 1.55, 0.5], [1.45, 0.7, 0.5], [1.45, 0.04], [0, 0.04]]),
  }, 0.08);
  t = tint(t, below(-0.23), rubber);
  t = groove(t, half(0, 1, 0, -0.23), { w: 0.07, deep: 0.05 });
  b.armor("toe", t, { mat: main, name: "toe" });
}
void [aim, below, bolts, cut2, extrude, fromTop, hub, meet, none, rect, spin, weld, trim];

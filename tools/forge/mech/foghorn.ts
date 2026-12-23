import { Blueprint } from "../blueprint.ts";
import { bloom, form, glide, hem, horn, hull, lined, pin, round, skin, trail, vane } from "../form.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Solid, type V2, type V3, add, apart, around, ball, box, curve, cut2, cyl, extrude, fine, flip, half, lathe, limb, meet, move, paint, poly, rect, ring, sym, tube, turn } from "../sdf.ts";
import { type Dot, TAU, cylm, held, screw, step, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main, second: navy, accent: signal, frame, steel, rubber, eye, heat, trim, dark, gun, extra: brass, more: oilskin, iron, copper, wood, white, red, lamp } = M;

export const FOGHORN = {
  ...HARD,
  [main]: { color: 0x8d989e, rough: 0.42, metal: 0.05 },
  [navy]: { color: 0x29343b, rough: 0.52, metal: 0.05 },
  [signal]: { color: 0xe6b31c, rough: 0.36, metal: 0 },
  [frame]: { color: 0x34363a, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa4a7a8, rough: 0.3, metal: 0.92 },
  [rubber]: { color: 0x1c1d20, rough: 0.88, metal: 0 },
  [eye]: { color: 0xc4681c, rough: 0.2, metal: 0, glow: 1 },
  [trim]: { color: 0x5b666c, rough: 0.5, metal: 0.25 },
  [dark]: { color: 0x121416, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x41454a, rough: 0.4, metal: 0.65 },
  [brass]: { color: 0xc58f3e, rough: 0.24, metal: 0.98 },
  [oilskin]: { color: 0xe3a915, rough: 0.24, metal: 0 },
  [iron]: { color: 0x59636a, rough: 0.6, metal: 0.4, kind: KIND.cast },
  [copper]: { color: 0xb0683f, rough: 0.32, metal: 1 },
  [wood]: { color: 0xa2763f, rough: 0.4, metal: 0, kind: KIND.wood },
  [white]: { color: 0xf0ece0, rough: 0.5, metal: 0 },
  [red]: { color: 0x98211c, rough: 0.3, metal: 0 },
  [lamp]: { color: 0xffd890, rough: 0.2, metal: 0, glow: 1 },
};

export default function foghorn(): Blueprint {
  const b = new Blueprint("foghorn", 17.6, FOGHORN);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 7.27, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0.174, 3.186, 0.616]);
  b.joint("head", "neck", [0, 0.4, 0.15]);
  b.pair("pauldron", "chest", [2.494, 2.376, -0.056]);
  b.pair("shoulder", "chest", [3.48, 1.944, -0.056]);
  b.pair("elbow", "shoulder", [0.13, -2.632, 0]);
  b.pair("wrist", "elbow", [0, -2.592, 0.023]);
  b.pair("fingers", "wrist", [-0.065, -0.972, 0]);
  b.pair("tips", "fingers", [0, -0.756, 0]);
  b.pair("hip", "pelvis", [1.568, -0.4, 0]);
  b.pair("knee", "hip", [0.09, -2.688, 0.054]);
  b.pair("cuff", "hip", [0.09, -2.688, 0.054]);
  b.pair("ankle", "knee", [0.09, -2.982, -0.11]);
  b.pair("toe", "ankle", [0, -0.8, 0.98]);
  b.pair("skirtF", "pelvis", [0.896, 0.42, 1.134]);
  b.pair("skirtS", "pelvis", [1.926, 0.36, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -1.134]);
  b.joint("bugle", "chest", [-3.132, 4.644, -1.68]);
  b.joint("piper", "chest", [2.03, 3.564, -2.24]);
  b.joint("gun", "wristR", [0.54, -0.67, 0]);
  hips(b);
  tails(b);
  engine(b);
  coat(b);
  receivers(b);
  jets(b);
  head(b);
  sleeves(b);
  arms(b);
  thighs(b);
  shins(b);
  feet(b);
  trumpet(b);
  chime(b);
  hailer(b);
  b.muzzles.bugle = { bone: "bugle", at: step([0, 0.75, 0], OUT, 5.1) };
  b.muzzles.packL = { bone: "piper", at: step(PIPES[0]![0], PIPES[0]![1], PIPES[0]![2] + 0.1) };
  b.muzzles.packR = { bone: "piper", at: step(PIPES[1]![0], PIPES[1]![1], PIPES[1]![2] + 0.1) };
  b.muzzles.palm = { bone: "wristL", at: [0, -1, 0.3] };
  b.muzzles.gun = { bone: "gun", at: [0, -5.4, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.3, 0] };
  return b;
}

const far = (near: Solid, plain: Solid): Solid => apart(near, near, plain);
const flange = (r: number, y0: number, y1: number, n: number, mat: number, k = 0.05): Solid => add(
  turned([[0, y0], [r, y0, 0.025], [r, y1, 0.025], [0, y1]], mat), fine(around(move(screw(k), 0, y1, r - k * 1.7), "y", n), 1),
);
const seated = (at: V3, n: V3, s: Solid, up: V3 = [0, 1, 0]): Solid => aim(s, n, at, up);

const TAIL = form([
  { y: 0.62, w: 1.5, f: 1.36, k: 1.32, e: 0.94 }, { y: 0.14, w: 1.96, f: 1.56, k: 1.54, e: 0.92 }, { y: -0.45, w: 2.3, f: 1.74, k: 1.76, e: 0.9 }, { y: -1.3, w: 2.5, f: 2.06, k: 2.14, e: 0.9 }, { y: -2.15, w: 2.78, f: 2.5, k: 2.72, e: 0.92 },
]);
function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.95, w: 0.46, f: 0.5, b: -0.5, c: 0.14 }, { y: -0.3, w: 0.78, f: 0.7, b: -0.7, c: 0.18 }, { y: 0.5, w: 0.92, f: 0.8, b: -0.8, c: 0.2 }]),
    cyl(0.4, -1.5, 1.5, "x", 0.03),
  ), frame), { name: "core" });
  const seat = form([{ y: -1.15, w: 0.36, f: 0.44, k: 0.44, e: 0.8 }, { y: -0.7, w: 0.62, f: 0.78, k: 0.74, e: 0.8 }, { y: -0.1, w: 0.96, f: 1.02, k: 0.98, e: 0.8 }, { y: 0.34, w: 1.2, f: 1.1, k: 1.06, e: 0.8 }, { y: 0.6, w: 1.18, f: 1.06, k: 1.02, e: 0.84 }]);
  b.armor("pelvis", paint(hull(seat, [-1.15, -0.7, -0.1, 0.34, 0.6], 0, 20, 0.05), navy), { mat: navy, h: 0.022, name: "saddle" });
  const belt = form([{ y: 0.2, w: 1.44, f: 1.32, k: 1.28, e: 0.9 }, { y: 0.8, w: 1.4, f: 1.28, k: 1.24, e: 0.9 }]);
  b.frame("pelvis", add(
    paint(hull(belt, [0.36, 0.52, 0.68], 0.05, 28, 0.03), rubber),
    paint(hull(belt, [0.4, 0.44], 0.075, 28, 0.01), trim), paint(hull(belt, [0.6, 0.64], 0.075, 28, 0.01), trim),
    pin(belt, add(
      paint(extrude(cut2(rect(0.42, 0.3, 0.08), rect(0.3, 0.18, 0.04)), "y", 0, 0.1, 0.025), brass), paint(move(box(0.03, 0.03, 0.27, 0.01), 0.04, 0.09, 0), brass), paint(extrude(rect(0.3, 0.2, 0.02), "y", 0, 0.03, 0.01), dark),
    ), 0.52, 0, 0.07),
    fine(add(...[0.5, 0.66, 0.82, -0.5, -0.66, -0.82].map((a) => pin(belt, turned([[0.028, 0], [0.06, 0], [0.06, 0.02, 0.008], [0.028, 0.02]], brass), 0.52, a, 0.05))), 1),
  ), { h: 0.018, name: "belt" });
  const flap = { y: [-1.12, -0.5, 0.12, 0.36], from: -0.27, to: 0.27, out: -0.2, n: 5 };
  b.armor("pelvis", add(paint(skin(TAIL, { ...flap, t: 0.09 }), navy), paint(hem(TAIL, { ...flap, t: 0.09 }, 0.045), trim)), { mat: navy, h: 0.022, name: "fly" });
  b.frame("pelvis", fine(add(...[-0.78, -0.3, 0.12].map((y) => pin(TAIL, turned([[0, 0], [0.09, 0], [0.09, 0.035, 0.012], [0, 0.045]], brass), y, 0, -0.2))), 1), { h: 0.018, name: "fly snaps" });
  const folds = (n: number): Dot[] => Array.from({ length: n }, (_, i): Dot[] => [[0.9, -0.66 + i * 0.26], [1.04, -0.58 + i * 0.26, 0.04], [1.04, -0.5 + i * 0.26, 0.04], [0.9, -0.42 + i * 0.26]]).flat();
  b.frame("waist", far(turned([[0, -0.7], [0.9, -0.7], ...folds(6), [0, 0.94]], rubber), turned([[0, -0.7], [0.99, -0.7], [0.99, 0.94], [0, 0.94]], rubber)), { h: 0.02, name: "gaiter" });
}

function tails(b: Blueprint): void {
  const YS = [-1.98, -1.7, -1.2, -0.45, 0.14, 0.62];
  const panel = (at: V3, from: number, to: number, ribs: readonly number[] = []): Solid => {
    const n = Math.max(6, Math.round((to - from) * 9)), cover = { y: YS, from, to, n };
    const band = (lo: number, hi: number, out: number, mat: number): Solid => paint(skin(TAIL, { y: [lo, (lo + hi) / 2, hi], from: from + 0.025, to: to - 0.025, out, t: out + 0.03, n, c: 0.012 }), mat);
    const rivets = Math.max(3, Math.round((to - from) / 0.22));
    return move(add(
      paint(skin(TAIL, { ...cover, t: 0.09, show: "out" }), main), paint(skin(TAIL, { ...cover, out: -0.09, t: 0.05, show: "in" }), red), paint(hem(TAIL, { ...cover, out: 0.0, t: 0.12 }, 0.066), signal),
      band(-1.56, -1.36, 0.05, navy), band(-1.27, -1.22, 0.035, signal),
      fine(add(...Array.from({ length: rivets }, (_, i) => pin(TAIL, screw(0.038), -1.46, from + 0.09 + ((to - from - 0.18) * i) / (rivets - 1), 0.05))), 1),
      ...ribs.map((a) => fine(paint(tube([-1.2, -0.9, -0.45, 0.14, 0.6].map((y) => TAIL.at(y, a, 0.005)), 0.03), main), 1)),
    ), -at[0], -at[1], -at[2]);
  };
  const on = (at: V3, s: Solid): Solid => move(s, -at[0], -at[1], -at[2]);
  const F: V3 = [0.896, 0.42, 1.134], S: V3 = [1.926, 0.36, 0], B: V3 = [0, 0.4, -1.134];
  const flap = (a0: number, a1: number, y0: number, y1: number): Solid => add(paint(skin(TAIL, { y: [y0, (y0 + y1) / 2, y1], from: a0, to: a1, out: 0.07, t: 0.08, n: 7 }), main), paint(hem(TAIL, { y: [y0, (y0 + y1) / 2, y1], from: a0, to: a1, out: 0.06, t: 0.08, n: 7 }, 0.03), trim));
  b.armor("skirtF", panel(F, 0.24, 0.84, [0.54]), { mat: main, h: 0.022, name: "coat fronts" });
  b.frame("skirtF", on(F, add(flap(0.36, 0.74, -0.5, -0.06), fine(add(...[0.45, 0.65].map((a) => pin(TAIL, turned([[0, 0], [0.07, 0], [0.07, 0.03, 0.01], [0, 0.04]], brass), -0.38, a, 0.07))), 1))), { h: 0.02, name: "pocket flaps" });
  b.armor("skirtS", panel(S, 0.9, 2.2, [1.33, 1.77]), { mat: main, h: 0.022, name: "coat sides" });
  b.armor("skirtB", panel(B, 2.27, Math.PI - 0.045, [2.7]), { mat: main, h: 0.022, name: "coat tail L" });
  b.armor("skirtB", panel(B, Math.PI + 0.045, TAU - 2.27, [TAU - 2.7]), { mat: main, h: 0.022, name: "coat tail R" });
  b.frame("skirtB", on(B, add(
    paint(skin(TAIL, { y: [-1.2, -0.4, 0.4], from: Math.PI - 0.12, to: Math.PI + 0.12, out: -0.1, t: 0.05, n: 3 }), navy),
    paint(skin(TAIL, { y: [-0.24, -0.04, 0.16], from: Math.PI - 0.46, to: Math.PI + 0.46, out: 0.08, t: 0.07, n: 8 }), main), paint(hem(TAIL, { y: [-0.24, -0.04, 0.16], from: Math.PI - 0.46, to: Math.PI + 0.46, out: 0.07, t: 0.07, n: 8 }, 0.03), trim),
    pin(TAIL, add(paint(extrude(cut2(rect(0.17, 0.24, 0.04), rect(0.1, 0.17, 0.02)), "y", 0, 0.06, 0.015), brass), paint(move(box(0.03, 0.025, 0.2, 0.01), 0, 0.05, 0), brass)), -0.04, Math.PI, 0.08),
  )), { h: 0.02, name: "half belt" });
}

const COAT = form([
  { y: -0.8, w: 1.52, f: 1.36, k: 1.26, e: 0.9 }, { y: -0.2, w: 1.6, f: 1.44, k: 1.3, e: 0.88 }, { y: 0.6, w: 1.9, f: 1.74, k: 1.42, e: 0.86 }, { y: 1.5, w: 2.12, f: 1.94, k: 1.5, e: 0.84 }, { y: 2.3, w: 2.08, f: 1.74, k: 1.44, e: 0.84 }, { y: 2.8, w: 1.72, f: 1.32, k: 1.24, e: 0.88 }, { y: 3.15, w: 1.3, f: 1.02, k: 1.05, e: 0.92 },
]);
const open = glide([-0.8, 0.6, 1.5, 2.4, 3.0], [0.7, 0.56, 0.48, 0.4, 0.36]);
function engine(b: Blueprint): void {
  b.armor("chest", paint(hull(COAT, [-0.8, -0.2, 0.6, 1.5, 2.3, 2.8, 3.15], -0.36, 20), navy), { mat: navy, h: 0.03, name: "engine block" });
  const pot = add(
    far(turned([[0, -0.1], [0.5, -0.1, 0.03], [0.5, 0.06, 0.03], [0.36, 0.1], ...Array.from({ length: 10 }, (_, i): Dot[] => [[0.36, 0.14 + i * 0.145], [0.5, 0.14 + i * 0.145, 0.012], [0.5, 0.2 + i * 0.145, 0.012], [0.36, 0.2 + i * 0.145]]).flat(), [0.36, 1.62], [0, 1.62]], iron), turned([[0, -0.1], [0.46, -0.1], [0.46, 1.62], [0, 1.62]], iron)),
    paint(extrude(rect(0.5, 0.5, 0.16), "y", 1.6, 1.86, 0.05), navy), paint(extrude(rect(0.4, 0.4, 0.14), "y", 1.84, 2.08, 0.09), red),
    fine(paint(add(...[-0.14, 0, 0.14].map((x) => move(box(0.025, 0.04, 0.3, 0.012), x, 2.08, 0))), red), 1),
    fine(add(...[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => move(screw(0.055), x, 1.86, z)))), 1),
  );
  const seatPot = (s: Solid): Solid => move(turn(s, 0.06, 0, -0.1), 0.42, 0.42, 1.14);
  b.armor("chest", sym(seatPot(pot)), { mat: iron, h: 0.02, name: "cylinders" });
  b.frame("chest", add(
    paint(tube([[0, 0.3, 1.42], [0, 1.0, 1.52], [0, 1.9, 1.5], [0, 2.5, 1.26]], 0.13), copper),
    paint(sym(tube([[0.06, 1.66, 1.5], [0.24, 1.86, 1.56], [0.5, 2.02, 1.58], [0.62, 2.24, 1.42]], 0.09)), copper),
    ...[0.62, 1.3, 1.98].map((y) => paint(seated([0, y, 1.48 - Math.abs(y - 1.3) * 0.05], [0, 1, 0.06], cyl(0.17, -0.05, 0.05, "y", 0.02)), brass)),
    move(aim(add(flange(0.56, -0.1, 0.16, 8, navy, 0.05), turned([[0, 0.14], [0.36, 0.14], [0.36, 0.2, 0.02], [0.3, 0.24, 0.02], [0, 0.24]], trim), turned([[0, 0.22], [0.17, 0.22], [0.17, 0.3, 0.02], [0.12, 0.32], [0, 0.32]], brass)), [0, 0.06, 1], [0, 0, 0]), 0, 0.08, 1.26),
    paint(sym(tube([[0.5, 0.0, 1.3], [0.62, 0.2, 1.46], [0.7, 0.62, 1.52], [0.92, 1.0, 1.4]], 0.06)), copper),
  ), { h: 0.018, name: "manifold" });
  b.frame("chest", sym(move(turnX(add(cylm(0.56, 1.5, 3.05, frame), cylm(0.84, 1.8, 2.08, iron), far(turned([[0.5, 2.1], ...[0, 1, 2].flatMap((i): Dot[] => [[0.54, 2.1 + i * 0.22], [0.78, 2.16 + i * 0.22, 0.03], [0.78, 2.22 + i * 0.22, 0.03], [0.54, 2.29 + i * 0.22]]), [0.5, 2.74]], rubber), turned([[0.5, 2.1], [0.72, 2.1], [0.72, 2.74], [0.5, 2.74]], rubber)))), 0, 1.944, -0.056)), { h: 0.02, name: "trunnions" });
}

function coat(b: Blueprint): void {
  const front = { y: [-0.8, -0.2, 0.6, 1.5, 2.3, 2.72], from: open, to: glide([-0.8, 0.6, 1.5, 2.72], [1.06, 1.06, 1.0, 0.98]), n: 9 };
  b.armor("chest", sym(add(paint(skin(COAT, { ...front, t: 0.1, show: "out" }), main), paint(skin(COAT, { ...front, out: -0.1, t: 0.05, show: "in" }), red), paint(hem(COAT, { ...front, t: 0.13 }, 0.062), signal))), { mat: main, h: 0.022, name: "coat breast" });
  const side = { y: [-0.8, -0.2, 0.4, 0.92], from: 1.12, to: 2.2, n: 10 };
  b.armor("chest", sym(add(paint(skin(COAT, { ...side, t: 0.1 }), main), paint(hem(COAT, { ...side, t: 0.1 }, 0.04), trim))), { mat: main, h: 0.022, name: "coat flank" });
  b.armor("chest", sym(paint(skin(COAT, { y: [-0.8, -0.2, 0.6, 1.5, 2.3, 2.86], from: 2.26, to: Math.PI, t: 0.1, n: 8 }), main)), { mat: main, h: 0.022, name: "coat back" });
  const cape = { y: [1.86, 2.1, 2.4, 2.74, 2.98], from: glide([1.86, 2.98], [0.62, 0.42]), to: glide([1.86, 2.4, 2.98], [0.98, 1.12, 1.4]), n: 7 };
  b.armor("chest", sym(add(paint(skin(COAT, { ...cape, out: 0.13, t: 0.1 }), main), paint(hem(COAT, { ...cape, out: 0.13, t: 0.1 }, 0.05), signal))), { mat: main, h: 0.022, name: "storm flap" });
  const toggle = (y: number): Solid => {
    const a = open(y);
    return add(
      pin(COAT, add(paint(extrude(rect(0.17, 0.12, 0.05), "y", -0.02, 0.05, 0.02), navy), fine(add(move(screw(0.04), 0.09, 0.05, 0), move(screw(0.04), -0.09, 0.05, 0)), 1)), y, a + 0.2, 0.01),
      pin(COAT, turn(turned([[0, -0.24], [0.05, -0.23, 0.03], [0.09, 0, 0.1], [0.05, 0.23, 0.03], [0, 0.24]], wood), 0, 0, Math.PI / 2), y, a + 0.07, 0.13),
      paint(tube([COAT.at(y, a + 0.2, 0.06), COAT.at(y + 0.03, a + 0.13, 0.16), COAT.at(y, a + 0.07, 0.22), COAT.at(y - 0.03, a + 0.13, 0.16), COAT.at(y, a + 0.2, 0.06)], 0.026), rubber),
    );
  };
  b.frame("chest", fine(sym(add(...[0.0, 0.62, 1.26].map(toggle))), 1), { h: 0.018, name: "horn toggles" });
  const neck = form([{ y: 2.78, w: 1.46, f: 1.2, k: 1.22, z: 0.2, e: 0.96 }, { y: 3.1, w: 1.42, f: 1.22, k: 1.26, x: 0.05, z: 0.28, e: 0.96 }, { y: 3.45, w: 1.56, f: 1.4, k: 1.4, x: 0.1, z: 0.32, e: 0.96 }]);
  const collar = { y: [2.78, 3.1, 3.45], from: 0.6, to: TAU - 0.6, n: 26 };
  b.armor("chest", add(paint(skin(neck, { ...collar, t: 0.08, show: "out" }), main), paint(skin(neck, { ...collar, out: -0.08, t: 0.05, show: "in" }), signal), paint(hem(neck, { ...collar, t: 0.1 }, 0.055), signal)), { mat: main, h: 0.022, name: "collar" });
  b.frame("neck", paint(add(cyl(0.5, -0.6, 0.5, "y"), fine(add(...[-0.4, -0.16, 0.08, 0.32].map((h) => move(ring(0.52, 0.07, "y"), 0, h, 0))), 1)), rubber), { h: 0.02, name: "neck" });
}

function receivers(b: Blueprint): void {
  const tank = (r: number, l: number): Solid => turned([[0, -0.3], [r * 0.6, -0.26, 0.1], [r * 0.94, -0.04, 0.12], [r, 0.2, 0.08], [r, l - 0.2, 0.08], [r * 0.94, l + 0.04, 0.12], [r * 0.6, l + 0.26, 0.1], [0, l + 0.3]], main);
  const dress = (r: number, l: number): Solid => add(
    ...[0.24, l - 0.36].map((y) => add(turned([[r - 0.06, y], [r + 0.045, y, 0.014], [r + 0.045, y + 0.13, 0.014], [r - 0.06, y + 0.13]], navy), fine(around(aim(screw(0.034), [0, 0, 1], [0, y + 0.065, r + 0.045]), "y", 16), 1))),
    turned([[0, l + 0.24], [0.17, l + 0.24], [0.17, l + 0.34, 0.02], [0.1, l + 0.36], [0.1, l + 0.5], [0, l + 0.5]], brass),
  );
  const L: [V3, number, number, number][] = [[[1.24, 0.1, -1.86], 0.58, 2.36, -0.08], [[0, -0.12, -2.14], 0.7, 2.86, 0], [[-1.24, 0.1, -1.86], 0.58, 2.36, 0.08]];
  L.forEach(([at, r, l, lean], i) => {
    const y = i === 1 ? 1.36 : 1.26, x = at[0] - Math.sin(lean) * (y - at[1]);
    b.armor("chest", move(turn(tank(r, l), 0, 0, lean), ...at), { mat: main, h: 0.022, name: `receiver ${"FOG"[i]}`, marks: [{ key: `text/w/${"FOG"[i]}`, at: [x, y, at[2] - r], n: [0, 0, -1], w: i === 1 ? 0.78 : 0.68, up: [Math.sin(-lean), 1, 0] }] });
  });
  b.frame("chest", add(...L.map(([at, r, l, lean]) => move(turn(dress(r, l), 0, 0, lean), ...at))), { h: 0.02, name: "receiver bands" });
  b.frame("chest", add(
    paint(tube(curve([[1.06, 2.8, -1.86], [0.96, 3.1, -1.92], [0.56, 3.24, -2.04], [0, 3.25, -2.12], [-0.6, 3.24, -2.06], [-1.2, 3.22, -1.98], [-1.76, 3.36, -2.0], [-2.24, 3.74, -2.1], [-2.6, 4.2, -2.16], [-2.8, 4.66, -2.1]], 5), 0.13), copper),
    ...[[0.58, 3.235, -2.035], [-0.62, 3.24, -2.06]].map(([x, y, z]) => paint(seated([x!, y!, z!], [1, 0, 0], cyl(0.18, -0.06, 0.06, "y", 0.02)), brass)),
    move(aim(add(turned([[0, 0], [0.3, 0, 0.02], [0.32, 0.12, 0.03], [0.26, 0.14], [0.25, 0.1], [0, 0.1]], brass), turned([[0, 0.09], [0.25, 0.09], [0.25, 0.11], [0, 0.11]], white), paint(move(turn(box(0.012, 0.01, 0.17, 0.004), 0, 0.7, 0), 0.04, 0.12, -0.04), red)), [0, 0.25, -1], [0, 0, 0]), 0, 3.56, -2.2), paint(cyl(0.05, 3.2, 3.5, "y"), brass),
  ), { h: 0.018, name: "air main" });
  b.frame("chest", add(
    paint(tube([[-1.3, 2.3, -1.5], [-2.1, 3.0, -1.72], [-2.8, 3.62, -1.72], [-3.12, 4.1, -1.68]], 0.34, { taper: 0.4 }), frame),
    move(turned([[0, 3.92], [0.62, 3.92, 0.04], [0.66, 4.1, 0.03], [0.66, 4.22, 0.03], [0, 4.22]], iron), -3.132, 0, -1.68), fine(move(around(move(screw(0.06), 0, 4.2, 0.54), "y", 8), -3.132, 0, -1.68), 1),
    paint(tube([[1.2, 2.4, -1.5], [1.7, 3.0, -1.9], [2.03, 3.3, -2.24]], 0.26, { taper: 0.3 }), frame),
  ), { h: 0.022, name: "horn brackets" });
}

function jets(b: Blueprint): void {
  const out = unit([0, -0.9, -0.43]), up: V3 = [0, -out[1], -out[2]], mouth: V3 = [0.95, -0.98, -2.4];
  const f = round([[0, 0.52], [0.2, 0.44], [0.5, 0.37], [0.95, 0.34]]);
  const put = (s: Solid): Solid => sym(aim(s, up, mouth));
  b.armor("chest", put(add(
    horn(f, { y: [0, 0.2, 0.5, 0.95], mouth: 0, coat: navy, lining: gun, rim: signal, r: 0.055, n: 12, t: 0.12, ribs: 8, rib: 0.022 }),
    turned([[0, 0.92], [0.42, 0.92, 0.02], [0.44, 1.02, 0.02], [0.44, 1.2, 0.03], [0.3, 1.3], [0, 1.3]], iron),
  )), { mat: navy, h: 0.02, name: "jet horns" });
  b.frame("chest", put(add(
    paint(lathe(poly([[0, 0.72], [0.31, 0.66], [0.34, 0.46], [0.3, 0.38], [0.14, 0.5], [0, 0.52]]), "y"), heat), paint(tube([[0, 1.2, 0], [0, 1.5, -0.1], [0, 1.72, -0.34]], 0.24), frame), fine(paint(around(move(box(0.016, 0.07, 0.15, 0.006), 0, 0.34, 0.2), "y", 6), steel), 1),
  )), { h: 0.018, name: "jet cores" });
  b.nozzle("chest", mouth, out, 0.42, "back");
  b.nozzle("chest", [-mouth[0], mouth[1], mouth[2]], out, 0.42, "back");
}

const FACE = form([{ y: -0.46, w: 0.5, f: 0.58, k: 0.5, e: 0.94 }, { y: -0.1, w: 0.74, f: 0.84, k: 0.7, e: 0.92 }, { y: 0.4, w: 0.8, f: 0.92, k: 0.78, e: 0.92 }, { y: 1.0, w: 0.8, f: 0.88, k: 0.82, e: 0.94 }]);
function head(b: Blueprint): void {
  b.frame("head", add(
    paint(hull(FACE, [-0.46, -0.1, 0.4, 1.0], -0.08, 20), dark), paint(skin(FACE, { y: [0.2, 0.44, 0.68], from: -1.16, to: 1.16, out: -0.03, t: 0.06, n: 12 }), eye),
  ), { h: 0.02, name: "skull" });
  b.frame("head", add(...Array.from({ length: 11 }, (_, i) => paint(vane(FACE, [0.1, 0.44, 0.78], -1.2 + i * 0.24, 0.036, -0.02, 0.1), steel))), { h: 0.014, name: "siren slots" });
  b.armor("head", add(
    paint(skin(FACE, { y: [0.72, 0.82, 0.94], from: -1.34, to: 1.34, out: 0.13, t: 0.18, n: 14, c: 0.03 }), navy), paint(skin(FACE, { y: [-0.04, 0.06, 0.16], from: -1.34, to: 1.34, out: 0.13, t: 0.18, n: 14, c: 0.03 }), navy),
    paint(skin(FACE, { y: [-0.48, -0.3, -0.04], from: -1.2, to: 1.2, out: 0.05, t: 0.12, n: 14, c: 0.03 }), main),
  ), { mat: navy, h: 0.018, name: "stator rings" });
  b.frame("head", fine(add(...[0.05, 0.83].flatMap((y) => Array.from({ length: 6 }, (_, i) => pin(FACE, screw(0.034), y, -1.15 + i * 0.46, 0.13)))), 1), { h: 0.014, name: "stator screws" });
  b.armor("head", sym(move(turnX(add(
    turned([[0, -0.12], [0.4, -0.12, 0.03], [0.44, 0.0, 0.05], [0.4, 0.16, 0.07], [0.28, 0.2, 0.02], [0, 0.2]], navy), turned([[0.27, 0.16], [0.34, 0.16], [0.34, 0.22, 0.02], [0.27, 0.22]], brass), turned([[0, 0.18], [0.2, 0.18], [0.18, 0.26, 0.03], [0, 0.28]], signal),
  )), 0.82, 0.36, 0)), { mat: navy, h: 0.018, name: "ear guards" });
  const brim = form([{ y: -0.5, w: 1.42, f: 1.24, k: 2.06 }, { y: -0.4, w: 1.36, f: 1.2, k: 1.86 }, { y: -0.18, w: 1.18, f: 1.1, k: 1.44 }, { y: 0.06, w: 1.0, f: 1.0, k: 1.04 }]);
  const crown = form([{ y: -0.12, w: 1.0, f: 1.02, k: 1.06 }, { y: 0.24, w: 0.99, f: 1.01, k: 1.04 }, { y: 0.54, w: 0.88, f: 0.9, k: 0.93 }, { y: 0.76, w: 0.66, f: 0.67, k: 0.7 }, { y: 0.9, w: 0.36, f: 0.36, k: 0.38 }, { y: 0.95, w: 0.1, f: 0.1, k: 0.1 }]);
  const tip = (s: Solid): Solid => move(turn(s, -0.3, 0, 0), 0, 1.0, -0.06), sit = (s: Solid): Solid => move(turn(s, -0.14, 0, 0), 0, 1.02, -0.04);
  const row = (y: number, r: number): Solid => tube(Array.from({ length: 41 }, (_, i) => brim.at(y, (i / 40) * TAU, 0)), r);
  b.armor("head", tip(add(
    horn(brim, { y: [-0.5, -0.4, -0.18, 0.06], mouth: -0.5, coat: oilskin, lining: navy, rim: oilskin, r: 0.062, n: 16, t: 0.2 }), fine(paint(add(row(-0.43, 0.022), row(-0.34, 0.022), row(-0.24, 0.022), row(-0.12, 0.022)), oilskin), 1),
  )), { mat: oilskin, h: 0.02, name: "souwester brim" });
  const seams = [0.52, 1.57, 2.62].flatMap((a) => [a, -a]);
  b.armor("head", sit(add(
    paint(hull(crown, [-0.12, 0.24, 0.54, 0.76, 0.9, 0.95], 0, 28), oilskin), ...seams.map((a) => fine(paint(tube(trail(crown, [[0.02, a], [0.4, a], [0.72, a], [0.92, a]], 0.0, 5), 0.034), oilskin), 1)),
    paint(hull(crown, [-0.02, 0.03, 0.08], 0.03, 28, 0.015), oilskin), turned([[0, 0.88], [0.17, 0.9, 0.03], [0.15, 1.0, 0.04], [0, 1.02]], oilskin),
  )), { mat: oilskin, h: 0.02, name: "souwester crown" });
  b.frame("head", add(
    paint(sym(tube(curve([[0.98, 0.72, -0.1], [1.0, 0.36, 0.0], [0.92, -0.06, 0.12], [0.56, -0.4, 0.42], [0.0, -0.55, 0.52]]), 0.045)), rubber),
  ), { h: 0.018, name: "chin strap" });
}

const J: V3 = [0.986, -0.432, 0];
const BELL = round([[-1.2, 1.7], [-1.04, 1.5], [-0.76, 1.32], [-0.36, 1.19], [0.1, 1.11], [0.55, 0.98], [0.84, 0.74], [1.0, 0.4], [1.04, 0.12]]);
function sleeves(b: Blueprint): void {
  const put = (s: Solid): Solid => move(turn(s, 0, 0, 0.26), ...J), from = Math.PI / 2 - 2.2, to = Math.PI / 2 + 2.2;
  const n: V3 = [Math.cos(0.26), Math.sin(0.26), 0], r = 1.2, at: V3 = [J[0] + n[0] * r - Math.sin(0.26) * 0.06, J[1] + n[1] * r + Math.cos(0.26) * 0.06, 0];
  b.armor("pauldron", put(horn(BELL, { y: [-1.2, -1.04, -0.76, -0.36, 0.1, 0.55, 0.84, 1.0], mouth: -1.2, coat: main, lining: red, rim: signal, parts: 3, n: 8, r: 0.085, from, to, t: 0.12 })), { mat: main, h: 0.022, name: "bell sleeve" });
  b.armor("pauldron", put(paint(skin(BELL, { y: [-0.4, -0.1, 0.2, 0.52], from: Math.PI / 2 - 0.52, to: Math.PI / 2 + 0.52, out: 0.06, t: 0.1, n: 8, c: 0.03 }), navy)), { mat: navy, h: 0.022, name: "number plate", marks: [{ key: "num/w/10", at, n, w: 0.8, up: [0, 1, 0] }] });
  const hoop = (y: number, high: number, t: number, mat: number): Solid => paint(skin(BELL, { y: [y - high / 2, y + high / 2], from, to, out: t, t: t + 0.03, n: 24, c: 0.012 }), mat);
  b.armor("pauldron", put(add(
    hoop(-0.52, 0.1, 0.05, signal), hoop(-0.72, 0.06, 0.04, navy), hoop(0.66, 0.12, 0.05, navy),
    turned([[0, 0.96], [0.5, 0.9, 0.04], [0.5, 1.04, 0.04], [0.34, 1.12, 0.04], [0.3, 1.2, 0.03], [0, 1.2]], navy), hoop(-0.62, 0.02, 0.03, navy),
    paint(add(...[-1.42, -0.68, 0.68, 1.42].map((q) => vane(BELL, [-0.44, -0.2, 0.2, 0.58], Math.PI / 2 + q, 0.04, -0.02, 0.1))), main),
  )), { mat: navy, h: 0.02, name: "bell hoops" });
  b.frame("pauldron", put(add(
    paint(tube([[-0.2, 1.14, 0], [-0.22, 1.36, 0], [-0.1, 1.5, 0], [0.1, 1.5, 0], [0.22, 1.36, 0], [0.2, 1.14, 0]], 0.065), steel), fine(around(move(screw(0.05), 0, 1.07, 0.42), "y", 6), 1),
    fine(add(...Array.from({ length: 11 }, (_, i) => pin(BELL, screw(0.036), 0.66, from + 0.2 + (i * (to - from - 0.4)) / 10, 0.05))), 1),
  )), { h: 0.018, name: "bell crown" });
}

function arms(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(ball(0.62), rubber), paint(limb([{ y: -2.6, w: 0.34, f: 0.36, b: -0.36, c: 0.12, x: 0.13 }, { y: -0.2, w: 0.42, f: 0.44, b: -0.44, c: 0.14 }]), frame),
  ), { name: "bone" });
  const fold = (r: number, y0: number, y1: number, n: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): Dot[] => {
    const h = (y1 - y0) / n, y = y0 + h * i;
    return [[r - 0.1, y], [r, y + h * 0.3, 0.05], [r, y + h * 0.7, 0.05], [r - 0.1, y + h]];
  }).flat(), [0, y1]], rubber);
  b.armor("shoulder", move(add(
    far(fold(0.7, -1.46, -0.24, 5), turned([[0, -1.46], [0.66, -1.46], [0.66, -0.24], [0, -0.24]], rubber)), turned([[0.4, -2.06], [0.7, -2.06, 0.04], [0.78, -1.92, 0.03], [0.78, -1.5, 0.03], [0.7, -1.42, 0.03], [0.4, -1.42]], navy), turned([[0.6, -1.78], [0.82, -1.78, 0.016], [0.82, -1.66, 0.016], [0.6, -1.66]], signal),
  ), 0.09, 0, 0), { mat: navy, h: 0.022, name: "upper sleeve" });
  b.frame("elbow", add(
    turnX(add(cylm(0.54, -0.62, 0.62, frame), cylm(0.44, 0.6, 0.72, iron), cylm(0.22, 0.7, 0.8, brass))), turnX(turn(add(cylm(0.44, 0.6, 0.72, iron), cylm(0.22, 0.7, 0.8, brass)), Math.PI, 0, 0)),
    paint(limb([{ y: -2.5, w: 0.34, f: 0.36, b: -0.36, c: 0.1 }, { y: 0.1, w: 0.34, f: 0.38, b: -0.38, c: 0.1 }]), frame),
  ), { h: 0.02, name: "bone" });
  const cuff = form([{ y: -2.5, w: 1.1, f: 1.12, k: 1.1, x: 0.04 }, { y: -2.36, w: 1.0, f: 1.02, k: 1.0, x: 0.04 }, { y: -2.0, w: 0.88, f: 0.92, k: 0.88, x: 0.04 }, { y: -1.4, w: 0.8, f: 0.85, k: 0.8, x: 0.04 }, { y: -0.7, w: 0.76, f: 0.8, k: 0.74, x: 0.03 }, { y: -0.34, w: 0.64, f: 0.68, k: 0.62, x: 0.02 }]);
  b.armor("elbow", add(
    horn(cuff, { y: [-2.5, -2.36, -2.0, -1.4], mouth: -2.5, coat: main, lining: red, rim: signal, n: 12, r: 0.066 }), paint(hull(cuff, [-1.46, -1.1, -0.7, -0.34], 0, 24, 0.05), main),
  ), { mat: main, h: 0.022, name: "forearm horn" });
  b.armor("elbow", add(paint(hull(cuff, [-1.5, -1.4, -1.3], 0.05, 26, 0.015), navy), paint(hull(cuff, [-1.24, -1.19], 0.035, 26, 0.01), signal), paint(hull(cuff, [-0.86, -0.7, -0.54], 0.05, 26, 0.02), navy)), { mat: navy, h: 0.02, name: "forearm hoops" });
  b.frame("elbow", fine(add(...Array.from({ length: 12 }, (_, i) => pin(cuff, screw(0.036), -1.4, (i / 12) * TAU, 0.05))), 1), { h: 0.018, name: "hoop screws" });
  const spray = (s: Solid): Solid => move(s, 0.98, -1.3, 0);
  b.armor("elbowL", spray(add(
    paint(extrude(poly([[-0.2, 0.5, 0.05], [0.12, 0.5, 0.08], [0.24, 0.36, 0.08], [0.24, -0.44, 0.06], [0.14, -0.56, 0.05], [-0.2, -0.56, 0.03]]), "z", -0.56, 0.56, 0.05), navy),
    ...[-0.34, 0, 0.34].map((z) => move(turned([[0, -0.5], [0.13, -0.5], [0.13, -0.66, 0.02], [0.1, -0.78], [0.15, -1.06, 0.02], [0.12, -1.06], [0.08, -0.8], [0, -0.78]], brass), 0.04, 0, z)),
  )), { mat: navy, h: 0.02, name: "fog sprayer" });
  b.frame("elbowL", spray(add(
    fine(add(...[-0.42, 0.42].flatMap((z) => [-0.34, 0.26].map((y) => aim(screw(0.05), [1, 0, 0], [0.24, y, z])))), 1), aim(add(turned([[0, 0], [0.2, 0], [0.2, 0.05, 0.015], [0, 0.05]], brass), paint(add(ring(0.14, 0.03, "y"), box(0.13, 0.02, 0.025), box(0.025, 0.02, 0.13)), red), paint(cyl(0.03, 0, 0.1, "y"), steel)), [1, 0, 0], [0.24, -0.04, 0]),
    paint(tube([[0, 0.48, 0], [0, 0.72, 0.02], [-0.3, 1.0, 0.1], [-0.5, 1.3, 0.2]], 0.07), rubber),
  )), { h: 0.018, name: "sprayer valve" });
  const face = Array.from({ length: 9 }, (_, i): V2 => [Math.sin((i / 8) * 1.15 - 0.3) * 0.33, Math.cos((i / 8) * 1.15 - 0.3) * 0.33]);
  b.armor("elbowR", flip(aim(add(
    turned([[0, -0.2], [0.5, -0.2], [0.52, 0.02, 0.03], [0.5, 0.12, 0.04], [0, 0.12]], navy), turned([[0.36, 0.1], [0.46, 0.1], [0.46, 0.19, 0.02], [0.4, 0.22, 0.02], [0.36, 0.17]], brass), turned([[0, 0.1], [0.37, 0.1], [0.37, 0.14], [0, 0.14]], white),
  ), [1, 0, 0], [0.86, -1.12, 0])), { mat: navy, h: 0.02, name: "blast timer" });
  b.frame("elbowR", flip(aim(add(
    paint(extrude(poly([[0, 0], ...face]), "y", 0.13, 0.155, 0), red), paint(move(turn(box(0.022, 0.012, 0.15, 0.006), 0, 2.4, 0), -0.09, 0.17, 0.1), dark), turned([[0, 0.13], [0.06, 0.13], [0.06, 0.21, 0.015], [0, 0.21]], brass),
    fine(around(aim(screw(0.036), [0, 0, 1], [0, -0.04, 0.51]), "y", 8), 1), paint(move(add(cyl(0.05, 0.44, 0.62, "x"), aim(cyl(0.12, 0, 0.09, "y", 0.02), [1, 0, 0], [0.6, 0, 0])), 0, 0.02, 0), brass),
  ), [1, 0, 0], [0.86, -1.12, 0])), { h: 0.018, name: "timer hand" });
  hand(b, { k: 1.08, mat: frame, back: main, knuckle: brass });
}

const LEG = form([{ y: -2.5, w: 0.74, f: 0.8, k: 0.6, x: 0.08, e: 0.92 }, { y: -1.8, w: 0.77, f: 0.88, k: 0.7, x: 0.0, e: 0.9 }, { y: -1.0, w: 0.78, f: 0.92, k: 0.84, x: -0.1, e: 0.9 }, { y: -0.3, w: 0.66, f: 0.76, k: 0.74, x: -0.12, e: 0.92 }]);
function thighs(b: Blueprint): void {
  b.frame("hip", add(paint(ball(0.54), frame), paint(limb([{ y: -2.6, w: 0.42, f: 0.44, b: -0.44, c: 0.14, x: 0.08 }, { y: -0.2, w: 0.5, f: 0.52, b: -0.52, c: 0.16 }]), frame)), { name: "bone" });
  b.armor("hip", paint(hull(LEG, [-2.3, -1.8, -1.0, -0.3], 0, 22, 0.06), navy), { mat: navy, h: 0.024, name: "trouser" });
  const plateF = { y: [-2.14, -1.7, -1.1, -0.6], from: glide([-2.14, -0.6], [-0.62, -0.8]), to: glide([-2.14, -0.6], [0.62, 0.8]), n: 8 };
  const plateS = { y: [-2.0, -1.5, -0.9, -0.5], from: 1.06, to: 2.3, n: 7 };
  b.armor("hip", add(lined(LEG, { ...plateF, out: 0.11, t: 0.12 }, main, trim, 0.034), lined(LEG, { ...plateS, out: 0.06, t: 0.1 }, main, trim, 0.034)), { mat: main, h: 0.022, name: "thigh plates" });
  b.frame("hip", add(
    paint(skin(LEG, { y: [-2.0, -1.2, -0.5], from: 1.5, to: 1.86, out: 0.085, t: 0.05, n: 3 }), signal), paint(hull(LEG, [-2.36, -2.27, -2.18], 0.06, 24, 0.02), iron),
    fine(add(...[-1.96, -0.8].flatMap((y) => [-0.44, 0.44].map((a) => pin(LEG, screw(0.05), y, a, 0.11)))), 1),
  ), { h: 0.02, name: "trouser stripe" });
  b.frame("cuff", turnX(cylm(0.56, -0.66, 0.66, frame)), { h: 0.02, name: "knee pin" });
}

const SHIN = form([
  { y: -2.86, w: 1.4, f: 1.52, k: 1.6, x: 0.12, z: -0.05 }, { y: -2.7, w: 1.25, f: 1.35, k: 1.4, x: 0.11, z: -0.05 }, { y: -2.36, w: 1.1, f: 1.18, k: 1.18, x: 0.1, z: -0.04 }, { y: -1.8, w: 0.98, f: 1.06, k: 1.02, x: 0.08, z: -0.02 }, { y: -1.1, w: 0.9, f: 0.98, k: 0.84, x: 0.06 }, { y: -0.5, w: 0.78, f: 0.84, k: 0.5, x: 0.04 },
]);
function shins(b: Blueprint): void {
  b.frame("knee", add(
    paint(limb([{ y: -3.0, w: 0.4, f: 0.36, b: -0.5, c: 0.14, x: 0.08 }, { y: -0.2, w: 0.44, f: 0.48, b: -0.48, c: 0.16 }]), frame),
    turnX(add(cylm(0.5, -0.8, 0.8, frame), cylm(0.42, 0.78, 0.9, iron), cylm(0.2, 0.88, 0.98, brass))), turnX(turn(add(cylm(0.42, 0.78, 0.9, iron), cylm(0.2, 0.88, 0.98, brass)), Math.PI, 0, 0)),
  ), { h: 0.02, name: "bone" });
  b.armor("knee", add(
    horn(SHIN, { y: [-2.86, -2.7, -2.36, -1.8, -1.3], mouth: -2.86, coat: main, lining: red, rim: signal, n: 14, r: 0.085, ribs: 10, rib: 0.03, t: 0.12 }), paint(hull(SHIN, [-1.36, -1.1, -0.8, -0.5], 0, 26, 0.05), main),
  ), { mat: main, h: 0.022, name: "bell bottoms" });
  b.armor("knee", add(paint(hull(SHIN, [-1.42, -1.32, -1.22], 0.05, 28, 0.015), navy), paint(hull(SHIN, [-1.14, -1.08], 0.04, 28, 0.012), signal)), { mat: navy, h: 0.02, name: "shin hoops" });
  const cap = (s: Solid): Solid => move(turnZ(s), 0.02, 0.02, 0.62);
  b.armor("knee", cap(add(
    turned([[0, 0], [0.72, 0, 0.03], [0.76, 0.14, 0.04], [0.76, 0.28, 0.04], [0.66, 0.36, 0.03], [0.5, 0.36, 0.02], [0.46, 0.44, 0.03], [0, 0.46]], navy), turned([[0, 0.42], [0.36, 0.42], [0.3, 0.52, 0.05], [0, 0.56]], signal),
  )), { mat: navy, h: 0.02, name: "blind flange" });
  b.frame("knee", add(
    fine(cap(around(move(screw(0.06), 0, 0.36, 0.58), "y", 8)), 1), fine(add(...Array.from({ length: 12 }, (_, i) => pin(SHIN, screw(0.036), -1.32, (i / 12) * TAU, 0.05))), 1),
  ), { h: 0.018, name: "shin screws" });
  const d = unit([0, 0.92, 0.39]), mouth: V3 = [0.06, -2.2, -1.74];
  const put = (s: Solid): Solid => aim(s, d, mouth, [0, 0, 1]);
  const bell = round([[0, 0.5], [0.12, 0.42], [0.36, 0.34], [0.68, 0.3]]);
  b.armor("knee", put(add(
    horn(bell, { y: [0, 0.12, 0.36, 0.68], mouth: 0, coat: navy, lining: gun, rim: signal, r: 0.05, n: 10, t: 0.1, ribs: 6, rib: 0.022 }),
    turned([[0, 0.64], [0.38, 0.64, 0.02], [0.4, 0.7, 0.02], [0.4, 0.82, 0.03], [0.26, 0.9], [0, 0.9]], iron),
  )), { mat: navy, h: 0.02, name: "leg jet" });
  b.frame("knee", add(
    put(add(paint(lathe(poly([[0, 0.62], [0.24, 0.56], [0.27, 0.38], [0.12, 0.44], [0, 0.46]]), "y"), heat), fine(around(aim(screw(0.036), [0, 0, 1], [0, 0.76, 0.4]), "y", 8), 1))),
    paint(tube(curve([step(mouth, d, 0.8), step(mouth, d, 1.0), [0.06, -0.98, -1.12], [0.06, -0.92, -0.7]], 4), 0.18), copper), paint(skin(SHIN, { y: [-1.16, -0.94, -0.7], from: Math.PI - 0.5, to: Math.PI + 0.5, out: 0.07, t: 0.1, n: 6 }), navy),
  ), { h: 0.018, name: "leg jet core" });
  b.nozzle("knee", mouth, [-d[0], -d[1], -d[2]], 0.32, "leg");
}

const SOLE = -1.2;
function feet(b: Blueprint): void {
  const outline = (k: number, f: number, l: number): V2[] => [[-k + 0.06, f], [-k - 0.02, 0.1], [-k + 0.06, -l + 0.36], [-k + 0.38, -l], [k - 0.38, -l], [k - 0.06, -l + 0.36], [k + 0.02, 0.1], [k - 0.06, f]];
  const slab = (pts: V2[], y0: number, y1: number, mat: number, c = 0.04): Solid => paint(extrude(poly(pts.map(([x, z], i): Dot => [x, z, i === 0 || i === pts.length - 1 ? 0 : 0.16]).reverse()), "y", y0, y1, c), mat);
  b.armor("ankle", add(
    slab(outline(1.04, 0.98, 1.28), SOLE, SOLE + 0.16, navy, 0.03), slab(outline(0.9, 0.95, 1.12), SOLE + 0.14, SOLE + 0.36, navy, 0.05), slab(outline(0.84, 0.84, 1.04), SOLE + 0.62, SOLE + 0.8, main, 0.04), slab(outline(0.865, 0.865, 1.065), SOLE + 0.69, SOLE + 0.73, signal, 0.01),
  ), { mat: navy, h: 0.022, name: "engine mount" });
  const damper = add(turned([[0, 0], [0.27, 0, 0.02], [0.27, 0.05], [0.2, 0.08, 0.03], [0.28, 0.14, 0.04], [0.2, 0.2, 0.03], [0.27, 0.24], [0.27, 0.3, 0.02], [0, 0.3]], rubber), turned([[0, 0.44], [0.17, 0.44, 0.02], [0.17, 0.5, 0.02], [0.1, 0.52], [0.1, 0.62, 0.02], [0, 0.62]], steel));
  b.frame("ankle", add(
    ...[[-0.56, -0.72], [0.56, -0.72], [-0.56, 0.52], [0.56, 0.52]].map(([x, z]) => move(damper, x!, SOLE + 0.34, z!)),
    paint(ball(0.52), rubber), turned([[0, -0.5], [0.66, -0.5, 0.05], [0.62, -0.3, 0.06], [0.46, -0.1, 0.05], [0, -0.1]], iron),
    fine(add(...[-0.9, -0.45, 0, 0.45].map((z) => paint(move(box(0.8, 0.04, 0.1, 0.02), 0, SOLE, z), rubber))), 0),
    fine(sym(add(...[-0.86, -0.3, 0.3, 0.78].map((z) => move(screw(0.05), 0.97 - (z < -0.8 ? 0.05 : 0), SOLE + 0.16, z)))), 1), fine(sym(move(screw(0.05), 0.36, SOLE + 0.16, -1.2)), 1),
  ), { h: 0.02, name: "dampers" });
  const LOW = SOLE + 0.8, slant = (z: number): number => LOW + 0.55 - Math.max(0, z - 0.2) * 0.32;
  const nose: V2[] = [[-0.98, 0.03], [-0.94, 0.6], [-0.52, 1.12], [0.52, 1.12], [0.94, 0.6], [0.98, 0.03]];
  const corner = unit([0.78, 0, 0.62]);
  const plate = extrude(poly([[0.05, LOW + 0.14], [0.05, LOW + 0.55, 0.03], [0.2, LOW + 0.55, 0.05], [1.0, slant(1.0), 0.05], [1.0, LOW + 0.14]]), "x", -0.84, 0.84, 0.04);
  b.armor("toe", add(
    slab(nose.slice().reverse(), LOW, LOW + 0.16, navy, 0.03), paint(meet(meet(plate, half(corner[0], 0, corner[2], 1.0)), half(-corner[0], 0, corner[2], 1.0)), signal),
  ), { mat: signal, h: 0.022, name: "treadle" });
  b.frame("toe", add(
    turnX(cylm(0.17, -0.94, 0.94, iron)),
    ...[[0.34, 0.68], [0.54, 0.6], [0.74, 0.46], [0.92, 0.32]].map(([z, w]) => paint(move(turn(box(w!, 0.03, 0.045, 0.015), 0.31, 0, 0), 0, slant(z!) + 0.012, z!), rubber)),
    fine(sym(add(move(screw(0.05), 0.89, LOW + 0.16, 0.4), move(screw(0.05), 0.3, LOW + 0.16, 1.06))), 1),
  ), { h: 0.018, name: "toe pin" });
}

const OUT = unit([-0.14, 0.31, 0.94]);
const PETAL = 10;
function trumpet(b: Blueprint): void {
  const f = bloom([[0, 0.46, 0], [0.8, 0.52, 0], [1.7, 0.66, 0.005], [2.6, 0.9, 0.02], [3.4, 1.24, 0.04], [4.0, 1.6, 0.055], [4.5, 2.0, 0.07], [4.84, 2.34, 0.08], [5.0, 2.52, 0.085]], PETAL);
  const ys = [0, 0.8, 1.7, 2.6, 3.4, 4.0, 4.5, 4.84, 5.0], put = (s: Solid): Solid => aim(s, OUT, [0, 0.75, 0], [0, 1, 0]);
  b.armor("bugle", put(horn(f, { y: ys, mouth: 5.0, coat: main, lining: red, rim: signal, parts: PETAL, n: 6, r: 0.085, t: 0.12, ribs: PETAL, rib: 0.045, ribMat: navy })), { mat: main, h: 0.022, name: "great horn" });
  const hoop = (y: number, high: number, t: number, mat: number): Solid => paint(add(...Array.from({ length: PETAL }, (_, i) => skin(f, { y: [y - high / 2, y + high / 2], from: (i / PETAL) * TAU, to: ((i + 1) / PETAL) * TAU, out: t, t: t + 0.02, n: 4, c: 0.01 }))), mat);
  b.armor("bugle", put(add(
    turned([[0.4, -0.02], [0.72, -0.02, 0.02], [0.72, 0.12, 0.02], [0.54, 0.16, 0.03], [0.5, 0.3], [0.4, 0.3]], navy), hoop(1.7, 0.12, 0.05, navy), hoop(3.0, 0.12, 0.05, navy), hoop(4.18, 0.16, 0.05, signal),
    turned([[0, -0.02], [0.78, -0.02, 0.03], [0.78, -0.16, 0.03], [0, -0.16]].reverse() as Dot[], iron),
    turned([[0, -1.92], [0.9, -1.92, 0.05], [0.98, -1.82, 0.04], [0.98, -1.42], [0, -1.42]], navy), turned([[0, -2.04], [0.34, -2.02, 0.03], [0.4, -1.9], [0, -1.9]], iron), turned([[0, -1.44], [1.06, -1.44, 0.03], [1.06, -1.28, 0.03], [0, -1.28]], signal),
    far(turned([[0, -1.3], [0.9, -1.3], ...[0, 1, 2, 3, 4].flatMap((i): Dot[] => [[0.88, -1.22 + i * 0.2], [1.0, -1.22 + i * 0.2, 0.012], [1.0, -1.14 + i * 0.2, 0.012], [0.88, -1.14 + i * 0.2]]), [0.88, -0.16], [0, -0.16]], iron), turned([[0, -1.3], [0.95, -1.3], [0.95, -0.16], [0, -0.16]], iron)),
  )), { mat: navy, h: 0.022, name: "diaphone" });
  b.armor("bugle", put(turned([[0, -1.955], [0.84, -1.955, 0.02], [0.84, -1.88], [0, -1.88]], navy)), { mat: navy, h: 0.022, name: "maker's plate", marks: [{ key: "arc/w/FOG SIGNAL+ORVELKA", at: step([0, 0.75, 0], OUT, -1.955), n: [-OUT[0], -OUT[1], -OUT[2]], w: 1.72, up: [0, 1, 0], deep: 0.1, free: true }] });
  const wheel = add(
    paint(ring(0.5, 0.055, "y"), red), paint(add(...[0, 1, 2, 3, 4].map((i) => turn(tube([[0, 0.06, 0.1], [0, 0.1, 0.26], [0, 0, 0.5]], 0.035), 0, (i / 5) * TAU, 0))), red), turned([[0, -0.08], [0.13, -0.08, 0.02], [0.13, 0.12, 0.03], [0, 0.12]], brass), paint(cyl(0.06, 0, 0.5, "y"), steel),
  );
  b.frame("bugle", put(add(
    fine(around(move(turn(screw(0.055), Math.PI, 0, 0), 0, -1.44, 0.98), "y", 12), 1), fine(around(move(screw(0.05), 0, 0.12, 0.62), "y", 8), 1),
    move(wheel, 0, -2.44, 0),
    ...[0, 1, 2].map((i) => {
      const a = (i / 3) * TAU + Math.PI / PETAL + Math.PI;
      return paint(tube([[Math.sin(a) * 0.98, -0.1, Math.cos(a) * 0.98], f.at(4.1, a, 0.06)], 0.04), steel);
    }),
    paint(lathe(poly([[0, 1.5], [0.2, 1.7, 0.05], [0.36, 2.3, 0.2], [0.3, 2.9, 0.2], [0.05, 3.5, 0.04], [0, 3.5]]), "y"), brass), ...[0, 1, 2, 3].map((i) => paint(turn(box(0.03, 0.14, 0.72, 0.02), 0, (i / 4) * Math.PI, 0), brass)).map((s) => move(s, 0, 2.35, 0)),
  )), { h: 0.02, name: "horn gear" });
  const hub = step([0, 0.75, 0], OUT, -0.72);
  b.frame("bugle", add(
    turned([[0, -0.44], [0.78, -0.44, 0.03], [0.78, -0.3, 0.03], [0.6, -0.24], [0, -0.24]], iron),
    ...[-1, 1].map((k) => move(paint(extrude(poly([[-0.66, -0.3, 0.05], [0.56, -0.3, 0.05], [0.36, 0.2, 0.2], [-hub[2] * -1 + 0.38, hub[1], 0.36], [hub[2], hub[1] + 0.4, 0.3], [hub[2] - 0.38, hub[1], 0.36]]), "x", -0.08, 0.08, 0.03), navy), k * 1.16 + hub[0] * 0.5, 0, 0)),
    ...[-1, 1].map((k) => aim(add(cylm(0.3, -0.1, 0.14, iron), cylm(0.16, 0.1, 0.2, brass)), [k, 0, 0], [k * 1.2 + hub[0] * 0.5, hub[1], hub[2]])),
    paint(add(move(box(1.2, 0.1, 0.5, 0.03), 0, -0.26, 0)), navy),
    paint(tube([[0.3, -0.3, -0.5], [0.34, 0.0, -0.9], [0.3, -0.05, -1.3], [0.2, 0.1, -1.5]], 0.12), copper),
  ), { h: 0.02, name: "yoke" });
}

const PIPES: readonly [V3, V3, number, number][] = [[[0.2, 0.62, 0.1], unit([0.14, 0.05, 0.99]), 2.5, 0.92], [[0.88, 1.42, -0.04], unit([0.28, 0.2, 0.94]), 1.95, 0.7], [[1.42, 2.06, -0.16], unit([0.42, 0.34, 0.84]), 1.5, 0.54]];
function chime(b: Blueprint): void {
  b.armor("piper", add(...PIPES.map(([at, d, l, r]) => {
    const f = round([[0, r * 0.24], [l * 0.4, r * 0.32], [l * 0.7, r * 0.5], [l * 0.88, r * 0.74], [l, r]]);
    return aim(add(
      horn(f, { y: [0, l * 0.4, l * 0.7, l * 0.88, l], mouth: l, coat: signal, lining: red, rim: brass, n: 10, r: 0.045, t: 0.08 }),
      turned([[0, -0.36], [r * 0.4, -0.34, 0.04], [r * 0.46, -0.1, 0.03], [r * 0.46, 0.02, 0.02], [r * 0.2, 0.05], [0, 0.05]], navy), turned([[r * 0.2, l * 0.4], [r * 0.38, l * 0.4, 0.012], [r * 0.4, l * 0.4 + 0.09, 0.012], [r * 0.2, l * 0.4 + 0.09]], navy),
    ), d, at);
  })), { mat: signal, h: 0.02, name: "chime horns" });
  const back = PIPES.map(([at, d]) => step(at, d, -0.42)), [low, mid, top] = [back[0]!, back[1]!, back[2]!];
  b.frame("piper", add(
    paint(extrude(rect(0.56, 0.3, 0.1), "y", -0.24, 0.04, 0.05), iron), paint(tube(curve([[0, 0, -0.2], [0.02, 0.3, -0.34], low, mid, top, step(top, unit([top[0] - mid[0], top[1] - mid[1], top[2] - mid[2]]), 0.34)], 4), 0.17), brass),
    ...PIPES.map(([at, d, , r]) => paint(tube([step(at, d, -0.44), step(at, d, -0.3)], r * 0.26), brass)),
    ...[low, mid, top].map((p) => paint(seated(p, unit([top[0] - low[0], top[1] - low[1], top[2] - low[2]]), cyl(0.23, -0.07, 0.07, "y", 0.02)), navy)),
    paint(tube([[0.3, -0.1, -0.1], [0.8, 0.5, -0.3], [1.0, 1.1, -0.42]], 0.09), iron),
    paint(tube(curve([[0, 0.02, -0.36], [-0.34, -0.16, -0.46], [-0.8, -0.3, -0.3], [-1.24, -0.42, 0.06]], 4), 0.08), copper), fine(sym(add(move(screw(0.06), 0.42, 0.04, 0.14), move(screw(0.06), 0.42, 0.04, -0.14))), 1),
  ), { h: 0.02, name: "chime block" });
}

function hailer(b: Blueprint): void {
  const f = round([[1.5, 0.32], [2.6, 0.4], [3.6, 0.58], [4.4, 0.84], [5.0, 1.14], [5.3, 1.34]]);
  const z = (s: Solid): Solid => turnZ(s);
  b.armor("gun", held(z(add(
    horn(f, { y: [1.5, 2.6, 3.6, 4.4, 5.0, 5.3], mouth: 5.3, coat: main, lining: red, rim: signal, n: 13, r: 0.07, ribs: 8, rib: 0.028 }),
    turned([[0.3, 4.52], [0.915, 4.5, 0.01], [0.98, 4.66, 0.01], [0.6, 4.66]], signal), turned([[0.3, 3.0], [0.52, 3.0, 0.015], [0.54, 3.12, 0.015], [0.3, 3.12]], navy),
  ))), { mat: main, h: 0.022, name: "hailer horn" });
  b.armor("gun", held(z(add(
    turned([[0, -1.3], [0.36, -1.28, 0.05], [0.58, -1.1, 0.08], [0.62, -0.8, 0.03], [0.62, -0.7], [0, -0.7]], navy), turned([[0, -0.72], [0.7, -0.72, 0.02], [0.7, -0.58, 0.02], [0, -0.58]], signal),
    far(turned([[0, -0.6], [0.5, -0.6], ...[0, 1, 2, 3, 4, 5].flatMap((i): Dot[] => [[0.5, -0.54 + i * 0.2], [0.62, -0.54 + i * 0.2, 0.012], [0.62, -0.46 + i * 0.2, 0.012], [0.5, -0.46 + i * 0.2]]), [0.5, 0.66], [0.66, 0.68, 0.03], [0.66, 0.92, 0.03], [0.48, 1.06, 0.04], [0.42, 1.5], [0, 1.5]], iron), turned([[0, -0.6], [0.58, -0.6], [0.58, 0.68], [0.66, 0.68], [0.66, 0.92], [0.42, 1.1], [0.42, 1.5], [0, 1.5]], iron)),
    fine(around(move(turn(screw(0.05), Math.PI, 0, 0), 0, -0.72, 0.62), "y", 10), 1),
  ))), { mat: navy, h: 0.022, name: "hailer driver" });
  b.armor("gun", held(add(
    paint(extrude(poly([[-0.16, -0.4], [0.22, -0.4], [0.2, -1.2, 0.05], [-0.3, -1.2, 0.05]]), "x", -0.17, 0.17, 0.05), rubber), paint(extrude(poly([[0.28, -0.5], [0.82, -0.5], [0.76, -0.62, 0.03], [0.4, -0.94, 0.08], [0.22, -0.94, 0.03], [0.24, -0.86], [0.38, -0.86, 0.06], [0.64, -0.6]]), "x", -0.05, 0.05, 0.02), steel),
    paint(tube([[0, 0.6, -0.5], [0, 1.0, -0.36], [0, 1.06, 0.2], [0, 1.0, 0.8], [0, 0.62, 0.9]], 0.085), rubber),
    paint(move(turnZ(lathe(poly([[0, -0.2], [0.2, -0.18, 0.06], [0.28, 0.04, 0.08], [0.28, 1.3, 0.08], [0.2, 1.5, 0.06], [0, 1.54]]), "y")), 0, -0.86, 1.1), copper),
  )), { mat: rubber, h: 0.022, name: "hailer grips" });
  b.frame("gun", held(add(
    paint(tube([[0, -0.86, 2.6], [0, -0.7, 2.86], [0, -0.3, 2.9]], 0.07), brass), ...[1.4, 2.2].map((q) => paint(move(turnZ(ring(0.29, 0.035, "y")), 0, -0.86, q), navy)), paint(add(move(box(0.05, 0.16, 0.06, 0.02), 0, -0.52, 1.4), move(box(0.05, 0.16, 0.06, 0.02), 0, -0.52, 2.2)), navy),
    paint(turnZ(lathe(poly([[0, 1.8], [0.14, 2.0, 0.05], [0.2, 2.8, 0.2], [0.03, 3.6, 0.03], [0, 3.6]]), "y")), brass),
    paint(tube([[0, -0.2, -1.24], [0, -0.3, -1.6], [0.1, -0.2, -1.9], [0.2, 0.2, -2.0]], 0.08), rubber),
  )), { h: 0.02, name: "hailer fittings" });
}


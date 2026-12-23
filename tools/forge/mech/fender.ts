import { Blueprint } from "../blueprint.ts";
import { type Girth, type Pad, cushion, form, glide, hem, hull, pin, skin, trail } from "../form.ts";
import { HARD, KIND, M, aim, chain, cord, hand, squash } from "../kit.ts";
import { type Slice, type Solid, type V3, add, apart, around, ball, box, cut2, cyl, extrude, fine, half, lathe, limb, loft, meet, move, paint, poly, rect, ring, scale, sym, tube, turn } from "../sdf.ts";
import { type Dot, TAU, alongZ, cylm, screw, step, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main, second: white, accent: tyre, frame, steel, rubber, eye, heat, trim: tape, dark, gun, iron, extra: gel, more: lining, inner: slate, cloth: web, wood: ash, rope, lamp } = M;

export const FENDER = {
  ...HARD,
  [main]: { color: 0xdb4f17, rough: 0.56, metal: 0, kind: KIND.quilt },
  [white]: { color: 0xe9e4d8, rough: 0.34, metal: 0 },
  [tyre]: { color: 0x1e1e20, rough: 0.84, metal: 0, kind: KIND.tyre },
  [frame]: { color: 0x3b3e44, rough: 0.5, metal: 0.45 },
  [steel]: { color: 0xb9bbbc, rough: 0.24, metal: 1 },
  [rubber]: { color: 0x202124, rough: 0.82, metal: 0 },
  [eye]: { color: 0x3fc9ba, rough: 0.2, metal: 0, glow: 1 },
  [tape]: { color: 0xc3c8ce, rough: 0.38, metal: 0.2, kind: KIND.tape },
  [dark]: { color: 0x16171a, rough: 0.7, metal: 0 },
  [gun]: { color: 0x373a40, rough: 0.38, metal: 0.7 },
  [iron]: { color: 0x7b8086, rough: 0.5, metal: 0.8, kind: KIND.cast },
  [gel]: { color: 0xdc4d14, rough: 0.26, metal: 0 },
  [lining]: { color: 0x25272d, rough: 0.82, metal: 0, kind: KIND.cloth },
  [slate]: { color: 0x393d46, rough: 0.62, metal: 0, kind: KIND.quilt },
  [web]: { color: 0x2c2e34, rough: 0.76, metal: 0, kind: KIND.cloth },
  [ash]: { color: 0xa9753c, rough: 0.4, metal: 0, kind: KIND.wood },
  [rope]: { color: 0xd9d1be, rough: 0.9, metal: 0 },
};

export default function fender(): Blueprint {
  const b = new Blueprint("fender", 15.4, FENDER);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 7.15, 0]);
  b.joint("waist", "pelvis", [0, 0.7, 0]);
  b.joint("chest", "waist", [0, 0.85, 0]);
  b.joint("neck", "chest", [0, 3.5, 0.35]);
  b.joint("head", "neck", [0, 0.35, 0.1]);
  b.pair("pauldron", "chest", [2.75, 2.55, 0]);
  b.pair("shoulder", "chest", [3.75, 2, 0]);
  b.pair("elbow", "shoulder", [0.12, -2.3, 0]);
  b.pair("wrist", "elbow", [0, -2.5, 0.02]);
  b.pair("fingers", "wrist", [-0.074, -1.116, 0]);
  b.pair("tips", "fingers", [0, -0.868, 0]);
  b.pair("hip", "pelvis", [1.6, -0.3, 0]);
  b.pair("knee", "hip", [0.1, -2.7, 0.06]);
  b.pair("cuff", "hip", [0.1, -2.7, 0.06]);
  b.pair("ankle", "knee", [0.1, -2.95, -0.1]);
  b.pair("toe", "ankle", [0, -0.78, 1.05]);
  b.pair("skirtF", "pelvis", [0.9, 0.35, 1.25]);
  b.pair("skirtS", "pelvis", [1.95, 0.3, 0]);
  b.joint("skirtB", "pelvis", [0, 0.35, -1.2]);
  hips(b);
  skirts(b);
  vest(b);
  collar(b);
  pack(b);
  jets(b);
  head(b);
  shoulder(b);
  arm(b);
  prow(b);
  thigh(b);
  shin(b);
  foot(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -1, 0.3] };
  b.muzzles.fistR = { bone: "wristR", at: [0, -1.2, 0] };
  return b;
}

const buckle = (w: number, h: number, bar = true): Solid => paint(add(
  extrude(cut2(rect(w, h, 0.06), rect(w - 0.06, h - 0.06, 0.03)), "y", -0.01, 0.065, 0.018),
  bar ? move(box(0.028, 0.022, h - 0.02, 0.008), 0, 0.03, 0) : null,
), steel);
const quilt = (p: Pad, both = true, mat: number = main): Solid => {
  const s = paint(add(p.body, p.seam(0.032)), mat);
  return both ? sym(s) : s;
};

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.95, w: 0.46, f: 0.5, b: -0.5, c: 0.14 }, { y: -0.3, w: 0.82, f: 0.72, b: -0.72, c: 0.18 }, { y: 0.4, w: 0.9, f: 0.8, b: -0.8, c: 0.2 }]),
    cyl(0.4, -1.55, 1.55, "x", 0.03),
  ), frame), { name: "core" });
  const seat = form([
    { y: -1.2, w: 0.3, f: 0.5, k: 0.42, e: 0.84, keel: 0.12 }, { y: -0.75, w: 0.6, f: 0.9, k: 0.76, e: 0.84, keel: 0.16 }, { y: -0.2, w: 0.92, f: 1.12, k: 1.02, e: 0.84, keel: 0.14 },
    { y: 0.2, w: 1.3, f: 1.18, k: 1.14, e: 0.84, keel: 0.08 }, { y: 0.48, w: 1.2, f: 1.08, k: 1.04, e: 0.84 },
  ]);
  b.armor("pelvis", add(
    paint(hull(seat, [-1.2, -0.75, -0.2, 0.14], 0, 20, 0.05), white), paint(hull(seat, [0.12, 0.3, 0.46], 0.03, 20, 0.04), gel),
  ), { mat: white, h: 0.022, name: "forefoot" });
  const hook: V3[] = [[0, 0.1, 0], [0, -0.3, 0.02], [0.02, -0.62, 0.03], [0.16, -0.86, 0.03], [0.4, -0.84, 0.02], [0.5, -0.62, 0], [0.46, -0.42, -0.02]];
  b.armor("pelvis", move(add(
    paint(extrude(poly([[-0.26, 0.02, 0.1], [0.26, 0.02, 0.1], [0.3, 0.56, 0.12], [-0.3, 0.56, 0.12]]), "z", -0.12, 0.08, 0.03), iron),
    paint(tube(hook, 0.1, { taper: 0.05 }), steel),
    turnX(move(cylm(0.09, -0.24, 0.24, steel), 0, 0, 0)),
    paint(sym(move(box(0.05, 0.17, 0.13, 0.03), 0.17, 0.05, 0.08)), iron),
  ), 0, 0.02, 1.32), { mat: iron, h: 0.02, name: "tow hook" });
  b.frame("pelvis", add(
    paint(hull(seat, [0.2, 0.29, 0.38], 0.07, 24), web),
    fine(move(add(...[[-0.18, 0.46], [0.18, 0.46], [-0.15, 0.12], [0.15, 0.12]].map(([x, y]) => move(turnZ(screw(0.04)), x!, y!, 0.08))), 0, 0.02, 1.32), 1),
  ), { h: 0.02, name: "harness" });
  b.frame("waist", add(
    turned([[0, -0.6], [0.82, -0.6], ...Array.from({ length: 5 }, (_, i): Dot[] => [[0.82, -0.58 + i * 0.27], [0.94, -0.5 + i * 0.27, 0.04], [0.94, -0.42 + i * 0.27, 0.04], [0.82, -0.34 + i * 0.27]]).flat(), [0, 0.78]], rubber),
  ), { h: 0.02, name: "gaiter" });
  b.armor("waist", move(squash(add(
    paint(ring(1.12, 0.32, "y"), tyre),
    fine(paint(add(...[0.1, -0.1].map((y) => move(ring(1.425, 0.026, "y"), 0, y, 0))), tyre), 1),
  ), 0.96), 0, 0.05, 0), { mat: tyre, h: 0.022, name: "inner tube" });
}

const pane = form([{ y: -2.4, w: 2, f: 2, k: 2, z: -2 }, { y: 0.4, w: 2, f: 2, k: 2, z: -2 }]);
function skirts(b: Blueprint): void {
  const front = (s: Solid): Solid => move(turn(s, -0.05, 0.3, 0), 0.16, 0.06, 0.1);
  const lanes = [[-0.4, -0.015], [0.015, 0.36]].flatMap(([from, to], i) => [[-0.92, -0.14], [i ? -1.7 : -1.84, -0.96]].map(([y0, y1]) => cushion(pane, { y: [y0!, y1!], from: from!, to: to!, high: 0.2, corner: 0.12, sharp: 5 })));
  b.armor("skirtF", front(add(
    paint(skin(pane, { y: [-1.66, -0.8, 0.02], from: -0.38, to: 0.34, out: 0.02, t: 0.09, n: 8 }), lining),
    ...lanes.map((p) => quilt(p, false, slate)), ...[lanes[1]!, lanes[3]!].map((p) => paint(p.wrap([-0.97, 0.97], [-0.5, -0.12]), tape)),
  )), { mat: slate, h: 0.022, name: "tassets" });
  b.frame("skirtF", front(add(
    paint(skin(pane, { y: [-0.2, -0.1, 0], from: -0.42, to: 0.38, out: 0.18, t: 0.12, n: 8 }), web),
    fine(add(...[-0.2, 0.18].map((a) => pin(pane, buckle(0.2, 0.14), -0.1, a, 0.18))), 1),
  )), { h: 0.02, name: "tasset band" });
  const slab = poly([[0, -0.96, 0.04], [0.3, -0.96, 0.1], [0.34, -0.66, 0.03], [0.52, -0.58, 0.07], [0.52, -0.2, 0.07], [0.34, -0.13, 0.03], [0.34, 0.13, 0.03], [0.52, 0.2, 0.07], [0.52, 0.58, 0.07], [0.34, 0.66, 0.03], [0.3, 0.96, 0.1], [0, 0.96, 0.04]]);
  const side = (s: Solid): Solid => move(turn(s, 0, 0, 0.1), 0.1, 0, 0);
  b.armor("skirtS", side(paint(extrude(slab, "y", -1.86, -0.28, 0.09), tyre)), { mat: tyre, h: 0.022, name: "block fender" });
  b.frame("skirtS", side(add(
    ...[-0.62, 0.62].map((z) => fine(chain([[0.2, 0.34, z], [0.22, 0.08, z], [0.2, -0.34, z]], 1.15, { mat: iron }), 1)),
    fine(paint(move(cyl(0.07, -0.86, 0.86, "z", 0.02), 0.18, 0.34, 0), iron), 1),
    fine(add(...[-0.56, -1.07, -1.58].map((y) => aim(add(cylm(0.12, -0.02, 0.035, iron), move(screw(0.075), 0, 0.03, 0)), [1, 0, 0], [0.34, y, 0]))), 1),
  )), { h: 0.02, name: "fender chain" });
  const sausage = (l: number): Solid => add(
    turned([[0, -l + 0.34], [0.35, -l + 0.34], [0.37, -l * 0.5, 0.4], [0.35, -0.34], [0, -0.34]], white),
    turned([[0, -l - 0.1], [0.1, -l - 0.1, 0.02], [0.12, -l], [0.27, -l + 0.12, 0.1], [0.352, -l + 0.35], [0, -l + 0.35]], gel),
    turned([[0, -0.35], [0.352, -0.35], [0.27, -0.12, 0.1], [0.12, 0], [0.1, 0.12, 0.02], [0, 0.12]], gel),
  );
  const rear = (s: Solid): Solid => move(turn(s, 0.12, 0, 0), 0, -0.02, -0.34);
  const at = [[-0.86, 1.72, 0.1], [0, 2.05, 0], [0.86, 1.72, -0.1]] as const;
  b.armor("skirtB", rear(add(...at.map(([x, l, r]) => move(turn(sausage(l), 0, 0, r), x, -0.02, 0)))), { mat: white, h: 0.022, name: "hanging fenders" });
  b.frame("skirtB", rear(add(
    paint(tube([[-1.24, 0.3, 0.2], [-0.8, 0.34, 0.02], [0, 0.35, -0.02], [0.8, 0.34, 0.02], [1.24, 0.3, 0.2]], 0.065), steel),
    ...at.map(([x]) => cord([[x, 0.42, 0], [x + 0.02, 0.24, 0.01], [x, 0.06, 0]], 0.06)),
  )), { h: 0.02, name: "fender rail" });
}

const TRUNK: Girth[] = [
  { y: -0.55, w: 1.2, f: 1.12, k: 1.02, e: 0.88 }, { y: 0, w: 1.6, f: 1.5, k: 1.3, e: 0.86 }, { y: 0.8, w: 1.98, f: 1.78, k: 1.5, e: 0.84 }, { y: 1.6, w: 2.16, f: 1.84, k: 1.56, e: 0.82 },
  { y: 2.3, w: 2.14, f: 1.68, k: 1.5, e: 0.82 }, { y: 2.9, w: 1.78, f: 1.34, k: 1.26, e: 0.84 }, { y: 3.25, w: 1.24, f: 0.96, k: 0.98, e: 0.9 },
];
const trunk = form(TRUNK);
function vest(b: Blueprint): void {
  b.armor("chest", paint(hull(trunk, [-0.55, 0, 0.8, 1.6, 2.3, 2.9, 3.25], -0.01, 20), lining), { mat: lining, h: 0.03, name: "liner" });
  const breast = cushion(trunk, { y: [1.68, 3.04], from: glide([1.68, 2.4, 3.04], [0.12, 0.13, 0.26]), to: glide([1.68, 2.3, 3.04], [1.17, 1.1, 1.1]), high: 0.44, corner: 0.26, pucker: 0.022, pitch: 0.24 });
  b.armor("chest", quilt(breast), { mat: main, h: 0.022, name: "breast floats" });
  const blocks = [[0.12, 0.62], [0.66, 1.17], [1.21, 1.78], [1.82, 2.46]].map(([from, to]) => cushion(trunk, { y: [0.06, 1.42], from: from!, to: to!, high: 0.27, corner: 0.1, sharp: 6 }));
  b.armor("chest", add(...blocks.map((p) => quilt(p, true, slate))), { mat: slate, h: 0.022, name: "cork blocks" });
  const roll = [[0.08, 0.86], [0.9, 1.7], [1.74, 2.5]].map(([from, to]) => cushion(trunk, { y: [-0.5, 0.0], from: from!, to: to!, high: 0.3, corner: 0.2, sharp: 2.6 }));
  b.armor("chest", add(...roll.map((p) => quilt(p))), { mat: main, h: 0.022, name: "hem roll" });
  b.armor("chest", sym(paint(breast.wrap([-0.97, 0.97], [-0.4, -0.08], 0.014), tape)), { mat: tape, h: 0.02, name: "breast tape" });
  b.armor("chest", add(
    paint(hull(trunk, [1.45, 1.55, 1.65], 0.14, 24), web), paint(hull(trunk, [-0.04, 0.03, 0.1], 0.11, 24), web),
    paint(skin(trunk, { y: [2.36, 2.44, 2.52], from: -0.3, to: 0.3, out: 0.47, t: 0.05, n: 6 }), web), sym(paint(breast.wrap([-0.62, 1], [0.0, 0.24], 0.03, 0.05), web)),
    sym(paint(blocks[1]!.wrap([-0.1, 0.3], [-1, 1], 0.03, 0.06), web)),
  ), { mat: web, h: 0.02, name: "webbing" });
  b.frame("chest", add(
    paint(skin(trunk, { y: [0, 0.8, 1.6, 2.3, 2.96], from: -0.07, to: 0.07, out: 0.05, t: 0.1, n: 2 }), dark),
    fine(paint(skin(trunk, { y: [0, 0.8, 1.6, 2.3, 2.96], from: -0.02, to: 0.02, out: 0.075, t: 0.05, n: 2 }), gun), 1),
    pin(trunk, buckle(0.44, 0.24), 1.55, 0, 0.15), pin(trunk, add(paint(extrude(rect(0.16, 0.15, 0.04), "y", 0, 0.08, 0.02), steel)), 1.55, 0, 0.15),
    pin(trunk, buckle(0.24, 0.17), 2.44, 0.13, 0.48), pin(trunk, buckle(0.3, 0.15), 0.03, 0, 0.12),
  ), { h: 0.018, name: "buckles" });
  b.frame("chest", sym(move(turnX(add(
    cylm(0.56, 1.7, 3.0, frame), cylm(0.86, 1.96, 2.3, iron), cylm(0.7, 2.28, 2.46, steel),
    turned([[0, 2.44], [0.62, 2.44], ...[0, 1, 2].flatMap((i): Dot[] => [[0.62, 2.46 + i * 0.2], [0.76, 2.52 + i * 0.2, 0.03], [0.76, 2.58 + i * 0.2, 0.03], [0.62, 2.64 + i * 0.2]]), [0, 3.06]], rubber),
    fine(around(move(screw(0.055), 0, 2.3, 0.79), "y", 10), 1),
  )), 0, 2, 0)), { h: 0.02, name: "trunnions" });
  b.armor("chest", sym(move(paint(ring(0.98, 0.25, "x"), main), 2.2, 2, 0)), { mat: main, h: 0.022, name: "armholes" });
  const put = (s: Solid): Solid => pin(trunk, s, 2.56, -0.66, 0.42);
  b.frame("chest", put(add(
    paint(extrude(rect(0.27, 0.36, 0.07), "y", -0.1, 0.2, 0.05), rubber), paint(extrude(rect(0.21, 0.16, 0.03), "y", 0.18, 0.225, 0.015), dark),
    fine(paint(add(...[0, 1, 2, 3].map((i) => move(box(0.17, 0.012, 0.012), 0, 0.23, -0.1 + i * 0.066))), gun), 1),
    move(aim(cylm(0.07, 0, 0.12, gun), [0, 0, -1], [0, 0, 0]), -0.13, 0.06, -0.35),
    paint(tube([[0.13, 0.05, -0.34], [0.13, 0.05, -0.5], [0.14, 0.06, -1.1]], 0.04, { taper: 0.022 }), rubber),
  )), { h: 0.018, name: "radio" });
  b.frame("chest", pin(trunk, add(
    paint(extrude(rect(0.15, 0.2, 0.05), "y", -0.06, 0.1, 0.03), dark),
    turned([[0, 0.08], [0.11, 0.08, 0.02], [0.1, 0.14], [0, 0.14]], steel), turned([[0, 0.12], [0.07, 0.12], [0.065, 0.2, 0.02], [0, 0.23]], lamp),
  ), 2.66, 0.76, 0.42), { h: 0.018, name: "strobe" });
}

const NECK: V3 = [0, 2.94, 0.28];
const neck = form([{ y: 0, w: 1.18, f: 1.08, k: 1.1, e: 0.92 }, { y: 0.6, w: 1.24, f: 1.14, k: 1.2, e: 0.92 }, { y: 1.2, w: 1.28, f: 1.18, k: 1.34, e: 0.92 }, { y: 1.95, w: 1.26, f: 1.2, k: 1.46, e: 0.92 }]);
function collar(b: Blueprint): void {
  const lip = glide([0, 0.4, 0.8, 1.2, 1.6, 1.95], [0.36, 0.44, 0.8, 1.42, 1.9, 2.26]);
  const p = cushion(neck, { y: [0, 1.95], from: lip, to: (y) => TAU - lip(y), high: 0.5, corner: 0.34, pucker: 0.026, pitch: 0.27, sharp: 3.4 });
  const at = (s: Solid): Solid => move(s, ...NECK);
  b.armor("chest", at(quilt(p, false)), { mat: main, h: 0.022, name: "pillow collar" });
  const y = 0.22, spot = p.at(0, y, 0.03);
  b.armor("chest", at(paint(p.wrap([-0.62, 0.62], [0.02, 0.42], 0.012), tape)), { mat: tape, h: 0.02, name: "collar tape", marks: [{ key: "text/k/FENDER", at: [spot[0], spot[1] + NECK[1], spot[2] + NECK[2]], n: [0, 0.1, -1], w: 1.5, up: [0, 1, 0] }] });
  b.frame("chest", at(add(
    paint(p.wrap([-0.8, -0.73], [-0.99, -0.1], 0.03, 0.06), web), paint(p.wrap([0.73, 0.8], [-0.99, -0.1], 0.03, 0.06), web),
    paint(tube([[-0.2, 1.9, -1.9], [-0.16, 2.16, -1.92], [0.16, 2.16, -1.92], [0.2, 1.9, -1.9]], 0.05), web),
  )), { h: 0.02, name: "collar straps" });
  b.frame("neck", paint(add(cyl(0.44, -0.7, 0.42, "y"), ...[-0.5, -0.26, -0.02, 0.22].map((h) => move(ring(0.46, 0.07, "y"), 0, h, 0))), rubber), { h: 0.02, name: "neck" });
}

const RING: V3 = [0, 1.98, -2.72];
const BIG = 1.28, TUBE = 0.4;
const sector = (s: Solid, a0: number, a1: number): Solid => meet(meet(s, half(-Math.cos(a0), Math.sin(a0), 0, 0)), half(Math.cos(a1), -Math.sin(a1), 0, 0));
export const lifebuoy = (near = true): Solid => add(
  squash(add(...Array.from({ length: 8 }, (_, i) => paint(sector(ring(BIG, TUBE, "z"), (i - 0.5) * (Math.PI / 4) + (i % 2 ? 0.09 : -0.09), (i + 0.5) * (Math.PI / 4) - (i % 2 ? 0.09 : -0.09)), i % 2 ? gel : white))), 0.86),
  ...[0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2, line = [[-0.68, 1.62], [-0.6, 1.7], [-0.44, 1.76], [-0.22, 1.84], [0, 1.87], [0.22, 1.84], [0.44, 1.76], [0.6, 1.7], [0.68, 1.62]].map(([q, r]): V3 => [Math.sin(a + q!) * r!, Math.cos(a + q!) * r!, 0]);
    return near ? cord(line, 0.055, { steps: 3 }) : paint(tube(line, 0.06), rope);
  }),
);
export const thrown = (b: Blueprint): void => b.armor("buoy", turn(scale(lifebuoy(false), 1.16), Math.PI / 2, 0, 0), { mat: white, h: 0.03, name: "ring" });
function pack(b: Blueprint): void {
  b.armor("chest", add(
    paint(extrude(poly([[-0.9, 0.0, 0.2], [0.9, 0.0, 0.2], [1.3, 0.7, 0.25], [1.3, 2.4, 0.25], [0.86, 3.0, 0.2], [-0.86, 3.0, 0.2], [-1.3, 2.4, 0.25], [-1.3, 0.7, 0.25]]), "z", -1.84, -1.4, 0.08), gun),
    paint(sym(tube([[0.84, 0.14, -1.86], [0.92, 0.7, -1.94], [0.92, 2.4, -1.94], [0.7, 2.9, -1.86]], 0.075)), steel),
  ), { mat: gun, h: 0.022, name: "spine board" });
  const can: Dot[] = [[0, -0.16], [0.2, -0.14, 0.04], [0.37, 0.04, 0.12], [0.4, 0.3], [0.4, 1.95], [0.37, 2.2, 0.12], [0.18, 2.36, 0.03], [0.16, 2.46, 0.03], [0, 2.46]];
  b.armor("chest", sym(move(turn(turned(can, white), 0, 0, -0.06), 1.76, 0.12, -1.6)), { mat: white, h: 0.022, name: "gas bottles" });
  b.frame("chest", sym(move(turn(add(
    ...[0.36, 1.7].map((y) => turned([[0.36, y], [0.43, y, 0.014], [0.43, y + 0.17, 0.014], [0.36, y + 0.17]], web)),
    turned([[0, 2.42], [0.1, 2.42], [0.1, 2.56, 0.02], [0.17, 2.58, 0.02], [0.17, 2.68, 0.02], [0, 2.7]], steel),
    paint(tube([[0.1, 2.52, 0], [0.36, 2.52, 0.04], [0.42, 2.7, 0.3], [0.2, 2.8, 0.7]], 0.05), rubber),
  ), 0, 0, -0.06), 1.76, 0.12, -1.6)), { h: 0.02, name: "bottle fittings" });
  const put = (s: Solid): Solid => move(s, ...RING);
  b.armor("chest", put(apart(lifebuoy(), lifebuoy(), lifebuoy(false))), { mat: white, h: 0.022, name: "lifebuoy", marks: [{ key: "arc/k/FENDER+ORVELKA", at: [0, RING[1], RING[2] - 0.36], n: [0, 0, -1], w: 2.96, up: [0, 1, 0], deep: 0.26, free: true }] });
  b.frame("chest", put(add(
    alongZ([[0, -0.36], [0.16, -0.36, 0.03], [0.26, -0.22, 0.04], [0.26, -0.02, 0.03], [0.14, 0.02], [0.14, 0.9], [0, 0.9]], gun),
    alongZ([[0, -0.42], [0.1, -0.42, 0.02], [0.1, -0.3], [0, -0.3]], steel),
    ...[0.96, 2.18, -0.96, -2.18].map((a) => turn(add(
      paint(tube([[0, 0.12, -0.1], [0, 0.6, -0.2], [0, 1.0, -0.42], [0, 1.3, -0.46], [0, 1.44, -0.4]], 0.06), steel), move(turnX(cylm(0.1, -0.11, 0.11, rubber)), 0, 1.42, -0.4),
    ), 0, 0, a)),
  )), { h: 0.02, name: "ring clamp" });
  const oar = (lean: number, z: number): Solid => move(turn(add(
    turned([[0, -1.5], [0.12, -1.5, 0.04], [0.14, -1.3], [0.11, -1.1, 0.04], [0.13, -0.8], [0.14, 1.2], [0.1, 2.6], [0.085, 3.4], [0, 3.4]], ash),
    turned([[0, -0.2], [0.165, -0.2, 0.015], [0.165, 0.62, 0.015], [0, 0.62]], web), turned([[0, 0.62], [0.24, 0.62, 0.02], [0.24, 0.72, 0.02], [0, 0.72]], rubber),
    paint(loft("y", ([[2.2, 0.1, 0.09], [2.5, 0.26, 0.075], [2.9, 0.42, 0.06], [3.6, 0.5, 0.05], [4.2, 0.48, 0.045]] as const).map(([at, w, t]): Slice => ({ at, p: [[w, t * 0.5], [0, t + 0.03], [-w, t * 0.5], [-w, -t * 0.5], [0, -t - 0.03], [w, -t * 0.5]] })), { steps: 3 }), white),
    paint(loft("y", ([[4.2, 0.48, 0.045], [4.5, 0.46, 0.042], [4.72, 0.38, 0.036]] as const).map(([at, w, t]): Slice => ({ at, p: [[w, t * 0.5], [0, t + 0.03], [-w, t * 0.5], [-w, -t * 0.5], [0, -t - 0.03], [w, -t * 0.5]] })), { steps: 2 }), gel),
  ), 0, 0, lean), 0, RING[1], z);
  b.armor("chest", add(oar(0.72, -2.02), oar(-0.72, -2.27)), { mat: ash, h: 0.022, name: "crossed oars" });
}

function jets(b: Blueprint): void {
  const out = unit([0, -0.88, -0.48]), up: V3 = [0, -out[1], -out[2]], mouth: V3 = [1.14, -0.6, -2.5];
  const put = (s: Solid): Solid => sym(aim(s, up, mouth));
  b.armor("chest", put(add(
    turned([[0.42, 0.02], [0.5, 0, 0.02], [0.54, 0.05, 0.02], [0.56, 0.5], [0.68, 0.86, 0.06], [0.7, 1.2, 0.05], [0.5, 1.44, 0.1], [0, 1.5], [0, 1.3], [0.4, 1.2], [0.54, 0.9], [0.48, 0.5]], white),
    turned([[0.415, 0.05], [0.45, 0.02], [0.5, 0.5], [0.55, 0.88], [0.42, 1.2], [0, 1.3], [0, 1.24], [0.38, 1.14], [0.5, 0.88], [0.455, 0.5]], gun),
    turned([[0.5, 0.16], [0.6, 0.16, 0.015], [0.61, 0.32, 0.015], [0.5, 0.32]], steel), turned([[0.6, 0.94], [0.745, 0.94, 0.02], [0.745, 1.1, 0.02], [0.6, 1.1]], gel),
  )), { mat: white, h: 0.02, name: "water jets" });
  const scoop = form([{ y: -0.3, w: 0.62, f: 0.62, k: 0.62 }, { y: 0.1, w: 0.74, f: 0.74, k: 0.74 }, { y: 0.5, w: 0.72, f: 0.72, k: 0.72 }]);
  b.armor("chest", put(turn(paint(skin(scoop, { y: [-0.3, -0.1, 0.1, 0.3, 0.5], from: glide([-0.3, 0.1, 0.5], [-0.8, -1.15, -0.9]), to: glide([-0.3, 0.1, 0.5], [0.8, 1.15, 0.9]), t: 0.07, n: 10 }), gel), 0, Math.PI, 0)), { mat: gel, h: 0.02, name: "jet buckets" });
  b.frame("chest", put(add(
    paint(lathe(poly([[0, 1.1], [0.34, 1.0], [0.42, 0.8], [0.43, 0.5], [0.38, 0.4], [0.2, 0.62], [0, 0.66]]), "y"), heat),
    fine(paint(add(around(move(box(0.02, 0.09, 0.19, 0.008), 0, 0.3, 0.23), "y", 6), cyl(0.09, 0.2, 0.42, "y", 0.03)), steel), 1),
    ...[1, -1].map((s) => add(move(turnX(cylm(0.11, -0.05, 0.07, steel)), s * 0.72, 0.42, -0.12), paint(tube([[s * 0.72, 0.42, -0.12], [s * 0.74, 0.1, 0.12], [s * 0.68, 0.0, 0.3]], 0.05), steel))),
  )), { h: 0.018, name: "jet gear" });
  const root = step(mouth, up, 1.3);
  b.frame("chest", sym(paint(tube([root, [1.12, 0.86, -1.72], [1.0, 1.1, -1.2]], 0.34), frame)), { h: 0.02, name: "jet trunk" });
  b.nozzle("chest", mouth, out, 0.48, "back");
  b.nozzle("chest", [-mouth[0], mouth[1], mouth[2]], out, 0.48, "back");
}

const skull = form([
  { y: -0.1, w: 0.56, f: 0.66, k: 0.56, e: 0.94 }, { y: 0.35, w: 0.82, f: 0.94, k: 0.8, e: 0.92 }, { y: 0.85, w: 0.92, f: 1.0, k: 0.92, e: 0.92 }, { y: 1.25, w: 0.82, f: 0.86, k: 0.86, e: 0.94 }, { y: 1.55, w: 0.52, f: 0.54, k: 0.58 }, { y: 1.68, w: 0.2, f: 0.2, k: 0.24 },
]);
function head(b: Blueprint): void {
  b.frame("head", paint(hull(skull, [-0.1, 0.35, 0.85, 1.25, 1.55, 1.68], -0.03, 20), dark), { h: 0.025, name: "skull" });
  b.frame("head", add(
    paint(skin(skull, { y: [0.72, 0.8, 0.88], from: -1.1, to: 1.1, out: 0.05, t: 0.1, n: 14 }), eye),
    paint(skin(skull, { y: [0.6, 0.66, 0.72], from: -1.2, to: 1.2, out: 0.11, t: 0.16, n: 14 }), gun),
  ), { h: 0.016, name: "visor" });
  const strand = (x: number, wide: number, high: number, from: number, to: number, n = 14): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => {
    const a = from + ((to - from) * i) / n, s = Math.sin(a);
    return [x * (0.82 + 0.18 * Math.max(0, s)), 0.82 + high * s, -0.02 + wide * Math.cos(a)];
  });
  const rolls = ([[0, 0.98, 0.94, 0.36, 3.5], [0.41, 0.94, 0.88, 0.38, 3.5], [0.78, 0.8, 0.62, 0.5, 3.4]] as const);
  const cap = (n: number): Solid => add(...rolls.map(([x, w, h, a, c]) => {
    const s = paint(tube(strand(x, w, h, a, c, n), x > 0.7 ? 0.2 : 0.215), x ? white : gel);
    return x ? sym(s) : s;
  }));
  b.armor("head", apart(cap(16), cap(9), cap(5)), { mat: white, h: 0.02, name: "padded cap" });
  b.armor("head", add(
    paint(tube(trail(skull, [[0.98, -1.52], [1.0, -0.8], [1.0, 0], [1.0, 0.8], [0.98, 1.52]], 0.13, 6), 0.165), gel),
    ...[-0.62, 0.62].map((a) => paint(aim(ring(0.17, 0.03, "y"), [Math.cos(a), 0, -Math.sin(a)], skull.at(1.0, a, 0.13)), web)),
  ), { mat: gel, h: 0.018, name: "brow roll" });
  b.armor("head", sym(move(turnX(add(
    turned([[0, -0.1], [0.42, -0.1, 0.03], [0.42, 0.12, 0.08], [0.3, 0.2, 0.04], [0, 0.2]], tyre), turned([[0, 0.18], [0.24, 0.18], [0.24, 0.26, 0.03], [0.14, 0.3, 0.02], [0, 0.3]], steel),
  )), 0.88, 0.62, -0.06)), { mat: tyre, h: 0.018, name: "ear cups" });
  const chin = cushion(skull, { y: [-0.08, 0.34], from: -0.78, to: 0.78, high: 0.17, out: 0.08, corner: 0.16, sharp: 3 });
  b.armor("head", quilt(chin, false, slate), { mat: slate, h: 0.018, name: "chin cup" });
  const bar = (y0: number, y1: number, out: number): V3[] => trail(skull, [[y0, -1.36], [y1, -0.8], [y1, 0], [y1, 0.8], [y0, 1.36]], out, 5);
  b.frame("head", add(
    paint(tube(bar(0.5, 0.5, 0.3), 0.05), steel), paint(tube(bar(0.36, 0.3, 0.3), 0.05), steel),
    paint(sym(tube([skull.at(0.5, 0.42, 0.3), skull.at(0.3, 0.42, 0.3)], 0.04)), steel),
    paint(sym(tube([[0.9, 0.36, -0.06], [0.8, 0.06, 0.2], [0.56, 0.0, 0.56]], 0.05)), web),
  ), { h: 0.018, name: "face rails" });
}

const HUB: V3 = [0.82, -0.3, 0];
const WHEEL: Dot[] = [[0.86, -0.5, 0.05], [0.94, -0.62, 0.05], [1.14, -0.74, 0.14], [1.36, -0.68, 0.08], [1.47, -0.5, 0.06], [1.5, 0, 0], [1.47, 0.5, 0.06], [1.36, 0.68, 0.08], [1.14, 0.74, 0.14], [0.94, 0.62, 0.05], [0.86, 0.5, 0.05], [1.28, 0.44, 0.1], [1.31, 0], [1.28, -0.44, 0.1]];
const A0 = -0.74, A1 = 2.02;
const wedge = (s: Solid, a0 = A0, a1 = A1): Solid => sector(s, a0, a1);
function shoulder(b: Blueprint): void {
  const put = (s: Solid): Solid => move(s, ...HUB);
  const lug = (k: 1 | -1): Solid => {
    const row = (z: number, r: number, low: number): Slice => {
      const x = -0.42 * z, w = 0.105, drop = (u: number): number => 1.5 - Math.sqrt(1.5 * 1.5 - u * u);
      return { at: z * k, p: [[x - w * 0.8, r - drop(x - w), 1], [x + w * 0.8, r - drop(x + w), 1], [x + w, low, 1], [x - w, low, 1]] };
    };
    const rows = [row(0.04, 1.61, 1.4), row(0.5, 1.6, 1.38), row(0.66, 1.52, 1.28), row(0.755, 1.36, 1.16)];
    return loft("z", k > 0 ? rows : rows.reverse(), { linear: true, c: 0.012 });
  };
  const spin = (s: Solid, a: number): Solid => turn(s, 0, 0, -a), step2 = 0.352;
  const lugs = (every: number): Solid => add(...Array.from({ length: 8 }, (_, i) => i).filter((i) => i % every === 0).flatMap((i) => [spin(lug(1), A0 + 0.2 + i * step2), spin(lug(-1), A0 + 0.2 + (i + 0.5) * step2 - (i === 7 ? 0.1 : 0))]));
  b.armor("pauldron", put(paint(apart(add(wedge(lathe(poly(WHEEL), "z")), lugs(1)), add(wedge(lathe(poly(WHEEL), "z")), lugs(1)), wedge(lathe(poly(WHEEL.map(([x, y]): Dot => [x === 1.5 || x === 1.47 ? x + 0.08 : x, y])), "z"))), tyre)), { mat: tyre, h: 0.022, name: "tyre" });
  b.frame("pauldron", put(fine(paint(add(...[1, -1].flatMap((k) => [wedge(move(ring(1.02, 0.022, "z"), 0, 0, k * 0.69), A0 + 0.04, A1 - 0.04), wedge(move(ring(1.25, 0.022, "z"), 0, 0, k * 0.735), A0 + 0.04, A1 - 0.04)])), tyre), 1)), { h: 0.018, name: "sidewall ribs" });
  const disc = (k: 1 | -1): Solid => wedge(move(lathe(poly(([[0.4, -0.02, 0.02], [0.4, 0.05, 0.02], [0.5, 0.08, 0.02], [0.72, 0.02, 0.05], [0.84, 0.06, 0.02], [0.9, 0.06, 0.02], [0.9, -0.06]] as Dot[]).map(([r, z, c]): Dot => [r, z * k, c])), "z"), 0, 0, k * 0.56), A0 + 0.02, A1 - 0.02);
  b.armor("pauldron", put(paint(add(disc(1), disc(-1)), gel)), { mat: gel, h: 0.02, name: "rim" });
  const cap = (a: number): Solid => spin(add(
    paint(box(0.05, 0.36, 0.72, 0.03), iron), fine(add(...[-0.5, 0.5].map((z) => aim(screw(0.06), [a > 0 ? 1 : -1, 0, 0], [a > 0 ? 0.05 : -0.05, 0.12, z]))), 1),
  ), a);
  const on = (a: number, r: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, 0];
  b.frame("pauldron", put(add(
    move(cap(A0), ...on(A0, 1.18)), move(cap(A1), ...on(A1, 1.18)),
    fine(add(...[1, -1].flatMap((k) => [0, 0.42, 0.84, 1.26].map((a) => aim(screw(0.06), [0, 0, k], [Math.sin(a - 0.1) * 0.62, Math.cos(a - 0.1) * 0.62, k * 0.62])))), 1),
    paint(tube([[-0.62, 1.0, 0], [-0.2, 0.9, 0], [0.2, 0.7, 0]], 0.2), frame),
  )), { h: 0.02, name: "tyre clamps" });
}

const fore = form([
  { y: -2.55, w: 0.54, f: 0.56, k: 0.56, e: 0.9 }, { y: -2.0, w: 0.66, f: 0.7, k: 0.68, x: 0.02, e: 0.9 }, { y: -1.2, w: 0.78, f: 0.82, k: 0.8, x: 0.03, e: 0.9 }, { y: -0.4, w: 0.7, f: 0.74, k: 0.72, x: 0.02, e: 0.9 },
]);
function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(ball(0.62), rubber), paint(limb([{ y: -2.3, w: 0.3, f: 0.34, b: -0.34, c: 0.12, x: 0.12 }, { y: -0.2, w: 0.4, f: 0.42, b: -0.42, c: 0.14 }]), frame),
  ), { name: "bone" });
  const fold = (r: number, y0: number, y1: number, n: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): Dot[] => {
    const h = (y1 - y0) / n, y = y0 + h * i;
    return [[r - 0.09, y], [r, y + h * 0.3, 0.05], [r, y + h * 0.7, 0.05], [r - 0.09, y + h]];
  }).flat(), [0, y1]], rubber);
  b.armor("shoulder", move(fold(0.66, -1.62, -0.3, 6), 0.06, 0, 0), { mat: rubber, h: 0.022, name: "gaiter" });
  const upper = form([{ y: -1.6, w: 0.68, f: 0.68, k: 0.68, x: 0.08 }, { y: -0.9, w: 0.72, f: 0.72, k: 0.72, x: 0.06 }, { y: -0.2, w: 0.66, f: 0.66, k: 0.66, x: 0.04 }]);
  const biceps = cushion(upper, { y: [-1.44, -0.4], from: 0.36, to: Math.PI - 0.2, high: 0.24, corner: 0.2 });
  b.armor("shoulder", quilt(biceps, false), { mat: main, h: 0.022, name: "biceps pad" });
  b.frame("shoulder", add(paint(hull(upper, [-1.0, -0.92, -0.84], 0.02, 18), web), paint(biceps.wrap([-1, 1], [-0.08, 0.08], 0.03, 0.06), web)), { h: 0.02, name: "biceps strap" });
  b.armor("shoulder", move(add(turned([[0.5, -1.78], [0.66, -1.78, 0.03], [0.7, -1.7, 0.03], [0.7, -1.5, 0.03], [0.5, -1.46]], white), turned([[0.5, -1.65], [0.72, -1.65, 0.012], [0.72, -1.58, 0.012], [0.5, -1.58]], gel)), 0.09, 0, 0), { mat: white, h: 0.02, name: "cuff" });
  b.frame("elbow", add(
    turnX(add(cylm(0.52, -0.56, 0.56, frame), cylm(0.42, 0.54, 0.66, iron), cylm(0.22, 0.64, 0.74, steel))), turnX(turn(add(cylm(0.42, 0.54, 0.66, iron), cylm(0.22, 0.64, 0.74, steel)), Math.PI, 0, 0)),
    paint(limb([{ y: -2.45, w: 0.3, f: 0.32, b: -0.32, c: 0.1 }, { y: 0.1, w: 0.32, f: 0.36, b: -0.36, c: 0.1 }]), frame),
  ), { h: 0.02, name: "bone" });
  b.armor("elbow", paint(hull(fore, [-2.5, -2.0, -1.2, -0.5], -0.04, 16), lining), { mat: lining, h: 0.025, name: "sleeve" });
  const pads = [[-0.95, 0.05], [0.13, 1.02]].map(([from, to]) => cushion(fore, { y: [-1.98, -0.56], from: from!, to: to!, high: 0.2, corner: 0.16 }));
  b.armor("elbow", add(...pads.map((p) => quilt(p, false)), paint(pads[0]!.wrap([-0.95, 0.95], [-0.5, -0.24]), tape), paint(pads[1]!.wrap([-0.95, 0.95], [-0.5, -0.24]), tape)), { mat: main, h: 0.022, name: "forearm pads" });
  b.frame("elbow", add(
    paint(hull(fore, [-2.24, -2.14, -2.04], 0.07, 20), web), paint(hull(fore, [-0.5, -0.42, -0.34], 0.06, 20), web),
    turned([[0.3, -2.62], [0.5, -2.62, 0.02], [0.6, -2.5, 0.03], [0.6, -2.36, 0.03], [0.3, -2.3]], gel),
    fine(pin(fore, buckle(0.17, 0.13), -2.14, 0.1, 0.07), 1),
  ), { h: 0.02, name: "cuffs" });
  hand(b, { k: 1.24, mat: frame, back: gel, knuckle: steel });
  b.armor("wrist", paint(move(extrude(poly([[0.36, -0.86, 0.04], [0.56, -0.86, 0.04], [0.68, -1.0, 0.09], [0.68, -1.2, 0.09], [0.54, -1.32, 0.05], [0.36, -1.3, 0.03]]), "z", -0.72, 0.72, 0.09), 0, 0, 0.02), tyre), { mat: tyre, h: 0.02, name: "knuckle fender" });
}

const AXIS = 2.3;
const bow = form([
  { y: -3.2, w: 1.2, f: 1.2, k: 1.2 }, { y: -2.5, w: 1.26, f: 1.26, k: 1.26 }, { y: -1.5, w: 1.32, f: 1.32, k: 1.32 }, { y: -0.4, w: 1.3, f: 1.3, k: 1.3 }, { y: 0.4, w: 1.22, f: 1.22, k: 1.22 }, { y: 0.95, w: 1.12, f: 1.12, k: 1.12 },
]);
function prow(b: Blueprint): void {
  const YS = [-3.2, -3.02, -2.7, -2.2, -1.6, -0.9, -0.1, 0.5, 0.95];
  const wide = glide([-3.2, -3.02, -2.7, -2.2, -1.5, -0.7, 0.2, 0.95], [0.05, 0.27, 0.56, 0.86, 1.1, 1.17, 1.1, 0.9]);
  const band = (u0: number, u1: number, out = 0, t = 0.14): { y: readonly number[]; from: (y: number) => number; to: (y: number) => number; out: number; t: number; n: number } => ({ y: YS, from: (y) => AXIS + wide(y) * u0, to: (y) => AXIS + wide(y) * u1, out, t, n: 10 });
  const at = (y: number, u: number, out = 0): V3 => bow.at(y, AXIS + wide(y) * u, out);
  const seen = AXIS - wide(-0.66) * 0.36;
  b.armor("elbow", add(paint(skin(bow, band(-0.78, 0.78)), gel), paint(skin(bow, band(-1, -0.78)), white), paint(skin(bow, band(0.78, 1)), white)), { mat: gel, h: 0.022, name: "hull shield", marks: [{ key: "num/w/09", at: bow.at(-0.66, seen, 0.02), n: bow.n(-0.66, seen), w: 0.7, up: [0, 1, 0] }] });
  b.armor("elbow", paint(hem(bow, { ...band(-1, 1), n: 12 }, 0.13), tyre), { mat: tyre, h: 0.022, name: "gunwale" });
  const line = (u: number, y0: number, y1: number, out: number, n = 12): V3[] => Array.from({ length: n + 1 }, (_, i) => at(y0 + ((y1 - y0) * i) / n, u, out));
  b.armor("elbow", add(
    paint(tube(line(0, -3.06, 0.86, 0.01, 16), 0.1), tyre), paint(tube(line(0, -3.0, -1.3, 0.07, 10), 0.06), steel),
    ...[-1, 1].map((k) => paint(add(tube(line(k * 0.66, -2.5, 0.84, 0.01, 14), 0.05), tube(line(k * 0.9, -2.84, 0.84, 0.01, 14), 0.03)), k ? gel : gel)),
  ), { mat: gel, h: 0.02, name: "keel" });
  b.frame("elbow", add(
    ...[-1.95, -0.55].map((y) => paint(tube([[0.1, y, -0.1], at(y, 0, -0.16)], 0.17), frame)),
    ...[-1.95, -0.55].flatMap((y) => [aim(add(cylm(0.32, -0.02, 0.05, iron), around(move(screw(0.045), 0, 0.05, 0.25), "y", 5)), bow.n(y, AXIS).map((v) => -v) as unknown as V3, at(y, 0, -0.17)), aim(turned([[0, 0], [0.2, 0], [0.27, 0.06, 0.04], [0.2, 0.12], [0.27, 0.18, 0.04], [0.2, 0.24], [0, 0.24]], rubber), bow.n(y, AXIS).map((v) => -v) as unknown as V3, at(y, 0, -0.22))]),
    fine(add(...[-0.62, 0.62].map((u) => paint(tube([at(0.02, u, -0.02), at(0.06, u, 0.14), ...line(u, 0.16, 0.56, 0.16, 4), at(0.66, u, 0.14), at(0.7, u, -0.02)], 0.045), steel))), 1),
  ), { h: 0.018, name: "shield mounts" });
}

const ham = form([
  { y: -0.2, w: 0.78, f: 0.82, k: 0.8, x: 0.04, e: 0.88 }, { y: -0.9, w: 0.92, f: 0.98, k: 0.92, x: 0.06, e: 0.86 }, { y: -1.6, w: 0.92, f: 0.98, k: 0.82, x: 0.08, e: 0.86 }, { y: -2.3, w: 0.78, f: 0.84, k: 0.5, x: 0.08, e: 0.88 },
]);
function thigh(b: Blueprint): void {
  b.frame("hip", add(paint(ball(0.68), frame), paint(limb([{ y: -2.6, w: 0.4, f: 0.44, b: -0.44, c: 0.14, x: 0.08 }, { y: -0.2, w: 0.48, f: 0.5, b: -0.5, c: 0.16 }]), frame)), { name: "bone" });
  b.armor("hip", paint(hull(ham, [-2.3, -1.6, -0.9, -0.2], -0.02, 18), lining), { mat: lining, h: 0.026, name: "trouser" });
  const rows = [[-1.2, -0.34], [-2.2, -1.38]] as const;
  const pads = rows.flatMap(([y0, y1], k) => [[-0.72, 0.62], [0.72, 2.0 - k * 0.12]].map(([from, to]) => cushion(ham, { y: [y0, y1], from: from!, to: to!, high: 0.26, corner: 0.2, pucker: k || from! > 0 ? 0 : 0.016 })));
  b.armor("hip", add(...pads.map((p) => quilt(p, false))), { mat: main, h: 0.022, name: "thigh pads" });
  const rear = [[2.12, 3.1], [3.2, 4.2]].map(([from, to]) => cushion(ham, { y: [-1.16, -0.42], from: from!, to: to!, high: 0.17, corner: 0.16, sharp: 4.4 }));
  b.armor("hip", add(...rear.map((p) => quilt(p, false, slate))), { mat: slate, h: 0.022, name: "ham pads" });
  b.armor("hip", add(...pads.slice(2).map((p) => paint(p.wrap([-0.96, 0.96], [-0.3, 0.1]), tape))), { mat: tape, h: 0.02, name: "thigh tape" });
  b.frame("hip", add(
    paint(hull(ham, [-1.37, -1.29, -1.21], 0.08, 20), web), move(turn(paint(hull(ham, [-2.25, -2.18, -2.11], 0.09, 20), web), 0.16, 0, 0), 0, 0, 0.35), paint(hull(ham, [-1.96, -1.84, -1.72], 0.005, 20), tape),
    fine(add(pin(ham, buckle(0.2, 0.14), -1.29, 0.66, 0.09), pin(ham, buckle(0.2, 0.14), -1.29, 2.7, 0.09)), 1),
  ), { h: 0.02, name: "thigh straps" });
  b.frame("cuff", turnX(cylm(0.56, -0.6, 0.6, frame)), { h: 0.02, name: "knee pin" });
}

const calf = form([
  { y: -0.36, w: 0.78, f: 0.82, k: 0.72, x: 0.02, e: 0.9 }, { y: -0.9, w: 0.92, f: 0.98, k: 0.9, x: 0.03, e: 0.88 }, { y: -1.6, w: 0.96, f: 1.0, k: 0.94, x: 0.05, e: 0.86 }, { y: -2.2, w: 0.98, f: 1.02, k: 0.92, x: 0.07, z: 0.0, e: 0.86 }, { y: -2.8, w: 1.04, f: 1.08, k: 0.98, x: 0.09, z: -0.04, e: 0.88 },
]);
function shin(b: Blueprint): void {
  b.frame("knee", add(
    paint(limb([{ y: -2.95, w: 0.34, f: 0.3, b: -0.46, c: 0.14, x: 0.08 }, { y: -0.2, w: 0.42, f: 0.46, b: -0.46, c: 0.16 }]), frame),
    turnX(add(cylm(0.48, -0.78, 0.78, frame), cylm(0.4, 0.76, 0.88, iron), cylm(0.2, 0.86, 0.95, steel))), turnX(turn(add(cylm(0.4, 0.76, 0.88, iron), cylm(0.2, 0.86, 0.95, steel)), Math.PI, 0, 0)),
  ), { h: 0.02, name: "bone" });
  const half2 = (from: number, to: number): Solid => skin(calf, { y: [-2.8, -2.5, -2.2, -1.9, -1.66], from, to, t: 0.13, n: 12, c: 0.03 });
  b.armor("knee", paint(add(half2(0, Math.PI), half2(Math.PI, TAU), hull(calf, [-1.7, -1.3, -0.9], 0, 24, 0.02)), white), { mat: white, h: 0.022, name: "sea boot" });
  b.armor("knee", move(turn(move(paint(hull(calf, [-1.2, -1.04, -0.72, -0.56], glide([-1.2, -1.04, -0.56], [0.06, 0.12, 0.12]), 20, 0.06), tyre), 0, 0.86, 0), -0.3, 0, 0), 0, -0.86, 0), { mat: tyre, h: 0.022, name: "boot top" });
  const block = (a: number, y0: number, y1: number, c = 0.05): Solid => skin(calf, { y: [y0, (y0 + y1) / 2, y1], from: a - 0.27, to: a + 0.27, out: 0.31, t: 0.3, n: 4, c });
  const column = (a: number): Solid => apart(add(...[0, 1, 2, 3, 4].map((i) => block(a, -2.44 + i * 0.262, -2.215 + i * 0.262))), add(...[0, 1, 2, 3, 4].map((i) => block(a, -2.44 + i * 0.262, -2.215 + i * 0.262, 0.03))), block(a, -2.44, -1.167));
  b.armor("knee", add(
    paint(skin(calf, { y: [-2.62, -2.2, -1.6, -1.0], from: -0.74, to: 0.74, out: 0.07, t: 0.12, n: 12, c: 0.03 }), gel), paint(add(column(-0.31), column(0.31)), tyre), paint(skin(calf, { y: [-2.4, -1.8, -1.2], from: -0.6, to: 0.6, out: 0.16, t: 0.16, n: 10 }), tyre),
  ), { mat: tyre, h: 0.022, name: "push knees" });
  b.frame("knee", add(
    ...[[-2.57, -2.48], [-1.13, -1.04]].map(([y0, y1]) => paint(skin(calf, { y: [y0!, (y0! + y1!) / 2, y1!], from: -0.66, to: 0.66, out: 0.25, t: 0.26, n: 10, c: 0.02 }), iron)),
    fine(add(...[-2.525, -1.085].flatMap((y) => [-0.5, 0, 0.5].map((a) => pin(calf, screw(0.05), y, a, 0.25)))), 1),
  ), { h: 0.018, name: "push knee shelves" });
  b.armor("knee", add(paint(hull(calf, [-2.82, -2.7, -2.56], 0.05, 24), gel), paint(apart(skin(calf, { y: [-1.5, -1.36, -1.22], from: 0.86, to: TAU - 0.86, out: 0.02, t: 0.06, n: 20 }), skin(calf, { y: [-1.5, -1.36, -1.22], from: 0.86, to: TAU - 0.86, out: 0.03, t: 0.08, n: 20 }), skin(calf, { y: [-1.5, -1.22], from: 0.86, to: TAU - 0.86, out: 0.07, t: 0.12, n: 12 })), gel)), { mat: gel, h: 0.02, name: "boot bands" });
  const cap = (at: number, z: number, w: number, d: number): Slice => ({ at, p: Array.from({ length: 6 }, (_, i): [number, number, number] => {
    const a = (i / 5) * Math.PI;
    return [Math.sin(a) * w, z + Math.cos(a) * d, 0];
  }) });
  b.armor("knee", add(
    paint(loft("y", [cap(-0.62, 0.98, 0.34, 0.16), cap(-0.5, 0.96, 0.52, 0.3), cap(-0.2, 0.92, 0.68, 0.4), cap(0.16, 0.92, 0.7, 0.42), cap(0.46, 0.96, 0.54, 0.34), cap(0.6, 1.0, 0.36, 0.2)], { mirror: "u", steps: 3, c: 0.04 }), gel),
    paint(loft("y", [cap(-0.4, 1.12, 0.3, 0.2), cap(-0.26, 1.12, 0.42, 0.32), cap(0, 1.12, 0.46, 0.36), cap(0.22, 1.12, 0.4, 0.3), cap(0.36, 1.12, 0.28, 0.18)], { mirror: "u", steps: 3, c: 0.05 }), tyre),
  ), { mat: gel, h: 0.02, name: "knee guard" });
  b.frame("knee", add(
    fine(add(...[-2.69].flatMap((y) => Array.from({ length: 10 }, (_, i) => pin(calf, screw(0.045), y, 0.3 + (i / 10) * TAU, 0.05)))), 1),
    paint(tube([calf.at(-2.1, 1.57, -0.02), calf.at(-2.06, 1.57, 0.13), calf.at(-1.74, 1.57, 0.14), calf.at(-1.7, 1.57, -0.02)], 0.045), steel),
  ), { h: 0.018, name: "boot fittings" });
  const d = unit([0, 0.94, 0.34]), at: V3 = [0.05, -1.84, -1.1];
  const put = (s: Solid): Solid => aim(s, d, at, [0, 0, 1]);
  b.armor("knee", put(add(
    turned([[0, -0.36], [0.34, -0.36, 0.03], [0.36, -0.2], [0.36, 0.3], [0.3, 0.52, 0.1], [0.14, 0.62, 0.03], [0, 0.62]], white),
    turned([[0.24, -0.86], [0.33, -0.86, 0.02], [0.37, -0.6, 0.04], [0.4, -0.36, 0.02], [0.2, -0.34]], steel),
  )), { mat: white, h: 0.02, name: "leg bottle" });
  b.frame("knee", put(add(
    paint(lathe(poly([[0, -0.6], [0.26, -0.76], [0.31, -0.5], [0, -0.4]]), "y"), heat), ...[-0.14, 0.2].map((y) => turned([[0.3, y], [0.395, y, 0.012], [0.395, y + 0.12, 0.012], [0.3, y + 0.12]], web)),
    turned([[0, 0.6], [0.09, 0.6], [0.09, 0.72, 0.02], [0, 0.74]], steel),
  )), { h: 0.018, name: "bottle straps" });
  b.nozzle("knee", step(at, d, -0.86), [-d[0], -d[1], -d[2]], 0.31, "leg");
}

const SOLE = -1.2;
function foot(b: Blueprint): void {
  const heel = (g: number, c: number): Dot[] => [[-0.98 - g, 1.02], [-1.04 - g, 0.2, 0.3], [-0.98 - g, -0.8, 0.4], [-0.6, -1.36 - g, c], [0.6, -1.36 - g, c], [0.98 + g, -0.8, 0.4], [1.04 + g, 0.2, 0.3], [0.98 + g, 1.02]];
  b.armor("ankle", add(
    paint(extrude(poly(heel(0, 0.5).slice().reverse()), "y", SOLE + 0.02, SOLE + 0.2, 0.03), rubber),
    paint(extrude(poly(heel(0.1, 0.55).slice().reverse()), "y", SOLE + 0.16, SOLE + 0.52, 0.12), tyre),
  ), { mat: tyre, h: 0.022, name: "bumper" });
  const deck = (at: number, w: number, f: number, k: number, z = 0): Slice => ({ at, p: Array.from({ length: 14 }, (_, i): [number, number, number] => {
    const a = (i / 14) * TAU, s = Math.sin(a), c = Math.cos(a);
    return [Math.sign(s) * Math.abs(s) ** 0.8 * w, z + Math.sign(c) * Math.abs(c) ** 0.8 * (c > 0 ? f : k), 0];
  }) });
  b.armor("ankle", paint(loft("y", [deck(SOLE + 0.44, 0.94, 0.96, 1.28), deck(SOLE + 0.62, 0.9, 0.9, 1.22), deck(SOLE + 0.78, 0.74, 0.72, 0.98), deck(SOLE + 0.92, 0.6, 0.58, 0.72)], { steps: 3, c: 0.03 }), gel), { mat: gel, h: 0.022, name: "vamp" });
  b.frame("ankle", add(
    paint(ball(0.5), rubber), turned([[0, -0.5], [0.66, -0.5, 0.04], [0.7, -0.36, 0.06], [0.6, -0.26, 0.04], [0.66, -0.14, 0.06], [0.54, -0.04, 0.04], [0, -0.04]], rubber),
    fine(sym(add(...[-0.7, -0.2, 0.3, 0.8].map((z) => aim(screw(0.06), [1, 0, 0], [1.12 - (z < -0.4 ? 0.02 : 0), SOLE + 0.34, z])))), 1),
    fine(paint(add(...[-0.9, -0.5, -0.1, 0.3, 0.7].map((z) => move(box(0.86, 0.05, 0.1, 0.02), 0, SOLE + 0.03, z))), rubber), 0),
    paint(sym(move(box(0.09, 0.05, 0.3, 0.02), 0.62, SOLE + 0.84, 0.1)), steel),
  ), { h: 0.02, name: "ankle boot" });
  const front = (g: number, c: number): Dot[] => [[-0.97 - g, 0.03], [-0.9 - g, 0.7, 0.4], [-0.42, 1.24 + g, c], [0.42, 1.24 + g, c], [0.9 + g, 0.7, 0.4], [0.97 + g, 0.03]];
  const LOW = SOLE + 0.78;
  b.armor("toe", add(
    paint(extrude(poly(front(0, 0.45)), "y", LOW + 0.02, LOW + 0.2, 0.03), rubber), paint(extrude(poly(front(0.1, 0.5)), "y", LOW + 0.16, LOW + 0.52, 0.12), tyre),
    paint(loft("z", ([[0.03, 0.94, 0.7], [0.4, 0.9, 0.62], [0.8, 0.72, 0.52], [1.12, 0.46, 0.4]] as const).map(([z, w, h]): Slice => ({ at: z, p: [[0, LOW + h, 0], [w * 0.55, LOW + h - 0.04, 0], [w, LOW + 0.42, 0], [w, LOW + 0.2, 1], [0, LOW + 0.2, 1]] })), { mirror: "u", steps: 3, c: 0.04 }), gel),
  ), { mat: tyre, h: 0.022, name: "toe bumper" });
  b.frame("toe", add(turnX(add(cylm(0.2, -0.96, 0.96, iron), cylm(0.12, 0.94, 1.02, steel))), turnX(turn(cylm(0.12, 0.94, 1.02, steel), Math.PI, 0, 0))), { h: 0.018, name: "toe pin" });
}

import { Blueprint } from "../blueprint.ts";
import { HARD, KIND, M, above, aim, below, between, fromFront, fromSide, hand, land, probe } from "../kit.ts";
import { type Shape, type Slice, type Solid, type V2, type V3, add, around, ball, box, circle, cut, cut2, cyl, extrude, fine, flip, groove, half, lathe, limb, loft, meet, move, only, paint, plate, poly, rect, ring, sink, spline, sym, tube, turn } from "../sdf.ts";

const { main, second, accent, frame, steel, rubber, eye, trim, dark, gun: ebony, glass, extra: silver, more: azure, port: marine, star: moss, lamp: sand } = M;

export const SEXTANT = {
  ...HARD,
  [main]: { color: 0x7d4123, rough: 0.28, metal: 0, kind: KIND.wood },
  [second]: { color: 0xe7dcc3, rough: 0.4, metal: 0 },
  [accent]: { color: 0x1f6f9e, rough: 0.24, metal: 0 },
  [frame]: { color: 0x3a322d, rough: 0.45, metal: 0.6 },
  [steel]: { color: 0xb9b4aa, rough: 0.22, metal: 1 },
  [rubber]: { color: 0x211c1a, rough: 0.8, metal: 0 },
  [eye]: { color: 0x1d9fd0, rough: 0.2, metal: 0, glow: 1 },
  [trim]: { color: 0xcf9f50, rough: 0.24, metal: 1 },
  [dark]: { color: 0x1c1613, rough: 0.6, metal: 0 },
  [ebony]: { color: 0x2b211c, rough: 0.3, metal: 0, kind: KIND.wood },
  [glass]: { color: 0x0e1518, rough: 0.08, metal: 0 },
  [silver]: { color: 0xdfe6ea, rough: 0.08, metal: 1 },
  [azure]: { color: 0x3a8fb4, rough: 0.12, metal: 0, kind: KIND.prism },
  [marine]: { color: 0x1c4c86, rough: 0.12, metal: 0, kind: KIND.prism },
  [moss]: { color: 0x2f8274, rough: 0.12, metal: 0, kind: KIND.prism },
  [sand]: { color: 0xd5802a, rough: 0.75, metal: 0 },
};

export default function sextant(): Blueprint {
  const b = new Blueprint("sextant", 20.4, SEXTANT);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 10.197, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 1.05, 0]);
  b.joint("neck", "chest", [0, 2.915, 0.046]);
  b.joint("head", "neck", [0, 0.5, 0.1]);
  b.pair("pauldron", "chest", [1.716, 2.332, -0.046]);
  b.pair("shoulder", "chest", [2.42, 1.961, -0.046]);
  b.pair("elbow", "shoulder", [0.101, -2.8, 0]);
  b.pair("wrist", "elbow", [0, -2.75, 0.017]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.098, -0.4, 0]);
  b.pair("knee", "hip", [0.05, -4.144, 0.043]);
  b.pair("cuff", "hip", [0.05, -4.144, 0.043]);
  b.pair("ankle", "knee", [0.052, -4.503, -0.106]);
  b.pair("toe", "ankle", [0, -0.76, 0.98]);
  b.pair("skirtF", "pelvis", [0.648, 0.45, 0.874]);
  b.pair("skirtS", "pelvis", [1.44, 0.4, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -0.828]);
  b.joint("fan", "chest", [0, 1.431, -2.254]);
  b.joint("index", "fan", [0, 0, -0.42]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("blade", "wristR", [0.5, -0.62, 0]);
  hips(b);
  skirts(b);
  dividers(b);
  chest(b);
  sandglass(b);
  head(b);
  arc(b);
  pointer(b);
  globes(b);
  arm(b);
  astrolabe(b);
  thigh(b);
  shin(b);
  foot(b);
  rangefinder(b);
  saber(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  b.muzzles.packL = { bone: "fan", at: [3.6, 4.6, 0] };
  b.muzzles.packR = { bone: "fan", at: [-3.6, 4.6, 0] };
  return b;
}

type Dot = [number, number, number?, number?];
const TAU = Math.PI * 2;
const sub = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const step = (p: V3, d: V3, t: number): V3 => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
const turned = (points: readonly (Dot | V2)[], mat: number): Solid => paint(lathe(poly(points), "y"), mat);
const band = (r: number, y0: number, y1: number, high = 0.05, mat: number = trim): Solid => turned([[r - 0.06, y0], [r + high * 0.4, y0, 0.01], [r + high, y0 + high * 0.6, 0.015], [r + high, y1 - high * 0.6, 0.015], [r + high * 0.4, y1, 0.01], [r - 0.06, y1]], mat);
const gear = (r: number, n: number, deep: number): Shape => poly(Array.from({ length: n * 2 }, (_, i): V2 => {
  const a = (i / n / 2) * TAU, q = i % 2 ? r - deep : r;
  return [Math.cos(a) * q, Math.sin(a) * q];
}));
const knurl = (r: number, y0: number, y1: number, n: number, mat: number = trim): Solid => paint(add(
  fine(extrude(gear(r, n, Math.min(0.045, r * 0.1)), "y", y0, y1, 0.018), 0),
  cyl(r * 0.955, y0 + 0.01, y1 - 0.01, "y"),
), mat);
const rays = (n: number, r0: number, r1: number, y: number, w: number, mat: number = dark, phase = 0): Solid => paint(around(move(box(w / 2, 0.012, (r1 - r0) / 2), 0, y, (r0 + r1) / 2), "y", n, phase), mat);
const drum = (r: number, y0: number, y1: number, n: number, mat: number = second): Solid => add(
  turned([[0, y0], [r, y0, 0.015], [r, y1, 0.015], [0, y1]], mat),
  fine(paint(around(move(box(0.014, (y1 - y0) * 0.3, 0.012), 0, y0 + (y1 - y0) * 0.36, r), "y", n), dark), 1),
  fine(paint(around(move(box(0.018, (y1 - y0) * 0.43, 0.0125), 0, (y0 + y1) / 2, r), "y", Math.max(1, Math.round(n / 5))), dark), 1),
);
const screw = (r: number): Solid => paint(add(lathe(poly([[0, -0.05], [r, -0.05], [r, r * 0.3, 0.012], [r * 0.8, r * 0.55, 0.02], [0, r * 0.6]]), "y")), steel);
const oct = (at: number, o: number, i: number, f: number, k: number, c: number, x = 0, z = 0): Slice => ({
  at, p: [[x + o - c, z + f, 1], [x + o, z + f - c, 1], [x + o, z - k + c, 1], [x + o - c, z - k, 1], [x - i + c, z - k, 1], [x - i, z - k + c, 1], [x - i, z + f - c, 1], [x - i + c, z + f, 1]],
});
const bowl = (r: number, t: number, y0: number): Solid => {
  const q = r - t, a = Math.asin(y0 / r), c = Math.asin(y0 / q);
  return lathe(poly([[Math.cos(a) * r, y0, 0, r * (1 - Math.cos((Math.PI / 2 - a) / 2))], [0, r], [0, q, 0, -q * (1 - Math.cos((Math.PI / 2 - c) / 2))], [Math.cos(c) * q, y0]]), "y");
};
const strip = (line: readonly V2[], w: (t: number) => number): V2[] => {
  const n = line.length - 1;
  const side = line.map((_, i): V2 => {
    const a = line[Math.max(0, i - 1)]!, c = line[Math.min(n, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  });
  return [...line.map(([x, y], i): V2 => [x - side[i]![0] * w(i / n), y - side[i]![1] * w(i / n)]), ...line.map(([x, y], i): V2 => [x + side[i]![0] * w(i / n), y + side[i]![1] * w(i / n)]).reverse()];
};
const onArc = (s: Solid, a: number): Solid => turn(s, 0, 0, -a);
const sector = (r0: number, r1: number, a: number): Dot[] => {
  const s = Math.sin(a), c = Math.cos(a);
  return [[-s * r1, c * r1], [-s * r0, c * r0, 0, -r0 * (1 - c)], [s * r0, c * r0], [s * r1, c * r1, 0, r1 * (1 - c)]];
};

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.75, w: 0.5, f: 0.42, b: -0.42, c: 0.14 }, { y: -0.2, w: 0.72, f: 0.6, b: -0.6, c: 0.16 }, { y: 0.3, w: 0.78, f: 0.66, b: -0.66, c: 0.18 }]),
    cyl(0.3, -1.1, 1.1, "x", 0.03),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(turnX(add(cylm(0.46, -0.06, 0.12, frame), cylm(0.38, 0.1, 0.2, trim), screw2(0.17, 0.2))), 0.72, -0.4, 0)), { h: 0.02, name: "hip caps" });
  let g: Solid = loft("y", [oct(0.02, 0.98, 0.98, 0.74, 0.74, 0.34), oct(0.24, 1.12, 1.12, 0.86, 0.84, 0.38), oct(0.62, 1.1, 1.1, 0.84, 0.82, 0.38), oct(0.8, 0.94, 0.94, 0.72, 0.7, 0.32)], { c: 0.03 });
  g = plate(g, between(0.32, 0.52), 0.05, { c: 0.025, mat: trim });
  b.armor("pelvis", g, { mat: main, h: 0.022, name: "girdle" });
  const face = poly([[0, -1.72, 0.1], [0.24, -1.36, 0.08], [0.36, 0.1, 0.06], [0.36, 0.5, 0.06], [-0.36, 0.5, 0.06], [-0.36, 0.1, 0.06], [-0.24, -1.36, 0.08]]);
  const inlay = poly([[0, -1.52, 0.06], [0.15, -1.28, 0.05], [0.26, 0.1, 0.04], [0.26, 0.4, 0.04], [-0.26, 0.4, 0.04], [-0.26, 0.1, 0.04], [-0.15, -1.28, 0.05]]);
  b.armor("pelvis", move(turn(add(paint(extrude(face, "z", -0.12, 0.1, 0.04), trim), paint(extrude(inlay, "z", 0, 0.13, 0.02), second)), 0.06, 0, 0), 0, 0.18, 0.98), { mat: trim, h: 0.02, name: "vernier" });
  b.frame("pelvis", move(turn(add(
    paint(add(...Array.from({ length: 13 }, (_, i) => move(box(i % 4 ? 0.06 : 0.11, 0.013, 0.012), (i % 4 ? 0.08 : 0.03) + (-0.012 * (12 - i)) * 0.5, 0.2 - i * 0.11, 0.13))), dark),
    paint(extrude(poly([[0, -1.44], [0.05, -1.26], [-0.05, -1.26]]), "z", 0.1, 0.142), accent),
  ), 0.06, 0, 0), 0, 0.18, 0.98), { h: 0.016, name: "vernier marks" });

  b.frame("waist", add(
    turned([[0, -0.2], [0.72, -0.2], [0.72, 0.0], [0, 0.0]], frame),
    drum(0.84, 0.0, 0.5, 50),
    knurl(0.9, 0.5, 0.74, 44),
    band(0.84, -0.1, 0.02, 0.05),
    turned([[0, 0.7], [0.66, 0.7], [0.62, 1.0], [0, 1.0]], frame),
  ), { h: 0.02, name: "micrometer" });
}
const cylm = (r: number, a: number, c: number, mat: number): Solid => paint(cyl(r, a, c, "y", 0.02), mat);
const screw2 = (r: number, y: number): Solid => move(add(screw(r), fine(paint(box(r * 0.7, r * 0.56, 0.02), dark), 0)), 0, y, 0);
const turnX = (s: Solid): Solid => aim(s, [1, 0, 0], [0, 0, 0]);
const turnZ = (s: Solid, at: V3 = [0, 0, 0]): Solid => aim(s, [0, 0, 1], at);

function skirts(b: Blueprint): void {
  const R = 2.3, cx = -0.48, cy = 0.22, edge = 0.84;
  const low = (r: number): V2 => [cx, cy - r], side = (r: number, x: number): V2 => [x, cy - Math.sqrt(r * r - (x - cx) ** 2)];
  const bow = (r: number, x0: number, x1: number): number => {
    const a = Math.asin((x1 - cx) / r) - Math.asin((x0 - cx) / r);
    return r * (1 - Math.cos(a / 2));
  };
  const outer = poly([[cx, cy + 0.08, 0.05], [...low(R), 0.05, bow(R, cx, edge)], [...side(R, edge), 0.06], [edge - 0.16, cy + 0.08, 0.1]]);
  const q0 = cx + 0.2, q1 = edge - 0.26;
  const hole = poly([[q0, cy - 0.22, 0.05], [...side(1.5, q0), 0.05, bow(1.5, q0, q1)], [...side(1.5, q1), 0.05], [q1 - 0.06, cy - 0.22, 0.05]]);
  const field = (r0: number, r1: number, x0: number, x1: number): Shape => poly([[...side(r0, x0)], [...side(r1, x0), 0, bow(r1, x0, x1)], [...side(r1, x1)], [...side(r0, x1), 0, -bow(r0, x0, x1)]]);
  const lay = (s: Solid): Solid => move(turn(s, 0.06, 0.2, 0), 0, 0, 0.1);
  b.armor("skirtF", lay(add(
    paint(extrude(cut2(outer, hole), "z", -0.08, 0.06, 0.035), main),
    paint(extrude(field(1.68, 2.2, cx + 0.09, edge - 0.09), "z", 0, 0.085, 0.015), second),
    paint(extrude(field(1.55, 1.61, cx + 0.09, edge - 0.09), "z", 0, 0.09, 0.012), trim),
  )), { mat: main, h: 0.02, name: "quadrant" });
  const most = Math.asin((edge - 0.16 - cx) / 2.14);
  b.frame("skirtF", lay(add(
    paint(add(...Array.from({ length: 19 }, (_, i) => {
      const a = 0.07 + (i / 18) * (most - 0.07), l = i % 3 ? 0.14 : 0.26, t = move(turn(move(box(i % 3 ? 0.013 : 0.018, l / 2, 0.012), 0, -2.15 + l / 2, 0.086), 0, 0, a), cx, cy, 0);
      return i % 3 ? fine(t, 0) : t;
    })), dark),
    ...((): Solid[] => {
      const p: V3 = [cx + 0.12, cy - 0.08, 0.06], q: V3 = [...side(1.98, 0.44), 0.1];
      return [paint(tube([p, q], 0.045), trim), aim(add(cylm(0.13, -0.08, 0.06, trim), screw2(0.08, 0.06)), [0, 0, 1], p), aim(add(cylm(0.1, -0.02, 0.05, trim), cylm(0.05, 0.04, 0.07, accent)), [0, 0, 1], q)];
    })(),
    paint(cyl(0.09, -0.36, 0.4, "x", 0.02), frame),
  )), { h: 0.016, name: "quadrant marks" });

  const pane = (l: number, w: number, mat: number): Solid => {
    const out = poly([[-w, -0.62, 0.14], [-w - 0.03, -0.62 - l, 0.24], [w + 0.03, -0.62 - l, 0.24], [w, -0.62, 0.14]]);
    const hole = poly([[-w + 0.1, -0.72, 0.08], [-w + 0.07, -0.52 - l, 0.17], [w - 0.07, -0.52 - l, 0.17], [w - 0.1, -0.72, 0.08]]);
    const inner = poly([[-w + 0.08, -0.7, 0.08], [-w + 0.05, -0.54 - l, 0.17], [w - 0.05, -0.54 - l, 0.17], [w - 0.08, -0.7, 0.08]]);
    return add(
      paint(extrude(cut2(out, hole), "x", -0.065, 0.065, 0.025), trim),
      paint(extrude(inner, "x", -0.03, 0.03), mat),
      paint(extrude(poly([[-0.17, 0.0], [0.17, 0.0], [0.3, -0.66, 0.04], [-0.3, -0.66, 0.04]]), "x", -0.05, 0.05, 0.02), trim),
      paint(cyl(0.24, -0.066, 0.066, "x", 0.02), trim),
    );
  };
  b.armor("skirtS", add(
    move(turn(pane(2.15, 0.5, moss), -0.34, 0, 0), 0.2, 0, 0),
    move(turn(pane(2.5, 0.54, marine), 0.04, 0, 0), 0.36, 0, 0),
    move(turn(pane(2.15, 0.5, azure), 0.42, 0, 0), 0.52, 0, 0),
  ), { mat: trim, h: 0.02, name: "shades" });
  b.frame("skirtS", add(
    turnX(add(move(cylm(0.3, -0.42, 0.12, frame), 0, 0, 0), cylm(0.16, 0, 0.64, steel), move(knurl(0.24, 0.6, 0.76, 18), 0, 0, 0), screw2(0.12, 0.76))),
  ), { h: 0.018, name: "shade pivot" });
}

function dividers(b: Blueprint): void {
  const loop = spline([[0.02, -0.1], [0.42, -0.28], [0.7, -0.8], [0.66, -1.36], [0.36, -1.92], [0.2, -2.42]], false, 5);
  const leg = spline([[0.2, -2.3], [0.22, -2.7], [0.36, -3.6], [0.48, -4.5]], false, 4);
  const lay = (s: Solid): Solid => move(turn(s, 0.2, 0, 0), 0, -0.06, -0.2);
  const side = add(
    paint(extrude(poly(strip(loop, (t) => 0.15 - 0.03 * t)), "z", -0.1, 0.1, 0.045), trim),
    paint(extrude(poly(strip(leg, (t) => 0.17 - 0.03 * t)), "z", -0.12, 0.12, 0.05), trim),
    paint(loft("y", [[-5.9, 0.02, 0.02, 0.585], [-5.2, 0.075, 0.07, 0.53], [-4.4, 0.12, 0.1, 0.47]].map(([at, w, t, x]): Slice => ({ at: at!, p: [[x!, t!, 1], [x! + w!, 0, 1], [x!, -t!, 1], [x! - w!, 0, 1]] }))), steel),
    paint(move(turn(add(cyl(0.17, -0.09, 0.09, "y", 0.02), fine(add(...[-0.05, 0.05].map((y) => move(ring(0.172, 0.012, "y"), 0, y, 0))))), 0, 0, 0.12), 0.475, -4.46, 0), trim),
  );
  b.armor("skirtB", lay(add(sym(side), paint(turnZ(cyl(0.34, -0.16, 0.16, "y", 0.03)), trim))), { mat: trim, h: 0.02, name: "dividers" });
  b.frame("skirtB", lay(add(
    move(turnZ(add(knurl(0.27, 0.14, 0.24, 22), cylm(0.17, 0.2, 0.3, accent))), 0, 0, 0),
    move(turn(turnZ(add(knurl(0.27, 0.14, 0.24, 22), cylm(0.17, 0.2, 0.3, accent), screw2(0.08, 0.3))), 0, Math.PI, 0), 0, 0, 0),
    paint(cyl(0.12, -0.34, 0.34, "x", 0.03), frame),
    sym(paint(extrude(poly(strip([[0.25, -2.75], [0.38, -3.6], [0.45, -4.2]], () => 0.045)), "z", -0.14, 0.14, 0.015), second)),
  )), { h: 0.018, name: "divider joint" });
}

const torso = (at: number, f: number, a: number, w: number, s: number, t: number, c: number, k: number): Slice => ({ at, p: [[0, f, 1], [a, f, 1], [w, s, 1], [w, -t, 1], [c, -k, 1], [0, -k, 1]] });

function chronometer(r: number): Solid {
  const hand1 = (l: number, w: number, a: number, y: number, mat: number): Solid => turn(paint(extrude(poly([[-w * 0.5, 0.14 * r], [w * 0.5, 0.14 * r], [w, -l * 0.62], [0, -l], [-w, -l * 0.62]]), "y", y, y + 0.022), mat), 0, -a, 0);
  return add(
    turned([[0, -0.52], [r * 0.6, -0.52, 0.12], [r * 0.96, -0.2, 0.12], [r * 0.98, 0], [0, 0]], trim),
    turned([[r * 0.8, 0], [r * 1.02, -0.08, 0.02], [r * 1.08, 0.02, 0.03], [r * 1.04, 0.12, 0.03], [r * 0.9, 0.1, 0.02]], trim),
    fine(paint(around(move(box(0.012, 0.04, 0.012), 0, 0.02, r * 1.075), "y", 56), dark), 0),
    turned([[0, -0.1], [r * 0.92, -0.1], [r * 0.92, 0.02], [0, 0.03]], second),
    rays(12, r * 0.6, r * 0.82, 0.026, 0.05),
    fine(rays(60, r * 0.75, r * 0.83, 0.026, 0.016), 0),
    paint(ring(r * 0.87, 0.012, "y"), dark),
    move(add(paint(ring(r * 0.21, 0.013, "y"), dark), fine(rays(6, r * 0.14, r * 0.2, 0, 0.02), 0), hand1(r * 0.16, 0.018, 2.2, 0.004, dark)), 0, 0.028, r * 0.36),
    hand1(r * 0.5, 0.05, -1.05, 0.04, accent), hand1(r * 0.76, 0.036, 0.72, 0.066, accent),
    turned([[0, 0.02], [0.06, 0.02], [0.05, 0.12, 0.02], [0, 0.13]], trim),
  );
}

function chest(b: Blueprint): void {
  const upper = loft("y", [
    torso(0.78, 1.0, 0.86, 1.14, 0.54, 0.52, 0.72, 0.92),
    torso(1.15, 1.12, 0.95, 1.27, 0.6, 0.56, 0.8, 0.98),
    torso(1.88, 1.22, 1.0, 1.4, 0.64, 0.62, 0.88, 1.06),
    torso(2.12, 1.18, 0.95, 1.26, 0.58, 0.6, 0.86, 1.04),
    torso(2.46, 0.98, 0.8, 0.98, 0.42, 0.5, 0.72, 0.94),
    torso(2.76, 0.62, 0.56, 0.74, 0.26, 0.38, 0.54, 0.76),
  ], { mirror: "u", c: 0.05 });
  const n = unit([0, -0.12, 1]), at: V3 = [0, 1.22, 1.15];
  let c: Solid = plate(upper, below(0.98), 0.05, { c: 0.025, mat: trim });
  c = plate(c, sym(half(-0.876, -0.482, 0, -1.95)), 0.035, { c: 0.02, mat: trim });
  c = groove(c, half(0, 1, 0, 1.98), { w: 0.055, deep: 0.05, mat: dark });
  c = cut(c, aim(cyl(0.84, -0.46, 1, "y"), n, at), { c: 0.03, mat: ebony });
  c = cut(c, sym(move(cyl(0.6, 1.2, 5, "x"), 0, 1.98, -0.05)), { c: 0.04, mat: dark, hollow: true });
  b.armor("chest", c, { mat: main, h: 0.022, name: "case" });
  let d: Solid = loft("y", [
    torso(-0.28, 0.66, 0.5, 0.76, 0.38, 0.34, 0.46, 0.62),
    torso(0.3, 0.8, 0.66, 0.94, 0.46, 0.42, 0.58, 0.76),
    torso(0.86, 0.92, 0.8, 1.06, 0.5, 0.48, 0.68, 0.86),
  ], { mirror: "u", c: 0.05 });
  d = plate(d, below(-0.08), 0.045, { c: 0.025, mat: trim });
  d = groove(d, [sym(only(half(1, 0.18, 0, -0.52), half(0, 0, -1, -0.5))), sym(only(half(1, 0.14, 0, 0.44), half(0, 0, 1, -0.5)))], { w: 0.05, deep: 0.012, mat: trim });
  d = cut(d, cyl(0.62, -1, -0.02, "y"), { c: 0.04, mat: dark });
  b.armor("chest", d, { mat: ebony, h: 0.022, name: "lower case" });
  b.armor("chest", aim(add(
    turned([[0.82, -0.7], [0.95, -0.7], [0.95, 0.0, 0.02], [0.99, 0.02, 0.01], [0.99, 0.09, 0.02], [0.93, 0.13, 0.02], [0.86, 0.1, 0.02], [0.82, 0.02]], trim),
  ), n, at), { mat: trim, h: 0.02, name: "well rim" });
  b.frame("chest", aim(fine(around(move(screw(0.04), 0, 0.1, 0.925), "y", 8, Math.PI / 8), 1), n, at), { h: 0.016, name: "rim screws" });
  const gimbal = add(
    turned([[0.71, -0.24], [0.785, -0.24, 0.015], [0.785, -0.08, 0.015], [0.71, -0.08, 0.015]], trim),
    paint(sym(move(cyl(0.05, 0.56, 0.86, "x"), 0, -0.16, 0)), steel),
  );
  b.frame("chest", add(aim(gimbal, unit([0, 0.02, 1]), at), aim(add(chronometer(0.62), paint(sym(turn(move(cyl(0.045, 0.56, 0.75, "x"), 0, -0.16, 0), 0, Math.PI / 2, 0)), steel)), unit([0, 0.13, 1]), step(at, n, -0.04))), { h: 0.016, name: "chronometer" });
  const { dist } = probe(c);
  const hinge = (x: number): Solid => {
    const [p, m] = land(dist, [x, 1.98, -3], [0, 0, 1]);
    return aim(add(paint(box(0.2, 0.035, 0.2, 0.015), trim), paint(move(cyl(0.045, -0.2, 0.2, "x", 0.01), 0, 0.03, 0), trim), fine(add(...[-0.12, 0.12].flatMap((u) => [-0.12, 0.12].map((v) => move(screw(0.028), u, 0.035, v)))), 0)), m, p);
  };
  b.frame("chest", add(hinge(0.52), hinge(-0.52)), { h: 0.016, name: "hinges" });
  const flat = probe(d);
  const [sign, facing] = land(flat.dist, [0, 0.14, 3], [0, 0, -1]);
  b.armor("chest", aim(add(paint(extrude(rect(0.5, 0.13, 0.05), "y", -0.04, 0.03, 0.012), trim), paint(extrude(rect(0.46, 0.1, 0.03), "y", 0, 0.04, 0.008), second)), facing, sign), { mat: second, h: 0.016, name: "maker's plate", marks: [{ key: "text/k/SEXTANT", at: step(sign, facing, 0.04), n: facing, w: 0.8 }] });
  b.frame("chest", sym(move(turnX(add(
    cylm(0.5, 1.1, 1.36, frame), knurl(0.56, 1.32, 1.5, 28), cylm(0.4, 1.46, 1.62, second), cylm(0.3, 1.5, 2.2, steel),
  )), 0, 1.98, -0.05)), { h: 0.02, name: "trunnions" });
  const card = add(
    turned([[0.8, -0.05], [1.2, -0.05], [1.2, 0.05], [0.8, 0.05]], second),
    turned([[1.17, -0.075], [1.26, -0.075, 0.02], [1.26, 0.075, 0.02], [1.17, 0.075, 0.01]], trim),
    turned([[0.76, -0.075, 0.01], [0.84, -0.075, 0.01], [0.84, 0.075, 0.01], [0.76, 0.075, 0.01]], trim),
  );
  const seat = (s: Solid): Solid => move(turn(s, 0.2, 0, 0), 0, 2.98, 0.08);
  b.armor("chest", seat(card), { mat: second, h: 0.02, name: "horizon collar" });
  b.frame("chest", seat(add(
    fine(rays(72, 1.08, 1.16, 0.05, 0.016), 0), rays(24, 1.03, 1.16, 0.05, 0.026),
    paint(around(move(extrude(poly([[0, -0.15], [0.07, 0], [0, 0.15], [-0.07, 0]]), "y", 0.03, 0.066), 0, 0, 0.94), "y", 8), accent),
    around(move(turned([[0, -0.5], [0.09, -0.5], [0.06, -0.36], [0.075, -0.24, 0, 0.02], [0.05, -0.1], [0, -0.06]], trim), 0, 0, 1.0), "y", 4, Math.PI / 4),
  )), { h: 0.016, name: "collar marks" });
  b.frame("neck", add(
    turned([[0, -0.5], [0.42, -0.5], [0.42, -0.2], [0.34, 0], [0.42, 0.2], [0.42, 0.5], [0, 0.5]], frame),
    ...[-0.3, -0.05, 0.2].map((y) => band(0.42, y, y + 0.12, 0.06)),
  ), { h: 0.02, name: "neck" });
}

function sandglass(b: Blueprint): void {
  const out = unit([0, -0.94, -0.34]), up: V3 = [-out[0], -out[1], -out[2]];
  const mouth: V3 = [0.86, -1.02, -2.34];
  const put = (s: Solid): Solid => sym(aim(s, up, mouth));
  const lower = spline([[0.42, 0], [0.5, 0.36], [0.46, 0.74], [0.26, 1.06], [0.13, 1.24]], false, 4), upper = spline([[0.13, 1.24], [0.28, 1.44], [0.47, 1.76], [0.5, 2.08], [0.4, 2.42]], false, 4);
  const inside = spline([[0.37, 0], [0.43, 0.36], [0.38, 0.7], [0.16, 1.0]], false, 4);
  const cut1 = upper.findIndex(([, y]) => y > 1.9);
  b.armor("chest", put(add(
    turned([...lower, [0, 1.24], [0, 1.0], ...inside.slice().reverse()], steel),
    paint(lathe(poly([[0, 1.2], ...upper.slice(0, cut1 + 1), [0, upper[cut1]![1] + 0.16]]), "y"), sand),
    paint(lathe(poly([[0, 1.4], [upper[cut1]![0] - 0.02, upper[cut1]![1] - 0.05], ...upper.slice(cut1), [0, 2.42]]), "y"), glass),
  )), { mat: steel, h: 0.02, name: "sandglass" });
  const post = turned([[0, 0.3], [0.085, 0.34, 0.02], [0.085, 0.44, 0.02], [0.05, 0.52], [0.075, 0.9, 0, 0.012], [0.045, 1.28], [0.095, 1.36, 0, 0.02], [0.045, 1.44], [0.075, 1.86, 0, 0.012], [0.05, 2.24], [0.085, 2.32, 0.02], [0.085, 2.44, 0.02], [0, 2.46]], main);
  const plateAt = (y: number, hole: number): Solid => add(
    turned([[hole, y], [0.7, y, 0.04], [0.7, y + 0.16, 0.05], [hole, y + 0.16]], main),
    band(0.68, y + 0.045, y + 0.115, 0.035),
  );
  b.armor("chest", put(add(plateAt(0.18, 0.44), plateAt(2.44, 0), around(move(post, 0, 0, 0.58), "y", 4, Math.PI / 4))), { mat: main, h: 0.02, name: "glass stand" });
  b.frame("chest", put(add(
    paint(lathe(poly([[0, 0.98], [0.15, 0.98], [0.37, 0.7], [0.42, 0.34], [0.4, 0.3], [0.33, 0.62], [0, 0.9]]), "y"), M.heat),
    paint(move(ring(0.415, 0.035, "y"), 0, 0.01, 0), trim),
    knurl(0.2, 1.17, 1.31, 16),
    move(add(cylm(0.3, 0, 0.1, trim), screw2(0.12, 0.1)), 0, 2.58, 0),
    paint(add(...[0.86, 2.0].map((y) => add(move(box(0.1, 0.06, 0.34, 0.02), -0.3, y, 0.86 - (y - 0.86) * 0.12), move(turned([[0.54, -0.07], [0.66, -0.07, 0.02], [0.66, 0.07, 0.02], [0.54, 0.07]], trim), 0, y, 0)))), frame),
  )), { h: 0.018, name: "glass fittings" });
  b.nozzle("chest", step(mouth, out, 0.04), out, 0.4, "back");
  b.nozzle("chest", [-mouth[0], ...(step(mouth, out, 0.04).slice(1) as [number, number])], out, 0.4, "back");
}

function head(b: Blueprint): void {
  const face = (at: number, f: number, a: number, w: number, s: number, t: number, c: number, k: number): Slice => ({ at, p: [[0, f, 1], [a, f - 0.03, 1], [w, s, 1], [w * 0.97, -t], [c, -k], [0, -k]] });
  let m: Solid = loft("y", [
    face(-0.44, 0.66, 0.1, 0.24, 0.3, 0.16, 0.16, 0.36),
    face(-0.12, 1.02, 0.13, 0.46, 0.44, 0.3, 0.3, 0.56),
    face(0.3, 1.16, 0.18, 0.64, 0.5, 0.42, 0.42, 0.78),
    face(0.62, 1.12, 0.22, 0.7, 0.5, 0.5, 0.46, 0.94),
  ], { mirror: "u", c: 0.03 });
  m = groove(m, only(fromSide([[-2, -2], [0.12, -2], [0.2, -0.16, 0.2], [-0.06, 0.24, 0.1], [-0.02, 2], [-2, 2]]), sym(half(-1, 0, 0, -0.2))), { w: 0.045, deep: 0.03 });
  m = sink(m, only(add(...[0, 1, 2].map((i) => fromSide([[0.4 + i * 0.04, -0.03 + i * 0.13, 0.02], [0.78 + i * 0.05, -0.09 + i * 0.13, 0.02], [0.78 + i * 0.05, -0.04 + i * 0.13, 0.02], [0.4 + i * 0.04, 0.02 + i * 0.13, 0.02]]))), sym(half(-1, 0, 0, -0.22))), 0.06, { c: 0.008, mat: dark });
  m = plate(m, fromFront([[-0.055, -2], [0.055, -2], [0.075, 0.7], [-0.075, 0.7]]), 0.03, { c: 0.018, mat: trim });
  m = cut(m, cyl(0.46, -1, -0.16, "y"), { mat: dark, c: 0.03 });
  b.armor("head", m, { mat: second, h: 0.018, name: "mask" });
  const lens = (g: number, y0: number, y1: number): Solid => loft("y", [face(y0, 1.1 - g, 0.24, 0.7 - g, 0.5, 0.5, 0.46, 0.94 - g), face(y1, 1.1 - g, 0.24, 0.72 - g, 0.5, 0.52, 0.48, 1.0 - g)], { mirror: "u" });
  b.frame("head", add(
    paint(meet(lens(0.06, 0.56, 1.1), half(-1, 0, 0, 0)), silver), paint(meet(lens(0.06, 0.56, 1.1), half(1, 0, 0, 0)), glass),
    paint(meet(lens(0.035, 0.8, 0.87), half(0, 0, -1, 0.1)), eye),
    paint(meet(lens(0.0, 0.56, 1.1), only(half(0, 0, 1, 0.12))), frame),
    paint(move(box(0.028, 0.27, 0.05), 0, 0.83, 1.06), trim),
  ), { h: 0.018, name: "horizon glass" });
  let k: Solid = loft("y", [
    face(1.08, 1.2, 0.26, 0.78, 0.52, 0.54, 0.5, 1.04),
    face(1.3, 1.16, 0.26, 0.79, 0.5, 0.58, 0.5, 1.12),
    face(1.66, 0.88, 0.24, 0.68, 0.32, 0.6, 0.44, 1.12),
    face(1.94, 0.42, 0.18, 0.44, 0.06, 0.56, 0.3, 0.92),
    face(2.06, 0.1, 0.1, 0.2, -0.12, 0.42, 0.14, 0.66),
  ], { mirror: "u", c: 0.03 });
  k = plate(k, below(1.24), 0.04, { c: 0.025, mat: trim });
  k = plate(k, fromFront([[-0.09, 0], [0.09, 0], [0.09, 3], [-0.09, 3]]), 0.045, { c: 0.025, mat: trim });
  b.armor("head", k, { mat: main, h: 0.02, name: "crown" });
  const pane = (mat: number): Solid => add(
    paint(extrude(cut2(rect(0.46, 0.34, 0.1, 0, 0.36), rect(0.39, 0.27, 0.06, 0, 0.36)), "z", -0.035, 0.035, 0.015), trim),
    paint(extrude(rect(0.4, 0.28, 0.06, 0, 0.36), "z", -0.015, 0.015), mat),
  );
  b.armor("head", add(...([[0.3, marine], [0.72, azure], [1.12, moss]] as const).map(([a, mat], i) => move(turn(pane(mat), Math.PI / 2 - a, 0, 0), 0, 1.2 + i * 0.03, 1.16 - i * 0.06))), { mat: trim, h: 0.018, name: "shades" });
  b.frame("head", paint(add(cyl(0.06, -0.52, 0.52, "x", 0.015), sym(cyl(0.1, 0.46, 0.56, "x", 0.02))), trim), { h: 0.016, name: "shade hinge" });
  const scope = add(
    turned([[0, -0.72], [0.15, -0.72, 0.02], [0.2, -0.66, 0.02], [0.2, -0.52, 0.02], [0.13, -0.46], [0.13, -0.1], [0, -0.1]], trim),
    turned([[0, -0.14], [0.18, -0.14, 0.02], [0.18, 0.5, 0.02], [0, 0.5]], main),
    turned([[0.1, 0.46], [0.2, 0.46, 0.015], [0.2, 0.58, 0.015], [0.17, 0.62], [0.2, 0.96], [0.27, 1.02, 0.02], [0.27, 1.2, 0.02], [0.2, 1.2], [0.19, 1.06], [0.1, 1.06]], trim),
    turned([[0, 1.0], [0.2, 1.0], [0.19, 1.1], [0, 1.14]], azure),
    fine(knurl(0.215, -0.02, 0.08, 18), 1),
  );
  b.armor("head", turnZ(scope, [-0.86, 0.84, 0.3]), { mat: trim, h: 0.018, name: "telescope" });
  b.frame("head", add(
    paint(add(move(box(0.14, 0.06, 0.1, 0.02), -0.72, 0.84, 0.34), move(ring(0.2, 0.035, "z"), -0.86, 0.84, 0.36)), frame),
    move(turnX(add(cylm(0.36, -0.1, 0.06, trim), drum(0.28, 0.04, 0.2, 24), knurl(0.2, 0.2, 0.32, 18), screw2(0.1, 0.32))), 0.72, 0.84, 0.05),
    move(turnX(cylm(0.36, 0, 0.12, trim)), -0.82, 0.84, 0.05),
  ), { h: 0.016, name: "temples" });
}

const ARC = 1.08, OUT = 6.1, IN = 5.28;
const STARS = [[0.3, 1.9, 0.34], [0.62, 2.6, 0.42], [0.94, 1.9, 0.34]] as const;

const ray = (l: number, w: number, t: number): Solid => {
  const facets = (k: 1 | -1, mat: number): Solid => paint(loft("y", ([[-0.02, w, t], [l, 0.02, 0.016]] as const).map(([at, q, d]): Slice => ({ at, p: k > 0 ? [[0, d, 1], [q, 0, 1], [0, -d, 1]] : [[0, -d, 1], [-q, 0, 1], [0, d, 1]] })), { linear: true }), mat);
  return add(facets(1, accent), facets(-1, second));
};

export function lodestar(l: number, w: number, side: number, tail: number): Solid {
  const t = w * 0.46, q = w * 0.56;
  const arm = ray(side, q, t), short = ray(side * 0.8, q * 0.92, q * 0.92);
  return add(
    ray(l, w, t), turn(ray(tail, w, t), 0, 0, Math.PI),
    turn(arm, 0, 0, -Math.PI / 2), turn(arm, 0, 0, Math.PI / 2), turn(short, Math.PI / 2, 0, 0), turn(short, -Math.PI / 2, 0, 0),
  );
}

export function wander(b: Blueprint): void {
  b.frame("dart", add(
    aim(lodestar(2.9, 0.46, 1.15, 1.0), [0, 0, 1], [0, 0, 0.1]),
    alongZ([[0, -1.24], [0.15, -1.24, 0.02], [0.2, -1.1, 0.02], [0.15, -0.9], [0.24, -0.76, 0.03], [0.24, -0.62, 0.03], [0, -0.6]], trim),
  ), { h: 0.03, name: "dart" });
}

function arc(b: Blueprint): void {
  b.armor("fan", add(
    paint(extrude(poly(sector(IN, OUT, ARC)), "z", -0.17, 0.17, 0.04), main),
    paint(extrude(poly(sector(OUT - 0.06, OUT + 0.06, ARC)), "z", -0.2, 0.2, 0.03), trim),
    paint(extrude(poly(sector(IN - 0.1, IN + 0.06, ARC)), "z", -0.23, 0.23, 0.035), trim),
    paint(extrude(poly(sector(OUT - 0.5, OUT - 0.13, ARC - 0.03)), "z", -0.19, 0.19, 0.012), second),
  ), { mat: main, h: 0.022, name: "limb" });
  const n = 60;
  b.frame("fan", paint(add(...Array.from({ length: n + 1 }, (_, i) => {
    const a = -ARC + 0.05 + (i / n) * (ARC - 0.05) * 2, l = i % 5 ? 0.15 : 0.3;
    const t = onArc(move(box(i % 5 ? 0.016 : 0.024, l / 2, 0.202), 0, OUT - 0.14 - l / 2, 0), a);
    return i % 5 ? fine(t, 0) : t;
  })), dark), { h: 0.02, name: "graduation" });
  const hoopAt = (x: number, y: number, r: number): Solid => move(extrude(cut2(circle(r + 0.075), circle(r - 0.075)), "z", -0.09, 0.09, 0.03), x, y, 0);
  const wide = 0.432, far = 3.7, big = 1.55;
  const strut = extrude(poly([[-0.24, 0.3], [0.24, 0.3], [0.13, IN - 0.04], [-0.13, IN - 0.04]]), "z", -0.11, 0.11, 0.035);
  const rib = extrude(poly([[-0.08, 0.5], [0.08, 0.5], [0.05, IN - 0.1], [-0.05, IN - 0.1]]), "z", -0.17, 0.17, 0.03);
  b.armor("fan", add(
    hoopAt(Math.sin(wide) * far, Math.cos(wide) * far, big), hoopAt(-Math.sin(wide) * far, Math.cos(wide) * far, big), hoopAt(0, 1.53, 0.85),
    onArc(strut, wide * 2 + 0.03), onArc(strut, -wide * 2 - 0.03), onArc(rib, wide * 2 + 0.03), onArc(rib, -wide * 2 - 0.03),
    onArc(move(box(0.09, 0.46, 0.24, 0.04), 0, (IN + OUT) / 2, 0), ARC), onArc(move(box(0.09, 0.46, 0.24, 0.04), 0, (IN + OUT) / 2, 0), -ARC),
  ), { mat: trim, h: 0.022, name: "frame" });
  b.frame("fan", add(
    turnZ(add(cylm(0.66, -0.2, 0.16, trim), cylm(0.5, 0.14, 0.4, frame), cylm(0.3, 0.3, 1.5, steel), knurl(0.6, 0.18, 0.34, 32), cylm(0.42, 0.9, 1.3, trim))),
    ...STARS.flatMap(([a]) => [a, -a].map((q) => onArc(move(add(
      paint(box(0.17, 0.2, 0.27, 0.05), trim), paint(move(box(0.06, 0.26, 0.31, 0.02), 0, -0.05, 0), frame),
    ), 0, OUT + 0.08, 0), q))),
  ), { h: 0.02, name: "sockets" });
  b.armor("fan", add(...STARS.flatMap(([a, l, w]) => [a, -a].map((q) => onArc(move(add(
    lodestar(l, w, l * 0.29, 0.62),
    turned([[0, -0.84], [0.1, -0.84], [0.16, -0.72, 0.02], [0.12, -0.6], [0.21, -0.5, 0.02], [0.21, -0.38, 0.02], [0, -0.3]], trim),
  ), 0, OUT + 0.86, 0), q)))), { mat: second, h: 0.02, name: "stars" });
}

function pointer(b: Blueprint): void {
  const line = poly([[-0.42, 0.1], [0.42, 0.1], [0.3, 0.9, 0.2], [0.2, 4.6, 0.2], [0.4, 5.0, 0.1], [0.4, 6.3, 0.08], [-0.4, 6.3, 0.08], [-0.4, 5.0, 0.1], [-0.2, 4.6, 0.2], [-0.3, 0.9, 0.2]]);
  const slot = poly([[-0.09, 1.0, 0.08], [0.09, 1.0, 0.08], [0.06, 4.3, 0.05], [-0.06, 4.3, 0.05]]);
  const view = rect(0.24, 0.42, 0.06, 0, 5.66);
  b.armor("index", add(
    paint(extrude(cut2(line, slot, view), "z", -0.09, 0.05, 0.03), second),
    turnZ(add(cylm(0.6, -0.12, 0.1, trim))),
  ), { mat: second, h: 0.02, name: "index arm" });
  const petal = extrude(poly([[0, 7.98, 0.02], [0.2, 7.3, 0.2], [0.09, 6.82, 0.1], [-0.09, 6.82, 0.1], [-0.2, 7.3, 0.2]]), "z", -0.1, 0.06, 0.05);
  const wing = extrude(poly([...spline([[0.06, 6.72], [0.2, 7.06], [0.44, 7.26], [0.66, 7.14], [0.7, 6.84]], false, 4), ...spline([[0.7, 6.84], [0.58, 6.96], [0.44, 6.92], [0.32, 6.72]], false, 4).slice(1)]), "z", -0.08, 0.04, 0.035);
  b.frame("index", add(
    paint(extrude(cut2(rect(0.33, 0.51, 0.1, 0, 5.66), view), "z", -0.14, -0.06, 0.02), trim),
    paint(add(...Array.from({ length: 9 }, (_, i) => move(box(0.1 - (i % 4 ? 0.03 : 0), 0.013, 0.012), -0.18, 5.34 + i * 0.08, -0.04))), dark),
    move(turnX(add(cylm(0.16, 0.1, 0.36, frame), drum(0.27, 0.36, 0.66, 24), knurl(0.32, 0.66, 0.86, 22), screw2(0.12, 0.86))), 0.1, 5.4, -0.26),
    turn(turnZ(add(knurl(0.46, 0.1, 0.24, 30), cylm(0.34, 0.2, 0.3, accent), screw2(0.12, 0.3))), 0, Math.PI, 0),
    move(turn(add(paint(extrude(cut2(rect(0.42, 0.5, 0.05), rect(0.34, 0.42, 0.03)), "x", -0.07, 0.07, 0.02), trim), paint(extrude(rect(0.36, 0.44, 0.03), "x", -0.03, 0.03), silver)), 0, 0.5, 0), 0, 0.86, -0.56),
    paint(move(box(0.12, 0.06, 0.4, 0.02), 0, 0.34, -0.5), trim),
  ), { h: 0.018, name: "vernier" });
  b.armor("index", add(paint(petal, accent), paint(sym(wing), accent), paint(extrude(rect(0.26, 0.09, 0.03, 0, 6.72), "z", -0.12, 0.08, 0.02), trim), paint(extrude(poly([[0.12, 6.64], [0.2, 6.28], [-0.2, 6.28], [-0.12, 6.64]]), "z", -0.09, 0.05, 0.03), accent)), { mat: accent, h: 0.02, name: "north" });
}

const GLOBE: V3 = [0.92, 0.07, 0.0];
const SPHERE = 1.02;
const onBall = (lon: number, lat: number, r = SPHERE): V3 => [Math.sin(lon) * Math.cos(lat) * r, Math.sin(lat) * r, Math.cos(lon) * Math.cos(lat) * r];

function globes(b: Blueprint): void {
  const tilt = 0.4;
  const seat = (s: Solid): Solid => move(turn(s, 0, 0, -0.1), ...GLOBE);
  b.armor("pauldron", seat(add(
    turned([[1.08, -0.15], [1.3, -0.15], [1.3, -0.04], [1.08, -0.04]], second),
    turned([[1.27, -0.18], [1.37, -0.18, 0.02], [1.37, -0.01, 0.02], [1.27, -0.01, 0.01]], trim),
    turned([[1.05, -0.18, 0.01], [1.11, -0.18, 0.01], [1.11, -0.01, 0.01], [1.05, -0.01, 0.01]], trim),
    turned([[0.94, -0.3, 0.02], [1.14, -0.3, 0.02], [1.2, -0.14], [0.96, -0.14]], main),
  )), { mat: second, h: 0.02, name: "horizon ring" });
  b.frame("pauldron", seat(add(fine(rays(72, 1.19, 1.265, -0.04, 0.016), 0), rays(36, 1.14, 1.265, -0.04, 0.024))), { h: 0.016, name: "ring marks" });
  const pole: V3 = [Math.sin(tilt), Math.cos(tilt), 0];
  b.armor("pauldron", seat(paint(meet(extrude(cut2(circle(1.22), circle(1.09)), "z", -0.075, 0.075, 0.025), half(0, -1, 0, -0.01)), trim)), { mat: trim, h: 0.02, name: "meridian" });
  b.frame("pauldron", seat(aim(add(cylm(0.09, 0.98, 1.3, steel), cylm(0.22, 1.21, 1.28, trim), cylm(0.1, 1.28, 1.44, trim), move(paint(ball(0.1), trim), 0, 1.49, 0)), pole, [0, 0, 0])), { h: 0.018, name: "poles" });
  const shell = bowl(SPHERE, 0.13, -0.17);
  b.armor("pauldronL", seat(paint(shell, accent)), { mat: accent, h: 0.022, name: "sky" });
  b.armor("pauldronR", flip(seat(paint(shell, second))), { mat: second, h: 0.022, name: "earth" });
  const chart: readonly (readonly [number, number, number])[] = [[0.5, 0.86, 0.075], [0.76, 0.76, 0.06], [0.98, 0.6, 0.06], [1.2, 0.5, 0.055], [1.22, 0.24, 0.07], [1.56, 0.2, 0.06], [1.6, 0.46, 0.075], [2.3, 0.7, 0.07], [2.56, 0.5, 0.055], [2.84, 0.62, 0.075], [3.1, 0.42, 0.055], [3.36, 0.56, 0.07], [0.1, 0.36, 0.05], [0.36, 0.14, 0.06], [-0.1, 0.1, 0.045], [-0.6, 0.5, 0.06], [-0.9, 0.26, 0.05], [2.0, 0.24, 0.05], [2.4, 0.1, 0.045], [3.9, 0.2, 0.05], [4.2, 0.5, 0.055]];
  const lines: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3], [7, 8], [8, 9], [9, 10], [10, 11], [12, 13], [13, 14], [15, 16]];
  const great = (p: number, q: number): Solid => {
    const [a, c] = [chart[p]!, chart[q]!].map(([lon, lat]) => onBall(lon, lat, 1)) as [V3, V3];
    return tube(Array.from({ length: 7 }, (_, i): V3 => {
      const v = unit(step(a, sub(c, a), i / 6));
      return [v[0] * (SPHERE + 0.004), v[1] * (SPHERE + 0.004), v[2] * (SPHERE + 0.004)];
    }), 0.02);
  };
  b.frame("pauldronL", seat(add(
    paint(add(...chart.map(([lon, lat, r]) => aim(lathe(poly([[0, -0.02], [r, -0.02], [r * 0.9, 0.02], [0, 0.045]]), "y"), onBall(lon, lat, 1), onBall(lon, lat)))), trim),
    fine(paint(add(...lines.map(([p, q]) => great(p, q))), trim), 1),
  )), { h: 0.016, name: "constellations" });
  const coast = (seed: number, lon: number, lat: number, k: number, long = 1): Solid => {
    const n = 11, rough = [0.02, 0.31, -0.22, 0.14, -0.3, 0.26, -0.08, 0.2, -0.26, 0.1, -0.16, 0.28, -0.12];
    const line = Array.from({ length: n }, (_, i): V2 => {
      const a = (i / n) * TAU, q = k * (1 + rough[(i * 3 + seed) % rough.length]! * 1.1);
      return [Math.cos(a) * q * long, Math.sin(a) * q / Math.sqrt(long)];
    });
    return aim(extrude(poly(spline(line, true, 2)), "y", -0.24, 0.3), onBall(lon, lat, 1), onBall(lon, lat), undefined, seed * 37);
  };
  const lands = [coast(1, 1.05, 0.5, 0.3, 1.3), coast(4, 1.7, 0.26, 0.17), coast(7, 0.42, 0.34, 0.15), coast(2, 2.5, 0.62, 0.3, 1.5), coast(9, 3.2, 0.3, 0.2, 1.3), coast(3, -0.5, 0.56, 0.25, 1.2), coast(5, -1.1, 0.24, 0.16), coast(8, 0.2, 0.95, 0.16), coast(6, 4.1, 0.6, 0.24, 1.4), coast(11, 2.15, 0.2, 0.09), coast(10, 0.75, 0.12, 0.08)];
  b.frame("pauldronR", flip(seat(paint(meet(bowl(SPHERE + 0.014, 0.05, 0.0), add(...lands)), main))), { h: 0.018, name: "islands" });
  const line = 0.013, lift = SPHERE + 0.003;
  b.frame("pauldronR", flip(seat(fine(paint(add(
    ...[0.32, 0.72, 1.1].map((lat) => move(ring(Math.cos(lat) * lift, line, "y"), 0, Math.sin(lat) * lift, 0)),
    ...Array.from({ length: 12 }, (_, i) => tube(Array.from({ length: 11 }, (_, k): V3 => onBall((i / 12) * TAU, -0.14 + (k / 10) * (i % 3 ? 1.24 : 1.66), lift)), line)),
  ), dark), 1))), { h: 0.016, name: "graticule" });
  b.frame("pauldron", add(
    paint(tube([[0, 0, 0], [0.3, -0.06, 0], [0.6, -0.02, 0]], 0.26), frame),
  ), { h: 0.02, name: "arm" });
}

const reeded = (at: number, r: number, n: number, x = 0): Slice => ({ at, p: Array.from({ length: n * 2 }, (_, i): [number, number, number] => {
  const a = -(i / n / 2) * TAU, q = i % 2 ? r : r * 0.9;
  return [x + Math.sin(a) * q, Math.cos(a) * q, i % 2 ? 0 : 1];
}) });

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(ball(0.5), frame),
    paint(limb([{ y: -2.7, w: 0.22, f: 0.26, b: -0.26, c: 0.1, x: 0.1 }, { y: -0.2, w: 0.3, f: 0.32, b: -0.32, c: 0.1 }]), frame),
  ), { name: "bone" });
  const cup = (mat: number): Solid => add(
    paint(turn(bowl(0.86, 0.12, 0.06), Math.PI, 0, 0), mat),
    turned([[0.72, -0.1], [0.885, -0.1, 0.015], [0.885, 0.02, 0.015], [0.72, 0.02]], trim),
    move(turned([[0, -0.94], [0.5, -0.94], [0.56, -0.86, 0.02], [0.56, -0.74, 0.03], [0.5, -0.66], [0, -0.66]], trim), 0.03, 0, 0),
  );
  b.armor("shoulderL", cup(accent), { mat: accent, h: 0.02, name: "cup" });
  b.armor("shoulderR", flip(cup(second)), { mat: second, h: 0.02, name: "cup" });
  b.armor("shoulder", add(
    paint(loft("y", [reeded(-2.16, 0.4, 14, 0.09), reeded(-1.7, 0.47, 14, 0.08), reeded(-1.2, 0.5, 14, 0.06), reeded(-0.8, 0.46, 14, 0.04)], { steps: 2 }), second),
    move(add(turned([[0, -2.36], [0.36, -2.36], [0.43, -2.3, 0.02], [0.46, -2.16, 0.03], [0.43, -2.04, 0.02], [0, -2.04]], trim), turned([[0, -2.0], [0.45, -2.0, 0.02], [0.45, -1.93, 0.02], [0, -1.93]], trim)), 0.09, 0, 0),
  ), { mat: second, h: 0.02, name: "sleeve" });
  b.frame("elbow", add(
    turnX(add(cylm(0.42, -0.36, 0.36, frame), cylm(0.36, 0.34, 0.42, trim), screw2(0.16, 0.42))),
    turnX(turn(add(cylm(0.36, 0.34, 0.42, trim)), Math.PI, 0, 0)),
    paint(limb([{ y: -2.72, w: 0.24, f: 0.26, b: -0.26, c: 0.1 }, { y: 0.1, w: 0.24, f: 0.3, b: -0.3, c: 0.1 }]), frame),
  ), { h: 0.02, name: "bone" });
  let e: Solid = loft("y", [oct(-2.2, 0.42, 0.4, 0.44, 0.44, 0.18, 0.02), oct(-1.6, 0.5, 0.45, 0.54, 0.56, 0.22, 0.02), oct(-0.8, 0.6, 0.5, 0.64, 0.72, 0.26, 0.02, -0.03), oct(0.12, 0.52, 0.44, 0.52, 0.72, 0.24, 0.02, -0.08)], { c: 0.04 });
  e = meet(e, half(0, 0.88, 0.47, -0.22), 0.04);
  e = plate(e, add(between(-0.98, -0.78), between(-1.96, -1.78)), 0.045, { c: 0.025, mat: trim });
  e = plate(e, only(fromSide([[-0.28, -1.68, 0.06], [0.28, -1.68, 0.06], [0.32, -1.08, 0.06], [-0.32, -1.08, 0.06]]), half(-1, 0, 0, 0)), 0.04, { c: 0.02, mat: second });
  e = cut(e, loft("y", [oct(-3, 0.3, 0.3, 0.32, 0.32, 0.1), oct(0.4, 0.42, 0.36, 0.42, 0.6, 0.14)]), { mat: dark });
  b.armor("elbow", e, { mat: main, h: 0.022, name: "forearm" });
  b.frame("elbow", add(
    knurl(0.5, -2.36, -2.2, 26), drum(0.44, -2.58, -2.36, 30),
  ), { h: 0.018, name: "wrist drum" });
  hand(b, { k: 1, mat: frame, back: second, knuckle: trim });
}

function astrolabe(b: Blueprint): void {
  const r = 1.2, q = 0.96, g = 0.11, d = Math.sqrt(q * q - g * g);
  const quarter = (sx: number, sy: number, low: number): Shape => {
    const p: Dot[] = [[g, g, 0.04], [d, g, 0.03, q * (1 - Math.cos((Math.acos(g / q) - Math.asin(g / q)) / 2))], [g, d, 0.03]];
    const s: Dot[] = low ? [[g, g, 0.04], [d, g, 0.03, 0.02], [Math.sqrt(q * q - low * low), low, 0.03], [g, low, 0.04]] : p;
    const m = s.map(([x, y, c, bow]): Dot => [x * sx, y * sy, c, bow]);
    return poly(sx * sy > 0 ? m : m.map((_, i): Dot => {
      const v = m[m.length - 1 - i]!, prev = m[(m.length * 2 - 2 - i) % m.length]!;
      return [v[0], v[1], v[2], prev[3]];
    }));
  };
  const at = (s: Solid): Solid => move(s, 0.92, -1.2, 0);
  b.armor("elbowL", at(add(
    paint(extrude(cut2(circle(r), quarter(1, 1, 0), quarter(-1, 1, 0), quarter(1, -1, 0.62), quarter(-1, -1, 0.62)), "x", -0.08, 0.08, 0.03), trim),
    paint(extrude(cut2(circle(r + 0.03), circle(q + 0.02)), "x", -0.05, 0.05, 0.02), second),
  )), { mat: trim, h: 0.02, name: "astrolabe" });
  const vane = (y: number): Solid => add(paint(move(box(0.17, 0.2, 0.05, 0.015), 0.17, y, 0), trim), paint(move(box(0.02, 0.05, 0.052), 0.22, y, 0), dark));
  b.frame("elbowL", at(add(
    turn(add(paint(extrude(poly([[-0.05, -1.04], [0.05, -1.04], [0.13, 0], [0.05, 1.04], [-0.05, 1.04], [-0.13, 0]]), "x", 0.09, 0.15, 0.015), steel), vane(0.62), vane(-0.62)), -0.62, 0, 0),
    turnX(add(cylm(0.24, 0.06, 0.2, trim), knurl(0.17, 0.2, 0.3, 16), screw2(0.08, 0.3), cylm(0.2, -0.4, -0.06, frame))),
    paint(fine(add(...Array.from({ length: 25 }, (_, i) => turn(move(box(0.086, i % 3 ? 0.04 : 0.075, 0.013), 0, r - 0.07 - (i % 3 ? 0 : 0.035), 0), -Math.PI / 2 + (i / 24) * Math.PI, 0, 0))), 1), dark),
    paint(add(move(ring(0.13, 0.045, "x"), 0, r + 0.12, 0), move(box(0.06, 0.08, 0.1, 0.02), 0, r + 0.02, 0)), trim),
  )), { h: 0.018, name: "alidade" });
}

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    turnX(add(cylm(0.5, -0.36, 0.4, frame), cylm(0.4, 0.38, 0.48, trim), screw2(0.18, 0.48))),
    paint(limb([{ y: -4.0, w: 0.3, f: 0.34, b: -0.34, c: 0.1, x: 0.04 }, { y: -0.2, w: 0.32, f: 0.36, b: -0.36, c: 0.12 }]), frame),
  ), { name: "bone" });
  let t: Solid = loft("y", [oct(-3.62, 0.46, 0.42, 0.48, 0.44, 0.2, 0.05, 0.05), oct(-2.7, 0.58, 0.48, 0.62, 0.56, 0.25, 0.05, 0.06), oct(-1.6, 0.72, 0.54, 0.78, 0.7, 0.32, 0.06, 0.05), oct(-0.85, 0.7, 0.52, 0.78, 0.68, 0.3, 0.05, 0.03), oct(-0.24, 0.52, 0.44, 0.56, 0.52, 0.22, 0.03)], { c: 0.04 });
  t = meet(t, half(0, -0.94, -0.34, 3.06), 0.04);
  t = plate(t, half(0, 1, 0.22, -2.86), 0.05, { c: 0.03, mat: trim });
  t = groove(t, half(0, 1, 0.22, -0.66), { w: 0.05, deep: 0.035 });
  t = cut(t, move(cyl(0.6, -9, 9, "x"), 0, 0.02, 0), { c: 0.04, mat: dark });
  t = cut(t, loft("y", [oct(-4.4, 0.36, 0.34, 0.38, 0.36, 0.1, 0.05, 0.05), oct(-2.2, 0.4, 0.38, 0.42, 0.42, 0.12, 0.05, 0.05)]), { mat: dark });
  b.armor("hip", t, { mat: second, h: 0.022, name: "cuisse" });
  const rule = (k: number, y: number): Solid => add(
    paint(move(box(0.1, 0.56, 0.045, 0.015), k * 0.145, y, 0), ebony),
    fine(paint(add(...Array.from({ length: 11 }, (_, i) => {
      const l = i % 5 ? 0.025 : 0.05;
      return move(box(l, 0.011, 0.046), k * (0.243 - l), y - 0.5 + i * 0.1, 0.002);
    })), second), 1),
  );
  const strap = (y: number): Solid => add(paint(tube([[-0.145, y + 0.08, 0.07], [0.145, y - 0.08, 0.07]], 0.04), trim), ...[-1, 1].map((k) => move(turnZ(add(cylm(0.066, 0, 0.1, trim), screw2(0.036, 0.1))), k * 0.145, y - k * 0.08, 0)));
  b.armor("hip", move(turn(add(rule(-1, 0.04), rule(1, -0.04), strap(0.32), strap(-0.32)), 0.15, 0, 0), 0.08, -2.26, 0.76), { mat: ebony, h: 0.018, name: "parallel rule" });
}

function shin(b: Blueprint): void {
  b.frame("knee", add(
    turnX(add(cylm(0.46, -0.4, 0.4, frame), cylm(0.38, 0.38, 0.5, trim), screw2(0.18, 0.5))), turnX(turn(add(cylm(0.38, 0.38, 0.5, trim), screw2(0.18, 0.5)), Math.PI, 0, 0)),
    paint(limb([{ y: -4.3, w: 0.26, f: 0.26, b: -0.34, c: 0.1, x: 0.04 }, { y: -1.4, w: 0.32, f: 0.3, b: -0.36, c: 0.1 }, { y: 0.1, w: 0.26, f: 0.28, b: -0.28, c: 0.1 }]), frame),
  ), { h: 0.022, name: "bone" });
  const shell = (at: number, f: number, w: number, s: number, k: number, x: number): Slice => ({ at, p: [[x + 0.15, f, 1], [x + w, s, 1], [x + w * 0.96, -k, 1], [x + w * 0.5, -k - 0.12, 1], [x - w * 0.46, -k - 0.12, 1], [x - w * 0.88, -k, 1], [x - w * 0.92, s, 1], [x - 0.15, f, 1]] });
  let g: Solid = loft("y", [shell(-3.86, 0.4, 0.36, 0.08, 0.2, 0.05), shell(-3.0, 0.54, 0.44, 0.1, 0.24, 0.05), shell(-1.9, 0.78, 0.6, 0.22, 0.2, 0.04), shell(-1.0, 0.86, 0.68, 0.24, 0.22, 0.02), shell(-0.42, 0.74, 0.62, 0.18, 0.2, 0)], { c: 0.04 });
  g = plate(g, below(-3.62), 0.05, { c: 0.03, mat: trim });
  g = plate(g, above(-0.72), 0.05, { c: 0.03, mat: trim });
  b.armor("knee", g, { mat: main, h: 0.022, name: "limb guard" });
  const { dist } = probe(g);
  const front = (y: number): V3 => land(dist, [0.04, y, 3], [0, 0, -1])[0];
  const scale1 = Array.from({ length: 12 }, (_, i) => front(-0.84 - i * 0.238));
  b.frame("knee", add(
    paint(loft("y", scale1.map(([x, y, z]): Slice => ({ at: y, p: [[x + 0.1, z + 0.03, 1], [x + 0.1, z - 0.1, 1], [x - 0.1, z - 0.1, 1], [x - 0.1, z + 0.03, 1]] })), { c: 0.02 }), second),
    fine(paint(add(...Array.from({ length: 27 }, (_, i) => {
      const [x, y, z] = front(-0.94 - i * 0.094);
      return move(box(i % 4 ? 0.045 : 0.085, 0.013, 0.012), x + (i % 4 ? 0.045 : 0.008), y, z + 0.028);
    })), dark), 1),
  ), { h: 0.018, name: "shin scale" });

  const out = unit([0, -0.92, -0.39]), up: V3 = [-out[0], -out[1], -out[2]], mouth: V3 = [0.03, -3.02, -1.24];
  const put = (s: Solid): Solid => aim(s, up, mouth);
  b.armor("knee", put(add(
    turned([[0, 1.62], [0.62, 1.62, 0.02], [0.66, 1.8], [0.68, 2.4, 0, 0.02], [0.6, 2.72, 0.06], [0, 2.8]], main),
    turned([[0, 0.84], [0.53, 0.84], [0.56, 1.62], [0, 1.62]], main),
    turned([[0.3, 0.22], [0.44, 0.22], [0.47, 0.84], [0.3, 0.84]], main),
    turned([[0.32, -0.06], [0.42, -0.06], [0.52, 0.0, 0.02], [0.52, 0.22, 0.03], [0.44, 0.3], [0.32, 0.3]], trim),
    band(0.6, 1.56, 1.76, 0.08), band(0.5, 0.78, 0.96, 0.08),
  )), { mat: main, h: 0.02, name: "draw tube" });
  b.frame("knee", put(add(
    knurl(0.7, 1.86, 2.0, 40), knurl(0.6, 1.02, 1.14, 34),
    turned([[0, 0.36], [0.36, 0.36], [0.36, -0.03], [0.3, -0.03], [0.2, 0.24], [0, 0.27]], M.heat),
  )), { h: 0.018, name: "focus rings" });
  const cheek = (g: number): Shape => poly([[0.2 - g, -0.56 - g * 0.6, 0.1], [-0.3, -0.5 - g, 0.24], [-0.9 + g, -1.02, 0.3], [-1.3 + g, -2.16 + g * 0.6, 0.08], [-1.02 + g * 0.2, -2.26 + g, 0.08], [-0.44 + g * 0.3, -1.66 + g, 0.4], [0.1 - g, -1.3 + g, 0.2]]);
  const flank = move(turn(add(paint(extrude(cheek(0), "x", -0.05, 0.05, 0.025), trim), paint(extrude(cheek(0.09), "x", 0, 0.085, 0.02), second)), 0, 0, 0.03), 0.72, 0, 0);
  b.armor("knee", add(flank, flip(move(flank, -0.04, 0, 0))), { mat: second, h: 0.02, name: "cheeks" });
  const pins = add(...([[-0.12, -0.84, 0.13], [-1.04, -1.98, 0.09]] as const).map(([z, y, r], i) => move(turnX(add(cylm(r, 0, 0.13, trim), i ? screw2(0.05, 0.13) : cylm(0.08, 0.1, 0.16, accent))), 0.75 - y * 0.03 - 0.02, y, z)));
  b.frame("knee", add(pins, flip(move(pins, -0.04, 0, 0))), { h: 0.018, name: "cheek pins" });
  b.nozzle("knee", step(mouth, out, 0.1), out, 0.3, "leg");
  const dome = add(
    paint(lathe(poly([[0, -0.1], [0.5, -0.1], [0.5, 0.02, 0, 0.1], [0, 0.34]]), "y"), accent),
    turned([[0.46, -0.12], [0.62, -0.12, 0.02], [0.62, 0.04, 0.03], [0.52, 0.1, 0.02], [0.46, 0.06]], trim),
    ...([[0, 0, 0.07], [0.22, 0.12, 0.045], [-0.2, 0.2, 0.05], [0.1, -0.26, 0.045], [-0.24, -0.12, 0.04]] as const).map(([x, z, r]) => move(paint(ball(r), trim), x, 0.335 - (x * x + z * z) * 1.05, z)),
  );
  b.armor("knee", aim(dome, unit([0, 0.12, 1]), [0, 0.1, 0.62]), { mat: accent, h: 0.02, name: "knee dome" });
}

function foot(b: Blueprint): void {
  const foots = (h: number): Solid => add(
    cylm(0.1, -0.1, h + 0.26, steel), move(paint(ball(0.13), trim), 0, h + 0.28, 0),
    move(add(knurl(0.34, -0.1, 0.1, 22), cylm(0.2, 0.08, 0.16, trim)), 0, h - 0.34, 0),
    turned([[0, -0.02], [0.3, -0.02, 0.02], [0.32, 0.07, 0.03], [0.17, 0.16], [0.12, 0.3], [0, 0.3]], steel),
  );
  const beam = (a: V3, c: V3, w0: number, w1: number, t0: number, t1: number, mat: number): Solid => {
    const d = sub(c, a), l = Math.hypot(...d);
    return paint(aim(loft("y", [{ at: -0.1, w: w0, t: t0 }, { at: l * 0.3, w: w0 * 0.92, t: t0 * 0.96 }, { at: l, w: w1, t: t1 }].map(({ at, w, t }): Slice => ({ at, p: [[w - 0.07, t, 1], [w, t - 0.07, 1], [w, -t + 0.07, 1], [w - 0.07, -t, 1], [-w + 0.07, -t, 1], [-w, -t + 0.07, 1], [-w, t - 0.07, 1], [-w + 0.07, t, 1]] })), { c: 0.04 }), d, a, [0, -1, 0]), mat);
  };
  b.frame("ankle", add(
    paint(ball(0.42), trim), paint(ring(0.42, 0.05, "y"), steel),
    turned([[0, -0.62], [0.5, -0.62, 0.03], [0.56, -0.5, 0.03], [0.5, -0.36, 0.03], [0.4, -0.3], [0.3, -0.1], [0, -0.1]], frame),
    move(foots(0.62), 0, -1.13, -1.12),
    turnX(cylm(0.2, -0.5, 0.5, steel)),
  ), { h: 0.02, name: "ankle ball" });
  b.armor("ankle", add(
    beam([0, -0.42, -0.1], [0, -0.44, -1.16], 0.36, 0.24, 0.2, 0.13, frame), move(cylm(0.27, -0.62, -0.26, trim), 0, 0, -1.12),
    beam([0, -0.42, 0], [0, -0.66, 0.86], 0.44, 0.4, 0.2, 0.14, frame),
  ), { mat: frame, h: 0.02, name: "tribrach" });
  b.frame("toe", add(
    turnX(add(cylm(0.17, -0.56, 0.56, frame), cylm(0.12, 0.54, 0.64, trim))),
    ...[-1, 1].map((k) => move(foots(0.42), k * 0.5, -0.37, 0.86)),
  ), { h: 0.018, name: "levelling screws" });
  b.armor("toe", add(
    ...[-1, 1].map((k) => add(beam([k * 0.24, 0.1, -0.06], [k * 0.5, 0.06, 0.88], 0.27, 0.24, 0.15, 0.12, frame), move(cylm(0.27, -0.12, 0.2, trim), k * 0.5, 0.04, 0.86))),
  ), { mat: frame, h: 0.02, name: "toe arms" });
}

const held = (s: Solid): Solid => turn(move(s, 0, 0.55, 0), Math.PI / 2, 0, 0);
const alongZ = (points: readonly Dot[], mat: number): Solid => paint(lathe(poly(points), "z"), mat);

function rangefinder(b: Blueprint): void {
  b.armor("gun", held(add(
    alongZ([[0, -1.7], [0.3, -1.7, 0.04], [0.44, -1.5, 0.05], [0.46, 1.3], [0, 1.3]], main),
    alongZ([[0, 1.2], [0.36, 1.2], [0.36, 3.2], [0, 3.2]], main),
    alongZ([[0, 3.1], [0.29, 3.1], [0.31, 5.2], [0, 5.2]], second),
    alongZ([[0.2, 5.1], [0.36, 5.1, 0.02], [0.36, 5.4, 0.02], [0.32, 5.5], [0.4, 6.0], [0.52, 6.14, 0.03], [0.52, 6.5, 0.04], [0.42, 6.5, 0.02], [0.36, 6.1], [0.2, 6.0]], trim),
    ...([[0.46, 1.16, 0.16], [0.46, -1.36, 0.14], [0.36, 2.98, 0.2], [0.31, 4.9, 0.14], [0.36, 1.86, 0.1]] as const).map(([r, z, l]) => alongZ([[r - 0.06, z], [r + 0.07, z, 0.025], [r + 0.07, z + l, 0.025], [r - 0.06, z + l]], trim)),
  )), { mat: main, h: 0.02, name: "barrel" });
  const wing = add(
    paint(cyl(0.27, -1.36, 1.36, "x", 0.02), main),
    sym(add(paint(cyl(0.34, 1.16, 1.72, "x", 0.04), trim), paint(cyl(0.34, 0.3, 0.46, "x", 0.03), trim))),
    paint(sym(move(turnZ(lathe(poly([[0.16, 0.2], [0.26, 0.2], [0.26, 0.42, 0.02], [0.19, 0.42, 0.02], [0.16, 0.34]]), "y")), 1.44, 0, 0)), trim),
    paint(sym(move(turnZ(cyl(0.18, 0.2, 0.36, "y")), 1.44, 0, 0)), azure),
  );
  b.armor("gun", held(add(move(wing, 0, 0.44, 2.3), paint(move(box(0.2, 0.16, 0.24, 0.04), 0, 0.3, 2.3), trim))), { mat: main, h: 0.02, name: "base line" });
  b.armor("gun", held(add(
    paint(extrude(poly([[-1.5, -0.32], [-1.5, 0.16], [-2.2, 0.12, 0.2], [-3.1, 0.04, 0.06], [-3.16, -0.72, 0.06], [-2.86, -0.7, 0.1], [-2.3, -0.3, 0.3]]), "x", -0.17, 0.17, 0.06), main),
    paint(extrude(poly([[-3.06, 0.06, 0.02], [-3.22, 0.04, 0.03], [-3.28, -0.74, 0.03], [-3.12, -0.75, 0.02]]), "x", -0.19, 0.19, 0.03), trim),
  )), { mat: main, h: 0.02, name: "stock" });
  b.frame("gun", held(add(
    paint(extrude(poly([[-0.2, -0.3], [0.22, -0.3], [0.12, -1.16, 0.06], [-0.32, -1.16, 0.06]]), "x", -0.15, 0.15, 0.05), ebony),
    paint(tube([[0, -0.4, 0.3], [0, -0.78, 0.42], [0, -0.92, 0.2], [0, -0.8, -0.02]], 0.05), trim),
    alongZ([[0, 6.02], [0.36, 6.02], [0.34, 6.2], [0, 6.3]], eye),
    move(add(alongZ([[0, -0.8], [0.13, -0.8, 0.02], [0.16, -0.7, 0.02], [0.13, -0.5], [0.13, 0.7], [0.19, 0.8, 0.02], [0.19, 1.0, 0.02], [0, 1.0]], trim), alongZ([[0, 0.99], [0.14, 0.99], [0, 1.03]], azure)), 0, 0.72, 0.1),
    paint(add(move(box(0.05, 0.14, 0.09, 0.02), 0, 0.52, -0.3), move(box(0.05, 0.14, 0.09, 0.02), 0, 0.52, 0.5)), frame),
    turnZl(add(cylm(0.36, 0.3, 0.46, trim), turned([[0, 0.44], [0.3, 0.44], [0.3, 0.475], [0, 0.48]], second), rays(20, 0.2, 0.28, 0.476, 0.02), turn(paint(move(box(0.02, 0.012, 0.13), 0, 0.485, -0.08), accent), 0, 0.7, 0)), 0.1),
    ...[[0.43, 1.5], [0.37, 3.3]].map(([r, z]) => aim(knurl(r!, z!, z! + 0.18, 28), [0, 0, 1], [0, 0, 0])),
  )), { h: 0.018, name: "fittings" });
  b.muzzles.gun = { bone: "gun", at: [0, -6.5, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.5, 0.1] };
}
const turnZl = (s: Solid, z: number): Solid => aim(s, [-1, 0, 0], [0, 0, z]);

function saber(b: Blueprint): void {
  const mid = (z: number): number => 0.36 - 0.92 * Math.sin((Math.PI * (z - 0.6)) / 8.8 + 0.12);
  const at = (z: number, back: number, edge: number, t: number): Slice => ({ at: z, p: [[0, mid(z) + back, 1], [t, mid(z) + back - 0.05, 1], [t * 0.86, mid(z) - edge * 0.2, 1], [0.012, mid(z) - edge, 1], [-0.012, mid(z) - edge, 1], [-t * 0.86, mid(z) - edge * 0.2, 1], [-t, mid(z) + back - 0.05, 1]] });
  const cuts = [[0.95, 0.22, 0.3, 0.1], [2, 0.24, 0.34, 0.1], [3.2, 0.25, 0.36, 0.095], [4.4, 0.25, 0.37, 0.09], [5.6, 0.24, 0.36, 0.08], [6.8, 0.22, 0.32, 0.07], [7.9, 0.16, 0.22, 0.05], [8.8, 0.02, 0.03, 0.016]] as const;
  b.armor("blade", paint(loft("z", cuts.map(([z, k, e, t]) => at(z, k, e, t)), { c: 0.01 }), steel), { mat: steel, h: 0.02, name: "arc blade" });
  const lay = (z: number, t: number): Slice => ({ at: z, p: [[t, mid(z) + 0.15, 1], [t, mid(z) - 0.02, 1], [-t, mid(z) - 0.02, 1], [-t, mid(z) + 0.15, 1]] });
  b.frame("blade", add(
    paint(loft("z", [lay(1.5, 0.112), lay(2.6, 0.112), lay(3.8, 0.108), lay(5, 0.1), lay(6.2, 0.092)], { c: 0.01 }), second),
    fine(paint(add(...Array.from({ length: 29 }, (_, i) => {
      const z = 1.62 + i * 0.16, l = i % 5 ? 0.04 : 0.075;
      return move(box(0.121 - Math.max(0, z - 2.8) * 0.0062, l, i % 5 ? 0.018 : 0.026), 0, mid(z) + 0.152 - l, z);
    })), dark), 1),
    alongZ([[0, -0.86], [0.17, -0.86], [0.21, -0.4, 0, 0.02], [0.19, 0.2], [0.21, 0.6], [0, 0.6]], ebony),
    ...[-0.62, -0.3, 0.02, 0.34].map((z) => alongZ([[0.16, z], [0.225, z, 0.01], [0.225, z + 0.05, 0.01], [0.16, z + 0.05]], trim)),
    aim(add(drum(0.26, 0, 0.24, 20), knurl(0.3, 0.24, 0.42, 20), screw2(0.12, 0.42)), [0, 0, -1], [0, 0, -0.84]),
    alongZ([[0, 0.56], [0.42, 0.56, 0.04], [0.46, 0.68, 0.03], [0.4, 0.82, 0.04], [0, 0.86]], trim),
    paint(tube([[0, -0.36, 0.66], [0, -0.78, 0.5], [0, -0.96, 0.0], [0, -0.82, -0.6], [0, -0.34, -0.98], [0, -0.1, -1.0]], 0.085), trim),
    move(add(paint(box(0.17, 0.34, 0.2, 0.04), trim), turnX(add(cylm(0.14, 0.1, 0.24, trim), cylm(0.1, 0.22, 0.27, accent)))), 0, 0.02, 1.16),
  ), { h: 0.018, name: "hilt" });
  b.muzzles.blade = { bone: "blade", at: [0, mid(8.8), 8.8] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -1.2] };
}

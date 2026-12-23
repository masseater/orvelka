import { Blueprint } from "../blueprint.ts";
import { HARD, KIND, M, aim, below, between, blades, cord, fromFront, fromSide, hand, land, louver, probe, squash } from "../kit.ts";
import { type Slice, type Solid, type V2, type V3, add, apart, around, ball, box, curve, cut, cyl, edging, egg, extrude, groove, half, lathe, limb, loft, meet, mirrored, move, none, only, paint, plate, poly, prism, rect, rim, ring, sink, spline, sym, tint, tube, turn, views } from "../sdf.ts";

const { main, second, accent, frame, steel, rubber, eye, trim, dark, gun, wood, rope, extra: hide, more: thread } = M;

export const FID = {
  ...HARD,
  [main]: { color: 0xb2dcf2, rough: 0.36, metal: 0.8, kind: KIND.anod },
  [second]: { color: 0x2c3140, rough: 0.5, metal: 0 },
  [accent]: { color: 0xd3223c, rough: 0.28, metal: 0 },
  [frame]: { color: 0x26282f, rough: 0.48, metal: 0.5 },
  [steel]: { color: 0xc4c9ce, rough: 0.18, metal: 1 },
  [rubber]: { color: 0x191a1e, rough: 0.85, metal: 0 },
  [eye]: { color: 0xc01408, rough: 0.2, metal: 0, glow: 1 },
  [trim]: { color: 0xd7dde2, rough: 0.2, metal: 1 },
  [gun]: { color: 0x3b3f49, rough: 0.4, metal: 0.65 },
  [wood]: { color: 0x5b3522, rough: 0.34, metal: 0, kind: KIND.wood },
  [rope]: { color: 0xcdb682, rough: 0.9, metal: 0 },
  [hide]: { color: 0x94592f, rough: 0.55, metal: 0, kind: KIND.leather },
  [thread]: { color: 0xe9e0c8, rough: 0.8, metal: 0 },
};

export default function fid(): Blueprint {
  const b = new Blueprint("fid", 18.8, FID);
  const h = 0.92;
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 10.45, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 1, 0]);
  b.joint("neck", "chest", [0, 2.35, 0.1]);
  b.joint("head", "neck", [0, 0.5, 0.12]);
  b.pair("pauldron", "chest", [1.45, 1.95, -0.05]);
  b.pair("shoulder", "chest", [2.15, 1.65, -0.05]);
  b.pair("elbow", "shoulder", [0.12, -2.7, 0]);
  b.pair("wrist", "elbow", [0, -2.95, 0.02]);
  b.pair("fingers", "wrist", [-0.06 * h, -0.9 * h, 0]);
  b.pair("tips", "fingers", [0, -0.7 * h, 0]);
  b.pair("hip", "pelvis", [1.02, -0.35, 0]);
  b.pair("knee", "hip", [0.05, -3.85, 0.1]);
  b.pair("cuff", "hip", [0.05, -3.85, 0.1]);
  b.pair("ankle", "knee", [0.05, -4.7, -0.16]);
  b.pair("toe", "ankle", [0, -1, 1]);
  b.pair("skirtF", "pelvis", [0.6, 0.4, 0.8]);
  b.pair("skirtS", "pelvis", [1.2, 0.35, 0]);
  b.joint("skirtB", "pelvis", [0, 0.35, -0.75]);
  b.joint("tailA", "head", [0, 1.55, -0.95]);
  b.joint("tailB", "tailA", [0, -0.6, -2.5]);
  b.joint("tailC", "tailB", [0, -1.9, -1.5]);
  b.joint("blade", "wristR", [0.46, -0.57, 0]);
  hips(b);
  skirts(b);
  chest(b);
  splice(b);
  engine(b);
  head(b);
  braid(b);
  shoulders(b);
  arm(b);
  shuttle(b);
  thigh(b);
  shin(b);
  foot(b);
  needle(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  b.muzzles.packL = { bone: "elbowL", at: [0.78, -2.5, 0.1] };
  b.muzzles.packR = { bone: "elbowR", at: [-0.78, -2.5, 0.1] };
  return b;
}

type Dot = [number, number, number?, number?];
const TAU = Math.PI * 2;
const sub = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, c: V3): V3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const step = (p: V3, d: V3, t: number): V3 => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
const turns = (r: number, y0: number, y1: number, d = 0.085, end = r): Solid => {
  const n = Math.max(1, Math.round((y1 - y0) / d)), h = (y1 - y0) / n;
  return lathe(poly([[0, y0], ...Array.from({ length: n }, (_, i): Dot => [r + ((end - r) * i) / n, y0 + h * i, 0, h * 0.36]), [end, y1], [0, y1]]), "y");
};
const whip = (r: number, y0: number, y1: number, mat: number = accent, end = r): Solid => paint(turns(r, y0, y1, 0.085, end), mat);
const lined = (s: Solid, region: Solid, high: number, o: { c?: number; mat?: number; w?: number } = {}): Solid =>
  edging(plate(s, region, high, { c: o.c ?? 0.04, mat: o.mat ?? main }), s, region, o.w ?? 0.07, trim);
const strip = (line: readonly V2[], t: number): V2[] => {
  const side = line.map((_, i): V2 => {
    const a = line[Math.max(0, i - 1)]!, c = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  });
  return [...line, ...line.map(([x, y], i): V2 => [x + side[i]![0] * t, y + side[i]![1] * t]).reverse()];
};
function jet(r: number, l: number): Solid {
  const outer = spline([[r * 0.6, 0.02], [r * 0.7, -l * 0.3], [r * 0.86, -l * 0.66], [r, -l]], false, 4);
  const inside = spline([[r * 0.34, -l * 0.24], [r * 0.6, -l * 0.52], [r * 0.88, -l]], false, 4);
  const n = Math.max(3, Math.round((l * 0.56) / 0.11));
  const wrap = Array.from({ length: n + 1 }, (_, i): V2 => [r * (0.66 + 0.2 * (i / n) ** 1.3), -l * (0.06 + 0.56 * (i / n))]);
  return add(
    paint(lathe(poly([[0, 0.02], ...outer, ...inside.slice().reverse(), [0, -l * 0.16]]), "y"), steel),
    paint(lathe(poly([[0, -l * 0.1], [r * 0.36, -l * 0.22], ...inside.slice(1, -2).map(([q, y]): V2 => [q + 0.012, y]), ...inside.slice(1, -2).map(([q, y]): V2 => [q - 0.022, y]).reverse(), [0, -l * 0.2]]), "y"), M.heat),
    paint(lathe(poly([[0, wrap[0]![1]], ...wrap.map(([q, y], i): Dot => [q, y, 0, i < n ? 0.03 : 0]), [0, wrap.at(-1)![1]]]), "y"), rubber),
    paint(lathe(poly([[0, 0.12], [r * 0.6, 0.12, 0.02], [r * 0.68, 0, 0.02], [r * 0.66, -l * 0.07], [0, -l * 0.07]]), "y"), trim),
    paint(move(ring(r * 0.985, 0.035, "y"), 0, -l + 0.02, 0), trim),
  );
}
const spike = (r: number, l: number, k = 0.8, n = 9): V2[] => Array.from({ length: n }, (_, i): V2 => {
  const t = (i / (n - 1)) * 0.985;
  return [r * (1 - t) ** k, -l * t];
});

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -0.7], [0.4, -0.7, 0.12], [0.8, -0.26, 0.1], [0.84, 0.3, 0.1], [0.68, 0.72], [0, 0.72]]), side: poly([[-0.6, -0.42, 0.15], [0, -0.7, 0.1], [0.58, -0.36, 0.15], [0.62, 0.72], [-0.62, 0.72]]) }, 0.05),
    move(cyl(0.26, -1.3, 1.3, "x", 0.03), 0, -0.35, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(sheave(0.52, 0.3), 0.74, -0.35, 0)), { h: 0.02, name: "sheaves" });
  const k = 0.84;
  const belt = lathe(poly([[0.7, 0.2], [1.02, 0.22, 0.03], [1.08, 0.42, 0, 0.02], [1.02, 0.62, 0.03], [0.7, 0.64]]), "y");
  b.armor("pelvis", squash(belt, k), { mat: hide, h: 0.02, name: "belt" });
  b.frame("pelvis", squash(add(
    paint(around(move(box(0.045, 0.012, 0.012), 0, 0.285, 1.045), "y", 44), thread),
    paint(around(move(box(0.045, 0.012, 0.012), 0, 0.555, 1.045), "y", 44), thread),
  ), k), { h: 0.018, name: "belt stitches" });
  let f: Solid = views({
    front: mirrored([[0, -1.72, 0.03], [0.2, -1.2, 0.2], [0.34, -0.5, 0.1], [0.3, 0.12, 0.05], [0, 0.12]]),
    side: poly([[0.4, 0.12], [0.86, 0.12, 0.05], [1.02, -0.3, 0.3], [0.94, -1.1, 0.4], [0.66, -1.74, 0.03], [0.6, -1.2], [0.4, -0.6]]),
  }, 0.05);
  f = plate(f, only(fromFront(mirrored([[0, -1.5], [0.16, -1.1, 0.1], [0.24, -0.5, 0.08], [0.2, 0.0, 0.05], [0, 0.0]])), half(0, 0, -1, -0.4)), 0.05, { c: 0.03, mat: accent });
  b.armor("pelvis", f, { mat: second, h: 0.022, name: "gore" });
  const bow = curve([[-0.2, 0.02, 0], [-0.27, 0.2, 0], [-0.33, 0.42, 0], [-0.22, 0.66, 0], [0, 0.75, 0], [0.22, 0.66, 0], [0.33, 0.42, 0], [0.27, 0.2, 0], [0.2, 0.02, 0]], 5);
  b.frame("pelvis", move(add(
    paint(tube(bow, 0.075), steel), paint(sym(move(ball(0.12), 0.2, 0.0, 0)), steel), paint(cyl(0.07, -0.42, 0.4, "x", 0.015), steel),
    paint(add(move(cyl(0.14, -0.05, 0.05, "x", 0.02), 0.36, 0, 0), move(cyl(0.12, -0.05, 0.05, "x", 0.02), -0.4, 0, 0)), accent),
  ), 0, 0.12, 1.0), { h: 0.018, name: "shackle" });

  b.frame("waist", add(
    paint(turns(0.58, -0.15, 1.12, 0.105), rubber),
    whip(0.6, 0.3, 0.64),
    ...[-0.62, 0.62].map((x) => screw([x, -0.08, 0.3], [x * 1.1, 1.06, 0.38])),
    screw([0, -0.08, -0.62], [0, 1.06, -0.66]),
  ), { h: 0.022, name: "served core" });
}

function sheave(r: number, w: number): Solid {
  const e = w / 2;
  return add(
    paint(lathe(poly([[0, -e], [r * 0.8, -e], [r, -e + 0.02, 0.02], [r, -e + 0.07, 0.01], [r * 0.82, -e * 0.4], [r * 0.82, e * 0.4], [r, e - 0.07, 0.01], [r, e - 0.02, 0.02], [r * 0.8, e], [0, e]]), "x"), gun),
    paint(move(ring(r * 0.84, 0.075, "x"), 0, 0, 0), rope),
    paint(lathe(poly([[0, -e - 0.05], [r * 0.5, -e - 0.05, 0.02], [r * 0.56, -e], [r * 0.56, e], [r * 0.5, e + 0.05, 0.02], [0, e + 0.05]]), "x"), steel),
    paint(lathe(poly([[0, -e - 0.1], [r * 0.22, -e - 0.1, 0.02], [r * 0.24, -e], [r * 0.24, e], [r * 0.22, e + 0.1, 0.02], [0, e + 0.1]]), "x"), accent),
  );
}

function screw(a: V3, c: V3): Solid {
  const d = sub(c, a), l = Math.hypot(...d);
  return aim(add(
    paint(lathe(poly([[0, l * 0.24], [0.1, l * 0.24, 0.02], [0.1, l * 0.32, 0.02], [0.075, l * 0.35], [0.075, l * 0.65], [0.1, l * 0.68, 0.02], [0.1, l * 0.76, 0.02], [0, l * 0.76]]), "y"), steel),
    paint(cyl(0.045, 0, l, "y"), gun),
    paint(add(cyl(0.1, -0.06, 0.12, "x", 0.02), move(cyl(0.1, -0.06, 0.06, "x", 0.02), 0, l, 0)), steel),
  ), d, a);
}

const facet = (at: number, w: number, t: number, x = 0, z = 0, back = t): Slice => {
  const e = Math.min(0.028, t * 0.6), r = w - Math.min(0.012, w * 0.3);
  return { at, p: [[x, z + t, 1], [x + r, z + e, 1], [x + r, z - e, 1], [x, z - back, 1], [x - r, z - e, 1], [x - r, z + e, 1]] };
};

function skirts(b: Blueprint): void {
  let f: Solid = loft("y", [facet(-2.5, 0.03, 0.03, 0.16, 0.34), facet(-1.7, 0.3, 0.12, 0.12, 0.34), facet(-0.75, 0.46, 0.17, 0.06, 0.26), facet(-0.1, 0.4, 0.15, 0, 0.14), facet(0.16, 0.3, 0.1, 0, 0.06)], { c: 0.03 });
  f = groove(f, only(half(0.25, 1, 0, -0.42), half(0, 0, -1, 0)), { w: 0.05, deep: 0.035 });
  f = tint(f, below(-1.86), accent);
  b.armor("skirtF", f, { mat: main, h: 0.022, name: "leaf" });
  b.frame("skirtF", paint(move(cyl(0.09, -0.3, 0.3, "x", 0.02), 0, 0.1, 0), frame), { h: 0.022, name: "hinge" });

  const dir = unit([0.09, -0.95, -0.31]);
  const o: V3 = [0.56, 0.35, 0.2];
  const cone = add(
    paint(lathe(poly([[0, 0.72], [0.14, 0.71, 0.03], [0.25, 0.62, 0, 0.02], [0.31, 0.47, 0, 0.02], [0.27, 0.32], [0.21, 0.26], [0.21, 0.2], [0.33, 0.14, 0, 0.015], [0.4, 0], ...spike(0.42, 4.6, 0.72).slice(1, -2), [0.1, -3.9], [0, -3.9]]), "y"), wood),
    paint(add(lathe(poly([[0, 0.26], [0.235, 0.26, 0.02], [0.235, 0.2, 0.02], [0, 0.2]]), "y"), lathe(poly([[0.2, 0.06], [0.39, 0.05], [0.44, 0, 0.02], [0.43, -0.12, 0.02], [0.2, -0.12]]), "y")), trim),
    paint(lathe(poly([[0, -3.4], [0.2, -3.4], [0.21, -3.46, 0.02], ...spike(0.42, 4.6, 0.72, 13).slice(10).map(([q, y]): V2 => [q + 0.016, y]), [0, -4.56]]), "y"), steel),
  );
  b.armor("skirtS", aim(cone, [-dir[0], -dir[1], -dir[2]], o), { mat: wood, h: 0.022, name: "wooden fid" });
  const frog = (y: number, r: number): Solid => aim(add(
    paint(lathe(poly([[r - 0.02, y - 0.17], [r + 0.045, y - 0.17, 0.02], [r + 0.06, y, 0, 0], [r + 0.05, y + 0.17, 0.02], [r - 0.02, y + 0.17]]), "y"), hide),
    paint(add(...[-0.12, 0.12].map((q) => around(move(box(0.04, 0.012, 0.014), 0, y + q, r + 0.052), "y", 16))), thread),
  ), [-dir[0], -dir[1], -dir[2]], o);
  b.frame("skirtS", add(frog(-0.55, 0.375), frog(-1.35, 0.325)), { h: 0.018, name: "frog" });
  let s: Solid = views({
    side: poly([[-0.62, 0.3, 0.1], [0.66, 0.3, 0.1], [0.58, -0.5, 0.2], [0.1, -2.0, 0.2], [-0.32, -2.5, 0.12], [-0.62, -2.1, 0.12], [-0.6, -0.6, 0.3]]),
    front: poly([[-0.02, 0.34], [0.16, 0.34, 0.03], [0.24, -0.4, 0.2], [0.3, -2.6], [0.14, -2.6], [0.06, -0.4, 0.2]]),
  }, 0.03);
  s = tint(s, half(0, 1, 0.1, -1.6), second);
  b.armor("skirtS", s, { mat: hide, h: 0.022, name: "hip leather" });
  b.frame("skirtS", paint(add(cyl(0.08, -0.36, 0.36, "z", 0.02), ...[-0.4, 0.4].map((z) => move(cyl(0.07, 0.1, 0.24, "x", 0.02), 0, 0.12, z))), steel), { h: 0.02, name: "hinge" });

  const roll = (r: number): Solid => lathe(poly([[0, -1.18], [r - 0.06, -1.18, 0.02], [r, -1.1, 0.03], [r + 0.03, 0, 0, 0.02], [r, 1.1, 0.03], [r - 0.06, 1.18, 0.02], [0, 1.18]]), "x");
  const at = (s2: Solid): Solid => move(s2, 0, -0.22, -0.66);
  b.armor("skirtB", at(roll(0.42)), { mat: hide, h: 0.022, name: "tool roll", marks: [{ key: "text/k/FID", at: [0, -0.12, -1.1], n: [0, 0.2, -1], w: 0.62 }] });
  const tools: readonly [number, number, number, number][] = [[0.0, 0.0, 0.1, 0.95], [0.2, 0.08, 0.075, 0.7], [-0.12, 0.2, 0.07, 0.55], [-0.2, -0.1, 0.085, 0.8], [0.1, -0.2, 0.065, 0.6]];
  b.frame("skirtB", at(add(
    ...tools.map(([y, z, r, l]) => aim(paint(lathe(poly([[0, 0.3], [r, 0.3], ...spike(r, l, 0.75, 6), [0, -l]]), "y"), steel), [1, 0, 0], [-1.18, y, z])),
    ...tools.map(([y, z, r, l]) => aim(add(paint(lathe(poly([[0, -0.1], [r * 1.5, -0.1], [r * 1.7, l * 0.2, 0, 0.01], [r * 1.35, l * 0.42], [r * 1.7, l * 0.6, 0, 0.02], [r * 0.9, l * 0.74, 0.02], [0, l * 0.76]]), "y"), wood), paint(cyl(r * 1.6, 0.02, 0.1, "y", 0.015), trim)), [1, 0, 0], [1.18, y, z])),
    ...[-0.62, 0.62].map((x) => paint(lathe(poly([[0.4, x - 0.1], [0.47, x - 0.1, 0.02], [0.48, x, 0, 0], [0.47, x + 0.1, 0.02], [0.4, x + 0.1]]), "x"), accent)),
    paint(add(...[-0.62, 0.62].map((x) => move(add(box(0.15, 0.13, 0.03, 0.015)), x, 0.06, -0.47))), steel),
    paint(add(...Array.from({ length: 15 }, (_, i) => move(box(0.045, 0.012, 0.012), -1.0 + i * 0.1428, -0.2, -0.39))), thread),
  )), { h: 0.018, name: "tools" });
  const tail = (x: number, l: number, w: number, z: number, mat: number): Solid => paint(loft("y", [facet(-l, 0.02, 0.02, x * 1.5, z - 0.42), facet(-l * 0.62, w * 0.86, 0.09, x * 1.2, z - 0.34), facet(-0.7, w, 0.11, x, z - 0.14), facet(-0.2, w * 0.8, 0.08, x, z)], { c: 0.025 }), mat);
  b.armor("skirtB", add(sym(tail(0.5, 2.5, 0.36, -0.2, main)), tail(0, 3.1, 0.3, -0.12, second)), { mat: main, h: 0.022, name: "tails" });
}

const torso = (at: number, f: number, a: number, w: number, s: number, t: number, c: number, k: number): Slice => ({ at, p: [[0, f, 1], [a, f - 0.06, 1], [w, s, 1], [w, -t, 1], [c, -k, 1], [0, -k, 1]] });

function chest(b: Blueprint): void {
  let c: Solid = loft("y", [
    torso(-0.34, 0.7, 0.26, 0.6, 0.24, 0.3, 0.34, 0.58),
    torso(0.25, 0.9, 0.34, 0.74, 0.28, 0.36, 0.42, 0.68),
    torso(0.95, 1.26, 0.5, 1.06, 0.38, 0.48, 0.56, 0.84),
    torso(1.6, 1.34, 0.58, 1.32, 0.44, 0.58, 0.66, 0.94),
    torso(2.05, 1.1, 0.56, 1.34, 0.4, 0.56, 0.66, 0.94),
    torso(2.42, 0.72, 0.44, 0.92, 0.3, 0.44, 0.54, 0.84),
  ], { mirror: "u", c: 0.06 });
  const front = half(0, 0, -1, -0.2), back = half(0, 0, 1, -0.3);
  const breast = poly([[0.36, 0.5, 0.05], [0.44, 1.02, 0.1], [0.72, 1.62, 0.1], [1.14, 2.24, 0.05], [1.2, 2.8], [2.6, 2.8], [2.6, 0.94], [1.1, 0.66, 0.1], [0.74, 0.12, 0.2], [0.56, -0.26, 0.03], [0.4, 0.06, 0.2]]);
  const quilt = [-0.3, 0, 0.3].map((x) => only(half(1, 0, 0, x), front));
  c = groove(c, quilt, { w: 0.04, deep: 0.03 });
  c = lined(c, only(sym(fromFront(breast)), front), 0.12);
  const wing = poly([[0.62, 1.04, 0.06], [0.86, 1.5, 0.1], [1.2, 1.96, 0.05], [2.6, 1.96], [2.6, 1.2], [1.1, 0.98, 0.1]]);
  c = lined(c, only(sym(fromFront(wing)), front), 0.055, { c: 0.03, w: 0.055 });
  const dorsal = poly([[0.3, -0.24, 0.05], [0.3, 1.94, 0.06], [0.52, 2.8], [2.6, 2.8], [2.6, 0.94], [1.02, 0.6, 0.1], [0.72, 0.1, 0.1], [0.62, -0.24, 0.05]]);
  c = lined(c, only(sym(fromFront(dorsal)), back), 0.12);
  c = louver(c, only(fromSide([[-0.3, 0.42, 0.05], [0.24, 0.3, 0.05], [0.34, 1.0, 0.05], [-0.42, 1.08, 0.05]]), sym(half(-1, 0, 0, -0.55))), sym(move(blades([0, 0, 0], [0.6, 0.014, 0.7], 0.17, 4, 12), 1.0, 0.7, 0)), { deep: 0.18, inset: 0.03, slat: gun });
  c = cut(c, sym(move(cyl(0.66, 1.16, 5, "x"), 0, 1.65, -0.05)), { c: 0.05, mat: dark, hollow: true });
  c = cut(c, squash(cyl(0.7, -1, -0.04, "y"), 0.86), { c: 0.04, mat: dark });
  b.armor("chest", c, { mat: second, name: "corselet" });
  b.frame("chest", sym(aim(add(
    paint(turns(0.42, 1.0, 1.74, 0.11), rubber), paint(cyl(0.54, 1.2, 1.36, "y", 0.03), trim), paint(cyl(0.3, 1.0, 2.1, "y", 0.02), steel),
  ), [1, 0, 0], [0, 1.65, -0.05])), { h: 0.022, name: "shoulder shafts" });

  const { dist } = probe(c);
  const on = (x: number, y: number): [V3, V3] => land(dist, [x, y, -3], [0, 0, 1]);
  const rows = [-0.06, 0.3, 0.66, 1.02, 1.38, 1.74];
  const eyelet = add(paint(lathe(poly([[0.045, -0.03], [0.105, -0.03], [0.105, 0.015, 0.012], [0.08, 0.035, 0.012], [0.045, 0.02]]), "y"), trim), paint(cyl(0.05, -0.02, 0.006, "y"), dark));
  b.frame("chest", add(
    ...rows.flatMap((y) => [0.43, -0.43].map((x) => {
      const [p, n] = on(x, y);
      return aim(eyelet, n, p);
    })),
    paint(add(...rows.slice(1).flatMap((y, i) => [1, -1].map((s) => {
      const [p] = on(s * 0.43, rows[i]!), [q] = on(-s * 0.43, y);
      const m: V3 = [0, (p[1] + q[1]) / 2, Math.min(p[2], q[2]) - (s > 0 ? 0.07 : 0.0)];
      return tube(curve([[p[0], p[1], p[2] + 0.03], [p[0] * 0.7, p[1] * 0.85 + q[1] * 0.15, p[2] - 0.05], m, [q[0] * 0.7, q[1] * 0.85 + p[1] * 0.15, q[2] - 0.05], [q[0], q[1], q[2] + 0.03]], 4), 0.042);
    }))), accent),
  ), { h: 0.018, name: "lacing" });
}

function splice(b: Blueprint): void {
  const leg: V3[] = [[0.11, 0.72, 1.42], [0.2, 1.0, 1.5], [0.42, 1.44, 1.42], [0.72, 1.92, 1.06], [0.94, 2.3, 0.52], [0.94, 2.54, -0.12], [0.6, 2.62, -0.66], [0, 2.64, -0.86]];
  const loop: V3[] = [...leg, ...leg.slice(0, -1).reverse().map(([x, y, z]): V3 => [-x, y, z])];
  const inside = (k: number, up: number): V3[] => loop.map(([x, y, z]): V3 => [x * k, y + up, z * k + (1 - k) * 0.1]);
  b.frame("chest", add(
    cord(loop, 0.165, { pitch: 0.92 }),
    paint(tube(curve(inside(0.84, 0.05).slice(1, -1), 5), 0.1), steel),
    paint(tube(curve(inside(0.9, 0.17).slice(1, -1), 5), 0.045), trim),
  ), { h: 0.022, name: "eye splice" });
  const top: V3 = [0, 0.86, 1.46], low: V3 = [0, -0.3, 0.84];
  b.frame("chest", add(
    cord([[0, 0.9, 1.43], [0, 0.46, 1.24], [0, 0.08, 1.04], low], 0.235, { end: 0.13, pitch: 0.9 }),
    aim(whip(0.27, -0.2, 0.2), unit(sub(top, [0, 0.4, 1.24])), [0, 0.74, 1.4]),
    aim(whip(0.17, 0, 0.26), unit([0, 0.38, 0.2]), [0, -0.28, 0.85]),
  ), { h: 0.02, name: "tucks" });
  b.frame("neck", add(
    paint(turns(0.4, -0.4, 0.5, 0.1), rubber),
    paint(lathe(poly([[0, 0.06], [0.5, 0.06, 0.02], [0.5, 0.18, 0.02], [0, 0.18]]), "y"), trim),
  ), { h: 0.02, name: "served neck" });
}

function engine(b: Blueprint): void {
  const out = unit([0.12, -0.7, -0.7]), up: V3 = [-out[0], -out[1], -out[2]];
  const at: V3 = [0.82, 1.18, -1.32];
  const pod = add(
    paint(lathe(poly([[0, 1.02], [0.2, 0.99, 0, 0.01], [0.38, 0.84, 0, 0.02], [0.48, 0.58, 0, 0.02], [0.52, 0.2, 0, 0.01], [0.5, -0.2], [0.42, -0.5, 0.03], [0, -0.5]]), "y"), main),
    paint(lathe(poly([[0.3, -0.46], [0.46, -0.46], [0.46, -0.56, 0.02], [0.4, -0.62, 0.02], [0.3, -0.62]]), "y"), trim),
    whip(0.515, -0.1, 0.16),
  );
  b.armor("chest", sym(aim(pod, up, at)), { mat: main, h: 0.022, name: "pods" });
  b.frame("chest", sym(aim(jet(0.42, 0.78), up, step(at, out, 0.6))), { h: 0.02, name: "jets" });
  const nose = step(at, out, 1.34);
  b.nozzle("chest", nose, out, 0.36, "back");
  b.nozzle("chest", [-nose[0], nose[1], nose[2]], [-out[0], out[1], out[2]], 0.36, "back");

  const d = unit([0.44, -0.78, -0.44]);
  const n = unit([0.5, 0.05, -0.86]);
  const root: V3 = [1.04, 1.96, -1.32];
  let w: Solid = loft("y", [facet(-6.1, 0.02, 0.015, 0.1), facet(-5.3, 0.24, 0.08, 0.06), facet(-4.0, 0.5, 0.14, 0.02), facet(-2.7, 0.56, 0.16), facet(-1.3, 0.44, 0.14), facet(-0.3, 0.4, 0.13), facet(0.2, 0.2, 0.1)], { c: 0.03 });
  const slot = poly([[-0.14, -1.78, 0.13], [0.14, -1.78, 0.13], [0.17, -0.8, 0.1], [0.14, -0.26, 0.13], [-0.14, -0.26, 0.13], [-0.17, -0.8, 0.1]]);
  w = cut(w, prism(slot, "z"), { c: 0.045, mat: trim });
  w = tint(w, only(none(rim(prism(poly([[0.1, -6.1], [0.3, -5.3], [0.52, -4.0], [0.56, -2.7], [0.44, -1.3], [0.4, -0.3], [0.2, 0.2], [-0.2, 0.2], [-0.4, -0.3], [-0.44, -1.3], [-0.56, -2.7], [-0.48, -4.0], [-0.18, -5.3]]), "z"), -0.06))), trim);
  w = tint(w, between(-4.7, -4.34), accent);
  w = groove(w, [half(0, 1, 0, -4.7), half(0, 1, 0, -4.34)], { w: 0.04, deep: 0.03 });
  const put = (s: Solid): Solid => sym(aim(s, [-d[0], -d[1], -d[2]], root, [-n[0], -n[1], -n[2]]));
  const wide = unit(cross([-d[0], -d[1], -d[2]], [-n[0], -n[1], -n[2]])), out2: V3 = wide[0] > 0 ? wide : [-wide[0], -wide[1], -wide[2]];
  const spot = step(step(step(root, d, 3.3), out2, 0.25), n, 0.14);
  b.armor("chest", put(w), { mat: main, h: 0.022, name: "bodkins", marks: [1, -1].map((k) => ({ key: "num/k/06", at: [spot[0] * k, spot[1], spot[2]] as V3, n: [n[0] * k, n[1], n[2]] as V3, up: [out2[0] * k, out2[1], out2[2]] as V3, w: 0.52 })) });
  b.frame("chest", put(add(
    cord([[0, -1.62, -0.16], [0.02, -1.76, -0.08], [0.04, -1.8, 0.1], [0.08, -1.98, 0.24], [0.12, -2.4, 0.26], [0.1, -2.95, 0.25], [0.14, -3.5, 0.22]], 0.08, { mat: accent, pitch: 0.44 }),
    cord([[0, -1.62, -0.16], [-0.02, -1.74, -0.06], [-0.05, -1.8, 0.1], [-0.1, -1.96, 0.24], [-0.1, -2.3, 0.26], [-0.13, -2.7, 0.25], [-0.1, -3.05, 0.24]], 0.08, { mat: accent, pitch: 0.44 }),
    paint(add(move(turns(0.105, -0.1, 0.1, 0.06), 0.14, -3.5, 0.22), move(turns(0.105, -0.1, 0.1, 0.06), -0.1, -3.05, 0.24)), thread),
  )), { h: 0.018, name: "ribbons" });
  b.frame("chest", sym(add(
    paint(aim(cyl(0.2, -0.3, 0.36, "y", 0.03), n, step(root, d, 0.02)), gun),
    paint(aim(cyl(0.12, 0.3, 0.42, "y", 0.02), n, step(root, d, 0.02)), accent),
  )), { h: 0.02, name: "wing pivots" });
}

function head(b: Blueprint): void {
  const mask = (at: number, f: number, a: number, w: number, s: number, t: number, c: number, k: number): Slice => ({ at, p: [[0, f, 1], [a, f - 0.02, 1], [w, s, 1], [w * 0.97, -t], [c, -k], [0, -k]] });
  let h: Solid = loft("y", [
    mask(-0.44, 0.7, 0.1, 0.24, 0.34, 0.16, 0.16, 0.34),
    mask(-0.12, 1.1, 0.12, 0.44, 0.44, 0.28, 0.3, 0.52),
    mask(0.42, 1.34, 0.15, 0.61, 0.46, 0.4, 0.42, 0.72),
    mask(0.92, 1.33, 0.16, 0.66, 0.42, 0.5, 0.46, 0.92),
    mask(1.38, 1.04, 0.16, 0.6, 0.24, 0.6, 0.45, 1.1),
    mask(1.78, 0.48, 0.14, 0.45, -0.04, 0.7, 0.36, 1.2),
    mask(2.12, -0.34, 0.08, 0.24, -0.5, 0.86, 0.2, 1.16),
  ], { mirror: "u", c: 0.05 });
  const brow = half(0, -0.944, -0.33, -0.46);
  h = lined(h, brow, 0.075);
  h = plate(h, only(fromFront(mirrored([[0, 0.1], [0.15, 0.1, 0.05], [0.19, 0.7], [0.15, 1.36, 0.05], [0, 1.36]])), half(0, 0, -1, -0.3)), 0.05, { c: 0.03, mat: trim });
  h = sink(h, only(fromFront(mirrored([[0, 0.26], [0.03, 0.27, 0.02], [0.085, 0.45, 0.06], [0.095, 0.8, 0.1], [0.07, 1.1, 0.06], [0.02, 1.2, 0.02], [0, 1.2]])), half(0, 0, -1, -0.3)), 0.12, { c: 0.012, mat: eye });
  const gills = add(...[0, 1, 2].map((i) => fromSide([[0.36 + i * 0.17, -0.12 + i * 0.05, 0.02], [0.42 + i * 0.17, -0.12 + i * 0.05, 0.02], [0.36 + i * 0.17, 0.2 + i * 0.05, 0.02], [0.3 + i * 0.17, 0.2 + i * 0.05, 0.02]])));
  h = sink(h, only(gills, sym(half(-1, 0, 0, -0.1))), 0.07, { c: 0.01, mat: dark });
  h = cut(h, move(ball(0.66), 0, 1.55, -0.95), { c: 0.04, mat: dark });
  h = cut(h, cyl(0.44, -1, -0.16, "y"), { mat: dark, c: 0.03 });
  b.armor("head", h, { mat: second, h: 0.02, name: "mask" });
  const { dist } = probe(h);
  b.frame("head", paint(add(...[0, 1].flatMap((c2) => [0, 1, 2, 3, 4].flatMap((i) => [1, -1].map((k) => {
    const [at, n] = land(dist, [k * (0.3 + c2 * 0.13 - i * 0.006), 0.32 + i * 0.15 + c2 * 0.075, 3], [0, 0, -1]);
    return aim(cyl(0.036 - c2 * 0.006, -0.02, 0.006, "y"), n, at);
  })))), dark), { h: 0.018, name: "breath holes" });
  b.frame("head", add(
    sym(move(add(
      paint(lathe(poly([[0, -0.1], [0.3, -0.1], [0.32, 0.02, 0.02], [0.27, 0.07, 0.02], [0.22, 0.03], [0, 0.03]]), "x"), trim),
      paint(lathe(poly([[0, 0], [0.2, 0], [0.17, 0.06, 0, 0.01], [0, 0.1]]), "x"), accent),
    ), 0.64, 0.56, -0.06)),
    paint(aim(lathe(poly([[0.6, -0.1], [0.72, -0.08, 0.03], [0.74, 0.04, 0.03], [0.64, 0.1, 0.02], [0.58, 0.04]]), "y"), unit([0, 0.24, -0.97]), [0, 1.53, -0.98]), steel),
    paint(tube(curve([[0, 1.2, 1.36], [0, 1.5, 1.06], [0, 1.82, 0.62], [0, 2.08, 0.06], [0, 2.24, -0.4], [0, 2.26, -0.78]], 5), 0.055), accent),
  ), { h: 0.018, name: "eye and thread" });
}

function fist(big: number, r: number): Solid {
  const n = 26, gap = r * 1.96;
  const strand = (k: number, plane: number): Solid => {
    const q = Math.sqrt(big * big - (k * gap) ** 2);
    return cord(Array.from({ length: n + 1 }, (_, i): V3 => {
      const a = Math.PI / 2 + (i / n) * TAU, p = q + r * 0.9 * Math.cos(2 * a);
      const u = Math.cos(a) * p, v = Math.sin(a) * p, w = k * gap;
      return plane === 0 ? [u, v, w] : plane === 1 ? [w, u, v] : [v, w, u];
    }), r, { pitch: r * 5.4, plain: 1 });
  };
  const all = add(...[0, 1, 2].flatMap((p) => [-1, 0, 1].map((k) => strand(k, p))), paint(ball(big), rope));
  return apart(all, all, paint(ball(big + r * 1.5), rope));
}

function plait(a: V3, c: V3, o: { w: number; d: number; r: number; n: number; end?: number }): Solid {
  const axis = unit(sub(c, a)), side: V3 = [1, 0, 0], up = cross(axis, side), l = Math.hypot(...sub(c, a)), many = Math.round(o.n * 12);
  return add(...[0, 1, 2].map((i) => cord(Array.from({ length: many + 1 }, (_, k): V3 => {
    const t = k / many, a2 = t * o.n * TAU + (i * TAU) / 3, s = 1 + ((o.end ?? 1) - 1) * t;
    return step(step(step(a, axis, l * t), side, Math.sin(a2) * o.w * s), up, Math.sin(a2 * 2) * o.d * s);
  }), o.r, { end: o.r * (o.end ?? 1), pitch: o.r * 5.6, plain: 1 })));
}

function braid(b: Blueprint): void {
  const p: V3 = [0, -0.6, -2.5], q: V3 = [0, -1.9, -1.5], r: V3 = [0, -2.1, -0.42];
  b.frame("tailA", fist(0.4, 0.148), { h: 0.02, name: "monkey's fist" });
  const pin = unit([0.965, 0.24, -0.1]);
  b.frame("tailA", aim(add(
    paint(lathe(poly([[0, 1.46], ...spike(0.13, 3.3, 0.75).map(([x, y]): V2 => [x, y + 1.3]), [0, -2.0]].reverse() as V2[]), "y"), steel),
    paint(lathe(poly([[0, 1.24], [0.15, 1.24, 0.02], [0.17, 1.34, 0.02], [0.13, 1.42], [0.2, 1.58, 0, 0.02], [0.2, 1.78, 0, 0.02], [0.1, 1.92, 0.03], [0, 1.94]]), "y"), wood),
  ), pin, [0, 0.06, -0.24]), { h: 0.02, name: "hairpin" });
  b.armor("tailA", add(paint(egg(0.5, 0.5, 0.5), rope), tube([[0, 0, 0], p], 0.16)), { mat: rope, h: 0.03, name: "core" });
  b.frame("tailA", add(plait(step([0, 0, 0], unit(p), 0.42), p, { w: 0.25, d: 0.17, r: 0.175, n: 1.42 }), aim(whip(0.34, 0.5, 0.86), unit(p), [0, 0, 0])), { h: 0.022, name: "plait" });
  b.armor("tailB", tube([[0, 0, 0], q], 0.14), { mat: rope, h: 0.03, name: "core" });
  b.frame("tailB", add(plait([0, 0, 0], q, { w: 0.23, d: 0.155, r: 0.16, n: 1.5 }), aim(whip(0.4, -0.16, 0.16), unit(q), [0, 0, 0])), { h: 0.022, name: "plait" });
  const end = step([0, 0, 0], unit(r), 1.6);
  b.armor("tailC", tube([[0, 0, 0], end], 0.12), { mat: rope, h: 0.03, name: "core" });
  b.frame("tailC", add(
    plait([0, 0, 0], end, { w: 0.2, d: 0.135, r: 0.14, n: 1.1, end: 0.86 }), aim(whip(0.36, -0.15, 0.15), unit(r), [0, 0, 0]),
    aim(add(whip(0.27, -0.12, 0.3), paint(lathe(poly([[0, 0.26], [0.27, 0.26], [0.31, 0.34, 0.02], [0.31, 0.46, 0.02], [0.24, 0.52], ...spike(0.24, 1.9, 0.85).map(([x, y]): V2 => [x, 0.52 - y]).slice(1), [0, 2.42]]), "y"), steel)), unit(r), end),
  ), { h: 0.02, name: "plait" });
}

const TIP = 2.42;
const tear = (r: number, tip: number, sag = 0, round = 0.05): Dot[] => {
  const a = Math.acos(r / tip), n = 5, d = (TAU - a * 2) / n, bow = r * (1 - Math.cos(d / 2));
  return [[tip, 0, round, -sag], ...Array.from({ length: n + 1 }, (_, i): Dot => [Math.cos(a + d * i) * r, Math.sin(a + d * i) * r, 0, i < n ? bow : -sag])];
};
const tearLine = (r: number, tip: number, n = 22): V2[] => {
  const a = Math.acos(r / tip), sag = 0.09, flank = (s: number): V2[] => [0.25, 0.5, 0.75].map((t): V2 => {
    const x = tip + (Math.cos(a) * r - tip) * t, y = Math.sin(a) * r * t, k = 4 * t * (1 - t) * sag;
    return [x - Math.cos(a) * k, s * (y - Math.sin(a) * k)];
  });
  const arc = Array.from({ length: n + 1 }, (_, i): V2 => {
    const t = a + ((TAU - a * 2) * i) / n;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
  return [[tip, 0], ...flank(1), ...arc, ...flank(-1).reverse(), [tip, 0]];
};

function shoulders(b: Blueprint): void {
  const n = unit([0.84, 0.53, 0.06]);
  const p = unit([-0.06, 0.32, -0.95]);
  const c: V3 = [1.3, 0.16, 0.04];
  const right = unit(sub(p, step([0, 0, 0], n, p[0] * n[0] + p[1] * n[1] + p[2] * n[2])));
  const put = (s: Solid): Solid => aim(s, n, c, cross(n, right));
  const outline = (k: number): Dot[] => tear(k, k * TIP, 0.09);
  const layer = (k: number, y0: number, y1: number, c2 = 0.02): Solid => extrude(poly(outline(k)), "y", y0, y1, c2);
  const line = tearLine(1.0, TIP);
  const dome = (at: number, k: number): Slice => ({ at, p: tearLine(k, k * TIP, 14).slice(0, -1).map(([u, v], i) => [u, v, i === 0 ? 1 : 0] as const) });
  b.armor("pauldron", put(add(
    paint(layer(1.12, 0.09, 0.18), trim), paint(layer(1.12, -0.18, -0.09), trim), paint(layer(0.94, -0.1, 0.12, 0), second),
  )), { mat: trim, h: 0.022, name: "thimble" });
  b.armor("pauldron", put(loft("y", [dome(-0.5, 0.3), dome(-0.42, 0.62), dome(-0.28, 0.86), dome(-0.12, 0.94)], { c: 0.03 })), { mat: second, h: 0.025, name: "underside" });
  let d: Solid = loft("y", [dome(0.1, 0.94), dome(0.24, 0.92), dome(0.4, 0.78), dome(0.52, 0.5), dome(0.57, 0.16)], { c: 0.02 });
  d = groove(d, cyl(0.5, -9, 9, "y"), { w: 0.045, deep: 0.035 });
  b.armor("pauldron", put(d), { mat: main, h: 0.022, name: "dish" });
  b.frame("pauldron", put(add(
    cord(line.map(([u, v]): V3 => [u, 0, -v]), 0.125, { pitch: 0.62 }),
    paint(lathe(poly([[0, 0.5], [0.26, 0.5], [0.28, 0.6, 0.02], [0.2, 0.66, 0.02], [0, 0.66]]), "y"), trim),
    paint(lathe(poly([[0, 0.62], [0.13, 0.62], [0.13, 0.72, 0.02], [0, 0.74]]), "y"), accent),
  )), { h: 0.02, name: "seated rope" });
  b.frame("pauldron", paint(add(tube([[0, 0, 0], [0.5, 0.1, 0.02], step(c, n, -0.24)], 0.24), aim(cyl(0.42, -0.42, -0.2, "y", 0.03), n, c)), frame), { name: "arm" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(lathe(poly([[0, -0.46], [0.28, -0.46, 0.05], [0.46, -0.22, 0.14], [0.48, 0.06, 0.14], [0.38, 0.34, 0.08], [0, 0.4]]), "x"), frame),
    paint(limb([{ y: -2.62, w: 0.2, f: 0.23, b: -0.23, c: 0.08, x: 0.11 }, { y: -1.4, w: 0.23, f: 0.26, b: -0.26, c: 0.08, x: 0.07 }, { y: -0.2, w: 0.28, f: 0.3, b: -0.3, c: 0.1 }]), frame),
    cord([[0.1, -0.4, -0.36], [0.12, -1.3, -0.42], [0.13, -2.62, -0.36]], 0.06, { pitch: 0.34 }),
  ), { name: "bone" });
  const sleeve = (at: number, r: number, x: number): Slice => ({ at, p: [[x, r * 1.1, 1], [x + r * 0.82, r * 0.5], [x + r, -0.04], [x + r * 0.72, -r * 0.74], [x, -r], [x - r * 0.68, -r * 0.7], [x - r * 0.92, -0.04], [x - r * 0.76, r * 0.5]] });
  let u: Solid = loft("y", [sleeve(-2.24, 0.37, 0.1), sleeve(-1.7, 0.45, 0.09), sleeve(-1.1, 0.5, 0.07), sleeve(-0.52, 0.42, 0.04)], { c: 0.04 });
  u = plate(u, only(fromSide([[-0.2, -0.4], [0.7, -0.4], [0.7, -1.5, 0.1], [0.3, -2.1, 0.05], [-0.1, -1.4, 0.1]]), half(-1, 0, 0, -0.02)), 0.05, { c: 0.03, mat: main });
  b.armor("shoulder", u, { mat: second, h: 0.022, name: "sleeve" });
  b.frame("shoulder", move(whip(0.4, -2.36, -2.1), 0.1, 0, 0), { h: 0.02, name: "whipping" });

  b.frame("elbow", add(
    sheave(0.42, 0.62),
    paint(limb([{ y: -2.86, w: 0.2, f: 0.23, b: -0.23, c: 0.08 }, { y: -0.4, w: 0.24, f: 0.28, b: -0.28, c: 0.1 }, { y: 0.1, w: 0.18, f: 0.22, b: -0.22, c: 0.08 }]), frame),
  ), { h: 0.022, name: "bone" });
  const bracer = (at: number, f: number, o: number, i: number, k: number, z = 0): Slice => ({ at, p: [[0.02, z + f, 1], [0.02 + o * 0.8, z + f * 0.5], [0.02 + o, z], [0.02 + o * 0.74, z - k * 0.7], [0.02, z - k, 1], [0.02 - i * 0.74, z - k * 0.7], [0.02 - i, z], [0.02 - i * 0.8, z + f * 0.5]] });
  let e: Solid = loft("y", [bracer(-2.82, 0.36, 0.34, 0.32, 0.36), bracer(-2.2, 0.43, 0.42, 0.38, 0.46), bracer(-1.3, 0.54, 0.52, 0.46, 0.66, -0.02), bracer(-0.6, 0.6, 0.55, 0.47, 0.82, -0.04), bracer(0.3, 0.5, 0.5, 0.42, 0.86, -0.1)], { c: 0.04 });
  e = meet(e, half(0, 0.88, 0.47, -0.3), 0.04);
  e = plate(e, half(0, 0.94, -0.35, -1.0), 0.055, { c: 0.035, mat: main });
  e = plate(e, below(-2.52), 0.06, { c: 0.03, mat: trim });
  e = plate(e, add(between(-1.16, -0.88), between(-1.86, -1.58)), 0.05, { c: 0.025, mat: hide });
  e = groove(e, [-1.1, -0.94, -1.8, -1.64].map((y) => half(0, 1, 0, y)), { w: 0.03, deep: 0.02, mat: thread });
  e = cut(e, loft("y", [bracer(-3, 0.27, 0.26, 0.26, 0.27), bracer(-1, 0.34, 0.34, 0.34, 0.4), bracer(0.4, 0.42, 0.42, 0.36, 0.7)]), { mat: dark });
  b.armor("elbow", e, { mat: main, h: 0.022, name: "bracer" });

  const quill = add(paint(lathe(poly([[0, 0.72], [0.045, 0.7, 0.02], [0.05, 0.5], [0.07, 0.3], ...spike(0.075, 1.5, 0.8, 6), [0, -1.5]]), "y"), steel), paint(cyl(0.075, 0.24, 0.34, "y", 0.015), accent));
  b.frame("elbowL", add(...[-2, -1, 0, 1, 2].map((i) => {
    const a = i * 0.33;
    return aim(quill, unit([Math.sin(a) * 0.07, 1, Math.cos(a) * 0.09]), [0.02 + Math.sin(a) * 0.62, -1.2, Math.cos(a) * 0.68]);
  })), { h: 0.018, name: "quills" });
  hand(b, { k: 0.92, back: hide, knuckle: trim });
  b.frame("wrist", add(
    paint(cut(extrude(poly([[-0.3, -0.46, 0.12], [0.36, -0.46, 0.12], [0.36, 0.46, 0.12], [-0.3, 0.46, 0.12]]), "y", -0.62, -0.3, 0.02), extrude(poly([[-0.24, -0.4], [0.3, -0.4], [0.3, 0.4], [-0.24, 0.4]]), "y", -1, 1)), hide),
  ), { h: 0.02, name: "palm strap" });
}

function shuttle(b: Blueprint): void {
  const x = 0.76;
  const body = poly([[0, -2.95, 0.03], [0.17, -2.5, 0.2], [0.33, -1.9, 0.2], [0.36, 0.7, 0.2], [0.36, 1.35, 0.06], [0.2, 1.35, 0.06], [0.13, 0.96, 0.12], [-0.13, 0.96, 0.12], [-0.2, 1.35, 0.06], [-0.36, 1.35, 0.06], [-0.36, 0.7, 0.2], [-0.33, -1.9, 0.2], [-0.17, -2.5, 0.2]]);
  let s: Solid = extrude(body, "x", x - 0.085, x + 0.085, 0.04);
  const hole = poly([[0, -2.36, 0.06], [0.17, -2.0, 0.1], [0.2, -0.72, 0.08], [0.09, -0.72, 0.03], [0.055, -1.72, 0.03], [0, -1.92, 0.01], [-0.055, -1.72, 0.03], [-0.09, -0.72, 0.03], [-0.2, -0.72, 0.08], [-0.17, -2.0, 0.1]]);
  s = cut(s, extrude(hole, "x", -3, 3), { c: 0.03, mat: trim });
  b.armor("elbow", s, { mat: main, h: 0.02, name: "net shuttle" });
  const lap = (z: number, q: number): Solid => {
    const lo = -1.42 + Math.abs(z) * 0.5, hi = 1.0 + (Math.abs(z) > 0.1 ? 0.04 : 0);
    return tube(curve([[x, lo - 0.02, z], [x + q * 0.8, lo + 0.1, z], [x + q, lo + 0.5, z], [x + q + 0.03, -0.2, z], [x + q, hi - 0.4, z], [x + q * 0.7, hi, z], [x, hi + 0.08, z], [x - q * 0.7, hi, z], [x - q, hi - 0.4, z], [x - q, lo + 0.5, z], [x - q * 0.8, lo + 0.1, z], [x, lo - 0.02, z]], 4), 0.056);
  };
  b.frame("elbow", paint(add(...[-0.1, 0, 0.1].map((z) => lap(z, 0.17)), ...[-0.055, 0.055].map((z) => lap(z, 0.235))), accent), { h: 0.02, name: "twine" });
  b.frame("elbow", paint(add(move(cyl(0.1, 0.36, 0.9, "x", 0.02), 0, -2.44, 0), move(cyl(0.12, 0.4, 0.7, "x", 0.02), 0, -0.4, 0)), gun), { h: 0.02, name: "stand-offs" });
}

const shank = (at: number, f: number, o: number, i: number, k: number, x: number, z: number): Slice => ({ at, p: [[x, z + f, 1], [x + o * 0.76, z + f * 0.54], [x + o, z - 0.05], [x + o * 0.74, z - k * 0.68], [x, z - k], [x - i * 0.74, z - k * 0.68], [x - i, z - 0.05], [x - i * 0.76, z + f * 0.54]] });

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    paint(lathe(poly([[0, -0.4], [0.32, -0.4, 0.05], [0.47, -0.16, 0.12], [0.48, 0.12, 0.12], [0.38, 0.36, 0.08], [0, 0.42]]), "x"), frame),
    paint(limb([{ y: -3.75, w: 0.28, f: 0.34, b: -0.32, c: 0.1, x: 0.04 }, { y: -2.2, w: 0.3, f: 0.34, b: -0.32, c: 0.12, x: 0.03 }, { y: -0.25, w: 0.32, f: 0.34, b: -0.34, c: 0.12 }]), frame),
    sym(cord([[0.2, -1.2, -0.3], [0.24, -2.6, -0.34], [0.26, -3.86, -0.3]], 0.07, { pitch: 0.4 })),
  ), { name: "bone" });
  let t: Solid = loft("y", [shank(-3.34, 0.5, 0.48, 0.42, 0.46, 0.05, 0.08), shank(-2.6, 0.64, 0.6, 0.47, 0.6, 0.05, 0.07), shank(-1.6, 0.82, 0.74, 0.54, 0.74, 0.06, 0.05), shank(-0.85, 0.8, 0.72, 0.52, 0.7, 0.05, 0.03), shank(-0.3, 0.58, 0.54, 0.44, 0.54, 0.03, 0)], { c: 0.04 });
  t = meet(t, half(0, -0.94, -0.34, 2.86), 0.04);
  const shell = only(fromFront([[-0.18, 1], [2, 1], [2, -1.4], [0.76, -2.4, 0.2], [0.1, -3.7], [-0.7, -3.7], [-0.6, -2.4, 0.3], [-0.34, -1.2, 0.3]]), half(-0.72, 0, -0.69, 0.02));
  t = lined(t, shell, 0.085);
  t = lined(t, only(fromFront([[0.02, -0.2], [2, 0.1], [2, -1.2], [0.7, -1.9, 0.2], [0.24, -1.7, 0.2]]), half(0, 0, -1, 0.36)), 0.05, { c: 0.03, w: 0.055 });
  t = cut(t, move(cyl(0.58, -9, 9, "x"), 0, 0.02, 0), { c: 0.04, mat: dark });
  t = cut(t, loft("y", [shank(-4, 0.4, 0.38, 0.34, 0.38, 0.05, 0.06), shank(-2.2, 0.42, 0.4, 0.36, 0.4, 0.05, 0.05)]), { mat: dark });
  b.armor("hip", t, { mat: second, name: "cuisse", marks: [{ key: "text/k/SWL 6T", at: [0.7, -1.2, 0.5], n: [0.8, 0, 0.6], w: 0.7 }] });
}

function shin(b: Blueprint): void {
  b.frame("knee", add(
    sheave(0.46, 0.8),
    paint(limb([{ y: -4.5, w: 0.25, f: 0.24, b: -0.38, c: 0.09, x: 0.04 }, { y: -1.4, w: 0.3, f: 0.3, b: -0.38, c: 0.1 }, { y: 0.1, w: 0.22, f: 0.26, b: -0.26, c: 0.08 }]), frame),
  ), { h: 0.022, name: "bone" });
  let k: Solid = loft("y", [
    { at: -1.5, p: [[0, 0.8, 1], [0.05, 0.72, 1], [0, 0.6, 1]] },
    { at: -0.5, p: [[0, 1.02, 1], [0.34, 0.66, 1], [0, 0.42, 1]] },
    { at: 0.25, p: [[0, 1.16, 1], [0.44, 0.58, 1], [0, 0.42, 1]] },
    { at: 0.9, p: [[0, 1.1, 1], [0.3, 0.72, 1], [0, 0.56, 1]] },
    { at: 1.75, p: [[0, 0.96, 1], [0.03, 0.9, 1], [0, 0.84, 1]] },
  ], { mirror: "u", c: 0.02 });
  k = cut(k, prism(poly([[-0.05, -1.12, 0.05], [0.05, -1.12, 0.05], [0.09, -0.7, 0.06], [0.05, -0.36, 0.05], [-0.05, -0.36, 0.05], [-0.09, -0.7, 0.06]]), "z"), { c: 0.025, mat: trim });
  k = tint(k, half(0, -1, 0, -1.12), steel);
  k = groove(k, half(0, 1, 0, 1.12), { w: 0.04, deep: 0.03 });
  b.armor("knee", k, { mat: accent, h: 0.02, name: "needle point" });
  let s: Solid = loft("y", [shank(-4.3, 0.36, 0.34, 0.32, 0.42, 0.05, -0.12), shank(-3.0, 0.5, 0.46, 0.4, 0.66, 0.05, -0.12), shank(-1.9, 0.66, 0.62, 0.52, 0.98, 0.05, -0.1), shank(-1.1, 0.68, 0.63, 0.54, 0.98, 0.04, -0.07), shank(-0.36, 0.54, 0.5, 0.44, 0.7, 0.02, -0.04)], { c: 0.04 });
  s = meet(s, half(0, 0.94, -0.34, -0.3), 0.04);
  s = lined(s, only(fromSide([[2, 1], [-2, 1], [-2, -2.0], [-1.06, -2.5, 0.1], [-0.3, -2.9, 0.3], [0.1, -3.7, 0.2], [0.5, -4.1], [2, -4.1]])), 0.08);
  s = lined(s, only(fromSide([[2, 0.4], [-0.1, 0.4], [-0.34, -1.0, 0.2], [0.02, -1.9, 0.3], [0.6, -3.1], [2, -3.1]])), 0.05, { c: 0.03, w: 0.055 });
  s = plate(s, below(-4.02), 0.06, { c: 0.03, mat: trim });
  s = cut(s, loft("y", [shank(-5, 0.26, 0.26, 0.26, 0.38, 0.05, -0.12), shank(-2, 0.4, 0.4, 0.36, 0.5, 0.05, -0.1), shank(0.2, 0.42, 0.42, 0.36, 0.5, 0.02, -0.04)]), { mat: dark });
  const out = unit([0, -0.88, -0.48]);
  s = cut(s, aim(cyl(0.34, -0.4, 1.6, "y"), out, [0.05, -2.2, -0.98]), { mat: dark, c: 0.04 });
  b.armor("knee", s, { mat: second, name: "greave" });
  b.frame("knee", aim(jet(0.27, 0.56), [-out[0], -out[1], -out[2]], [0.05, -2.06, -0.92]), { h: 0.018, name: "jet" });
  b.nozzle("knee", step([0.05, -2.14, -0.98], out, 0.5), out, 0.25, "leg");
}

function foot(b: Blueprint): void {
  const line = spline([[0.16, -0.32], [-0.26, -0.36], [-0.62, -0.62], [-0.74, -0.98], [-0.52, -1.36], [-0.06, -1.53], [0.5, -1.53], [1.02, -1.46]], false, 5);
  const inner = spline([[0.1, -0.56], [-0.22, -0.58], [-0.46, -0.78], [-0.52, -1.0], [-0.36, -1.24], [0, -1.37], [0.42, -1.38], [0.74, -1.35]], false, 5);
  b.armor("ankle", add(
    paint(extrude(poly(strip(line, 0.105)), "x", -0.32, 0.32, 0.03), steel),
    paint(extrude(poly(strip(inner, 0.085)), "x", -0.25, 0.25, 0.025), gun),
  ), { mat: steel, h: 0.02, name: "leaf spring" });
  let h: Solid = views({
    side: poly([[-0.42, -0.5, 0.08], [-0.46, -0.1, 0.14], [-0.2, 0.12, 0.12], [0.26, 0.12, 0.12], [0.5, -0.12, 0.14], [0.52, -0.5, 0.1], [0.3, -0.66, 0.06], [-0.3, -0.66, 0.06]]),
    front: mirrored([[0, -0.68], [0.38, -0.68, 0.06], [0.42, -0.3, 0.1], [0.36, 0.14, 0.08], [0, 0.14]]),
  }, 0.045);
  h = lined(h, sym(half(-1, 0, 0, -0.3)), 0.03, { c: 0.02, w: 0.05 });
  h = cut(h, extrude(poly([[-0.34, -0.2], [0.34, -0.2], [0.34, 1], [-0.34, 1]]), "z", -2, 2), { c: 0.03, mat: dark });
  b.armor("ankle", h, { mat: main, h: 0.02, name: "clamp" });
  b.frame("ankle", add(
    paint(cyl(0.27, -0.33, 0.33, "x", 0.04), frame), paint(limb([{ y: -0.4, w: 0.24, f: 0.27, b: -0.27, c: 0.08 }, { y: 0.24, w: 0.2, f: 0.24, b: -0.24, c: 0.08 }]), frame),
    paint(sym(cyl(0.17, 0.38, 0.47, "x", 0.02)), trim), paint(sym(cyl(0.09, 0.44, 0.5, "x", 0.015)), accent),
    paint(add(...[0, 1, 2, 3].map((i) => extrude(rect(0.36, 0.175, 0.07, 0, -1.42), "z", 0.2 + i * 0.095, 0.2 + (i + 1) * 0.095, 0.035))), accent),
    ...[-0.2, 0.2].map((x) => screw([x, -0.42, 0.46], [x, -1.2, 0.98])),
  ), { h: 0.02, name: "bowstring" });

  const lie = (s: Solid): Solid => meet(move(turn(s, 0.135, 0, 0), 0, -0.2, 0), half(0, -1, 0, 0.55));
  b.armor("toe", lie(add(
    paint(lathe(poly([[0, -0.3], [0.24, -0.28, 0.04], [0.37, -0.12, 0.04], [0.39, 0.12, 0, 0.01], [0.37, 0.36, 0.02], [0, 0.38]]), "z"), main),
    paint(lathe(poly([[0, 0.34], [0.4, 0.34, 0.02], [0.4, 0.42, 0.02], [0, 0.42]]), "z"), trim),
    paint(lathe(poly([[0, 0.6], [0.31, 0.62], ...spike(0.335, 1.62, 0.78, 10).slice(1).map(([q, y]): V2 => [q, 0.62 - y]), [0, 2.24]]), "z"), steel),
  )), { mat: steel, h: 0.022, name: "fid toe" });
  b.frame("toe", lie(add(
    aim(whip(0.335, 0.41, 0.72, accent, 0.31), [0, 0, 1], [0, 0, 0]), paint(cyl(0.16, -0.48, 0.48, "x", 0.03), gun), paint(sym(cyl(0.11, 0.46, 0.53, "x", 0.02)), accent),
  )), { h: 0.02, name: "whipping" });
}

function needle(b: Blueprint): void {
  const tri = (at: number, r: number, k: number): Slice => ({ at, p: [0, 1, 2].flatMap((i): [number, number, number?][] => {
    const a = Math.PI / 2 + (i * TAU) / 3, m = a + TAU / 6;
    return [[Math.cos(a) * r, Math.sin(a) * r, 1], [Math.cos(m) * r * k, Math.sin(m) * r * k]];
  }) });
  let s: Solid = loft("z", [tri(1.28, 0.24, 0.84), tri(1.9, 0.38, 0.42), tri(5.5, 0.31, 0.42), tri(8.6, 0.21, 0.44), tri(11, 0.02, 0.5)], { c: 0.02 });
  s = add(s, paint(lathe(poly([[0, 1.7], [0.2, 1.7], [0.215, 2.0], [0.18, 5.5], [0.12, 8.4], [0, 9.9]]), "z"), gun));
  b.armor("blade", s, { mat: steel, h: 0.02, name: "needle" });
  const bow = curve([[0, 0, 1.2], [0, -0.28, 1.12], [0, -0.7, 0.86], [0, -0.94, 0.3], [0, -0.94, -0.36], [0, -0.7, -0.92], [0, -0.28, -1.22], [0, 0, -1.34]], 5);
  b.frame("blade", add(
    paint(tube(bow, 0.1), steel),
    paint(lathe(poly([[0, 1.08], [0.24, 1.08], [0.48, 0.96, 0, 0.03], [0.62, 0.82, 0.02], [0.66, 0.86, 0.02], [0.52, 1.06, 0, 0.04], [0.3, 1.24, 0, 0.02], [0.26, 1.44, 0.02], [0, 1.46]]), "z"), trim),
    whip2(0.27, 1.46, 1.78),
    aim(add(paint(turns(0.165, -1.05, 1.02, 0.09), rubber), whip(0.18, 0.78, 1.04), whip(0.18, -1.08, -0.82)), [0, 0, 1], [0, 0, 0]),
    paint(lathe(poly([[0, -1.62], [0.13, -1.6, 0.03], [0.21, -1.46, 0, 0.02], [0.21, -1.28, 0, 0.02], [0.14, -1.12], [0, -1.12]]), "z"), steel),
    cord([[0, -0.1, -1.36], [0.1, -0.5, -1.62], [0.06, -1.1, -1.8], [0.0, -1.8, -1.84]], 0.08, { mat: accent, pitch: 0.42 }),
    cord([[0, -0.1, -1.36], [-0.12, -0.44, -1.56], [-0.1, -0.9, -1.68], [-0.06, -1.4, -1.7]], 0.08, { mat: accent, pitch: 0.42 }),
  ), { h: 0.018, name: "hilt" });
  b.muzzles.blade = { bone: "blade", at: [0, 0, 10.8] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -1.5] };
}
const whip2 = (r: number, z0: number, z1: number): Solid => aim(whip(r, z0, z1), [0, 0, 1], [0, 0, 0]);

export function stitch(b: Blueprint): void {
  b.frame("needle", add(
    paint(lathe(poly([[0, -1.0], [0.13, -0.98, 0.03], [0.17, -0.7], [0.16, 0.1], ...spike(0.155, 2.5, 0.72, 8).slice(1).map(([q, z]): V2 => [q, 0.1 - z]), [0, 2.6]]), "z"), steel),
    paint(tube([[-0.05, 0, -0.96], [-0.17, 0, -1.26], [-0.17, 0, -1.7], [0, 0, -2.0], [0.17, 0, -1.7], [0.17, 0, -1.26], [0.05, 0, -0.96]], 0.085), steel),
    whip2(0.19, -0.92, -0.62),
    cord([[0, -0.14, -1.5], [0, 0.14, -1.72], [0.12, 0.22, -2.5], [-0.12, -0.06, -3.4], [0.08, 0.12, -4.6]], 0.085, { mat: accent, pitch: 0.7, steps: 5 }),
  ), { h: 0.03, name: "needle" });
}

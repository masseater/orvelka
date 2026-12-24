import { sub } from "../../src/mech/vec.ts";
import { M, aim } from "./kit.ts";
import { type Shape, type Slice, type Solid, type Stop, type V2, type V3, add, around, box, cyl, extrude, fine, half, lathe, meet, move, paint, poly, turn } from "./sdf.ts";

const { second, steel, trim, dark, rubber } = M;

export type Dot = [number, number, number?, number?];
export const TAU = Math.PI * 2;
export { sub };
export const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const step = (p: V3, d: V3, t: number): V3 => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
export const turned = (points: readonly (Dot | V2)[], mat: number): Solid => paint(lathe(poly(points), "y"), mat);
export const band = (r: number, y0: number, y1: number, high = 0.05, mat: number = trim): Solid => turned([[r - 0.06, y0], [r + high * 0.4, y0, 0.01], [r + high, y0 + high * 0.6, 0.015], [r + high, y1 - high * 0.6, 0.015], [r + high * 0.4, y1, 0.01], [r - 0.06, y1]], mat);
export const gaiter = (r: number, y0: number, y1: number, n: number, deep: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): Dot[] => {
  const h = (y1 - y0) / n, y = y0 + h * i;
  return [[r - deep, y], [r, y + h * 0.3, 0.05], [r, y + h * 0.7, 0.05], [r - deep, y + h]];
}).flat(), [0, y1]], rubber);
export const gear = (r: number, n: number, deep: number): Shape => poly(Array.from({ length: n * 2 }, (_, i): V2 => {
  const a = (i / n / 2) * TAU, q = i % 2 ? r - deep : r;
  return [Math.cos(a) * q, Math.sin(a) * q];
}));
export const knurl = (r: number, y0: number, y1: number, n: number, mat: number = trim): Solid => paint(add(
  fine(extrude(gear(r, n, Math.min(0.045, r * 0.1)), "y", y0, y1, 0.018), 0),
  cyl(r * 0.955, y0 + 0.01, y1 - 0.01, "y"),
), mat);
export const rays = (n: number, r0: number, r1: number, y: number, w: number, mat: number = dark, phase = 0): Solid => paint(around(move(box(w / 2, 0.012, (r1 - r0) / 2), 0, y, (r0 + r1) / 2), "y", n, phase), mat);
export const drum = (r: number, y0: number, y1: number, n: number, mat: number = second): Solid => add(
  turned([[0, y0], [r, y0, 0.015], [r, y1, 0.015], [0, y1]], mat),
  fine(paint(around(move(box(0.014, (y1 - y0) * 0.3, 0.012), 0, y0 + (y1 - y0) * 0.36, r), "y", n), dark), 1),
  fine(paint(around(move(box(0.018, (y1 - y0) * 0.43, 0.0125), 0, (y0 + y1) / 2, r), "y", Math.max(1, Math.round(n / 5))), dark), 1),
);
export const screw = (r: number): Solid => paint(add(lathe(poly([[0, -0.05], [r, -0.05], [r, r * 0.3, 0.012], [r * 0.8, r * 0.55, 0.02], [0, r * 0.6]]), "y")), steel);
export const oct = (at: number, o: number, i: number, f: number, k: number, c: number, x = 0, z = 0): Slice => ({
  at, p: [[x + o - c, z + f, 1], [x + o, z + f - c, 1], [x + o, z - k + c, 1], [x + o - c, z - k, 1], [x - i + c, z - k, 1], [x - i, z - k + c, 1], [x - i, z + f - c, 1], [x - i + c, z + f, 1]],
});
export const oval = (at: number, z: number, w: number, d: number): Slice => ({ at, p: Array.from({ length: 6 }, (_, i): [number, number, number] => {
  const a = (i / 5) * Math.PI;
  return [Math.sin(a) * w, z + Math.cos(a) * d, 0];
}) });
export const bowl = (r: number, t: number, y0: number): Solid => {
  const q = r - t, a = Math.asin(y0 / r), c = Math.asin(y0 / q);
  return lathe(poly([[Math.cos(a) * r, y0, 0, r * (1 - Math.cos((Math.PI / 2 - a) / 2))], [0, r], [0, q, 0, -q * (1 - Math.cos((Math.PI / 2 - c) / 2))], [Math.cos(c) * q, y0]]), "y");
};
export const strip = (line: readonly V2[], w: (t: number) => number): V2[] => {
  const n = line.length - 1;
  const side = line.map((_, i): V2 => {
    const a = line[Math.max(0, i - 1)]!, c = line[Math.min(n, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  });
  return [...line.map(([x, y], i): V2 => [x - side[i]![0] * w(i / n), y - side[i]![1] * w(i / n)]), ...line.map(([x, y], i): V2 => [x + side[i]![0] * w(i / n), y + side[i]![1] * w(i / n)]).reverse()];
};
export const onArc = (s: Solid, a: number): Solid => turn(s, 0, 0, -a);
export const sector = (r0: number, r1: number, a: number): Dot[] => {
  const s = Math.sin(a), c = Math.cos(a);
  return [[-s * r1, c * r1], [-s * r0, c * r0, 0, -r0 * (1 - c)], [s * r0, c * r0], [s * r1, c * r1, 0, r1 * (1 - c)]];
};

export const cylm = (r: number, a: number, c: number, mat: number): Solid => paint(cyl(r, a, c, "y", 0.02), mat);
export const screw2 = (r: number, y: number): Solid => move(add(screw(r), fine(paint(box(r * 0.7, r * 0.56, 0.02), dark), 0)), 0, y, 0);
export const turnX = (s: Solid): Solid => aim(s, [1, 0, 0], [0, 0, 0]);
export const turnZ = (s: Solid, at: V3 = [0, 0, 0]): Solid => aim(s, [0, 0, 1], at);

export const held = (s: Solid): Solid => turn(move(s, 0, 0.55, 0), Math.PI / 2, 0, 0);
export const alongZ = (points: readonly Dot[], mat: number): Solid => paint(lathe(poly(points), "z"), mat);

export const nut = (r: number): Solid => fine(screw(r), 0);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const run = (a: number, b: number, n: number, hard = 0): Stop[] => Array.from({ length: n + 1 }, (_, i): Stop => [a + ((b - a) * i) / n, i === 0 || i === n ? hard : 0]);
export const join = (...list: Stop[][]): Stop[] => list.flatMap((l, i) => (i ? l.slice(1) : l));
export const pare = (s: Solid, [y0, z0]: V2, [y1, z1]: V2, [y, z]: V2, coat?: number): Solid => {
  const v = z1 - z0, w = y0 - y1, l = Math.hypot(v, w), k = v * (y - y0) + w * (z - z0) > 0 ? -1 : 1;
  return meet(s, half(0, (k * v) / l, (k * w) / l, (k * (v * y0 + w * z0)) / l), 0, coat);
};

import { sub, unit } from "../../src/mech/vec.ts";
import { M, aim } from "./kit.ts";
import { type Slice, type Solid, type Stop, type V2, type V3, add, cyl, fine, half, lathe, meet, move, paint, poly, turn } from "./sdf.ts";

const { steel, rubber } = M;

export type Dot = [number, number, number?, number?];
export const TAU = Math.PI * 2;
export { sub, unit };
export const step = (p: V3, d: V3, t: number): V3 => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
export const turned = (points: readonly (Dot | V2)[], mat: number): Solid => paint(lathe(poly(points), "y"), mat);
export const gaiter = (r: number, y0: number, y1: number, n: number, deep: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): Dot[] => {
  const h = (y1 - y0) / n, y = y0 + h * i;
  return [[r - deep, y], [r, y + h * 0.3, 0.05], [r, y + h * 0.7, 0.05], [r - deep, y + h]];
}).flat(), [0, y1]], rubber);
export const screw = (r: number): Solid => paint(add(lathe(poly([[0, -0.05], [r, -0.05], [r, r * 0.3, 0.012], [r * 0.8, r * 0.55, 0.02], [0, r * 0.6]]), "y")), steel);
export const oct = (at: number, o: number, i: number, f: number, k: number, c: number, x = 0, z = 0): Slice => ({
  at, p: [[x + o - c, z + f, 1], [x + o, z + f - c, 1], [x + o, z - k + c, 1], [x + o - c, z - k, 1], [x - i + c, z - k, 1], [x - i, z - k + c, 1], [x - i, z + f - c, 1], [x - i + c, z + f, 1]],
});
export const oval = (at: number, z: number, w: number, d: number): Slice => ({ at, p: Array.from({ length: 6 }, (_, i): [number, number, number] => {
  const a = (i / 5) * Math.PI;
  return [Math.sin(a) * w, z + Math.cos(a) * d, 0];
}) });
export const strip = (line: readonly V2[], w: (t: number) => number): V2[] => {
  const n = line.length - 1;
  const side = line.map((_, i): V2 => {
    const a = line[Math.max(0, i - 1)]!, c = line[Math.min(n, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  });
  return [...line.map(([x, y], i): V2 => [x - side[i]![0] * w(i / n), y - side[i]![1] * w(i / n)]), ...line.map(([x, y], i): V2 => [x + side[i]![0] * w(i / n), y + side[i]![1] * w(i / n)]).reverse()];
};
export const onArc = (s: Solid, a: number): Solid => turn(s, 0, 0, -a);
export const cylm = (r: number, a: number, c: number, mat: number): Solid => paint(cyl(r, a, c, "y", 0.02), mat);
export const turnX = (s: Solid): Solid => aim(s, [1, 0, 0], [0, 0, 0]);
export const turnZ = (s: Solid, at: V3 = [0, 0, 0]): Solid => aim(s, [0, 0, 1], at);

export const held = (s: Solid, up = 0.55): Solid => turn(move(s, 0, up, 0), Math.PI / 2, 0, 0);
export const alongZ = (points: readonly Dot[], mat: number): Solid => paint(lathe(poly(points), "z"), mat);

export const nut = (r: number): Solid => fine(screw(r), 0);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const run = (a: number, b: number, n: number, hard = 0): Stop[] => Array.from({ length: n + 1 }, (_, i): Stop => [a + ((b - a) * i) / n, i === 0 || i === n ? hard : 0]);
export const join = (...list: Stop[][]): Stop[] => list.flatMap((l, i) => (i ? l.slice(1) : l));
export const pare = (s: Solid, [y0, z0]: V2, [y1, z1]: V2, [y, z]: V2, coat?: number): Solid => {
  const v = z1 - z0, w = y0 - y1, l = Math.hypot(v, w), k = v * (y - y0) + w * (z - z0) > 0 ? -1 : 1;
  return meet(s, half(0, (k * v) / l, (k * w) / l, (k * (v * y0 + w * z0)) / l), 0, coat);
};

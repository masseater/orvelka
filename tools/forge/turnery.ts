import { unit } from "../../src/mech/vec.ts";
import { aim } from "./kit.ts";
import { type Solid, type Stop, type V2, type V3, cyl, lathe, move, paint, poly, turn } from "./sdf.ts";

export type Dot = [number, number, number?, number?];
export const TAU = Math.PI * 2;
export { unit };
export const step = (p: V3, d: V3, t: number): V3 => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
export const turned = (points: readonly (Dot | V2)[], mat: number): Solid => paint(lathe(poly(points), "y"), mat);
export const onArc = (s: Solid, a: number): Solid => turn(s, 0, 0, -a);
export const cylm = (r: number, a: number, c: number, mat: number): Solid => paint(cyl(r, a, c, "y", 0.02), mat);
export const turnX = (s: Solid): Solid => aim(s, [1, 0, 0], [0, 0, 0]);
export const turnZ = (s: Solid, at: V3 = [0, 0, 0]): Solid => aim(s, [0, 0, 1], at);

export const held = (s: Solid, up = 0.55): Solid => turn(move(s, 0, up, 0), Math.PI / 2, 0, 0);
export const alongZ = (points: readonly Dot[], mat: number): Solid => paint(lathe(poly(points), "z"), mat);

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const run = (a: number, b: number, n: number, hard = 0): Stop[] => Array.from({ length: n + 1 }, (_, i): Stop => [a + ((b - a) * i) / n, i === 0 || i === n ? hard : 0]);
export const join = (...list: Stop[][]): Stop[] => list.flatMap((l, i) => (i ? l.slice(1) : l));

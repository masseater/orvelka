import { type Form, type Rib, type Ribbed, glide, pin, plank } from "./form.ts";
import { M } from "./kit.ts";
import { type Knot, type Slice, type Solid, type Stop, type V2, type V3, add, apart, box, cyl, extrude, fine, flip, loft, move, ngon, paint, patch, pose, rect, tube, turn } from "./sdf.ts";
import { TAU, mix, run, step, turned, unit } from "./turnery.ts";

const { steel, rubber, trim: brass, dark, gun, rope: cord } = M;

export type Along = number | ((y: number) => number);
export const cross = (a: V3, c: V3): V3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
export const less = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
export const spread = (y0: number, y1: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => mix(y0, y1, i / n));
export const both = (s: Solid): Solid => add(s, flip(s));
export const rivets = (f: Form, list: readonly V2[], out: number, r = 0.032): Solid => add(...list.map(([y, a]) => pin(f, nut(r), y, a, out)));
export const level = (y: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [y, mix(a0, a1, (i + 0.5) / n)]);
export const panel = (f: Ribbed, ys: readonly number[], a0: number, a1: number, coat: number, out: Along = 0.07, t = 0.1, c = 0.025): Solid => {
  const mids: [number, number][] = [];
  for (let i = Math.ceil(a0 + 0.01); i < a1 - 0.01; i++) mids.push([i, 1]);
  return paint(plank(f, { y: ys, a: [[a0, 1], ...mids, [a1, 1]], out, t, c }), coat);
};
export const spun = (points: readonly V2[], inks: readonly number[], n = 14): Solid => {
  const k = points.length - 1;
  return patch((u, v) => {
    const w = Math.min(k, Math.max(0, v * k)), i = Math.min(k - 1, Math.floor(w)), p = points[i]!, q = points[i + 1]!, r = mix(p[0], q[0], w - i), a = u * TAU;
    return [Math.sin(a) * r, mix(p[1], q[1], w - i), Math.cos(a) * r];
  }, { u: run(0, 1, n), v: points.map((_, i): Stop => [i / k, 3]), ring: true, ink: (_, v) => inks[Math.min(k - 1, Math.floor(v * k))]! });
};
export const whip = (r: number, w: number, turns: number, coat: number = cord): Solid => {
  const h = w / turns;
  const near = spun([[r * 0.9, -w / 2], ...Array.from({ length: turns }, (_, i): V2[] => [[r + 0.012, -w / 2 + h * i], [r + 0.052, -w / 2 + h * (i + 0.5)]]).flat(), [r + 0.012, w / 2], [r * 0.9, w / 2]], Array.from({ length: turns * 2 + 2 }, () => coat), r > 0.2 ? 16 : 12);
  const far = turned([[r * 0.9, -w / 2], [r + 0.036, -w / 2], [r + 0.036, w / 2], [r * 0.9, w / 2]], coat);
  return apart(near, far, far);
};
export const nut = (r: number): Solid => fine(paint(extrude(ngon(6, r), "y", -0.012, r * 0.55), steel), 0);
export interface Rail {
  at(t: number): V3;
  dir(t: number): V3;
}
export const rail3 = (points: readonly V3[]): Rail => {
  const t = points.map((_, i) => i / (points.length - 1)), f = [0, 1, 2].map((i) => glide(t, points.map((p) => p[i]!))), at = (u: number): V3 => [f[0]!(u), f[1]!(u), f[2]!(u)];
  return { at, dir: (u) => unit(less(at(u + 0.01), at(u - 0.01))) };
};
export const sweep = (r: Rail, up: V3, section: (t: number) => readonly V2[], ts: readonly number[], inks: readonly number[]): Solid => {
  const k = inks.length;
  const at = (u: number, t: number): V3 => {
    const d = r.dir(t), side = unit(cross(up, d)), top = cross(d, side), p = section(t), w = (((u * k) % k) + k) % k, i = Math.floor(w), a = p[i]!, c = p[(i + 1) % k]!, s = w - i, x = mix(a[0], c[0], s), y = mix(a[1], c[1], s), o = r.at(t);
    return [o[0] + side[0] * x + top[0] * y, o[1] + side[1] * x + top[1] * y, o[2] + side[2] * x + top[2] * y];
  };
  return patch(at, { u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, 3]), v: ts.map((t): Stop => [t]), ring: true, flip: true, ink: (u) => inks[Math.min(k - 1, Math.floor(u * k))]! });
};
export interface Spot3 {
  at: V3;
  n: V3;
  fore: V3;
  down: V3;
}
export const spotOf = (f: (y: number, q: number) => V2, s: number) => (y: number, q: number, out = 0): Spot3 => {
  const e = 0.02, p = (u: number, v: number): V3 => {
    const [x, z] = f(u, v);
    return [x, u, z * s];
  };
  const fore = unit(less(p(y - e, q), p(y + e, q))), w = less(p(y, q + e), p(y, q - e)), n = unit(cross(fore, w)).map((v) => v * s) as unknown as V3;
  return { at: step(p(y, q), n, out), n, fore, down: unit(cross(n, fore)).map((v) => v * s) as unknown as V3 };
};
export const lie = (s: Solid, p: Spot3): Solid => pose(s, cross(p.n, p.fore), p.n, p.fore, p.at);
export const louvre = (w: number, l: number, n: number, coat: number = gun): Solid => add(
  paint(extrude(rect(w, l, 0.04), "y", -0.03, 0.022, 0.008), coat), paint(extrude(rect(w * 0.8, l * 0.86, 0.02), "y", 0, 0.026), dark),
  ...spread(-l * 0.74, l * 0.74, n - 1).map((z) => fine(paint(move(turn(box(w * 0.78, 0.01, l * 0.5 / n, 0.003), 0.6, 0, 0), 0, 0.034, z), steel), 0)),
);
export const cleat = (l: number, coat: number = brass): Solid => paint(add(
  tube([[0, 0.1, -l], [0, 0.135, -l * 0.4], [0, 0.135, l * 0.4], [0, 0.1, l]], 0.034, { taper: 0.03 }), ...[1, -1].map((s) => move(cyl(0.036, -0.04, 0.12, "y"), 0, 0, s * l * 0.36)), box(0.06, 0.02, l * 0.62, 0.012),
), coat);
export type Corner = (y: number) => V2;
export type Lap = readonly [seg: number, q: number, out: number, ink: number];
export const ribs = (ys: readonly number[], list: readonly (readonly [xs: readonly number[], zs: readonly number[]])[]): Corner[] => list.map(([xs, zs]) => {
  const x = glide(ys, xs), z = glide(ys, zs);
  return (y) => [x(y), z(y)];
});
export const clad = (corner: readonly Corner[], list: readonly Lap[], back: readonly (readonly [Corner, number])[], ys: readonly number[], ends: number, c = 0.012): Solid => loft("y", ys.map((y): Slice => ({
  at: y, p: [...list.map(([s, q, out]): Knot => {
    const a = corner[s]!(y), e = corner[s + 1]!(y), l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, k = (out / l) * Math.min(1, l * 2.6);
    return [mix(a[0], e[0], q) + (a[1] - e[1]) * k, mix(a[1], e[1], q) + (e[0] - a[0]) * k, 1];
  }), ...back.map(([f]): Knot => [...f(y), 1])],
})), { c, ink: [...list.map((s) => s[3]), ...back.map((s) => s[1])], ends });
export const facing = (corner: readonly Corner[], s: number) => {
  const p = (y: number, q: number): V3 => {
    const a = corner[s]!(y), e = corner[s + 1]!(y);
    return [mix(a[0], e[0], q), y, mix(a[1], e[1], q)];
  };
  return (y: number, q: number, out = 0): Spot3 => {
    const e = 0.02, fore = unit(less(p(y - e, q), p(y + e, q))), w = unit(less(p(y, q + e), p(y, q - e))), n = unit(cross(fore, w));
    return { at: step(p(y, q), n, out), n, fore, down: w };
  };
};
export const cloth = (at: (u: number, v: number) => V3, cols: readonly (readonly [number, number])[], hems: readonly (readonly [number, number])[], n = 14): Solid => {
  const us = [0, ...cols.map((c) => c[0])], grid = [...us.map((u): Stop => [u, 1]), ...run(0, 1, n).filter(([u]) => us.every((w) => Math.abs(w - u) > 0.02))].sort((p, q) => p[0] - q[0]);
  const vs = [0, ...hems.map((h) => h[0])], down = [...vs.map((v): Stop => [v, 1]), ...run(0, 1, 8).filter(([v]) => vs.every((w) => Math.abs(w - v) > 0.03))].sort((p, q) => p[0] - q[0]);
  return patch(at, { u: grid, v: down, t: 0.058, twin: true, lip: 0, ink: (u, v) => {
    const h = hems.findIndex((k) => v < k[0]), c = cols.find((k) => u < k[0])!;
    return h >= 0 && hems[h]![1] >= 0 ? hems[h]![1] : c[1];
  } });
};
export const bellowsOf = (r: number, y0: number, y1: number, n: number): Solid => turned([[0, y0], ...Array.from({ length: n }, (_, i): V2[] => [[r * 0.86, mix(y0, y1, (i + 0.02) / n)], [r, mix(y0, y1, (i + 0.5) / n)]]).flat(), [r * 0.86, y1], [0, y1]], rubber);
export const octa = (y: number, f: number, o: number, i: number, k: number, z = 0): Rib => ({ y, p: ([[0, f], [o * 0.7, f * 0.62], [o, -0.04], [o * 0.74, -k * 0.7], [0, -k], [-i * 0.74, -k * 0.7], [-i, -0.04], [-i * 0.7, f * 0.62]] as V2[]).map(([u, v]): Knot => [u, v + z, 1]) });
export const hexa = (y: number, fw: number, f: number, o: number, i: number, m: number, k: number, kw: number, z = 0): Rib => ({ y, p: ([[fw, f], [o, m], [o * 0.92, -m], [kw, -k], [-kw, -k], [-i * 0.92, -m], [-i, m], [-fw, f]] as V2[]).map(([u, v]): Knot => [u, v + z, 1]) });
export const lames = (f: Ribbed, y0: number, y1: number, n: number, a0: number, a1: number, coat: (i: number) => number, high = 0.075, base = 0.02): Solid => add(...Array.from({ length: n }, (_, i) => {
  const p = mix(y0, y1, i / n), q = mix(y0, y1, (i + 1) / n) - 0.05;
  return panel(f, [p, (p + q) / 2, q], a0, a1, coat(i), (y) => base + high * ((y - p) / (q - p)), 0.07, 0.014);
}));
export const tracer = (r: number, y: number): Solid => add(turned([[0, y - 0.02], [r, y - 0.02], [r, y + 0.05], [0, y + 0.05]], M.heat), turned([[r * 0.9, y + 0.05], [r * 0.94, y - 0.05, 0.01], [r * 1.5, y - 0.05, 0.01], [r * 1.75, y + 0.05]], gun));
export const wrapped = (r: Along, y0: number, y1: number, o: { cols: number; rows?: number; turns?: number; n?: number; ink: (col: number, row: number) => number }): Solid => {
  const { cols, rows = 1, turns = 0, n = 2, ink } = o, k = cols * n, tall = rows * Math.max(turns ? 3 : 1, Math.ceil((Math.abs(turns) * 10) / rows));
  return patch((u, v) => {
    const y = mix(y0, y1, v), a = (u + turns * v) * TAU, q = typeof r === "number" ? r : r(y);
    return [Math.sin(a) * q, y, Math.cos(a) * q];
  }, {
    u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, i % n ? 0 : 1]), v: Array.from({ length: tall + 1 }, (_, i): Stop => [i / tall, (i * rows) % tall ? 0 : 1]), ring: true,
    ink: (u, v) => ink(Math.floor(u * cols), Math.floor(v * rows)),
  });
};
export const reach = (path: (s: number) => V3): number => {
  let l = 0;
  for (let i = 0; i < 64; i++) l += Math.hypot(...less(path((i + 1) / 64), path(i / 64)));
  return l;
};
export const laid = (path: (s: number) => V3, turns: number, r: number, o: { tracer?: number; per?: number; coat?: number; mark?: number; up?: V3; fleck?: boolean; mid?: number } = {}): Solid => {
  const { tracer = -1, per = 64, coat = cord, mark = coat, up = [0, 1, 0], fleck = false, mid = per * 0.62 } = o, k = Math.round((reach(path) / (r * 7.2)) * 3) / 3 || 1;
  const make = (dense: number, round: 3 | 6 | 9): Solid => patch((u, v) => {
    const e = 0.002, p = path(v), d = unit(less(path(v + e), path(v - e))), side = unit(cross(up, d)), top = cross(d, side);
    const w = u * 3, i = w - Math.floor(w), a = u * TAU + v * TAU * k, q = r * (0.86 + 0.17 * Math.sin(Math.PI * i) ** 0.7), c = Math.cos(a) * q, s = Math.sin(a) * q;
    return [p[0] + side[0] * c + top[0] * s, p[1] + side[1] * c + top[1] * s, p[2] + side[2] * c + top[2] * s];
  }, { u: run(0, 1, round), v: run(0, 1, Math.ceil(dense * turns)), ring: true, ink: (u) => (Math.floor(u * 3) === tracer && (!fleck || Math.floor(u * round) % (round / 3) === (round > 6 ? 1 : 0)) ? mark : coat) });
  const plain = patch((u, v) => {
    const e = 0.002, p = path(v), d = unit(less(path(v + e), path(v - e))), side = unit(cross(up, d)), top = cross(d, side), a = u * TAU, c = Math.cos(a) * r * 0.96, s = Math.sin(a) * r * 0.96;
    return [p[0] + side[0] * c + top[0] * s, p[1] + side[1] * c + top[1] * s, p[2] + side[2] * c + top[2] * s];
  }, { u: run(0, 1, 5), v: run(0, 1, Math.max(3, Math.ceil(per * 0.25 * turns))), ring: true, ink: () => coat });
  return apart(make(per, 9), make(mid, 6), plain);
};

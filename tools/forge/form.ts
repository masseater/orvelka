import { aim } from "./kit.ts";
import { type Slice, type Solid, type V2, type V3, add, fine, loft, paint, tube } from "./sdf.ts";

export interface Girth {
  y: number;
  w: number;
  f: number;
  k: number;
  x?: number;
  z?: number;
  e?: number;
  keel?: number;
}

export interface Form {
  flat(y: number, a: number, out?: number): V2;
  at(y: number, a: number, out?: number): V3;
  n(y: number, a: number): V3;
}

type Along = number | ((y: number) => number);
const pick = (v: Along | undefined, y: number): number => (v === undefined ? 0 : typeof v === "number" ? v : v(y));

export const glide = (at: readonly number[], v: readonly number[]): ((t: number) => number) => {
  const n = at.length - 1;
  const rise = Array.from({ length: n }, (_, i) => (v[i + 1]! - v[i]!) / (at[i + 1]! - at[i]!));
  const lean = at.map((_, i) => {
    if (i === 0) return rise[0]!;
    if (i === n) return rise[n - 1]!;
    const a = rise[i - 1]!, b = rise[i]!;
    if (a * b <= 0) return 0;
    const p = at[i]! - at[i - 1]!, q = at[i + 1]! - at[i]!;
    return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  });
  return (t) => {
    if (t <= at[0]!) return v[0]! + (t - at[0]!) * lean[0]!;
    if (t >= at[n]!) return v[n]! + (t - at[n]!) * lean[n]!;
    let i = 0;
    while (t > at[i + 1]!) i++;
    const h = at[i + 1]! - at[i]!, s = (t - at[i]!) / h, r = 1 - s;
    return v[i]! * (1 + 2 * s) * r * r + lean[i]! * h * s * r * r + v[i + 1]! * s * s * (3 - 2 * s) - lean[i + 1]! * h * s * s * r;
  };
};

export function form(list: readonly Girth[]): Form {
  const rows = list.slice().sort((a, b) => a.y - b.y);
  const ys = rows.map((r) => r.y);
  const of = (key: "w" | "f" | "k" | "x" | "z" | "e" | "keel", rest: number): ((y: number) => number) => glide(ys, rows.map((r) => r[key] ?? rest));
  const w = of("w", 0), f = of("f", 0), k = of("k", 0), x = of("x", 0), z = of("z", 0), e = of("e", 1), keel = of("keel", 0);
  const raw = (y: number, a: number): V2 => {
    const s = Math.sin(a), c = Math.cos(a), q = e(y), b = Math.abs(a);
    return [x(y) + Math.sign(s) * Math.abs(s) ** q * w(y), z(y) + (c > 0 ? f(y) : k(y)) * Math.sign(c) * Math.abs(c) ** q + (b < 0.7 ? keel(y) * (1 - b / 0.7) : 0)];
  };
  const along = (y: number, a: number): V2 => {
    const p = raw(y, a - 0.02), q = raw(y, a + 0.02);
    return [q[0] - p[0], q[1] - p[1]];
  };
  const flat = (y: number, a: number, out = 0): V2 => {
    const p = raw(y, a), t = along(y, a), l = Math.hypot(...t) || 1;
    return [p[0] - (t[1] / l) * out, p[1] + (t[0] / l) * out];
  };
  const n = (y: number, a: number): V3 => {
    const t = along(y, a), l = Math.hypot(...t) || 1, u = -t[1] / l, v = t[0] / l;
    const p = raw(y - 0.02, a), q = raw(y + 0.02, a), s = ((q[0] - p[0]) * u + (q[1] - p[1]) * v) / 0.04, m = Math.hypot(1, s);
    return [u / m, -s / m, v / m];
  };
  const at = (y: number, a: number, out = 0): V3 => {
    const p = raw(y, a), d = out ? n(y, a) : [0, 0, 0];
    return [p[0] + d[0]! * out, y + d[1]! * out, p[1] + d[2]! * out];
  };
  return { flat, at, n };
}

export interface Cover {
  y: readonly number[];
  from: Along;
  to: Along;
  out?: Along;
  t?: number;
  n?: number;
  c?: number;
}

export const skin = (f: Form, o: Cover): Solid => {
  const n = o.n ?? 8, t = o.t ?? 0.12;
  return loft("y", o.y.map((y): Slice => {
    const a = pick(o.from, y), b = pick(o.to, y), q = pick(o.out, y);
    const row = (d: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => {
      const [u, v] = f.flat(y, a + ((b - a) * i) / n, d);
      return [u, v, i === 0 || i === n ? 1 : 0];
    });
    return { at: y, p: [...row(q), ...row(q - t).reverse()] };
  }), { steps: 3, c: o.c ?? 0.02 });
};

export const hem = (f: Form, o: Cover, r = 0.05, dense = 3): Solid => {
  const t = o.t ?? 0.12, n = (o.n ?? 8) * 2, lo = o.y[0]!, hi = o.y.at(-1)!;
  const rows = o.y.slice(1).flatMap((y, i) => Array.from({ length: dense }, (_, k) => o.y[i]! + ((y - o.y[i]!) * k) / dense)).concat(hi);
  const at = (y: number, s: number): V3 => {
    const a = pick(o.from, y), b = pick(o.to, y), [u, v] = f.flat(y, a + (b - a) * s, pick(o.out, y) - Math.min(t / 2, r * 0.7));
    return [u, y, v];
  };
  const run = Array.from({ length: n + 1 }, (_, i) => i / n);
  return tube([...run.map((s) => at(lo, s)), ...rows.slice(1).map((y) => at(y, 1)), ...run.slice(0, -1).reverse().map((s) => at(hi, s)), ...rows.slice(0, -1).reverse().map((y) => at(y, 0))], r);
};

export const lined = (f: Form, o: Cover, mat: number, edge: number, r = 0.05, far = true): Solid => add(paint(skin(f, o), mat), far ? paint(hem(f, o, r), edge) : fine(paint(hem(f, o, r), edge), 1));

export const hull = (f: Form, ys: readonly number[], out: Along = 0, n = 16, c = 0.03): Solid => loft("y", ys.map((y): Slice => ({
  at: y, p: Array.from({ length: n }, (_, i): [number, number, number] => {
    const [u, v] = f.flat(y, (i / n) * Math.PI * 2 - (i * 2 > n ? Math.PI * 2 : 0), pick(out, y));
    return [u, v, 0];
  }),
})), { steps: 3, c });

export const trail = (f: Form, points: readonly V2[], out: Along = 0, steps = 6): V3[] => {
  const t = points.map((_, i) => i), y = glide(t, points.map((p) => p[0])), a = glide(t, points.map((p) => p[1]));
  return Array.from({ length: (points.length - 1) * steps + 1 }, (_, i) => f.at(y(i / steps), a(i / steps), pick(out, i / steps / (points.length - 1))));
};

export const pin = (f: Form, s: Solid, y: number, a: number, out = 0): Solid => aim(s, f.n(y, a), f.at(y, a, out), [0, 1, 0]);

export const vane = (f: Form, ys: readonly number[], a: Along, wide: number, inner: Along, outer: Along, c = 0.01): Solid => loft("y", ys.map((y): Slice => {
  const p = f.flat(y, pick(a, y), pick(inner, y)), q = f.flat(y, pick(a, y), pick(outer, y));
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = ((q[0] - p[0]) / l) * wide, v = ((q[1] - p[1]) / l) * wide;
  return { at: y, p: [[q[0] - v, q[1] + u, 1], [q[0] + v, q[1] - u, 1], [p[0] + v, p[1] - u, 1], [p[0] - v, p[1] + u, 1]] };
}), { c });

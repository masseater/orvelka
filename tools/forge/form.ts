import { aim } from "./kit.ts";
import { type Knot, type Slice, type Solid, type V2, type V3, add, apart, fine, loft, paint, strand, tube } from "./sdf.ts";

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

const surface = (raw: (y: number, a: number) => V2): Form => {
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
};

export function form(list: readonly Girth[]): Form {
  const rows = list.slice().sort((a, b) => a.y - b.y);
  const ys = rows.map((r) => r.y);
  const of = (key: "w" | "f" | "k" | "x" | "z" | "e" | "keel", rest: number): ((y: number) => number) => glide(ys, rows.map((r) => r[key] ?? rest));
  const w = of("w", 0), f = of("f", 0), k = of("k", 0), x = of("x", 0), z = of("z", 0), e = of("e", 1), keel = of("keel", 0);
  return surface((y, a) => {
    const s = Math.sin(a), c = Math.cos(a), q = e(y), b = Math.abs(a);
    return [x(y) + Math.sign(s) * Math.abs(s) ** q * w(y), z(y) + (c > 0 ? f(y) : k(y)) * Math.sign(c) * Math.abs(c) ** q + (b < 0.7 ? keel(y) * (1 - b / 0.7) : 0)];
  });
}

export interface Rib {
  y: number;
  p: readonly Knot[];
}
export const nine = (f: number, x1: number, z1: number, x2: number, z2: number, x3: number, z3: number, x4: number, z4: number): Knot[] => [[0, f, 1], [x1, z1, 1], [x2, z2, 1], [x3, z3, 1], [x4, z4, 1], [-x4, z4, 1], [-x3, z3, 1], [-x2, z2, 1], [-x1, z1, 1]];

export interface Ribbed extends Form {
  body(o?: { ys?: readonly number[]; out?: Along; c?: number; ink?: readonly number[]; ends?: number }): Solid;
}
export function ribbed(list: readonly Rib[]): Ribbed {
  const ribs = list.slice().sort((a, b) => a.y - b.y), ys = ribs.map((r) => r.y), count = ribs[0]!.p.length;
  const hard = ribs[0]!.p.map((_, i) => ribs.some((r) => !!r.p[i]![2]));
  const lines = hard.map((_, i) => ([0, 1] as const).map((k) => glide(ys, ribs.map((r) => r.p[i]![k]))) as [(y: number) => number, (y: number) => number]);
  const rib = (y: number): Knot[] => lines.map(([x, z], i) => [x(y), z(y), hard[i] ? 1 : 0]);
  let last = { y: Number.NaN, p: [] as Knot[] };
  const f = surface((y, a) => {
    if (last.y !== y) last = { y, p: rib(y) };
    const i = Math.floor(a), u = ((i % count) + count) % count;
    return strand(last.p, hard, u)(a - i);
  });
  const flat = (y: number, a: number, out = 0): V2 => {
    const i = Math.round(a), u = ((i % count) + count) % count;
    if (!out || !hard[u] || Math.abs(a - i) > 0.004) return f.flat(y, a, out);
    const p = f.flat(y, i), q = f.flat(y, i - 0.03), r = f.flat(y, i + 0.03);
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, m = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1;
    const n: V2 = [-(p[1] - q[1]) / l, (p[0] - q[0]) / l], k: V2 = [-(r[1] - p[1]) / m, (r[0] - p[0]) / m], w = out / Math.max(0.3, 1 + n[0] * k[0] + n[1] * k[1]);
    return [p[0] + (n[0] + k[0]) * w, p[1] + (n[1] + k[1]) * w];
  };
  return {
    ...f, flat,
    body: (o = {}) => loft("y", (o.ys ?? ys).map((y): Slice => ({ at: y, p: hard.map((h, i) => [...flat(y, i, pick(o.out, y)), h ? 1 : 0]) })), { steps: 4, c: o.c ?? 0.03, ...(o.ink ? { ink: o.ink } : {}), ...(o.ends === undefined ? {} : { ends: o.ends }) }),
  };
}

export interface Plank {
  y: readonly number[];
  a: readonly (readonly [a: Along, hard?: number])[];
  out?: Along;
  t?: number;
  c?: number;
}
export const plank = (f: Form, o: Plank): Solid => loft("y", o.y.map((y): Slice => {
  const q = pick(o.out, y), last = o.a.length - 1;
  const row = (d: number): Knot[] => o.a.map(([a, h], i) => [...f.flat(y, pick(a, y), d), h || i === 0 || i === last ? 1 : 0]);
  return { at: y, p: [...row(q), ...row(q - (o.t ?? 0.1)).reverse()] };
}), { steps: 3, c: o.c ?? 0.02 });

export const round = (rows: readonly V2[]): Form => form(rows.map(([y, r]) => ({ y, w: r, f: r, k: r })));

export function bloom(rows: readonly (readonly [y: number, r: number, deep: number])[], n: number): Form {
  const ys = rows.map((r) => r[0]), r = glide(ys, rows.map((q) => q[1])), deep = glide(ys, rows.map((q) => q[2]));
  return surface((y, a) => {
    const q = r(y) * (1 - deep(y) * (1 - Math.abs(Math.sin((a * n) / 2)) ** 0.8));
    return [Math.sin(a) * q, Math.cos(a) * q];
  });
}

export interface Cover {
  y: readonly number[];
  from: Along;
  to: Along;
  out?: Along;
  t?: number;
  n?: number;
  c?: number;
  show?: "out" | "in";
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
  }), { steps: 3, c: o.show ? 0 : (o.c ?? 0.02), ...(o.show ? { veil: Array.from({ length: n * 2 + 2 }, (_, i) => (o.show === "out" ? i >= n : i <= n || i === n * 2 + 1)) } : {}) });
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

export interface Horn {
  y: readonly number[];
  mouth: number;
  coat: number;
  lining: number;
  rim: number;
  parts?: number;
  n?: number;
  t?: number;
  r?: number;
  ribs?: number;
  rib?: number;
  ribMat?: number;
  from?: number;
  to?: number;
}

export const horn = (f: Form, o: Horn): Solid => {
  const from = o.from ?? 0, to = o.to ?? Math.PI * 2, parts = o.parts ?? 2, w = (to - from) / parts, t = (o.t ?? 0.1) / 2, n = o.n ?? 12, open = to - from < Math.PI * 2 - 0.01;
  const leaves = (out: number, show: "out" | "in"): Solid => add(...Array.from({ length: parts }, (_, i) => skin(f, { y: o.y, from: from + i * w, to: from + (i + 1) * w, out, t, n, show })));
  const up = o.y.slice().sort((a, b) => Math.abs(b - o.mouth) - Math.abs(a - o.mouth));
  const lip = (count: number): Solid => tube(Array.from({ length: count + 1 }, (_, i) => f.at(o.mouth, from + ((to - from) * i) / count, -t)), o.r ?? 0.07);
  const near = lip(parts * n);
  const edge = (a: number): V3[] => up.map((y) => f.at(y, a, -t));
  const ribs = o.ribs ?? 0;
  return add(
    paint(leaves(0, "out"), o.coat), paint(leaves(-t, "in"), o.lining), paint(apart(near, near, lip(parts * Math.max(1, Math.round(n / 3)))), o.rim),
    ...(open ? [from, to].map((a) => paint(tube(edge(a), (o.r ?? 0.07) * 0.7), o.rim)) : []),
    ribs ? fine(paint(add(...Array.from({ length: ribs }, (_, i) => tube(up.map((y) => f.at(y, from + ((to - from) * (i + (open ? 0.5 : 0))) / ribs, 0)), o.rib ?? 0.03))), o.ribMat ?? o.coat), 1) : null,
  );
};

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

export interface Cushion {
  y: readonly [number, number];
  from: Along;
  to: Along;
  high?: number;
  out?: Along;
  corner?: number;
  sharp?: number;
  pucker?: number;
  pitch?: number;
}

export interface Pad {
  body: Solid;
  at(u: number, v: number, lift?: number): V3;
  wrap(u: readonly [number, number], v: readonly [number, number], lift?: number, t?: number): Solid;
  seam(r?: number): Solid;
}

export function cushion(f: Form, o: Cushion): Pad {
  const [lo, hi] = o.y, l = (hi - lo) / 2, mid = (hi + lo) / 2, high = o.high ?? 0.3, sharp = o.sharp ?? 4, r = Math.min(o.corner ?? 0.2, l), pitch = o.pitch ?? 0.2;
  const swell = (s: number): number => Math.sqrt(Math.max(0, 1 - Math.abs(s) ** sharp));
  const half = (y: number): number => (pick(o.to, y) - pick(o.from, y)) / 2, core = (y: number): number => (pick(o.to, y) + pick(o.from, y)) / 2;
  const reach = (y: number): number => {
    const a = f.flat(y, core(y) - half(y) / 2), b = f.flat(y, core(y)), c = f.flat(y, core(y) + half(y) / 2);
    return Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]);
  };
  const wide = (v: number, y: number): number => {
    const d = Math.abs(v) * l - (l - r);
    return d <= 0 ? 1 : Math.max(0.12, 1 - (r - Math.sqrt(Math.max(0, r * r - d * d))) / reach(y));
  };
  const edge = (s: number): number => {
    const t = Math.min(1, Math.max(0, (Math.abs(s) - 0.35) / 0.5));
    return t * t * (3 - 2 * t) * swell(s) ** 0.6;
  };
  const place = (u: number, v: number, lift: number, amp: number): V2 => {
    const y = mid + v * l, w = half(y) * wide(v, y);
    const fold = amp ? amp * (Math.cos((u * reach(y) * Math.PI * 2) / pitch) * edge(v) + Math.cos((v * l * Math.PI * 2) / pitch) * edge(u)) : 0;
    return f.flat(y, core(y) + w * u, pick(o.out, y) + high * swell(u) * swell(v) + fold + lift);
  };
  const run = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => {
    const s = (i / n) * 2 - 1;
    return i === 0 || i === n ? s : s * 0.5 + 0.5 * Math.sin((s * Math.PI) / 2);
  });
  const sheet = (us: readonly number[], vs: readonly number[], lift: number, t: number, amp: number): Solid => {
    const back = us.filter((_, i) => i % 3 === 0 || i === us.length - 1).reverse();
    return loft("y", vs.map((v): Slice => ({
      at: mid + v * l,
      p: [...us.map((u, i): [number, number, number] => [...place(u, v, lift, amp), i === 0 || i === us.length - 1 ? 1 : 0]), ...back.map((u, i): [number, number, number] => [...inner(u, v, lift, t, amp), i === 0 || i === back.length - 1 ? 1 : 0])],
    })), { steps: 1, c: 0 });
  };
  const inner = (u: number, v: number, lift: number, t: number, amp: number): V2 => {
    if (t > 0) return place(u, v, lift - t, amp);
    const y = mid + v * l;
    return f.flat(y, core(y) + half(y) * wide(v, y) * u, pick(o.out, y) - 0.07);
  };
  const across = reach(mid), amp = o.pucker ?? 0;
  const cells = (len: number, k: number, least: number): number => Math.max(least, Math.ceil((len / pitch) * k));
  const near = amp ? sheet(run(cells(across * 2, 5, 12)), run(cells(l * 2, 5, 10)), 0, 0, amp) : sheet(run(12), run(10), 0, 0, 0);
  const at = (u: number, v: number, lift = 0): V3 => {
    const [x, z] = place(u, v, lift, 0);
    return [x, mid + v * l, z];
  };
  return {
    body: apart(near, sheet(run(8), run(7), 0, 0, 0), sheet(run(4), run(4), 0, 0, 0)),
    at,
    wrap: ([u0, u1], [v0, v1], lift = 0.012, t = 0.05) => {
      const make = (n: number, m: number): Solid => sheet(Array.from({ length: n + 1 }, (_, i) => u0 + ((u1 - u0) * i) / n), Array.from({ length: m + 1 }, (_, i) => v0 + ((v1 - v0) * i) / m), lift + amp * 0.8, t + amp, 0);
      return apart(make(18, 5), make(12, 3), make(6, 1));
    },
    seam: (q = 0.035) => {
      const n = 14, m = 10, us = run(n), vs = run(m);
      return fine(tube([...us.map((u) => at(u, -1)), ...vs.slice(1).map((v) => at(1, v)), ...us.slice(0, -1).reverse().map((u) => at(u, 1)), ...vs.slice(0, -1).reverse().map((v) => at(-1, v))], q), 1);
    },
  };
}

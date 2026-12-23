import { glide } from "./form.ts";
import { type Spot3, cross, less, lie } from "./joinery.ts";
import { type Solid, type Stop, type V2, type V3, type Weave, add, extrude, paint, patch, poly } from "./sdf.ts";
import { mix, run, step, strip, unit } from "./turnery.ts";

type Thread = (t: number) => number;
const threads = (at: readonly number[], hard: readonly number[]) => {
  const cuts = [0, ...hard, at.length - 1];
  return (v: readonly number[]): Thread => {
    const legs = cuts.slice(1).map((b, i) => glide(at.slice(cuts[i]!, b + 1), v.slice(cuts[i]!, b + 1)));
    return (t) => {
      let i = 0;
      while (i < legs.length - 1 && t > at[cuts[i + 1]!]!) i++;
      return legs[i]!(t);
    };
  };
};
const dot = (a: V3, c: V3): number => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
const beside = (p: V3, x: V3, a: number, y: V3, c: number): V3 => [p[0] + x[0] * a + y[0] * c, p[1] + x[1] * a + y[1] * c, p[2] + x[2] * a + y[2] * c];

export interface Lines {
  at(u: number, v: number, out?: number): V3;
  n(u: number, v: number): V3;
  spot(u: number, v: number, out?: number, spin?: number): Spot3;
  skin(o: Omit<Weave, "flip"> & { out?: number }): Solid;
  part(to: (u: number, v: number) => V3): Lines;
}

export const surface = (raw: (u: number, v: number) => V3, flip: boolean): Lines => {
  const s = flip ? -1 : 1, e = 0.006;
  const n = (u: number, v: number): V3 => unit(cross(less(raw(u + e, v), raw(u - e, v)), less(raw(u, v + e), raw(u, v - e))).map((k) => k * s) as unknown as V3);
  const at = (u: number, v: number, out = 0): V3 => (out ? step(raw(u, v), n(u, v), out) : raw(u, v));
  return {
    at, n,
    spot: (u, v, out = 0, spin = 0) => {
      const m = n(u, v), up = less(raw(u, v - e), raw(u, v + e)), k = dot(up, m), rise = unit(step(up, m, -k)), side = cross(m, rise), c = Math.cos(spin), w = Math.sin(spin);
      const fore = beside([0, 0, 0], rise, c, side, w);
      return { at: at(u, v, out), n: m, fore, down: cross(m, fore) };
    },
    skin: ({ out = 0, ...o }) => patch((u, v) => at(u, v, out), { ...o, flip }),
    part: (to) => surface((u, v) => at(...to(u, v)), flip),
  };
};

export const lines = (grid: readonly (readonly V3[])[], o: { su?: readonly number[]; sv?: readonly number[]; ku?: readonly number[]; kv?: readonly number[]; flip?: boolean } = {}): Lines => {
  const nu = grid.length, nv = grid[0]!.length;
  const su = o.su ?? grid.map((_, i) => i / (nu - 1)), sv = o.sv ?? grid[0]!.map((_, j) => j / (nv - 1));
  const along = threads(su, o.ku ?? []), down = threads(sv, o.kv ?? []);
  const rows = grid[0]!.map((_, j) => [0, 1, 2].map((k) => along(grid.map((r) => r[j]![k]!))));
  const seen = new Map<number, Thread[]>();
  const raw = (u: number, v: number): V3 => {
    let t = seen.get(u);
    if (!t) seen.set(u, (t = [0, 1, 2].map((k) => down(rows.map((r) => r[k]!(u))))));
    return [t[0]!(v), t[1]!(v), t[2]!(v)];
  };
  if (o.flip !== undefined) return surface(raw, o.flip);
  const all = grid.flat(), mid = [0, 1, 2].map((k) => all.reduce((s, p) => s + p[k]!, 0) / all.length) as unknown as V3;
  const face = surface(raw, false);
  let lean = 0;
  for (const u of [0.12, 0.37, 0.63, 0.88]) for (const v of [0.15, 0.4, 0.6, 0.85]) lean += dot(face.n(u, v), less(raw(u, v), mid));
  return lean < 0 ? surface(raw, true) : face;
};

export interface Frame3 {
  at: V3;
  x: V3;
  y: V3;
}
export type Track = (s: number) => Frame3;
const area = (p: readonly V2[]): number => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - a[1] * p[(i + 1) % p.length]![0], 0);

export const moulding = (t: Track, section: readonly V2[], ts: readonly number[], inks: number | readonly number[], o: { ring?: boolean; w?: (s: number) => number } = {}): Solid => {
  const k = section.length, e = 0.01, cx = section.reduce((s, p) => s + p[0], 0) / k, cy = section.reduce((s, p) => s + p[1], 0) / k;
  const m = t(0.5), hand = dot(cross(m.x, m.y), less(t(0.505).at, t(0.495).at)) * area(section);
  return patch((u, v) => {
    const s = o.ring ? v : Math.min(1, Math.max(0, (v - e) / (1 - 2 * e))), q = (o.ring ? 1 : Math.max(0, Math.min(1, v / e, (1 - v) / e))) * (o.w?.(s) ?? 1);
    const w = (((u * k) % k) + k) % k, i = Math.floor(w), a = section[i]!, c = section[(i + 1) % k]!, f = t(s);
    return beside(f.at, f.x, cx + (mix(a[0], c[0], w - i) - cx) * q, f.y, cy + (mix(a[1], c[1], w - i) - cy) * q);
  }, {
    u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, 3]), v: o.ring ? ts.map((s): Stop => [s]) : [[0, 1], ...ts.map((s, i): Stop => [e + s * (1 - 2 * e), i === 0 || i === ts.length - 1 ? 3 : 0]), [1, 1]],
    ring: true, flip: hand < 0, ...(typeof inks === "number" ? { ink: () => inks } : { ink: (u: number) => inks[Math.min(k - 1, Math.floor(u * k))]! }),
  });
};

export const onto = (l: Lines, path: (s: number) => V2, out = 0): Track => (s) => {
  const e = 0.004, a = path(s - e), c = path(s + e), p = path(s), n = l.n(...p), d = less(l.at(...c), l.at(...a)), way = unit(step(d, n, -dot(d, n)));
  return { at: l.at(p[0], p[1], out), x: cross(n, way), y: n };
};
const bed = (h: number): number => Math.min(-0.02, h - 0.055);
export const bead = (l: Lines, path: (s: number) => V2, w: number, h: number, coat: number, o: { n?: number; out?: number; w?: (s: number) => number } = {}): Solid => moulding(onto(l, path, o.out), [[-w, bed(h)], [w, bed(h)], [w * 0.7, h], [-w * 0.7, h]], run(0, 1, o.n ?? 24).map((q) => q[0]), coat, o.w ? { w: o.w } : {});

export type Side = "top" | "foot" | "fore" | "aft";
export const brink = (l: Lines, side: Side, a = 0, c = 1): Track => (s) => {
  const t = mix(a, c, s), e = 0.012, [p, q]: [V2, V2] = side === "top" ? [[t, 0], [t, e]] : side === "foot" ? [[t, 1], [t, 1 - e]] : side === "fore" ? [[0, t], [e, t]] : [[1, t], [1 - e, t]];
  const at = l.at(...p), n = l.n(...p), d = less(at, l.at(...q));
  return { at, x: n, y: unit(step(d, n, -dot(d, n))) };
};
export const cap = (l: Lines, side: Side, coat: number, o: { t?: number; over?: number; high?: number; deep?: number; n?: number; from?: number; to?: number } = {}): Solid => {
  const t = o.t ?? 0.1, over = o.over ?? 0.03, high = o.high ?? 0.05, deep = o.deep ?? 0.05;
  return moulding(brink(l, side, o.from, o.to), [[over, -deep], [over, high * 0.5], [over - 0.02, high], [-t - over + 0.02, high], [-t - over, high * 0.5], [-t - over, -deep]], run(0, 1, o.n ?? 24).map((q) => q[0]), coat);
};

export const leaf = (l: Lines, a: V2, c: V2, w: number, h: number, coat: number, o: { bow?: number; out?: number; blunt?: number; n?: number; peak?: number } = {}): Solid => {
  const bow = o.bow ?? 0, d: V2 = [c[0] - a[0], c[1] - a[1]], blunt = o.blunt ?? 0.5, peak = o.peak ?? 0.45, n = o.n ?? 9;
  const t = onto(l, (s) => {
    const k = Math.min(1, Math.max(0, s)), b = bow * Math.sin(Math.PI * k);
    return [a[0] + d[0] * s - d[1] * b, a[1] + d[1] * s + d[0] * b];
  }, o.out ?? 0);
  const wide = (s: number): number => (s < peak ? blunt + (1 - blunt) * Math.sin((s / peak) * Math.PI / 2) : Math.cos(((s - peak) / (1 - peak)) * Math.PI / 2) ** 0.75);
  const sec: V2[] = [[-w, bed(h)], [w, bed(h)], [w * 0.96, h * 0.34], [0, h], [-w * 0.96, h * 0.34]], k = sec.length, m = t(0.5), hand = dot(cross(m.x, m.y), less(t(0.51).at, t(0.49).at));
  return patch((u, v) => {
    const s = Math.min(1, Math.max(0, v)), q = Math.max(0.02, wide(s)), i0 = (((u * k) % k) + k) % k, i = Math.floor(i0), p = sec[i]!, r = sec[(i + 1) % k]!, f = t(s);
    return beside(f.at, f.x, mix(p[0], r[0], i0 - i) * q, f.y, mix(p[1], r[1], i0 - i) * (0.35 + 0.65 * q));
  }, { u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, 3]), v: run(0, 1, n), ring: true, flip: hand < 0, ink: () => coat });
};

const GLYPH: Record<string, readonly (readonly V2[])[]> = {
  H: [[[0, 0], [0, 1]], [[0.62, 0], [0.62, 1]], [[0, 0.5], [0.62, 0.5]]],
  A: [[[0, 0], [0.36, 1], [0.72, 0]], [[0.13, 0.33], [0.59, 0.33]]],
  L: [[[0, 1], [0, 0], [0.52, 0]]],
  Y: [[[0, 1], [0.34, 0.46], [0.68, 1]], [[0.34, 0.46], [0.34, 0]]],
  R: [[[0, 0], [0, 1], [0.4, 1], [0.58, 0.88], [0.58, 0.62], [0.4, 0.5], [0, 0.5]], [[0.32, 0.5], [0.6, 0]]],
  D: [[[0, 0.02], [0, 1], [0.34, 1], [0.6, 0.78], [0.6, 0.22], [0.34, 0], [0, 0]]],
  V: [[[0, 1], [0.34, 0], [0.68, 1]]],
  E: [[[0.52, 0], [0, 0], [0, 1], [0.52, 1]], [[0, 0.5], [0.42, 0.5]]],
  K: [[[0, 0], [0, 1]], [[0.58, 1], [0.04, 0.44]], [[0.22, 0.62], [0.6, 0]]],
  O: [[[0.02, 0.78], [0.24, 1], [0.44, 1], [0.66, 0.78], [0.66, 0.22], [0.44, 0], [0.24, 0], [0.02, 0.22], [0.02, 0.8]]],
  G: [[[0.6, 0.82], [0.42, 1], [0.2, 1], [0, 0.78], [0, 0.22], [0.2, 0], [0.44, 0], [0.6, 0.18], [0.6, 0.46], [0.34, 0.46]]],
  2: [[[0, 0.76], [0.2, 1], [0.42, 1], [0.58, 0.82], [0.58, 0.64], [0, 0], [0.62, 0]]],
  3: [[[0.02, 0.86], [0.2, 1], [0.4, 1], [0.56, 0.84], [0.56, 0.68], [0.38, 0.54], [0.2, 0.54]], [[0.38, 0.54], [0.6, 0.36], [0.6, 0.16], [0.42, 0], [0.18, 0], [0, 0.14]]],
  4: [[[0.44, 0], [0.44, 1], [0, 0.32], [0.64, 0.32]]],
  5: [[[0.56, 1], [0.06, 1], [0.02, 0.56], [0.36, 0.62], [0.58, 0.44], [0.58, 0.18], [0.4, 0], [0.16, 0], [0, 0.12]]],
  6: [[[0.5, 1], [0.2, 0.84], [0.02, 0.5], [0.02, 0.2], [0.2, 0], [0.4, 0], [0.58, 0.18], [0.58, 0.38], [0.4, 0.56], [0.18, 0.56], [0.04, 0.44]]],
  7: [[[0, 1], [0.6, 1], [0.2, 0]]],
  8: [[[0.3, 0.54], [0.08, 0.66], [0.08, 0.86], [0.22, 1], [0.38, 1], [0.52, 0.86], [0.52, 0.66], [0.3, 0.54], [0, 0.36], [0, 0.16], [0.18, 0], [0.42, 0], [0.6, 0.16], [0.6, 0.36], [0.3, 0.54]]],
  9: [[[0.1, 0], [0.4, 0.16], [0.58, 0.5], [0.58, 0.8], [0.4, 1], [0.2, 1], [0.02, 0.82], [0.02, 0.62], [0.2, 0.44], [0.42, 0.44], [0.56, 0.56]]],
  0: [[[0, 0.78], [0.2, 1], [0.38, 1], [0.58, 0.78], [0.58, 0.22], [0.38, 0], [0.2, 0], [0, 0.22], [0, 0.8]]],
  1: [[[0, 0.76], [0.24, 1], [0.24, 0]]],
};
const span = (c: string): number => Math.max(...GLYPH[c]!.flat().map((p) => p[0]));
export const inscribe = (l: Lines, text: string, o: { u: number; v: number; h: number; w: number; high: number; gap?: number; out?: number; lean?: (x: number) => number }, coat: number): Solid => {
  const gap = o.gap ?? 0.28, full = ([...text].reduce((s, c) => s + span(c) + gap, 0) - gap) * o.h;
  let x = -full / 2;
  return add(...[...text].map((c) => {
    const w = span(c) * o.h, mid = x + w / 2, s = l.spot(o.u, o.v), right = cross([0, 1, 0], s.n), du = less(l.at(o.u + 0.01, o.v), l.at(o.u - 0.01, o.v)), rate = dot(du, right) / 0.02;
    x += w + gap * o.h;
    return lie(add(...GLYPH[c]!.map((line) => extrude(poly(strip(line.map(([p, q]): V2 => [w / 2 - p * o.h, (q - 0.5) * o.h]), () => o.w)), "y", -0.03, o.high))), l.spot(o.u + mid / rate, o.v + (o.lean?.(mid) ?? 0), o.out ?? 0));
  }).map((s) => paint(s, coat)));
};
const ribbon = (l: Lines, place: (x: number, y: number) => V2, line: readonly V2[], w: number, out: number, coat: number, shut: boolean): Solid => {
  const n = line.length, legs = shut ? n : n - 1, end = shut ? 0 : 0.02 / legs, h = 0.012;
  const way = (i: number): V2 => {
    const a = line[((i % n) + n) % n]!, c = line[(((i + 1) % n) + n) % n]!, k = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [(c[0] - a[0]) / k, (c[1] - a[1]) / k];
  };
  const side = line.map((_, i): V2 => {
    const a = way(shut ? i - 1 : Math.max(0, i - 1)), c = way(shut ? i : Math.min(n - 2, i)), k = Math.max(0.4, 1 + a[0] * c[0] + a[1] * c[1]);
    return [-(a[1] + c[1]) / k, (a[0] + c[0]) / k];
  });
  const sec: V2[] = [[-1, bed(h)], [1, bed(h)], [0.88, h], [-0.88, h]];
  const at = (u: number, v: number): V3 => {
    const q = shut ? 1 : Math.max(0, Math.min(1, v / end, (1 - v) / end)), s = shut ? ((v % 1) + 1) % 1 : Math.min(1, Math.max(0, (v - end) / (1 - 2 * end))), i = Math.min(legs - 1, Math.floor(s * legs)), t = s * legs - i;
    const a = line[i]!, c = line[(i + 1) % n]!, m = side[i]!, o = side[(i + 1) % n]!, k = (((u * 4) % 4) + 4) % 4, j = Math.floor(k), f = sec[j]!, g = sec[(j + 1) % 4]!, x = mix(f[0], g[0], k - j) * w * q;
    return l.at(...place(mix(a[0], c[0], t) + mix(m[0], o[0], t) * x, mix(a[1], c[1], t) + mix(m[1], o[1], t) * x), out + mix(bed(h) * 0.5, mix(f[1], g[1], k - j), q));
  };
  const v0 = 0.5 / legs, up = cross(less(at(0.63, v0), at(0.62, v0)), less(at(0.625, v0 + 0.004), at(0.625, v0 - 0.004)));
  const lap = (s: number): number => (shut ? s : end + s * (1 - 2 * end));
  const stops = Array.from({ length: legs * 2 + 1 }, (_, i): Stop => [lap(i / legs / 2), i % 2 || shut ? 0 : 3]);
  return patch(at, { u: [0, 1, 2, 3, 4].map((i): Stop => [i / 4, 3]), v: shut ? stops : [[0, 1], ...stops, [1, 1]], ring: true, flip: dot(up, l.n(...place(line[0]![0], line[0]![1]))) < 0, ink: () => coat });
};
export const brushed = (l: Lines, text: string, o: { u: number; v: number; h: number; w: number; gap?: number; out?: number }, coat: number): Solid => {
  const gap = o.gap ?? 0.3, full = ([...text].reduce((s, c) => s + span(c) + gap, 0) - gap) * o.h, n = l.n(o.u, o.v), right = unit(cross([0, 1, 0], n)), rise = unit(cross(n, right));
  const du = less(l.at(o.u + 0.01, o.v), l.at(o.u - 0.01, o.v)), dv = less(l.at(o.u, o.v + 0.01), l.at(o.u, o.v - 0.01)), a = dot(du, right) / 0.02, c0 = dot(du, rise) / 0.02, b0 = dot(dv, right) / 0.02, d = dot(dv, rise) / 0.02, det = a * d - b0 * c0;
  const place = (x: number, y: number): V2 => [o.u + (d * x - b0 * y) / det, o.v + (a * y - c0 * x) / det];
  const around = (c: number): number => Math.sign(c) * Math.abs(c) ** 0.72;
  let x = -full / 2;
  return add(...[...text].flatMap((c) => {
    const from = x;
    x += (span(c) + gap) * o.h;
    if (c === "0") return [ribbon(l, place, Array.from({ length: 20 }, (_, i): V2 => [from + (0.29 + 0.29 * around(Math.sin((i / 20) * 2 * Math.PI))) * o.h, 0.5 * around(Math.cos((i / 20) * 2 * Math.PI)) * o.h]), o.w, o.out ?? 0.03, coat, true)];
    return GLYPH[c]!.map((line) => {
      const p = line.map(([q, y]): V2 => [from + q * o.h, (y - 0.5) * o.h]), tip = (i: number, j: number): V2 => {
        const k = (o.w * 0.9) / Math.hypot(p[i]![0] - p[j]![0], p[i]![1] - p[j]![1]);
        return [p[i]![0] + (p[i]![0] - p[j]![0]) * k, p[i]![1] + (p[i]![1] - p[j]![1]) * k];
      };
      return ribbon(l, place, [tip(0, 1), ...p.slice(1, -1), tip(p.length - 1, p.length - 2)], o.w, o.out ?? 0.03, coat, false);
    });
  }));
};

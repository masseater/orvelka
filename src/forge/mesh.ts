import { ShapeUtils, Vector2 } from "three";
import { mixv } from "#/math.ts";
import { cross, dot, sub, type V2, type V3 } from "#/vec.ts";

export type Axis = "x" | "y" | "z";

export interface Mesh {
  pos: number[];
  idx: number[];
  nor: number[];
  mat: number[];
  ridge: number[];
}

export interface Detail {
  level: number;
  tol: number;
}

export interface Edge {
  p: V2;
  q: V2;
  n: V2;
  m: V2;
  ridge: number;
}
export type Loop = readonly Edge[];
export type Dist = (x: number, y: number, z: number) => number;
export type Plane = readonly [number, number, number, number];

export const empty = (): Mesh => ({ pos: [], idx: [], nor: [], mat: [], ridge: [] });

export class Pen {
  mesh = empty();
  private spots = new Map<string, number>();

  dot(p: V3): number {
    const key = `${Math.round(p[0] * 2e5)},${Math.round(p[1] * 2e5)},${Math.round(p[2] * 2e5)}`;
    let i = this.spots.get(key);
    if (i === undefined) {
      i = this.mesh.pos.length / 3;
      this.spots.set(key, i);
      this.mesh.pos.push(p[0], p[1], p[2]);
    }
    return i;
  }

  face(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, ridge = 0, mat = -1): void {
    const i = this.dot(a),
      j = this.dot(b),
      k = this.dot(c);
    if (i === j || j === k || k === i) return;
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    const l = x * x + y * y + z * z;
    if (l < 1e-16) return;
    const s =
      x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]);
    const { idx, nor } = this.mesh;
    if (s >= 0) {
      idx.push(i, j, k);
      nor.push(...na, ...nb, ...nc);
    } else {
      idx.push(i, k, j);
      nor.push(...na, ...nc, ...nb);
    }
    this.mesh.mat.push(mat);
    this.mesh.ridge.push(ridge);
  }

  quad(a: V3, b: V3, c: V3, d: V3, na: V3, nb: V3, nc: V3, nd: V3, ridge = 0, mat = -1): void {
    this.face(a, b, c, na, nb, nc, ridge, mat);
    this.face(a, c, d, na, nc, nd, ridge, mat);
  }
}

export const sides = (r: number, tol: number, least: number): number =>
  r <= tol * 1.02
    ? least
    : Math.max(least, Math.min(96, Math.ceil(Math.PI / Math.acos(1 - tol / r) - 0.25)));
const least = (level: number): number => (level === 0 ? 6 : level === 1 ? 5 : 4);

const unit2 = (x: number, y: number): V2 => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const unit3 = (x: number, y: number, z: number): V3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const area2 = (p: readonly V2[]): number =>
  p.reduce((s, a, i) => {
    const b = p[(i + 1) % p.length]!;
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2;

function sift(
  p: readonly V2[],
  soft: readonly boolean[],
  tol: number,
): { p: V2[]; soft: boolean[] } {
  const count = p.length;
  if (count < 8) return { p: p.slice(), soft: soft.slice() };
  const dir = (i: number): V2 => {
    const a = p[(i + count) % count]!,
      b = p[(i + 1 + count) % count]!;
    return unit2(b[0] - a[0], b[1] - a[1]);
  };
  const near = Math.cos((28 * Math.PI) / 180);
  const held = p.map((_, i) => {
    const a = dir(i - 1),
      b = dir(i);
    return soft[i]! || a[0] * b[0] + a[1] * b[1] < near;
  });
  let first = held.indexOf(true);
  if (first < 0) {
    held[0] = true;
    let far = 0,
      best = 0;
    p.forEach((q, i) => {
      const d = Math.hypot(q[0] - p[0]![0], q[1] - p[0]![1]);
      if (d > far) {
        far = d;
        best = i;
      }
    });
    held[best] = true;
    first = 0;
  }
  const keep = held.slice();
  const walk = (a: number, b: number): void => {
    if (b - a < 2) return;
    const p0 = p[a % count]!,
      p1 = p[b % count]!;
    const ex = p1[0] - p0[0],
      ey = p1[1] - p0[1],
      l = ex * ex + ey * ey;
    let far = 0,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const q = p[i % count]!;
      const t = l ? Math.max(0, Math.min(1, ((q[0] - p0[0]) * ex + (q[1] - p0[1]) * ey) / l)) : 0;
      const d = Math.hypot(q[0] - p0[0] - ex * t, q[1] - p0[1] - ey * t);
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far <= tol) return;
    keep[at % count] = true;
    walk(a, at);
    walk(at, b);
  };
  let last = first;
  for (let i = first + 1; i <= first + count; i++)
    if (held[i % count]) {
      walk(last, i);
      last = i;
    }
  return { p: p.filter((_, i) => keep[i]), soft: soft.filter((_, i) => keep[i]) };
}

export function loopOf(points: readonly V2[], flags: readonly boolean[], tol: number): Loop {
  const ccw = area2(points) >= 0;
  const s = sift(
    ccw ? points : points.slice().reverse(),
    ccw ? flags : flags.slice().reverse(),
    tol * 0.6,
  );
  return edged(s.p, s.soft);
}

function edged(p: readonly V2[], soft: readonly boolean[], fixed = false): Edge[] {
  const count = p.length;
  const len: number[] = [],
    g: V2[] = [];
  for (let i = 0; i < count; i++) {
    const a = p[i]!,
      b = p[(i + 1) % count]!;
    len.push(Math.hypot(b[0] - a[0], b[1] - a[1]));
    g.push(unit2(b[1] - a[1], a[0] - b[0]));
  }
  const out: Edge[] = p.map((a, i) => ({
    p: a,
    q: p[(i + 1) % count]!,
    n: g[i]!,
    m: g[i]!,
    ridge: 0,
  }));
  const bend = (a: V2, b: V2): number =>
    Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * (180 / Math.PI);
  const smooth: boolean[] = [];
  for (let i = 0; i < count; i++) {
    const h = (i + count - 1) % count;
    const turn = Math.abs(bend(g[h]!, g[i]!));
    smooth[i] = fixed ? soft[i]! : soft[i] ? turn < 100 : turn < 20;
    if (!smooth[i]) continue;
    const n =
      len[h]! > 2.5 * len[i]!
        ? g[h]!
        : len[i]! > 2.5 * len[h]!
          ? g[i]!
          : unit2(g[h]![0] + g[i]![0], g[h]![1] + g[i]![1]);
    out[h]!.m = n;
    out[i]!.n = n;
  }
  const over = (v: V2, q: V2): V2 => {
    const k = 2 * (v[0] * q[0] + v[1] * q[1]);
    return [q[0] * k - v[0], q[1] * k - v[1]];
  };
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count,
      e = out[i]!;
    if (soft[j] && smooth[j] && !smooth[i]) e.n = over(e.m, g[i]!);
    else if (soft[i] && smooth[i] && !smooth[j]) e.m = over(e.n, g[i]!);
  }
  for (let i = 0; i < count; i++) {
    const h = (i + count - 1) % count;
    if (len[i]! >= 0.11 || len[h]! < 0.03) continue;
    let run = 0,
      k = i,
      n = 0;
    while (n < count && len[k]! < 0.11 && run + len[k]! < 0.15) {
      run += len[k]!;
      k = (k + 1) % count;
      n++;
    }
    if (n === 0 || n >= count - 1 || len[h]! < run * 0.8 || len[k]! < run * 0.8) continue;
    const turn = bend(g[h]!, g[k]!);
    if (turn < 44 && n > 1) continue;
    if (
      n === 1 &&
      !smooth[i] &&
      !smooth[k] &&
      Math.abs(bend(g[h]!, g[i]!)) < 56 &&
      Math.abs(bend(g[i]!, g[k]!)) < 56
    ) {
      out[i]!.n = g[h]!;
      out[i]!.m = g[k]!;
    }
    if (turn >= 44) for (let j = 0; j < n; j++) out[(i + j) % count]!.ridge = turn < 64 ? 136 : 255;
  }
  return out;
}

export function rounded(r: number, x: number, y: number, d: number): Loop {
  const n = sides(r, d, 5);
  const at = (i: number): V2 => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)];
  return Array.from({ length: n }, (_, i) => {
    const a = at(i),
      b = at(i + 1);
    return {
      p: [x + a[0] * r, y + a[1] * r],
      q: [x + b[0] * r, y + b[1] * r],
      n: a,
      m: b,
      ridge: 0,
    };
  });
}

export function signed(loops: readonly Loop[], x: number, y: number): number {
  let d = 1e18,
    s = 1;
  for (const l of loops)
    for (const { p, q } of l) {
      const wx = x - p[0],
        wy = y - p[1],
        ex = q[0] - p[0],
        ey = q[1] - p[1];
      const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / Math.max(1e-18, ex * ex + ey * ey)));
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      const a = wy >= 0,
        b = wy < ey,
        c = ex * wy > ey * wx;
      if (a ? b && c : !b && !c) s = -s;
    }
  return s * Math.sqrt(d);
}

const spun = (axis: Axis, r: number, c: number, s: number, h: number): V3 =>
  axis === "x" ? [h, r * c, r * s] : axis === "y" ? [r * c, h, r * s] : [r * c, r * s, h];

export function revolve(loops: readonly Loop[], axis: Axis, d: Detail): Mesh {
  const pen = new Pen();
  let big = 0;
  for (const l of loops) for (const e of l) big = Math.max(big, e.p[0], e.q[0]);
  const n = sides(big, d.level > 1 ? Math.min(d.tol, 0.13 / big) : d.tol, least(d.level));
  const c = Array.from({ length: n * 2 + 1 }, (_, i) => Math.cos((i / n) * Math.PI)),
    s = Array.from({ length: n * 2 + 1 }, (_, i) => Math.sin((i / n) * Math.PI));
  for (const l of loops)
    for (const e of l) {
      let { p, q, n: np, m: nq } = e;
      if (p[0] < 1e-5 && q[0] < 1e-5) continue;
      if (p[0] < 0 || q[0] < 0) {
        const t = p[0] / (p[0] - q[0]);
        const at: V2 = [0, p[1] + (q[1] - p[1]) * t],
          mid = unit2(np[0] + (nq[0] - np[0]) * t, np[1] + (nq[1] - np[1]) * t);
        if (p[0] < 0) {
          p = at;
          np = mid;
        } else {
          q = at;
          nq = mid;
        }
      }
      for (let i = 0; i < n; i++) {
        const a = i * 2,
          b = a + 2,
          m = a + 1;
        const at = (v: V2, k: number): V3 => spun(axis, v[0], c[k]!, s[k]!, v[1]);
        if (p[0] < 1e-5)
          pen.face(at(p, a), at(q, a), at(q, b), at(np, m), at(nq, a), at(nq, b), e.ridge);
        else if (q[0] < 1e-5)
          pen.face(at(p, a), at(p, b), at(q, a), at(np, a), at(np, b), at(nq, m), e.ridge);
        else
          pen.quad(
            at(p, a),
            at(p, b),
            at(q, b),
            at(q, a),
            at(np, a),
            at(np, b),
            at(nq, b),
            at(nq, a),
            e.ridge,
          );
      }
    }
  return pen.mesh;
}

export function sphere(a: number, b: number, c: number, d: Detail): Mesh {
  const r = Math.max(a, b, c);
  const n = sides(r, d.tol, least(d.level)),
    m = Math.max(3, Math.ceil(n / 2));
  const line: Edge[] = [];
  const at = (i: number): V2 => [Math.sin((i / m) * Math.PI), -Math.cos((i / m) * Math.PI)];
  for (let i = 0; i < m; i++)
    line.push({
      p: i ? at(i) : [0, -1],
      q: i + 1 < m ? at(i + 1) : [0, 1],
      n: at(i),
      m: at(i + 1),
      ridge: 0,
    });
  const mesh = revolve([line], "y", { level: d.level, tol: d.tol / r });
  return affine(mesh, [a, 0, 0, 0, b, 0, 0, 0, c], [0, 0, 0]);
}

export interface SweepOptions {
  end?: number;
  pitch?: number;
  amp?: number;
  closed?: boolean;
}

const strays = (path: readonly V3[], a: number, b: number): ((i: number) => number) => {
  const p = path[a]!,
    e = sub(path[b]!, p),
    l = dot(e, e);
  return (i) => {
    const w = sub(path[i]!, p),
      t = l ? Math.max(0, Math.min(1, dot(w, e) / l)) : 0;
    return Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t);
  };
};

export function thin(
  keep: Set<number>,
  from: number,
  to: number,
  tol: number,
  stray: (a: number, b: number) => (i: number) => number,
): void {
  if (to - from < 2) return;
  const off = stray(from, to);
  let far = 0,
    at = -1;
  for (let i = from + 1; i < to; i++) {
    const d = off(i);
    if (d > far) {
      far = d;
      at = i;
    }
  }
  if (far <= tol) return;
  keep.add(at);
  thin(keep, from, at, tol, stray);
  thin(keep, at, to, tol, stray);
}

function straighten(path: readonly V3[], tol: number): number[] {
  const last = path.length - 1,
    keep = new Set([0, last]);
  thin(keep, 0, last, tol, (a, b) => strays(path, a, b));
  return [...keep].sort((a, b) => a - b);
}

export function swept(points: readonly V3[], r: number, o: SweepOptions, d: Detail): Mesh {
  const pen = new Pen();
  let path = points.filter((p, i) => !i || Math.hypot(...sub(p, points[i - 1]!)) > 1e-6);
  if (path.length < 2) return pen.mesh;
  const end = o.end ?? r;
  const run = [0];
  for (let i = 1; i < path.length; i++)
    run.push(run[i - 1]! + Math.hypot(...sub(path[i]!, path[i - 1]!)));
  const total = run.at(-1)!;
  let at = straighten(path, d.tol * 0.6).map((i) => ({ p: path[i]!, s: run[i]! }));
  const waves = o.pitch && d.level === 0 ? o.pitch : 0;
  if (waves) {
    const step = waves / 4,
      count = Math.max(4, Math.round(total / step));
    const old = at;
    let k = 0;
    at = Array.from({ length: count + 1 }, (_, i) => {
      const s = (total * i) / count;
      while (k + 2 < old.length && s > old[k + 1]!.s) k++;
      const a = old[k]!,
        b = old[k + 1]!;
      return { p: mixv(a.p, b.p, (s - a.s) / Math.max(1e-9, b.s - a.s)), s };
    });
  }
  path = at.map((q) => q.p);
  const big = Math.max(r, end);
  const n = sides(big, d.tol, big < 0.05 ? least(d.level) - 1 : least(d.level));
  const wide = (s: number): number =>
    r +
    ((end - r) * s) / total -
    (waves ? (o.amp ?? 0.03) * Math.cos((s * Math.PI * 2) / waves) : 0);
  const lean = (s: number): number =>
    (end - r) / total +
    (waves ? (((o.amp ?? 0.03) * Math.PI * 2) / waves) * Math.sin((s * Math.PI * 2) / waves) : 0);
  const count = path.length;
  const dirs = path.slice(1).map((p, i) => {
    const e = sub(p, path[i]!);
    return unit3(...e);
  });
  const rings: { at: V3; t: V3; r: number; k: number }[] = [];
  const limit = d.level === 0 ? 0.62 : 1.1;
  const joint = (p: V3, a: V3, b: V3, s: number): void => {
    const turn = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    const w = wide(s),
      k = lean(s);
    if (turn < 0.42) {
      rings.push({
        at: p,
        t: unit3(a[0] + b[0], a[1] + b[1], a[2] + b[2]),
        r: w / Math.cos(turn / 2) ** 0.5,
        k,
      });
      return;
    }
    const steps = Math.max(1, Math.ceil(turn / limit));
    for (let i = 0; i <= steps; i++) {
      const q = i / steps,
        u = Math.sin((1 - q) * turn),
        v = Math.sin(q * turn);
      rings.push({
        at: p,
        t:
          turn > 3.1
            ? q < 0.5
              ? a
              : b
            : unit3(a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v),
        r: w,
        k,
      });
    }
  };
  if (o.closed)
    for (let i = 0; i + 1 < count; i++)
      joint(path[i]!, dirs[(i + count - 2) % (count - 1)]!, dirs[i]!, at[i]!.s);
  else {
    rings.push({ at: path[0]!, t: dirs[0]!, r: wide(0), k: lean(0) });
    for (let i = 1; i + 1 < count; i++) joint(path[i]!, dirs[i - 1]!, dirs[i]!, at[i]!.s);
    rings.push({ at: path[count - 1]!, t: dirs[count - 2]!, r: wide(total), k: lean(total) });
  }
  const t0 = rings[0]!.t;
  let u = unit3(...cross(Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t0));
  const frames = rings.map(({ t }) => {
    const k = dot(u, t);
    u = unit3(u[0] - t[0] * k, u[1] - t[1] * k, u[2] - t[2] * k);
    return { u, v: cross(t, u) };
  });
  const out = (i: number, j: number): V3 => {
    const a = (j / n) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      f = frames[i]!;
    return [f.u[0] * c + f.v[0] * s, f.u[1] * c + f.v[1] * s, f.u[2] * c + f.v[2] * s];
  };
  const spot = (i: number, j: number, k = 1, push = 0): V3 => {
    const q = rings[i]!,
      w = out(i, j);
    return [
      q.at[0] + w[0] * q.r * k + q.t[0] * push,
      q.at[1] + w[1] * q.r * k + q.t[1] * push,
      q.at[2] + w[2] * q.r * k + q.t[2] * push,
    ];
  };
  const way = (i: number, j: number): V3 => {
    const q = rings[i]!,
      w = out(i, j);
    return unit3(w[0] - q.t[0] * q.k, w[1] - q.t[1] * q.k, w[2] - q.t[2] * q.k);
  };
  const bands = o.closed ? rings.length : rings.length - 1;
  for (let i = 0; i < bands; i++) {
    const h = (i + 1) % rings.length;
    for (let j = 0; j < n; j++)
      pen.quad(
        spot(i, j),
        spot(i, j + 1),
        spot(h, j + 1),
        spot(h, j),
        way(i, j),
        way(i, j + 1),
        way(h, j + 1),
        way(h, j),
      );
  }
  if (!o.closed)
    for (const [i, sign] of [
      [0, -1],
      [rings.length - 1, 1],
    ] as const) {
      const q = rings[i]!;
      const rows = d.level === 0 ? (q.r > 0.09 ? Math.max(2, Math.round(n / 4)) : 2) : 1;
      const tip: V3 = [
        q.at[0] + q.t[0] * sign * q.r * (rows > 1 ? 1 : 0.7),
        q.at[1] + q.t[1] * sign * q.r * (rows > 1 ? 1 : 0.7),
        q.at[2] + q.t[2] * sign * q.r * (rows > 1 ? 1 : 0.7),
      ];
      const cap = (j: number, row: number): V3 => {
        const a = (row / rows) * (Math.PI / 2);
        return spot(i, j, Math.cos(a), Math.sin(a) * q.r * sign);
      };
      const nor = (j: number, row: number): V3 => {
        const a = (row / rows) * (Math.PI / 2),
          w = out(i, j),
          c = Math.cos(a),
          s = Math.sin(a) * sign;
        return [w[0] * c + q.t[0] * s, w[1] * c + q.t[1] * s, w[2] * c + q.t[2] * s];
      };
      const top: V3 = [q.t[0] * sign, q.t[1] * sign, q.t[2] * sign];
      for (let j = 0; j < n; j++)
        for (let row = 0; row < rows; row++) {
          if (row + 1 === rows)
            pen.face(cap(j, row), cap(j + 1, row), tip, nor(j, row), nor(j + 1, row), top);
          else
            pen.quad(
              cap(j, row),
              cap(j + 1, row),
              cap(j + 1, row + 1),
              cap(j, row + 1),
              nor(j, row),
              nor(j + 1, row),
              nor(j + 1, row + 1),
              nor(j, row + 1),
            );
        }
    }
  return pen.mesh;
}

const placed = (axis: Axis, u: number, v: number, w: number): V3 =>
  axis === "x" ? [w, v, u] : axis === "y" ? [u, w, v] : [u, v, w];

function inset(loops: readonly Loop[], t: number): V2[][] | null {
  const out: V2[][] = [];
  for (const l of loops) {
    const n = l.length;
    const g = l.map((e) => unit2(e.q[1] - e.p[1], e.p[0] - e.q[0]));
    const sign = l.map((e, i) =>
      g[i]![0] * (e.n[0] + e.m[0]) + g[i]![1] * (e.n[1] + e.m[1]) >= 0 ? 1 : -1,
    );
    const pts = l.map((e, i): V2 => {
      const h = (i + n - 1) % n;
      const a: V2 = [g[h]![0] * sign[h]!, g[h]![1] * sign[h]!],
        b: V2 = [g[i]![0] * sign[i]!, g[i]![1] * sign[i]!];
      const k = 1 + a[0] * b[0] + a[1] * b[1];
      if (k < 0.25) return [Number.NaN, 0];
      return [e.p[0] - (t * (a[0] + b[0])) / k, e.p[1] - (t * (a[1] + b[1])) / k];
    });
    for (let i = 0; i < n; i++) {
      const a = pts[i]!,
        b = pts[(i + 1) % n]!,
        e = l[i]!;
      if (
        Number.isNaN(a[0]) ||
        (b[0] - a[0]) * (e.q[0] - e.p[0]) + (b[1] - a[1]) * (e.q[1] - e.p[1]) <= 0
      )
        return null;
      if (signed(loops, a[0], a[1]) > -t * 0.7) return null;
    }
    out.push(pts);
  }
  return out;
}

export function extruded(
  loops: readonly Loop[],
  axis: Axis,
  lo: number,
  hi: number,
  c: number,
  d: Detail,
): Mesh | null {
  const pen = new Pen();
  let cut = Math.min(Math.abs(c), (hi - lo) / 2 - 1e-4);
  if (cut * 0.707 < d.tol) cut = 0;
  let inner: V2[][] | null = null;
  if (cut > 0) {
    for (let k = 0; k < 4 && !inner; k++) {
      inner = inset(loops, cut);
      if (!inner) cut *= 0.7;
    }
    if (!inner) return null;
  }
  const up: V3 = placed(axis, 0, 0, 1),
    down: V3 = placed(axis, 0, 0, -1);
  const wide = cut > 0.12;
  loops.forEach((l, q) =>
    l.forEach((e, i) => {
      const a = placed(axis, e.n[0], e.n[1], 0),
        b = placed(axis, e.m[0], e.m[1], 0);
      const at = (p: V2, w: number): V3 => placed(axis, p[0], p[1], w);
      pen.quad(
        at(e.p, lo + cut),
        at(e.q, lo + cut),
        at(e.q, hi - cut),
        at(e.p, hi - cut),
        a,
        b,
        b,
        a,
        e.ridge,
      );
      if (!inner) return;
      const s = inner[q]![i]!,
        t = inner[q]![(i + 1) % l.length]!;
      const mid = (n: V3, w: V3): V3 => unit3(n[0] + w[0], n[1] + w[1], n[2] + w[2]);
      if (wide) {
        pen.quad(
          at(e.p, hi - cut),
          at(e.q, hi - cut),
          at(t, hi),
          at(s, hi),
          mid(a, up),
          mid(b, up),
          mid(b, up),
          mid(a, up),
        );
        pen.quad(
          at(e.p, lo + cut),
          at(e.q, lo + cut),
          at(t, lo),
          at(s, lo),
          mid(a, down),
          mid(b, down),
          mid(b, down),
          mid(a, down),
        );
      } else {
        pen.quad(at(e.p, hi - cut), at(e.q, hi - cut), at(t, hi), at(s, hi), a, b, up, up, 255);
        pen.quad(at(e.p, lo + cut), at(e.q, lo + cut), at(t, lo), at(s, lo), a, b, down, down, 255);
      }
    }),
  );
  const rings = loops.map((l, q) => l.map((e, i) => inner?.[q]![i] ?? e.p));
  for (const [tops, w, n] of [
    [rings, hi, up],
    [rings, lo, down],
  ] as const)
    lid(pen, tops, (p) => placed(axis, p[0], p[1], w), n);
  return pen.mesh;
}

function lid(
  pen: Pen,
  rings: readonly (readonly V2[])[],
  at: (p: V2) => V3,
  n: V3,
  mat = -1,
): void {
  const holds = (r: readonly V2[], p: V2): boolean => {
    let s = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[i]!,
        b = r[(i + 1) % r.length]!;
      if (
        a[1] > p[1] !== b[1] > p[1] &&
        p[0] < a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])
      )
        s = !s;
    }
    return s;
  };
  const depth = rings.map((r, i) => rings.filter((o, j) => i !== j && holds(o, r[0]!)).length);
  rings.forEach((r, i) => {
    if (depth[i]! % 2) return;
    const holes = rings.filter((o, j) => j !== i && depth[j] === depth[i]! + 1 && holds(r, o[0]!));
    const all = [r, ...holes].flat();
    const vec = (l: readonly V2[]): Vector2[] => l.map((p) => new Vector2(p[0], p[1]));
    for (const t of ShapeUtils.triangulateShape(vec(r), holes.map(vec)))
      pen.face(at(all[t[0]!]!), at(all[t[1]!]!), at(all[t[2]!]!), n, n, n, 0, mat);
  });
}

export interface Tier {
  w: number;
  p: readonly V2[];
  up: readonly V2[];
  down?: readonly V2[];
}

const bendAt = (p: readonly V2[], i: number): number => {
  const n = p.length,
    a = p[(i + n - 1) % n]!,
    b = p[i]!,
    c = p[(i + 1) % n]!;
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    vx = c[0] - b[0],
    vy = c[1] - b[1];
  if (Math.hypot(ux, uy) < 1e-6 || Math.hypot(vx, vy) < 1e-6) return 0;
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * (180 / Math.PI);
};

export function lofted(
  tiers: readonly Tier[],
  hard: readonly boolean[],
  axis: Axis,
  c: number,
  d: Detail,
  veil: readonly boolean[] | null = null,
  ink: readonly number[] | null = null,
  ends = -1,
): Mesh {
  const pen = new Pen();
  const count = hard.length;
  const wide = tiers.reduce((a, t) => (Math.abs(area2(t.p)) > Math.abs(area2(a.p)) ? t : a));
  const ccw = area2(wide.p) >= 0;
  const order = Array.from({ length: count }, (_, i) => (ccw ? i : count - 1 - i));
  let rows = tiers.map((t) => ({
    w: t.w,
    p: order.map((i) => t.p[i]!),
    up: order.map((i) => t.up[i]!),
    down: order.map((i) => (t.down ?? t.up)[i]!),
  }));
  const crease = order.map((i, k) => hard[i]! && rows.some((r) => bendAt(r.p, k) > 18));
  const keep = new Set<number>(),
    side = (k: number): number => (ccw ? k % count : (count * 2 - 2 - (k % count)) % count);
  crease.forEach((v, k) => {
    if (v || (ink && ink[side(k)] !== ink[side(k + count - 1)])) keep.add(k);
  });
  if (keep.size < 2) {
    const first = keep.size ? [...keep][0]! : 0;
    keep.add(first);
    let far = 0,
      best = (first + Math.floor(count / 2)) % count;
    for (let k = 0; k < count; k++) {
      const l = Math.max(
        ...rows.map((r) => Math.hypot(r.p[k]![0] - r.p[first]![0], r.p[k]![1] - r.p[first]![1])),
      );
      if (l > far) {
        far = l;
        best = k;
      }
    }
    keep.add(best);
  }
  const tol = d.tol * 0.6;
  const walk = (a: number, b: number): void => {
    if (b - a < 2) return;
    let far = 0,
      at = -1;
    for (let k = a + 1; k < b; k++) {
      let dev = 0;
      for (const { p } of rows) {
        const p0 = p[a % count]!,
          p1 = p[b % count]!,
          q = p[k % count]!;
        const ex = p1[0] - p0[0],
          ey = p1[1] - p0[1],
          l = ex * ex + ey * ey;
        const t = l ? Math.max(0, Math.min(1, ((q[0] - p0[0]) * ex + (q[1] - p0[1]) * ey) / l)) : 0;
        dev = Math.max(dev, Math.hypot(q[0] - p0[0] - ex * t, q[1] - p0[1] - ey * t));
      }
      if (dev > far) {
        far = dev;
        at = k;
      }
    }
    if (far <= tol) return;
    keep.add(at % count);
    walk(a, at);
    walk(at, b);
  };
  const posts = [...keep].sort((a, b) => a - b);
  posts.forEach((a, i) => walk(a, i + 1 < posts.length ? posts[i + 1]! : posts[0]! + count));
  const used = [...keep].sort((a, b) => a - b);
  if (used.length < 3) return pen.mesh;
  const soft = used.map((k) => !crease[k]);
  rows = rows.map((r) => ({
    w: r.w,
    p: used.map((k) => r.p[k]!),
    up: used.map((k) => r.up[k]!),
    down: used.map((k) => r.down[k]!),
  }));
  const n = used.length;
  const seen = used.map((a, i) => {
    if (!veil) return true;
    const b = i + 1 < n ? used[i + 1]! : used[0]! + count;
    for (let k = a; k < b; k++) if (!veil[side(k)]) return true;
    return false;
  });
  const mats = used.map((a) => ink?.[side(a)] ?? -1);
  const top = rows.length - 1,
    span = rows[top]!.w - rows[0]!.w;
  let cut = Math.min(
    Math.abs(c),
    span / 3,
    (rows[1]!.w - rows[0]!.w) * 0.8,
    (rows[top]!.w - rows[top - 1]!.w) * 0.8,
  );
  if (cut * 0.707 < d.tol) cut = 0;
  const loops = rows.map((r) => edged(r.p, soft, true));
  const lean = (e: V2, g: V2): V3 =>
    unit3(...placed(axis, e[0], e[1], -(e[0] * g[0] + e[1] * g[1])));
  const at = (p: V2, w: number): V3 => placed(axis, p[0], p[1], w);
  const caps = [0, top].map((i) => {
    let k = cut,
      inner: V2[] | null = null;
    for (let q = 0; q < 4 && k > 0 && !inner; q++) {
      inner = inset([loops[i]!], k)?.[0] ?? null;
      if (!inner) k *= 0.7;
    }
    if (!inner || k * 0.707 < d.tol) return { i, k: 0, inner: rows[i]!.p, outer: rows[i]!.p };
    const near = rows[i ? top - 1 : 1]!,
      t = k / Math.abs(near.w - rows[i]!.w),
      r = rows[i]!,
      slope = i ? r.down : r.up;
    const outer = r.p.map((p, j): V2 => {
      const s = i ? -k : k,
        u = p[0] + slope[j]![0] * s,
        v = p[1] + slope[j]![1] * s;
      return t < 0.3
        ? [u, v]
        : [p[0] + (near.p[j]![0] - p[0]) * t, p[1] + (near.p[j]![1] - p[1]) * t];
    });
    return { i, k, inner, outer };
  });
  const ringAt = (i: number): { p: readonly V2[]; w: number } =>
    i === 0
      ? { p: caps[0]!.outer, w: rows[0]!.w + caps[0]!.k }
      : i === top
        ? { p: caps[1]!.outer, w: rows[top]!.w - caps[1]!.k }
        : { p: rows[i]!.p, w: rows[i]!.w };
  for (let i = 0; i < top; i++) {
    const a = ringAt(i),
      b = ringAt(i + 1),
      la = loops[i]!,
      lb = loops[i + 1]!,
      ra = rows[i]!,
      rb = rows[i + 1]!;
    for (let j = 0; j < n; j++) {
      if (!seen[j]) continue;
      const k = (j + 1) % n;
      const p = at(a.p[j]!, a.w),
        q = at(a.p[k]!, a.w),
        r = at(b.p[k]!, b.w),
        s = at(b.p[j]!, b.w);
      const np = lean(la[j]!.n, ra.up[j]!),
        nq = lean(la[j]!.m, ra.up[k]!),
        nr = lean(lb[j]!.m, rb.down[k]!),
        ns = lean(lb[j]!.n, rb.down[j]!);
      const ridge = Math.min(la[j]!.ridge, lb[j]!.ridge);
      if (Math.hypot(...sub(p, r)) <= Math.hypot(...sub(q, s))) {
        pen.face(p, q, r, np, nq, nr, ridge, mats[j]!);
        pen.face(p, r, s, np, nr, ns, ridge, mats[j]!);
      } else {
        pen.face(p, q, s, np, nq, ns, ridge, mats[j]!);
        pen.face(q, r, s, nq, nr, ns, ridge, mats[j]!);
      }
    }
  }
  if (!veil)
    caps.forEach(({ i, k, inner, outer }, end) => {
      const face = placed(axis, 0, 0, end ? 1 : -1),
        w = rows[i]!.w;
      if (k > 0)
        for (let j = 0; j < n; j++) {
          const q = (j + 1) % n,
            l = loops[i]![j]!,
            g = end ? rows[i]!.down : rows[i]!.up;
          const wo = end ? w - k : w + k,
            na = lean(l.n, g[j]!),
            nb = lean(l.m, g[q]!);
          pen.quad(
            at(outer[j]!, wo),
            at(outer[q]!, wo),
            at(inner[q]!, w),
            at(inner[j]!, w),
            na,
            nb,
            face,
            face,
            255,
            ends,
          );
        }
      lid(pen, [inner], (p) => at(p, w), face, ends);
    });
  return pen.mesh;
}

export type Stop = readonly [at: number, kind?: number];
export interface Weave {
  u: readonly Stop[];
  v: readonly Stop[];
  ring?: boolean;
  t?: number;
  flip?: boolean;
  ink?: (u: number, v: number) => number;
  worn?: (u: number, v: number) => number;
  back?: number;
  twin?: boolean;
  lip?: number;
  edge?: number;
  blind?: readonly [from: number, to: number];
}
type Lay = (u: number, v: number) => V3;

function sieve(
  stops: readonly Stop[],
  lines: readonly (readonly V3[])[],
  tol: number,
  loose: boolean,
  ring: boolean,
): number[] {
  const last = stops.length - 1,
    keep = new Set([0, last]);
  if (!loose)
    stops.forEach((s, i) => {
      if ((s[1] ?? 0) & 1) keep.add(i);
    });
  if (ring) for (const k of [1, 2]) keep.add(Math.round((last * k) / 3));
  const posts = [...keep].sort((a, b) => a - b);
  posts.slice(1).forEach((b, i) =>
    thin(keep, posts[i]!, b, tol, (from, to) => {
      const off = lines.map((l) => strays(l, from, to));
      return (k) => off.reduce((far, f) => Math.max(far, f(k)), 0);
    }),
  );
  return [...keep].sort((a, b) => a - b);
}

export function lattice(
  at: Lay,
  o: Weave,
  tol: number,
  loose: boolean,
): { u: number[]; v: number[]; p: V3[][]; n: V3[][] } {
  const rows = o.v.map((v) => o.u.map((u) => at(u[0], v[0])));
  const iu = sieve(o.u, rows, tol, loose, !!o.ring);
  const iv = sieve(
    o.v,
    iu.map((i) => rows.map((r) => r[i]!)),
    tol,
    loose,
    false,
  );
  const p = iv.map((j) => iu.map((i) => rows[j]![i]!));
  const s = o.flip ? -1 : 1,
    nu = iu.length,
    nv = iv.length;
  const n = p.map((r, j) =>
    r.map((_, i): V3 => {
      const l = i ? i - 1 : o.ring ? nu - 2 : 0,
        k = i < nu - 1 ? i + 1 : o.ring ? 1 : i;
      const a = sub(r[k]!, r[l]!),
        b = sub(p[Math.min(nv - 1, j + 1)]![i]!, p[Math.max(0, j - 1)]![i]!),
        c = cross(unit3(...a), unit3(...b));
      return unit3(c[0] * s, c[1] * s, c[2] * s);
    }),
  );
  return { u: iu, v: iv, p, n };
}

export function draped(at: Lay, o: Weave, d: Detail): Mesh {
  const pen = new Pen(),
    { u: iu, v: iv, p, n: mean } = lattice(at, o, d.tol * 0.6, d.level > 1);
  const nu = iu.length,
    nv = iv.length,
    s = o.flip ? -1 : 1,
    t = o.t ?? 0;
  const U = iu.map((i) => o.u[i]![0]),
    V = iv.map((j) => o.v[j]![0]);
  const bent = (list: readonly Stop[], i: number): boolean => ((list[i]![1] ?? 0) & 2) > 0;
  const bow = (a: V3, m: V3, b: V3): [V3, V3] => [
    unit3(4 * m[0] - 3 * a[0] - b[0], 4 * m[1] - 3 * a[1] - b[1], 4 * m[2] - 3 * a[2] - b[2]),
    unit3(a[0] - 4 * m[0] + 3 * b[0], a[1] - 4 * m[1] + 3 * b[1], a[2] - 4 * m[2] + 3 * b[2]),
  ];
  const along = p.map((r, j) =>
    r.slice(1).map((b, i) => bow(r[i]!, at((U[i]! + U[i + 1]!) / 2, V[j]!), b)),
  );
  const up = p
    .slice(1)
    .map((r, j) => r.map((b, i) => bow(p[j]![i]!, at(U[i]!, (V[j]! + V[j + 1]!) / 2), b)));
  const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const blend = (a: V3, b: V3, wa: number, wb: number): V3 =>
    unit3(a[0] * wb + b[0] * wa, a[1] * wb + b[1] * wa, a[2] * wb + b[2] * wa);
  const tu = (i: number, j: number, right: boolean): V3 => {
    const l = i ? i - 1 : o.ring ? nu - 2 : -1,
      k = i < nu - 1 ? i : o.ring ? 0 : -1;
    const a = l < 0 ? null : along[j]![l]![1],
      b = k < 0 ? null : along[j]![k]![0];
    if (!a || !b) return (a ?? b)!;
    if (bent(o.u, iu[i]!)) return right ? b : a;
    return blend(a, b, gap(p[j]![l]!, p[j]![l + 1]!), gap(p[j]![k]!, p[j]![k + 1]!));
  };
  const tv = (i: number, j: number, above: boolean): V3 => {
    const a = j ? up[j - 1]![i]![1] : null,
      b = j < nv - 1 ? up[j]![i]![0] : null;
    if (!a || !b) return (a ?? b)!;
    if (bent(o.v, iv[j]!)) return above ? b : a;
    return blend(a, b, gap(p[j - 1]![i]!, p[j]![i]!), gap(p[j]![i]!, p[j + 1]![i]!));
  };
  const facing = (i: number, j: number, right: boolean, above: boolean): V3 => {
    const c = cross(tu(i, j, right), tv(i, j, above)),
      l = Math.hypot(...c);
    return l < 0.05 ? mean[j]![i]! : [(c[0] / l) * s, (c[1] / l) * s, (c[2] / l) * s];
  };
  const back = p.map((r, j) =>
    r.map((q, i): V3 => [
      q[0] - mean[j]![i]![0] * t,
      q[1] - mean[j]![i]![1] * t,
      q[2] - mean[j]![i]![2] * t,
    ]),
  );
  const minus = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const cell = (
    q: readonly [V3, V3, V3, V3],
    n: readonly [V3, V3, V3, V3],
    ridge: number,
    mat: number,
  ): void => {
    if (gap(q[0], q[2]) <= gap(q[1], q[3])) {
      pen.face(q[0], q[1], q[2], n[0], n[1], n[2], ridge, mat);
      pen.face(q[0], q[2], q[3], n[0], n[2], n[3], ridge, mat);
    } else {
      pen.face(q[0], q[1], q[3], n[0], n[1], n[3], ridge, mat);
      pen.face(q[1], q[2], q[3], n[1], n[2], n[3], ridge, mat);
    }
  };
  for (let j = 0; j + 1 < nv; j++)
    for (let i = 0; i + 1 < nu; i++) {
      const u = (U[i]! + U[i + 1]!) / 2,
        v = (V[j]! + V[j + 1]!) / 2;
      const n = [
        facing(i, j, true, true),
        facing(i + 1, j, false, true),
        facing(i + 1, j + 1, false, false),
        facing(i, j + 1, true, false),
      ] as const;
      cell(
        [p[j]![i]!, p[j]![i + 1]!, p[j + 1]![i + 1]!, p[j + 1]![i]!],
        n,
        Math.round((o.worn?.(u, v) ?? 0) * 255),
        o.ink?.(u, v) ?? -1,
      );
      if (t && !(o.blind && v > o.blind[0] && v < o.blind[1]))
        cell(
          [back[j]![i]!, back[j]![i + 1]!, back[j + 1]![i + 1]!, back[j + 1]![i]!],
          [minus(n[0]), minus(n[1]), minus(n[2]), minus(n[3])],
          0,
          (o.twin ? o.ink?.(u, v) : o.back) ?? -1,
        );
    }
  if (!t) return pen.mesh;
  const k = o.lip ?? t * 0.5,
    mat = o.edge ?? -1;
  const lip = (i: number, j: number, out: V3): { a: V3; m: V3; b: V3; n: V3; f: V3; g: V3 } => {
    const a = p[j]![i]!,
      b = back[j]![i]!,
      n = mean[j]![i]!;
    return {
      a,
      b,
      n: out,
      m: [
        (a[0] + b[0]) / 2 + out[0] * k,
        (a[1] + b[1]) / 2 + out[1] * k,
        (a[2] + b[2]) / 2 + out[2] * k,
      ],
      f: unit3(n[0] + out[0] * 0.6, n[1] + out[1] * 0.6, n[2] + out[2] * 0.6),
      g: unit3(out[0] * 0.6 - n[0], out[1] * 0.6 - n[1], out[2] * 0.6 - n[2]),
    };
  };
  const bind = (run: readonly ReturnType<typeof lip>[]): void =>
    run.slice(1).forEach((y, i) => {
      const x = run[i]!;
      if (k < d.tol) cell([x.a, y.a, y.b, x.b], [x.n, y.n, y.n, x.n], 255, mat);
      else {
        cell([x.a, y.a, y.m, x.m], [x.f, y.f, y.n, x.n], 255, mat);
        cell([x.m, y.m, y.b, x.b], [x.n, y.n, y.g, x.g], 255, mat);
      }
    });
  if (!o.blind || o.blind[0] > V[0]!) bind(p[0]!.map((_, i) => lip(i, 0, minus(tv(i, 0, true)))));
  if (!o.blind || o.blind[1] < V[nv - 1]!)
    bind(p[0]!.map((_, i) => lip(i, nv - 1, tv(i, nv - 1, false))));
  if (!o.ring) {
    bind(p.map((_, j) => lip(0, j, minus(tu(0, j, true)))));
    bind(p.map((_, j) => lip(nu - 1, j, tu(nu - 1, j, false))));
  }
  return pen.mesh;
}

export function brick(w: number, h: number, d: number, bevel: number, o: Detail): Mesh {
  const pen = new Pen();
  let c = Math.min(bevel, Math.min(w, h, d) * 0.96);
  if (c * 0.707 < o.tol) c = 0;
  const size = [w, h, d];
  const axisN = (k: number, s: number): V3 => [k === 0 ? s : 0, k === 1 ? s : 0, k === 2 ? s : 0];
  const at = (k: number, a: number, i: number, b: number, j: number, e: number): V3 => {
    const p = [0, 0, 0];
    p[k] = a;
    p[i] = b;
    p[j] = e;
    return p as unknown as V3;
  };
  for (let k = 0; k < 3; k++) {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    for (const s of [1, -1]) {
      const n = axisN(k, s),
        a = size[i]! - c,
        b = size[j]! - c;
      pen.quad(
        at(k, s * size[k]!, i, -a, j, -b),
        at(k, s * size[k]!, i, a, j, -b),
        at(k, s * size[k]!, i, a, j, b),
        at(k, s * size[k]!, i, -a, j, b),
        n,
        n,
        n,
        n,
      );
    }
    if (!c) continue;
    const l = size[k]! - c,
      wide = c > 0.12;
    for (const s of [1, -1])
      for (const t of [1, -1]) {
        const p = s * size[i]!,
          q = t * size[j]!;
        const ni = wide
            ? unit3(...(axisN(i, s).map((v, z) => v + axisN(j, t)[z]!) as unknown as V3))
            : axisN(i, s),
          nj = wide ? ni : axisN(j, t);
        pen.quad(
          at(k, -l, i, p, j, q - t * c),
          at(k, l, i, p, j, q - t * c),
          at(k, l, i, p - s * c, j, q),
          at(k, -l, i, p - s * c, j, q),
          ni,
          ni,
          nj,
          nj,
          wide ? 0 : 255,
        );
        for (const e of [1, -1]) {
          const tip = at(k, e * (size[k]! - c / 2), i, p - (s * c) / 2, j, q - (t * c) / 2);
          const nt = wide
            ? ni
            : unit3(
                ...([0, 1, 2].map(
                  (z) => axisN(k, e)[z]! + axisN(i, s)[z]! + axisN(j, t)[z]!,
                ) as unknown as V3),
              );
          pen.face(
            at(k, e * l, i, p, j, q - t * c),
            at(k, e * l, i, p - s * c, j, q),
            tip,
            ni,
            nj,
            nt,
            wide ? 0 : 255,
          );
        }
      }
  }
  return pen.mesh;
}

export function affine(m: Mesh, k: readonly number[], t: V3): Mesh {
  const [a, b, c, d, e, f, g, h, i] = k as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const co = [
    e * i - f * h,
    f * g - d * i,
    d * h - e * g,
    c * h - b * i,
    a * i - c * g,
    b * g - a * h,
    b * f - c * e,
    c * d - a * f,
    a * e - b * d,
  ];
  const det = a * co[0]! + b * co[1]! + c * co[2]!;
  const sign = det < 0 ? -1 : 1;
  const pos: number[] = Array.from({ length: m.pos.length }),
    nor: number[] = Array.from({ length: m.nor.length });
  for (let q = 0; q < m.pos.length; q += 3) {
    const x = m.pos[q]!,
      y = m.pos[q + 1]!,
      z = m.pos[q + 2]!;
    pos[q] = a * x + b * y + c * z + t[0];
    pos[q + 1] = d * x + e * y + f * z + t[1];
    pos[q + 2] = g * x + h * y + i * z + t[2];
  }
  for (let q = 0; q < m.nor.length; q += 3) {
    const x = m.nor[q]!,
      y = m.nor[q + 1]!,
      z = m.nor[q + 2]!;
    const u = (co[0]! * x + co[1]! * y + co[2]! * z) * sign,
      v = (co[3]! * x + co[4]! * y + co[5]! * z) * sign,
      w = (co[6]! * x + co[7]! * y + co[8]! * z) * sign;
    const l = Math.sqrt(u * u + v * v + w * w) || 1;
    nor[q] = u / l;
    nor[q + 1] = v / l;
    nor[q + 2] = w / l;
  }
  const idx = m.idx.slice();
  if (det < 0)
    for (let q = 0; q < idx.length; q += 3) {
      [idx[q + 1], idx[q + 2]] = [idx[q + 2]!, idx[q + 1]!];
      for (let z = 0; z < 3; z++)
        [nor[q * 3 + 3 + z], nor[q * 3 + 6 + z]] = [nor[q * 3 + 6 + z]!, nor[q * 3 + 3 + z]!];
    }
  return { pos, nor, idx, mat: m.mat.slice(), ridge: m.ridge.slice() };
}

export function gather(list: readonly Mesh[]): Mesh {
  const out = empty();
  for (const m of list) {
    const base = out.pos.length / 3;
    for (const v of m.pos) out.pos.push(v);
    for (const v of m.idx) out.idx.push(v + base);
    for (const v of m.nor) out.nor.push(v);
    for (const v of m.mat) out.mat.push(v);
    for (const v of m.ridge) out.ridge.push(v);
  }
  return out;
}

interface Corner {
  p: V3;
  n: V3;
  s: number;
}
const cornersOf = (m: Mesh, t: number, level: (p: V3) => number): Corner[] =>
  [0, 1, 2].map((k) => {
    const v = m.idx[t * 3 + k]! * 3,
      o = (t * 3 + k) * 3;
    const p: V3 = [m.pos[v]!, m.pos[v + 1]!, m.pos[v + 2]!];
    return { p, n: [m.nor[o]!, m.nor[o + 1]!, m.nor[o + 2]!], s: level(p) };
  });

export function clip(m: Mesh, [a, b, c, d]: Plane, capped = true, coat?: number): Mesh {
  const pen = new Pen();
  const cuts: [V3, V3][] = [];
  let ink = -1;
  const level = (p: V3): number => {
    const v = p[0] * a + p[1] * b + p[2] * c - d;
    return Math.abs(v) < 1e-6 ? 0 : v;
  };
  for (let t = 0; t < m.mat.length; t++) {
    const q = cornersOf(m, t, level);
    if (
      q.every((v) => v.s <= 0) &&
      (q.some((v) => v.s < 0) || q[0]!.n[0] * a + q[0]!.n[1] * b + q[0]!.n[2] * c > 0.5)
    ) {
      pen.face(q[0]!.p, q[1]!.p, q[2]!.p, q[0]!.n, q[1]!.n, q[2]!.n, m.ridge[t]!, m.mat[t]!);
      const on = q.filter((v) => v.s === 0);
      if (on.length === 2) {
        const i = q.findIndex((v) => v.s < 0);
        cuts.push([q[(i + 1) % 3]!.p, q[(i + 2) % 3]!.p]);
        ink = m.mat[t]!;
      }
      continue;
    }
    if (q.every((v) => v.s >= 0)) continue;
    const out: Corner[] = [];
    for (let k = 0; k < 3; k++) {
      const u = q[k]!,
        w = q[(k + 1) % 3]!;
      if (u.s <= 0) out.push(u);
      if ((u.s < 0 && w.s > 0) || (u.s > 0 && w.s < 0)) {
        const flip = u.s > 0,
          e = flip ? w : u,
          f = flip ? u : w,
          z = e.s / (e.s - f.s);
        out.push({ p: mixv(e.p, f.p, z), n: unit3(...mixv(e.n, f.n, z)), s: 0 });
      }
    }
    for (let k = 1; k + 1 < out.length; k++)
      pen.face(
        out[0]!.p,
        out[k]!.p,
        out[k + 1]!.p,
        out[0]!.n,
        out[k]!.n,
        out[k + 1]!.n,
        m.ridge[t]!,
        m.mat[t]!,
      );
    for (let k = 0; k < out.length; k++) {
      const u = out[k]!,
        w = out[(k + 1) % out.length]!;
      if (u.s === 0 && w.s === 0) {
        cuts.push([u.p, w.p]);
        ink = m.mat[t]!;
      }
    }
  }
  if (!capped || !cuts.length) return pen.mesh;
  const n: V3 = [a, b, c];
  const u = unit3(...cross(Math.abs(b) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)),
    v = cross(n, u);
  const key = (p: V3): string => p.map((x) => Math.round(x * 2e4)).join();
  const next = new Map<string, V3[]>();
  for (const [p, q] of cuts)
    if (key(p) !== key(q)) next.set(key(p), [...(next.get(key(p)) ?? []), q]);
  const rings: V3[][] = [];
  for (const [p] of cuts) {
    if (!next.get(key(p))?.length) continue;
    const ring: V3[] = [];
    let at = p;
    for (let i = 0; i <= cuts.length; i++) {
      const to = next.get(key(at))?.pop();
      if (!to) break;
      ring.push(at);
      at = to;
    }
    if (ring.length > 2 && key(at) === key(ring[0]!)) rings.push(ring);
  }
  const flat = rings.map((r) => r.map((p): V2 => [dot(p, u), dot(p, v)]));
  lid(
    pen,
    flat,
    (p) => [
      u[0] * p[0] + v[0] * p[1] + a * d,
      u[1] * p[0] + v[1] * p[1] + b * d,
      u[2] * p[0] + v[2] * p[1] + c * d,
    ],
    n,
    coat ?? ink,
  );
  return pen.mesh;
}

export function stain(m: Mesh, dist: Dist, mat: number, over: boolean, grain: number): Mesh {
  let tris = m.mat.map((ink, t) => ({
    v: cornersOf(m, t, (p) => dist(...p)),
    mat: ink,
    ridge: m.ridge[t]!,
  }));
  const key = (a: V3, b: V3): string => {
    const p = a.map((x) => Math.round(x * 2e4)).join(),
      q = b.map((x) => Math.round(x * 2e4)).join();
    return p < q ? `${p}|${q}` : `${q}|${p}`;
  };
  type Tri = (typeof tris)[number];
  const cutUp = (at: Map<string, V3>): Tri[] =>
    tris.flatMap((t) => {
      const mids = [0, 1, 2].map((k): Corner | null => {
        const a = t.v[k]!,
          b = t.v[(k + 1) % 3]!,
          p = at.get(key(a.p, b.p));
        if (!p) return null;
        const w = Math.hypot(...sub(p, a.p)) / (Math.hypot(...sub(b.p, a.p)) || 1);
        return { p, n: unit3(...mixv(a.n, b.n, w)), s: dist(...p) };
      });
      const make = (...v: Corner[]): Tri => ({ ...t, v });
      const [a, b, c] = t.v as [Corner, Corner, Corner],
        [x, y, z] = mids as [Corner | null, Corner | null, Corner | null];
      if (x && y && z) return [make(a, x, z), make(x, b, y), make(z, y, c), make(x, y, z)];
      if (!x && !y && !z) return [t];
      const turn = (p: Corner, q: Corner, r: Corner, e: Corner | null, f: Corner | null): Tri[] =>
        f ? [make(p, e!, r), make(e!, q, f), make(e!, f, r)] : [make(p, e!, r), make(e!, q, r)];
      if (x && !z) return turn(a, b, c, x, y);
      if (y && !x) return turn(b, c, a, y, z);
      return turn(c, a, b, z, x);
    });
  for (let round = 0; round < 9; round++) {
    const at = new Map<string, V3>();
    for (const t of tris)
      for (let k = 0; k < 3; k++) {
        const a = t.v[k]!,
          b = t.v[(k + 1) % 3]!;
        const l = Math.hypot(...sub(b.p, a.p));
        if (l < grain) continue;
        const e = key(a.p, b.p);
        if (at.has(e)) continue;
        const p = mixv(a.p, b.p, 0.5);
        if (Math.abs(dist(...p)) < l * 0.52) at.set(e, p);
      }
    if (!at.size) break;
    tris = cutUp(at);
  }
  const at = new Map<string, V3>();
  const inside = (s: number): boolean => s < 0.002;
  for (const t of tris)
    for (let k = 0; k < 3; k++) {
      const a = t.v[k]!,
        b = t.v[(k + 1) % 3]!;
      if (inside(a.s) === inside(b.s)) continue;
      const e = key(a.p, b.p);
      if (at.has(e)) continue;
      let p = inside(a.s) ? a.p : b.p,
        q = inside(a.s) ? b.p : a.p;
      for (let i = 0; i < 14; i++) {
        const c = mixv(p, q, 0.5);
        if (inside(dist(...c))) p = c;
        else q = c;
      }
      const w = Math.hypot(...sub(p, a.p)) / Math.hypot(...sub(b.p, a.p));
      if (w < 0.03 || w > 0.97) continue;
      at.set(e, p);
    }
  if (at.size) tris = cutUp(at);
  const pen = new Pen();
  for (const t of tris) {
    const c: V3 = [0, 1, 2].map(
      (k) => (t.v[0]!.p[k]! + t.v[1]!.p[k]! + t.v[2]!.p[k]!) / 3,
    ) as unknown as V3;
    const ink = dist(...c) < 0.002 && (over || t.mat < 0) ? mat : t.mat;
    pen.face(t.v[0]!.p, t.v[1]!.p, t.v[2]!.p, t.v[0]!.n, t.v[1]!.n, t.v[2]!.n, t.ridge, ink);
  }
  return pen.mesh;
}

export function scribe(m: Mesh, planes: readonly Plane[], ink: (was: number) => number): Mesh {
  const pen = new Pen(),
    far = (p: V3, [a, b, c, d]: Plane): number => p[0] * a + p[1] * b + p[2] * c - d;
  const put = (v: readonly Corner[], mat: number, ridge: number): void =>
    v
      .slice(2)
      .forEach((q, k) =>
        pen.face(v[0]!.p, v[k + 1]!.p, q.p, v[0]!.n, v[k + 1]!.n, q.n, ridge, mat),
      );
  m.mat.forEach((mat, t) => {
    let inside: Corner[] = cornersOf(m, t, () => 0);
    if (planes.some((p) => inside.every((q) => far(q.p, p) > -1e-5)))
      return put(inside, mat, m.ridge[t]!);
    for (const p of planes) {
      const v = inside.map((q) => {
        const s = far(q.p, p);
        return { ...q, s: Math.abs(s) < 1e-5 ? 0 : s };
      });
      const part = (side: number): Corner[] =>
        v.flatMap((u, k) => {
          const w = v[(k + 1) % v.length]!,
            out: Corner[] = u.s * side >= 0 ? [u] : [];
          if (u.s * w.s < 0) {
            const [e, f] = u.s < 0 ? [u, w] : [w, u],
              z = e.s / (e.s - f.s);
            out.push({ p: mixv(e.p, f.p, z), n: unit3(...mixv(e.n, f.n, z)), s: 0 });
          }
          return out;
        });
      if (v.some((q) => q.s > 0)) put(part(1), mat, m.ridge[t]!);
      inside = part(-1);
      if (inside.length < 3) return;
    }
    put(inside, ink(mat), m.ridge[t]!);
  });
  return pen.mesh;
}

export function samples(m: Mesh, t: number, step: number): V3[] {
  const v = [0, 1, 2].map((k): V3 => {
    const o = m.idx[t * 3 + k]! * 3;
    return [m.pos[o]!, m.pos[o + 1]!, m.pos[o + 2]!];
  }) as [V3, V3, V3];
  const l = Math.max(
    Math.hypot(...sub(v[1], v[0])),
    Math.hypot(...sub(v[2], v[1])),
    Math.hypot(...sub(v[0], v[2])),
  );
  const n = Math.max(1, Math.min(24, Math.ceil(l / step)));
  const out: V3[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; i + j <= n; j++) {
      const a = i / n,
        b = j / n,
        c = 1 - a - b;
      out.push([
        v[0][0] * a + v[1][0] * b + v[2][0] * c,
        v[0][1] * a + v[1][1] * b + v[2][1] * c,
        v[0][2] * a + v[1][2] * b + v[2][2] * c,
      ]);
    }
  out.push([
    (v[0][0] + v[1][0] + v[2][0]) / 3,
    (v[0][1] + v[1][1] + v[2][1]) / 3,
    (v[0][2] + v[1][2] + v[2][2]) / 3,
  ]);
  return out;
}

export function bare(m: Mesh, dist: Dist, deep: number): Mesh {
  const keep: number[] = [];
  for (let t = 0; t < m.mat.length; t++)
    if (samples(m, t, 0.12).some((p) => dist(...p) > -deep)) keep.push(t);
  return keep.length === m.mat.length ? m : choose(m, keep);
}
const choose = (m: Mesh, keep: readonly number[]): Mesh => ({
  pos: m.pos,
  idx: keep.flatMap((t) => m.idx.slice(t * 3, t * 3 + 3)),
  nor: keep.flatMap((t) => m.nor.slice(t * 9, t * 9 + 9)),
  mat: keep.map((t) => m.mat[t]!),
  ridge: keep.map((t) => m.ridge[t]!),
});

export function swell(m: Mesh, by: number): Mesh {
  const seen: V3[][] = Array.from({ length: m.pos.length / 3 }, () => []);
  m.idx.forEach((v, i) => {
    const o = Math.floor(i / 3) * 3;
    const p = [0, 1, 2].map((k): V3 => {
      const q = m.idx[o + k]! * 3;
      return [m.pos[q]!, m.pos[q + 1]!, m.pos[q + 2]!];
    }) as [V3, V3, V3];
    const g = unit3(...cross(sub(p[1], p[0]), sub(p[2], p[0])));
    if (!seen[v]!.some((q) => dot(q, g) > 0.985)) seen[v]!.push(g);
  });
  const pos = m.pos.slice();
  seen.forEach((list, v) => {
    if (!list.length) return;
    const a = [1e-3, 0, 0, 1e-3, 0, 1e-3],
      r = [0, 0, 0];
    for (const g of list) {
      a[0]! += g[0] * g[0];
      a[1]! += g[0] * g[1];
      a[2]! += g[0] * g[2];
      a[3]! += g[1] * g[1];
      a[4]! += g[1] * g[2];
      a[5]! += g[2] * g[2];
      for (let k = 0; k < 3; k++) r[k]! += g[k]!;
    }
    const [xx, xy, xz, yy, yz, zz] = a as [number, number, number, number, number, number];
    const c0 = yy * zz - yz * yz,
      c1 = xz * yz - xy * zz,
      c2 = xy * yz - xz * yy;
    const det = xx * c0 + xy * c1 + xz * c2;
    const w = [
      c0 * r[0]! + c1 * r[1]! + c2 * r[2]!,
      c1 * r[0]! + (xx * zz - xz * xz) * r[1]! + (xy * xz - xx * yz) * r[2]!,
      c2 * r[0]! + (xy * xz - xx * yz) * r[1]! + (xx * yy - xy * xy) * r[2]!,
    ].map((x) => x / det);
    const l = Math.hypot(...w),
      k = l > 2.5 ? 2.5 / l : 1;
    for (let q = 0; q < 3; q++) pos[v * 3 + q]! += w[q]! * k * by;
  });
  return { ...m, pos };
}

export function prune(m: Mesh, limit: number): Mesh {
  const n = m.pos.length / 3;
  const up = Int32Array.from({ length: n }, (_, i) => i);
  const find = (a: number): number => {
    while (up[a] !== a) {
      up[a] = up[up[a]!]!;
      a = up[a]!;
    }
    return a;
  };
  for (let t = 0; t < m.idx.length; t += 3)
    for (const k of [1, 2]) up[find(m.idx[t + k]!)] = find(m.idx[t]!);
  const box = new Map<number, number[]>();
  for (const v of m.idx) {
    const r = find(v);
    let b = box.get(r);
    if (!b) box.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]));
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k]!, m.pos[v * 3 + k]!);
      b[k + 3] = Math.max(b[k + 3]!, m.pos[v * 3 + k]!);
    }
  }
  const keep: number[] = [];
  for (let t = 0; t < m.mat.length; t++) {
    const b = box.get(find(m.idx[t * 3]!))!;
    if (Math.max(b[3]! - b[0]!, b[4]! - b[1]!, b[5]! - b[2]!) >= limit) keep.push(t);
  }
  return keep.length === m.mat.length ? m : choose(m, keep);
}

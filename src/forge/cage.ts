import { ShapeUtils, Vector2 } from "three";
import { mixv } from "#/math.ts";
import { cross, dot, sub, unit, type V2, type V3 } from "#/vec.ts";
import { Pen, type Detail, type Mesh, type Plane } from "./mesh.ts";
import type { Gen, Solid } from "./sdf.ts";

export interface Dent {
  w: number;
  deep: number;
  ink?: number;
  wall?: number;
  slope?: number;
  next?: Dent;
}
export interface Facet {
  loop: readonly number[];
  ink: number;
  dent?: Dent;
}
export interface Cage {
  p: readonly V3[];
  f: readonly Facet[];
}
type Pick = V3 | ((n: V3, at: V3, size: number) => boolean);

const EPS = 1e-6;
export const toward =
  (want: V3, by = 0.86, least = 0.06): Pick =>
  (n, _, size) =>
    dot(n, unit(want)) > by && size > least;
const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mean = (list: readonly V3[]): V3 =>
  list.reduce<V3>((a, p) => plus(a, p, 1 / list.length), [0, 0, 0]);
const newell = (loop: readonly V3[]): V3 =>
  unit(loop.reduce<V3>((a, p, i) => plus(a, cross(p, loop[(i + 1) % loop.length]!)), [0, 0, 0]));
const spots = (c: Cage, f: Facet): V3[] => f.loop.map((i) => c.p[i]!);

const orderOn = (n: V3, p: readonly V3[], on: readonly number[]): number[] => {
  const o = mean(on.map((i) => p[i]!)),
    u = unit(Math.abs(n[1]) > 0.8 ? cross([0, 0, 1], n) : cross([0, 1, 0], n)),
    v = cross(n, u);
  const flat = on
    .map((i): { i: number; x: number; y: number } => ({
      i,
      x: dot(sub(p[i]!, o), u),
      y: dot(sub(p[i]!, o), v),
    }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: typeof flat): typeof flat => {
    const out: typeof flat = [];
    for (const q of list) {
      while (out.length > 1) {
        const a = out.at(-2)!,
          b = out.at(-1)!;
        if ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) > EPS) break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(flat), ...half([...flat].reverse())].map((q) => q.i);
};

export const paired = (list: readonly V3[]): V3[] =>
  list.flatMap((p): V3[] => (Math.abs(p[0]) < 1e-9 ? [p] : [p, [-p[0], p[1], p[2]]]));

export function hull(points: readonly V3[], ink = -1): Cage {
  const p = points.filter((a, i) => points.findIndex((b) => Math.hypot(...sub(a, b)) < 1e-5) === i),
    f: Facet[] = [],
    seen: V3[] = [];
  const used = new Set<number>();
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++)
      for (let k = j + 1; k < p.length; k++) {
        const raw = cross(sub(p[j]!, p[i]!), sub(p[k]!, p[i]!));
        if (Math.hypot(...raw) < 1e-7) continue;
        const m = unit(raw),
          d = dot(m, p[i]!),
          off = p.map((q) => dot(m, q) - d);
        const hi = Math.max(...off),
          lo = Math.min(...off);
        if (hi > 1e-4 && lo < -1e-4) continue;
        const n: V3 = hi > 1e-4 ? [-m[0], -m[1], -m[2]] : m;
        if (seen.some((s) => dot(s, n) > 1 - 1e-9)) continue;
        seen.push(n);
        const loop = orderOn(
          n,
          p,
          off.flatMap((v, q) => (Math.abs(v) < 1e-4 ? [q] : [])),
        );
        for (const q of loop) used.add(q);
        f.push({ loop, ink });
      }
  if (used.size < p.length)
    console.warn(`  hull: ${p.length - used.size} of ${p.length} points lie inside`);
  return { p, f };
}

const block = (lo: V3, hi: V3, ink?: number): Cage =>
  hull(
    [0, 1, 2, 3, 4, 5, 6, 7].map((i): V3 => [
      i & 1 ? hi[0] : lo[0],
      i & 2 ? hi[1] : lo[1],
      i & 4 ? hi[2] : lo[2],
    ]),
    ink,
  );

export const planesOf = (c: Cage): Plane[] =>
  c.f.map((f): Plane => {
    const at = spots(c, f),
      n = newell(at);
    return [n[0], n[1], n[2], Math.max(...at.map((q) => dot(n, q)))];
  });

export function shave(c: Cage, [a, b, k, d]: Plane, ink?: number): Cage {
  const n = unit([a, b, k]),
    r = d / Math.hypot(a, b, k),
    far = c.p.map((q) => dot(n, q) - r);
  if (far.every((v) => v <= EPS)) return c;
  const p = [...c.p],
    made = new Map<string, number>(),
    on = new Set<number>(),
    f: Facet[] = [];
  for (const face of c.f) {
    const loop: number[] = [];
    face.loop.forEach((i, q) => {
      const j = face.loop[(q + 1) % face.loop.length]!,
        u = far[i]!,
        v = far[j]!;
      if (u <= EPS) {
        loop.push(i);
        if (u > -EPS) on.add(i);
      }
      if ((u < -EPS && v > EPS) || (u > EPS && v < -EPS)) {
        const key = i < j ? `${i},${j}` : `${j},${i}`;
        let id = made.get(key);
        if (id === undefined) {
          made.set(key, (id = p.length));
          p.push(mixv(c.p[i]!, c.p[j]!, u / (u - v)));
        }
        loop.push(id);
        on.add(id);
      }
    });
    if (new Set(loop).size > 2) f.push({ ...face, loop });
  }
  if (on.size > 2) f.push({ loop: orderOn(n, p, [...on]), ink: ink ?? c.f[0]!.ink });
  const keep = [...new Set(f.flatMap((q) => q.loop))],
    to = new Map(keep.map((v, i) => [v, i]));
  return {
    p: keep.map((i) => p[i]!),
    f: f.map((q) => ({ ...q, loop: q.loop.map((i) => to.get(i)!) })),
  };
}

export const flush = (c: Cage, least = 0.985): Cage => {
  const area = c.f.map((f): V3 =>
      spots(c, f).reduce<V3>(
        (a, p, i, all) => plus(a, cross(p, all[(i + 1) % all.length]!)),
        [0, 0, 0],
      ),
    ),
    beside = new Map<string, number>(),
    joined = c.f.map((_, i) => i);
  const head = (i: number): number => (joined[i] === i ? i : head(joined[i]!));
  const edges = c.f.flatMap((f, i) =>
    f.loop.map((a, k): [string, string, number] => {
      const b = f.loop[(k + 1) % f.loop.length]!;
      return [`${a},${b}`, `${b},${a}`, i];
    }),
  );
  for (const [there, , i] of edges) beside.set(there, i);
  for (const [, back, i] of edges) {
    const j = beside.get(back);
    if (j !== undefined && dot(unit(area[i]!), unit(area[j]!)) > least) joined[head(i)] = head(j);
  }
  const reach = (pick: (...v: number[]) => number, by: number): V3 =>
    [0, 1, 2].map((k) => pick(...c.p.map((q) => q[k]!)) + by) as unknown as V3;
  return [...Map.groupBy(c.f.keys(), head).values()].reduce(
    (out, list) => {
      const n = unit(list.reduce<V3>((a, i) => plus(a, area[i]!), [0, 0, 0])),
        on = [...new Set(list.flatMap((i) => c.f[i]!.loop))];
      return shave(
        out,
        [n[0], n[1], n[2], on.reduce((a, i) => a + dot(n, c.p[i]!) / on.length, 0)],
        c.f[list[0]!]!.ink,
      );
    },
    block(reach(Math.min, -1), reach(Math.max, 1)),
  );
};

export const through = (n: V3, at: V3): Plane => [n[0], n[1], n[2], dot(n, at)];

type Edge = readonly [u: number, v: number, keel?: number];
export function carve(
  views: { front?: readonly Edge[]; side?: readonly Edge[]; top?: readonly Edge[] },
  ink: number,
  mid: V3 = [0, 0, 0],
): Cage {
  const axes = { front: [0, 1, 2], side: [2, 1, 0], top: [0, 2, 1] } as const,
    lo: [number, number, number] = [1e3, 1e3, 1e3],
    hi: [number, number, number] = [-1e3, -1e3, -1e3],
    cuts: Plane[] = [];
  for (const name of ["front", "side", "top"] as const) {
    const line = views[name],
      [u, v, w] = axes[name];
    if (!line) continue;
    const cx = line.reduce((a, q) => a + q[0] / line.length, 0),
      cy = line.reduce((a, q) => a + q[1] / line.length, 0);
    line.forEach(([x, y, keel = 0], i) => {
      const [x1, y1] = line[(i + 1) % line.length]!,
        side = (y1 - y) * (cx - x) - (x1 - x) * (cy - y) > 0 ? -1 : 1,
        l = Math.hypot(x1 - x, y1 - y);
      const nx = ((y1 - y) / l) * side,
        ny = ((x - x1) / l) * side;
      if (line.some((q) => nx * (q[0] - x) + ny * (q[1] - y) > 1e-3))
        console.warn(`  carve: ${name} is not convex at ${x},${y}`);
      for (const s of keel ? [1, -1] : [1]) {
        const n: [number, number, number] = [0, 0, 0];
        n[u] = nx;
        n[v] = ny;
        n[w] = keel * s;
        cuts.push([n[0], n[1], n[2], nx * x + ny * y + keel * s * mid[w]]);
      }
      for (const [k, q] of [
        [u, x],
        [v, y],
      ] as const) {
        lo[k] = Math.min(lo[k], q);
        hi[k] = Math.max(hi[k], q);
      }
    });
  }
  return cuts.reduce((c, q) => shave(c, q, ink), block(lo, hi, ink));
}

export const cleave = (c: Cage, [a, b, k, d]: Plane, gap: number, ink?: number): [Cage, Cage] => {
  const l = Math.hypot(a, b, k);
  return [
    shave(c, [a / l, b / l, k / l, d / l - gap / 2], ink),
    shave(c, [-a / l, -b / l, -k / l, -d / l - gap / 2], ink),
  ];
};

export const swollen = (c: Cage, by: number): Cage => {
  const far = (pick: (...v: number[]) => number, k: number): number =>
    pick(...c.p.map((q) => q[k]!));
  const lo = (k: number): number => far(Math.min, k) - by - 1,
    hi = (k: number): number => far(Math.max, k) + by + 1;
  const box = block([lo(0), lo(1), lo(2)], [hi(0), hi(1), hi(2)]);
  return planesOf(c).reduce(
    (out, [x, y, z, d], i) => shave(out, [x, y, z, d + by], c.f[i]!.ink),
    box,
  );
};

const chosen = (c: Cage, pick: Pick): number[] => {
  const all = c.f.map((f) => {
    const p = spots(c, f),
      n = newell(p);
    return {
      n,
      at: mean(p),
      size: p.reduce(
        (a, q, i) => a + dot(cross(sub(q, p[0]!), sub(p[(i + 1) % p.length]!, p[0]!)), n) / 2,
        0,
      ),
    };
  });
  if (typeof pick === "function")
    return all.flatMap((q, i) => (pick(q.n, q.at, q.size) ? [i] : []));
  const want = unit(pick),
    near = all.map((q, i) => ({ i, size: q.size, by: dot(q.n, want) })),
    wide = Math.max(...near.map((q) => (q.by > 0.7 ? q.size : 0)));
  return [
    near.reduce((best, q) => (q.size >= wide * 0.34 && q.by > best.by ? q : best), {
      i: 0,
      size: 0,
      by: -2,
    }).i,
  ];
};

export const chamfered = (
  c: Cage,
  w: number,
  pick: (n: V3, at: V3) => boolean = () => true,
): Cage => {
  const face = c.f.map((f) => ({ ...f, n: newell(spots(c, f)) })),
    side = new Map<string, number>(),
    cuts: [Plane, number][] = [];
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => side.set(`${a},${f.loop[(k + 1) % f.loop.length]!}`, i)),
  );
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => {
      const b = f.loop[(k + 1) % f.loop.length]!,
        j = side.get(`${b},${a}`);
      if (j === undefined || j < i) return;
      const g = face[j]!,
        bend = dot(f.n, g.n),
        n = unit(plus(f.n, g.n)),
        at = mixv(c.p[a]!, c.p[b]!, 0.5);
      if (bend > 0.93 || !pick(n, at)) return;
      cuts.push([
        [n[0], n[1], n[2], dot(n, at) - w * Math.sqrt((1 - bend) / 2)],
        f.n[1] > g.n[1] ? f.ink : g.ink,
      ]);
    }),
  );
  return cuts.reduce((q, [p, ink]) => shave(q, p, ink), c);
};

export const seat = (
  c: Cage,
  pick: V3,
  u = 0,
  v = 0,
  out = 0,
): { at: V3; n: V3; fore: V3; down: V3 } => {
  const f = c.f[chosen(c, pick)[0]!]!,
    p = spots(c, f),
    n = newell(p),
    way: V3 = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, -1, 0];
  const fore = unit(plus(way, n, -dot(way, n))),
    down = cross(n, fore);
  return { at: plus(plus(plus(mean(p), down, u), fore, v), n, out), n, fore, down };
};

export const rimOf = (c: Cage, pick: V3, u = 0, v = 0): V2[] => {
  const s = seat(c, pick, u, v);
  return spots(c, c.f[chosen(c, pick)[0]!]!).map((p): V2 => {
    const d = sub(p, s.at);
    return [dot(d, s.down), dot(d, s.fore)];
  });
};

export const corners = (c: Cage, pick: V3, w: number): { at: V3; n: V3; fore: V3; down: V3 }[] => {
  const p = spots(c, c.f[chosen(c, pick)[0]!]!),
    s = seat(c, pick);
  return inward(
    p,
    s.n,
    p.map(() => w),
  ).map((at) => ({ ...s, at }));
};

export const tag = (
  c: Cage,
  pick: V3,
  key: string,
  w: number,
  u = 0,
  v = 0,
  turn = 0,
): { key: string; at: V3; n: V3; w: number; turn: number; deep: number } => {
  const s = seat(c, pick, u, v);
  return { key, at: s.at, n: s.n, w, turn, deep: 0.075 };
};

export const dent = (c: Cage, pick: Pick, d: Dent): Cage => {
  const on = new Set(chosen(c, pick));
  return { p: c.p, f: c.f.map((f, i) => (on.has(i) ? { ...f, dent: d } : f)) };
};
export const dye = (c: Cage, pick: Pick, ink: number): Cage => {
  const on = new Set(chosen(c, pick));
  return { p: c.p, f: c.f.map((f, i) => (on.has(i) ? { ...f, ink } : f)) };
};

const inward = (loop: readonly V3[], n: V3, w: readonly number[]): V3[] => {
  const k = loop.length,
    way = loop.map((v, i) => unit(sub(loop[(i + 1) % k]!, v))),
    live = loop.map((v, i) => Math.hypot(...sub(loop[(i + 1) % k]!, v)) > 1e-6);
  const spot = (i: number): V3 => {
    let p = (i + k - 1) % k,
      q = i % k;
    while (!live[p]) p = (p + k - 1) % k;
    while (!live[q]) q = (q + 1) % k;
    const a = way[p]!,
      b = way[q]!,
      at = plus(loop[p]!, cross(n, a), w[p]!),
      to = plus(loop[q]!, cross(n, b), w[q]!),
      s = dot(cross(a, b), n);
    const v = loop[i % k]!,
      near = p === (i + k - 1) % k && q === i % k,
      slide = (e: number, by: number): number =>
        Math.min(
          by / Math.max(Math.abs(s), 0.16),
          Math.hypot(...sub(loop[(e + 1) % k]!, loop[e]!)) * 0.4,
        );
    if (near && !w[p]) return w[q] ? plus(v, a, -slide(p, w[q]!)) : v;
    if (near && !w[q]) return plus(v, b, slide(q, w[p]!));
    const hit = Math.abs(s) < 0.02 ? at : plus(at, a, dot(cross(sub(to, at), b), n) / s),
      far = Math.max(w[p]!, w[q]!);
    return near && Math.hypot(...sub(hit, v)) > far * 8
      ? plus(v, unit(plus(cross(n, a), cross(n, b))), far)
      : hit;
  };
  for (let left = live.filter(Boolean).length; left > 3; left--) {
    const at = loop.map((_, i) => spot(i));
    let worst = -1,
      low = -1e-6;
    way.forEach((d, i) => {
      const l = live[i] ? dot(sub(at[(i + 1) % k]!, at[i]!), d) : 0;
      if (l < low) [worst, low] = [i, l];
    });
    if (worst < 0) return at;
    live[worst] = false;
  }
  return loop.map((_, i) => spot(i));
};
const shrunk = (loop: readonly V3[], n: V3, by: number): V3[] | null => {
  const at = inward(
      loop,
      n,
      loop.map(() => by),
    ),
    area = at.reduce(
      (a, p, i) => a + dot(cross(sub(p, at[0]!), sub(at[(i + 1) % at.length]!, at[0]!)), n),
      0,
    );
  return area > 2e-3 &&
    at.every((p) =>
      loop.every(
        (a, i) =>
          dot(cross(n, unit(sub(loop[(i + 1) % loop.length]!, a))), sub(p, a)) > by * 0.6 ||
          Math.hypot(...sub(loop[(i + 1) % loop.length]!, a)) < 1e-5,
      ),
    )
    ? at
    : null;
};
const distinct = (list: readonly number[]): number[] =>
  list.filter((v, i) => v !== list[(i + 1) % list.length]);
const welded = ({ p, f }: Cage): Cage => {
  const to = p.map((v) => p.findIndex((q) => Math.hypot(...sub(q, v)) < 2e-3));
  return {
    p,
    f: f
      .map((q) => ({ ...q, loop: distinct(q.loop.map((i) => to[i]!)) }))
      .filter((q) => new Set(q.loop).size > 2),
  };
};

function sunken(c: Cage, tol: number): Cage {
  const p = [...c.p],
    f: Facet[] = [];
  const lay = (list: readonly V3[]): number[] => {
    const first = p.length;
    return list.map((q) => {
      const near = p.findIndex((v, i) => i >= first && Math.hypot(...sub(v, q)) < 1e-5);
      return near < 0 ? p.push(q) - 1 : near;
    });
  };
  const work = [...c.f];
  while (work.length) {
    const face = work.pop()!,
      { dent: d } = face;
    if (!d) {
      f.push(face);
      continue;
    }
    const at = face.loop.map((i) => p[i]!),
      n = newell(at),
      ink = d.ink ?? face.ink,
      flat = Math.abs(d.deep) < tol;
    if (flat && ink === face.ink) {
      f.push({ loop: face.loop, ink: face.ink });
      continue;
    }
    const slim = d.w > 0 ? shrunk(at, n, d.w) : null;
    if (d.w > 0 && !slim) {
      f.push({ loop: face.loop, ink: face.ink });
      continue;
    }
    const rim = slim ? lay(slim) : [...face.loop];
    const k = rim.length;
    if (d.w > 0)
      for (let i = 0; i < k; i++)
        f.push({
          loop: distinct([face.loop[i]!, face.loop[(i + 1) % k]!, rim[(i + 1) % k]!, rim[i]!]),
          ink: face.ink,
        });
    if (flat) {
      f.push({ loop: distinct(rim), ink });
      continue;
    }
    const lip = distinct(rim),
      top = lip.map((i) => p[i]!),
      low = lay(
        (d.slope
          ? inward(
              top,
              n,
              top.map(() => d.slope!),
            )
          : top
        ).map((q) => plus(q, n, -d.deep)),
      );
    lip.forEach((a, i) =>
      f.push({
        loop: distinct([a, lip[(i + 1) % lip.length]!, low[(i + 1) % lip.length]!, low[i]!]),
        ink: d.wall ?? ink,
      }),
    );
    work.push({ loop: distinct(low), ink, ...(d.next ? { dent: d.next } : {}) });
  }
  return { p, f };
}

function lid(pen: Pen, loop: readonly V3[], n: V3, ink: number): void {
  if (loop.length < 3) return;
  if (loop.length === 3) return pen.face(loop[0]!, loop[1]!, loop[2]!, n, n, n, 0, ink);
  const u = unit(sub(loop[1]!, loop[0]!)),
    v = cross(n, u),
    flat = loop.map((q) => new Vector2(dot(q, u), dot(q, v)));
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat, []) as [number, number, number][])
    pen.face(loop[a]!, loop[b]!, loop[c]!, n, n, n, 0, ink);
}

export function bevelled(source: Cage, c: number, d: Detail): Mesh {
  const pen = new Pen(),
    cage = sunken(welded(source), d.level ? d.tol : 0),
    w0 = c * 0.6 < d.tol && d.level ? 0 : c;
  const face = cage.f.map((f) => {
    const at = spots(cage, f);
    return { ...f, at, n: newell(at) };
  });
  const side = new Map<string, number>();
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => side.set(`${a},${f.loop[(k + 1) % f.loop.length]!}`, i)),
  );
  const wide = new Map<string, number>();
  const room = (f: (typeof face)[number], k: number): number => {
    const l = f.at.length,
      [z, a, b, y] = [f.at[(k + l - 1) % l]!, f.at[k]!, f.at[(k + 1) % l]!, f.at[(k + 2) % l]!],
      e = unit(sub(b, a));
    return Math.min(Math.hypot(...cross(sub(z, a), e)), Math.hypot(...cross(sub(y, b), e))) * 0.42;
  };
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => {
      const b = f.loop[(k + 1) % f.loop.length]!,
        other = side.get(`${b},${a}`);
      if (other === undefined || other < i) return;
      const g = face[other]!,
        bend = Math.acos(Math.min(1, dot(f.n, g.n)));
      const w = bend < 0.12 ? 0 : Math.min(w0, room(f, k), room(g, g.loop.indexOf(b)));
      wide.set(`${a},${b}`, w);
      wide.set(`${b},${a}`, w);
    }),
  );
  const inner = face.map((f) =>
    inward(
      f.at,
      f.n,
      f.loop.map((a, k) => wide.get(`${a},${f.loop[(k + 1) % f.loop.length]!}`) ?? 0),
    ),
  );
  face.forEach((f, i) => lid(pen, inner[i]!, f.n, f.ink));
  if (!w0) return pen.mesh;
  const worn = c > 0.12 ? 0 : 255;
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => {
      const l = f.loop.length,
        b = f.loop[(k + 1) % l]!,
        j = side.get(`${b},${a}`);
      if (j === undefined || j < i || !wide.get(`${a},${b}`)) return;
      const g = face[j]!,
        q = g.loop.indexOf(b),
        ink = f.ink === g.ink ? f.ink : dot(f.n, [0, 1, 0]) > dot(g.n, [0, 1, 0]) ? f.ink : g.ink;
      pen.quad(
        inner[i]![k]!,
        inner[i]![(k + 1) % l]!,
        inner[j]![q]!,
        inner[j]![(q + 1) % g.loop.length]!,
        f.n,
        f.n,
        g.n,
        g.n,
        worn,
        ink,
      );
    }),
  );
  const around = new Map<number, { i: number; k: number }[]>();
  face.forEach((f, i) =>
    f.loop.forEach((a, k) => around.set(a, [...(around.get(a) ?? []), { i, k }])),
  );
  for (const list of around.values()) {
    const ring = [list[0]!];
    for (let n = 1; n < list.length; n++) {
      const { i, k } = ring.at(-1)!,
        f = face[i]!,
        a = f.loop[k]!,
        prev = f.loop[(k + f.loop.length - 1) % f.loop.length]!,
        next = side.get(`${a},${prev}`);
      const hit = list.find((q) => q.i === next);
      if (!hit || ring.includes(hit)) break;
      ring.push(hit);
    }
    const at = ring
      .map(({ i, k }) => ({ p: inner[i]![k]!, n: face[i]!.n, ink: face[i]!.ink }))
      .filter((q, i, all) => Math.hypot(...sub(q.p, all[(i + 1) % all.length]!.p)) > 1e-5);
    for (let i = 1; i + 1 < at.length; i++)
      pen.face(
        at[0]!.p,
        at[i]!.p,
        at[i + 1]!.p,
        at[0]!.n,
        at[i]!.n,
        at[i + 1]!.n,
        worn,
        at[0]!.ink,
      );
  }
  return pen.mesh;
}

interface Pocket {
  up: number;
  planes: Plane[];
}
const pockets = (c: Cage): Pocket[] =>
  c.f.flatMap((f) => {
    const out: Pocket[] = [];
    let loop = spots(c, f),
      d = f.dent;
    const n = newell(loop);
    while (d && Math.abs(d.deep) > 1e-6) {
      if (d.w > 0) {
        const slim = shrunk(loop, n, d.w);
        if (!slim) {
          console.warn(
            `  dent: no room for ${d.w} at ${mean(loop)
              .map((v) => v.toFixed(2))
              .join()}`,
          );
          break;
        }
        loop = slim;
      }
      const at = loop,
        high = dot(n, at[0]!),
        wall = at.flatMap((a, i): Plane[] => {
          const e = sub(at[(i + 1) % at.length]!, a);
          return Math.hypot(...e) < 1e-5 ? [] : [through(unit(cross(e, n)), a)];
        });
      out.push({
        up: Math.sign(d.deep),
        planes:
          d.deep > 0
            ? [...wall, [-n[0], -n[1], -n[2], d.deep - high]]
            : [...wall, [n[0], n[1], n[2], high - d.deep], [-n[0], -n[1], -n[2], 0.05 - high]],
      });
      loop = (
        d.slope
          ? inward(
              at,
              n,
              at.map(() => d!.slope!),
            )
          : at
      ).map((q) => plus(q, n, -d!.deep));
      d = d.next;
    }
    return out;
  });

const num = (v: number): string => (v < 0 ? `(${v.toFixed(6)})` : v.toFixed(6));

export function plated(c: Cage, bevel = 0.04): Solid {
  const planes = planesOf(c),
    holes = pockets(welded(c)),
    high = Math.max(0, ...c.f.map((f) => -(f.dent?.deep ?? 0)));
  const box = (pick: (...v: number[]) => number, by: number): V3 =>
    [0, 1, 2].map((k) => pick(...c.p.map((q) => q[k]!)) + by) as unknown as V3;
  return {
    lo: box(Math.min, -high),
    hi: box(Math.max, high),
    planes,
    e: (g: Gen, x, y, z) => {
      const far = ([a, b, k, d]: Plane): string =>
        g.v(`${num(a)}*${x}+${num(b)}*${y}+${num(k)}*${z}-${num(d)}`);
      const list = planes.map(far),
        d = holes.reduce(
          (q, h) => {
            const v = `max(${h.planes.map(far).join()})`;
            return g.v(h.up > 0 ? `max(${q},-${v})` : `min(${q},${v})`);
          },
          g.v(`max(${list.join()})`),
        );
      if (!g.want) return [d, "-1"];
      const inks = c.f.map((f) => f.ink);
      return [
        d,
        inks.every((v) => v === inks[0])
          ? String(inks[0])
          : inks.reduceRight(
              (rest, ink, i) =>
                i === inks.length - 1 ? String(ink) : `(${list[i]}===${d}?${ink}:${rest})`,
              "-1",
            ),
      ];
    },
    make: (d) => bevelled(c, bevel, d),
  };
}

export const ribbed3 = (
  list: readonly { at: number; p: readonly V2[] }[],
  axis: "x" | "y" | "z",
  ink = -1,
): Cage => {
  const put = (u: number, v: number, w: number): V3 =>
    axis === "y" ? [u, w, v] : axis === "x" ? [w, v, u] : [u, v, w];
  return hull(
    list.flatMap(({ at, p }) => p.map(([u, v]) => put(u, v, at))),
    ink,
  );
};

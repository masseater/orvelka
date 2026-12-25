import { createHash } from "node:crypto";
import { cross, sub, type V3 } from "#/vec.ts";
import type { Skin } from "./finish.ts";
import { bare, prune, samples, swell, type Detail, type Dist, type Mesh } from "./mesh.ts";
import { add, bits, compile, type Solid } from "./sdf.ts";

const TOL = [0.005, 0.018, 0.09];
const LIMIT = [0, 0.07, 0.45];
const LIFT = 0.009;

const meets = (a: Solid, b: Solid): boolean =>
  [0, 1, 2].every((k) => a.lo[k]! < b.hi[k]! + 0.01 && a.hi[k]! > b.lo[k]! - 0.01);

function flush(m: Mesh, dist: Dist): number {
  let area = 0;
  const e = 1e-3;
  for (let t = 0; t < m.mat.length; t++) {
    const p = [0, 1, 2].map((k): V3 => {
      const v = m.idx[t * 3 + k]! * 3;
      return [m.pos[v]!, m.pos[v + 1]!, m.pos[v + 2]!];
    }) as [V3, V3, V3];
    const [x, y, z] = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    const l = Math.sqrt(x * x + y * y + z * z);
    if (l < 1e-9) continue;
    const spots =
      l > 0.06
        ? samples(m, t, 0.3).slice(3)
        : [
            [
              (p[0][0] + p[1][0] + p[2][0]) / 3,
              (p[0][1] + p[1][1] + p[2][1]) / 3,
              (p[0][2] + p[1][2] + p[2][2]) / 3,
            ] as V3,
          ];
    let hit = 0;
    for (const [a, b, c] of spots) {
      if (Math.abs(dist(a, b, c)) > 0.006) continue;
      const g = [
        dist(a + e, b, c) - dist(a - e, b, c),
        dist(a, b + e, c) - dist(a, b - e, c),
        dist(a, b, c + e) - dist(a, b, c - e),
      ] as const;
      const n = Math.hypot(...g);
      if (n > 1e-9 && (g[0] * x + g[1] * y + g[2] * z) / n / l > 0.97) hit++;
    }
    area += (l / 2) * (hit / spots.length);
  }
  return area;
}

export interface Trim {
  mesh: Mesh;
  tone: number;
}

export function sort(
  s: Solid,
  levels: number,
  ease: readonly number[],
): { soft: Solid | null; trims: Trim[][] } {
  const kids = bits(s);
  const details = Array.from({ length: levels }, (_, level): Detail => ({
    level,
    tol: TOL[level]! * (ease[level] ?? 1),
  }));
  const made = kids.map((k) => {
    if (!k.make) return null;
    const list = details.map((d) => k.make!(d));
    return list.every((m) => m) ? (list as Mesh[]) : null;
  });
  if (!made.some((m) => m)) return { soft: s, trims: [] };
  const rest = kids.filter((_, i) => !made[i]);
  const soft = rest.length ? add(...rest) : null;
  const first = made.findIndex((m) => !m);
  const under = soft && compile(soft, 0).dist;
  const all = details.map((d) => compile(s, 0, d.level).dist);
  const dists = new Map<number, Dist>();
  const distOf = (i: number): Dist => {
    let d = dists.get(i);
    if (!d) dists.set(i, (d = compile(kids[i]!, 0).dist));
    return d;
  };
  const trims: Trim[][] = details.map(() => []);
  made.forEach((list, i) => {
    if (!list) return;
    const top = list[0]!;
    let push = 0;
    if (under && soft && meets(kids[i]!, soft) && flush(top, under) > 0.002)
      push = i > first ? -LIFT : LIFT;
    for (let j = 0; j < i && !push; j++)
      if (made[j] && meets(kids[i]!, kids[j]!) && flush(top, distOf(j)) > 0.002) push = -LIFT;
    list.forEach((m, level) => {
      if (!m.mat.length) return;
      const out = prune(
        bare(push ? swell(m, push) : m, all[level]!, 0.012 + TOL[level]!),
        LIMIT[level]!,
      );
      if (out.mat.length)
        trims[level]!.push({ mesh: out, tone: (Math.imul(i + 3, 2654435761) >>> 13) & 255 });
    });
  });
  return { soft, trims };
}

export function print(trims: readonly (readonly Trim[])[]): string {
  const h = createHash("sha1");
  for (const list of trims)
    for (const { mesh, tone } of list) {
      h.update(Float32Array.from(mesh.pos));
      h.update(Uint32Array.from(mesh.idx));
      h.update(Float32Array.from(mesh.nor));
      h.update(Int32Array.from(mesh.mat));
      h.update(Uint8Array.from([...mesh.ridge, tone]));
    }
  return h.digest("hex");
}

export function attach(s: Skin | null, list: readonly Trim[], fallback: number): Skin {
  const base = s?.mat.length ?? 0;
  const pos: number[] = [],
    mat: number[] = [],
    idx: number[] = [],
    lean: number[] = [],
    ridge: number[] = [],
    tone: number[] = [];
  for (const { mesh: m, tone: q } of list) {
    const made = new Map<number, number>();
    m.idx.forEach((v, i) => {
      const t = Math.floor(i / 3),
        ink = m.mat[t]! < 0 ? fallback : m.mat[t]!;
      const key = v * 65536 + ink;
      let id = made.get(key);
      if (id === undefined) {
        id = base + mat.length;
        made.set(key, id);
        pos.push(m.pos[v * 3]!, m.pos[v * 3 + 1]!, m.pos[v * 3 + 2]!);
        mat.push(ink);
      }
      idx.push(id);
      if (i % 3 === 0) {
        ridge.push(m.ridge[t]!);
        tone.push(q);
      }
    });
    for (const v of m.nor) lean.push(v);
  }
  const from = (s?.idx.length ?? 0) / 3;
  const join = <T extends Float32Array | Uint16Array | Uint32Array>(
    make: new (n: number) => T,
    a: T | undefined,
    b: number[],
  ): T => {
    const out = new make((a?.length ?? 0) + b.length);
    if (a) out.set(a);
    out.set(b, a?.length ?? 0);
    return out;
  };
  return {
    pos: join(Float32Array, s?.pos, pos),
    idx: join(Uint32Array, s?.idx, idx),
    mat: join(Uint16Array, s?.mat, mat),
    lean: join(Float32Array, s?.lean, lean),
    crisp: { from, ridge: Uint8Array.from(ridge), tone: Uint8Array.from(tone) },
  };
}

import type { Raw } from "./contour.ts";
import type { Skin } from "./finish.ts";
import type { Field, Pins } from "./sdf.ts";

const SIDES = 6;
const E = 1.5e-3;

function slope(
  f: (x: number, y: number, z: number) => number,
  p: readonly number[],
): [number, number, number] {
  const [x, y, z] = p as [number, number, number];
  return [
    (f(x + E, y, z) - f(x - E, y, z)) / 2 / E,
    (f(x, y + E, z) - f(x, y - E, z)) / 2 / E,
    (f(x, y, z + E) - f(x, y, z - E)) / 2 / E,
  ];
}

interface Rivet {
  at: number[];
  n: number[];
  r: number;
  mat: number;
}

export function rivets(raw: Raw, field: Field, pins: Pins, h: number): Rivet[] {
  const tag = new Float64Array(2);
  const near = (x: number, y: number, z: number): number => pins.near(x, y, z, tag);
  const spots = new Map<string, Rivet[]>();
  const found: Rivet[] = [];
  const cell = (p: readonly number[], d: readonly number[] = [0, 0, 0]): string =>
    p.map((v, k) => Math.floor(v / 0.1) + d[k]!).join();
  const around: number[][] = [];
  for (let i = 0; i < 27; i++)
    around.push([(i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1]);
  const taken = (p: readonly number[], far: number): boolean =>
    around.some((d) =>
      spots
        .get(cell(p, d))
        ?.some((q) => Math.hypot(q.at[0]! - p[0]!, q.at[1]! - p[1]!, q.at[2]! - p[2]!) < far),
    );
  for (let i = 0; i < raw.pos.length; i += 3) {
    const p = [raw.pos[i]!, raw.pos[i + 1]!, raw.pos[i + 2]!];
    let d = near(p[0]!, p[1]!, p[2]!);
    if (d > h * 1.6 || taken(p, h * 1.7)) continue;
    let lean = 1;
    for (let k = 0; k < 10; k++) {
      if (d > 2.5e-3) {
        const g = slope(near, p),
          q = g[0] ** 2 + g[1] ** 2 + g[2] ** 2;
        if (q < 0.05) break;
        lean = Math.sqrt(q);
        for (let a = 0; a < 3; a++) p[a]! -= (d * g[a]!) / q;
      }
      const s = field.dist(p[0]!, p[1]!, p[2]!),
        g = slope(field.dist, p),
        q = Math.max(0.3, g[0] ** 2 + g[1] ** 2 + g[2] ** 2);
      for (let a = 0; a < 3; a++) p[a]! -= (s * g[a]!) / q;
      d = near(p[0]!, p[1]!, p[2]!);
      if (d < 2.5e-3 && Math.abs(s) < 1e-3) break;
    }
    if (d > 6e-3 || Math.abs(field.dist(p[0]!, p[1]!, p[2]!)) > 4e-3 || taken(p, 0.045)) continue;
    d = near(p[0]!, p[1]!, p[2]!);
    const r = tag[0]! / Math.min(1.3, Math.max(0.8, lean)),
      mat = tag[1]!;
    const g = slope(field.dist, p),
      l = Math.hypot(...g) || 1,
      n = g.map((v) => v / l);
    const side = Math.abs(n[1]!) < 0.8 ? [0, 1, 0] : [1, 0, 0];
    const u = [
      side[1]! * n[2]! - side[2]! * n[1]!,
      side[2]! * n[0]! - side[0]! * n[2]!,
      side[0]! * n[1]! - side[1]! * n[0]!,
    ];
    const m = Math.hypot(...u);
    for (let a = 0; a < 3; a++) u[a]! /= m;
    const v = [
      n[1]! * u[2]! - n[2]! * u[1]!,
      n[2]! * u[0]! - n[0]! * u[2]!,
      n[0]! * u[1]! - n[1]! * u[0]!,
    ];
    let ok = true;
    for (let a = 0; a < 8 && ok; a++) {
      const c = Math.cos((a * Math.PI) / 4) * r * 0.95,
        s = Math.sin((a * Math.PI) / 4) * r * 0.95;
      ok =
        Math.abs(
          field.dist(
            p[0]! + u[0]! * c + v[0]! * s,
            p[1]! + u[1]! * c + v[1]! * s,
            p[2]! + u[2]! * c + v[2]! * s,
          ),
        ) <
        r * 0.24;
    }
    if (!ok) continue;
    const own = field.mat(p[0]! - n[0]! * 1e-3, p[1]! - n[1]! * 1e-3, p[2]! - n[2]! * 1e-3) & 31;
    const spot: Rivet = { at: p, n, r, mat: mat < 0 ? own : mat };
    found.push(spot);
    const key = cell(p);
    const list = spots.get(key);
    if (list) list.push(spot);
    else spots.set(key, [spot]);
  }
  return found;
}

export function hammer(s: Skin, list: readonly Rivet[]): Skin {
  if (!list.length) return s;
  const verts = SIDES * 2 + 1,
    tris = SIDES * 3;
  const base = s.mat.length;
  const pos = new Float32Array(s.pos.length + list.length * verts * 3),
    mat = new Uint16Array(base + list.length * verts);
  const idx = new Uint32Array(s.idx.length + list.length * tris * 3),
    lean = new Float32Array(idx.length * 3);
  pos.set(s.pos);
  mat.set(s.mat);
  idx.set(s.idx);
  if (s.lean) lean.set(s.lean);
  let i = s.idx.length;
  list.forEach((q, k) => {
    const o = base + k * verts;
    const side = Math.abs(q.n[1]!) < 0.8 ? [0, 1, 0] : [1, 0, 0];
    const u = [
      side[1]! * q.n[2]! - side[2]! * q.n[1]!,
      side[2]! * q.n[0]! - side[0]! * q.n[2]!,
      side[0]! * q.n[1]! - side[1]! * q.n[0]!,
    ];
    const m = Math.hypot(...u);
    for (let a = 0; a < 3; a++) u[a]! /= m;
    const v = [
      q.n[1]! * u[2]! - q.n[2]! * u[1]!,
      q.n[2]! * u[0]! - q.n[0]! * u[2]!,
      q.n[0]! * u[1]! - q.n[1]! * u[0]!,
    ];
    const normals: number[][] = [];
    const put = (
      j: number,
      c: number,
      e: number,
      w: number,
      high: number,
      flat: number,
      up: number,
    ): void => {
      const nor = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        const out = u[a]! * c + v[a]! * e;
        pos[(o + j) * 3 + a] = q.at[a]! + out * w * q.r + q.n[a]! * high * q.r;
        nor[a] = out * flat + q.n[a]! * up;
      }
      const l = Math.hypot(...nor);
      normals[j] = nor.map((x) => x / l);
      mat[o + j] = q.mat;
    };
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      put(j, Math.cos(a), Math.sin(a), 1, -0.3, 0.86, 0.5);
      put(SIDES + j, Math.cos(a), Math.sin(a), 0.74, 0.44, 0.62, 0.78);
    }
    put(SIDES * 2, 0, 0, 0, 0.66, 0, 1);
    const face = (...c: number[]): void => {
      for (const j of c) {
        idx[i] = o + j;
        for (let a = 0; a < 3; a++) lean[i * 3 + a] = normals[j]![a]!;
        i++;
      }
    };
    for (let j = 0; j < SIDES; j++) {
      const w = (j + 1) % SIDES;
      face(j, w, SIDES + w);
      face(j, SIDES + w, SIDES + j);
      face(SIDES + j, SIDES + w, SIDES * 2);
    }
  });
  return { pos, idx, mat, lean };
}

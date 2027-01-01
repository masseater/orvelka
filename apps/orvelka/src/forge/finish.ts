import { MeshoptSimplifier } from "meshoptimizer";
import type { Raw } from "./contour.ts";
import type { Field } from "./sdf.ts";

export interface Skin {
  pos: Float32Array;
  idx: Uint32Array;
  mat: Uint16Array;
  lean?: Float32Array;
  crisp?: { from: number; ridge: Uint8Array; tone: Uint8Array };
}

export interface Shaded {
  pos: Float32Array;
  nor: Float32Array;
  mat: Uint16Array;
  tone: Uint8Array;
  ridge: Uint8Array;
  idx: Uint32Array;
}

export function split(raw: Raw, mat: Field["mat"]): Skin {
  const { pos, idx, sharp } = raw;
  const n = pos.length / 3;
  const own = new Uint16Array(n);
  for (let i = 0; i < n; i++) own[i] = mat(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!);
  const points: number[] = Array.from(pos);
  const outPos: number[] = [];
  const outMat: number[] = [];
  const outIdx: number[] = [];
  const made = new Map<number, number>();
  const put = (v: number, m: number): number => {
    const key = v * 65536 + m;
    let k = made.get(key);
    if (k === undefined) {
      k = outMat.length;
      made.set(key, k);
      outPos.push(points[v * 3]!, points[v * 3 + 1]!, points[v * 3 + 2]!);
      outMat.push(m);
    }
    return k;
  };
  const crossings = new Map<number, number>();
  const edge = (a: number, b: number): number => (a < b ? a * n + b : b * n + a);
  const cross = (a: number, b: number, ma: number, mb: number): void => {
    const key = edge(a, b);
    if (crossings.has(key)) return;
    const flip = a > b;
    const p = flip ? b : a,
      q = flip ? a : b,
      mp = flip ? mb : ma;
    const x = points[p * 3]!,
      y = points[p * 3 + 1]!,
      z = points[p * 3 + 2]!;
    const dx = points[q * 3]! - x,
      dy = points[q * 3 + 1]! - y,
      dz = points[q * 3 + 2]! - z;
    let t0 = 0,
      t1 = 1;
    for (let k = 0; k < 11; k++) {
      const t = (t0 + t1) / 2;
      if (mat(x + dx * t, y + dy * t, z + dz * t) === mp) t0 = t;
      else t1 = t;
    }
    const t = Math.min(0.96, Math.max(0.04, (t0 + t1) / 2));
    crossings.set(key, points.length / 3);
    points.push(x + dx * t, y + dy * t, z + dz * t);
  };
  const corner = new Uint16Array(idx.length);
  for (let i = 0; i < idx.length; i += 3) {
    const c = [idx[i]!, idx[i + 1]!, idx[i + 2]!];
    const m = c.map((v) => own[v]!);
    if (m[0] !== m[1] || m[1] !== m[2] || sharp[c[0]!] || sharp[c[1]!] || sharp[c[2]!]) {
      const g = [0, 1, 2].map(
        (k) => (pos[c[0]! * 3 + k]! + pos[c[1]! * 3 + k]! + pos[c[2]! * 3 + k]!) / 3,
      );
      for (let k = 0; k < 3; k++) {
        const v = c[k]! * 3,
          w = 0.3;
        m[k] = mat(
          pos[v]! * (1 - w) + g[0]! * w,
          pos[v + 1]! * (1 - w) + g[1]! * w,
          pos[v + 2]! * (1 - w) + g[2]! * w,
        );
      }
      for (let k = 0; k < 3; k++)
        if (m[k] !== m[(k + 1) % 3]) cross(c[k]!, c[(k + 1) % 3]!, m[k]!, m[(k + 1) % 3]!);
    }
    corner[i] = m[0]!;
    corner[i + 1] = m[1]!;
    corner[i + 2] = m[2]!;
  }
  const face = (m: number, ...v: number[]): void => {
    for (let k = 1; k + 1 < v.length; k++)
      outIdx.push(put(v[0]!, m), put(v[k]!, m), put(v[k + 1]!, m));
  };
  for (let i = 0; i < idx.length; i += 3) {
    const c = [idx[i]!, idx[i + 1]!, idx[i + 2]!],
      m = [corner[i]!, corner[i + 1]!, corner[i + 2]!];
    const e = [0, 1, 2].map((k) => crossings.get(edge(c[k]!, c[(k + 1) % 3]!)));
    if (m[0] === m[1] && m[1] === m[2]) {
      const count = e.filter((v) => v !== undefined).length;
      if (!count) face(m[0]!, c[0]!, c[1]!, c[2]!);
      else if (count === 3) {
        for (let k = 0; k < 3; k++) face(m[0]!, c[k]!, e[k]!, e[(k + 2) % 3]!);
        face(m[0]!, e[0]!, e[1]!, e[2]!);
      } else {
        const k =
          count === 1
            ? e.findIndex((v) => v !== undefined)
            : (e.findIndex((v) => v === undefined) + 1) % 3;
        const a = c[k]!,
          b = c[(k + 1) % 3]!,
          d = c[(k + 2) % 3]!,
          ab = e[k]!,
          bd = e[(k + 1) % 3];
        if (bd === undefined) {
          face(m[0]!, ab, b, d);
          face(m[0]!, ab, d, a);
        } else {
          face(m[0]!, ab, b, bd);
          face(m[0]!, ab, bd, d, a);
        }
      }
      continue;
    }
    if (m[0] !== m[1] && m[1] !== m[2] && m[2] !== m[0]) {
      const g = points.length / 3;
      for (let k = 0; k < 3; k++)
        points.push((points[e[0]! * 3 + k]! + points[e[1]! * 3 + k]! + points[e[2]! * 3 + k]!) / 3);
      for (let k = 0; k < 3; k++) face(m[k]!, c[k]!, e[k]!, g, e[(k + 2) % 3]!);
      continue;
    }
    const k = m[1] === m[2] ? 0 : m[0] === m[2] ? 1 : 2;
    const pq = e[k]!,
      qr = e[(k + 1) % 3],
      rp = e[(k + 2) % 3]!,
      q = c[(k + 1) % 3]!,
      r = c[(k + 2) % 3]!,
      mq = m[(k + 1) % 3]!;
    face(m[k]!, c[k]!, pq, rp);
    if (qr === undefined) face(mq, pq, q, r, rp);
    else {
      face(mq, qr, pq, q);
      face(mq, qr, r, rp, pq);
    }
  }
  return {
    pos: Float32Array.from(outPos),
    idx: Uint32Array.from(outIdx),
    mat: Uint16Array.from(outMat),
  };
}

export function compact(s: Skin): Skin {
  const map = new Int32Array(s.mat.length).fill(-1);
  const order: number[] = [];
  const idx = new Uint32Array(s.idx.length);
  s.idx.forEach((v, i) => {
    if (map[v]! < 0) {
      map[v] = order.length;
      order.push(v);
    }
    idx[i] = map[v]!;
  });
  const pos = new Float32Array(order.length * 3),
    mat = new Uint16Array(order.length);
  order.forEach((v, i) => {
    pos.set(s.pos.subarray(v * 3, v * 3 + 3), i * 3);
    mat[i] = s.mat[v]!;
  });
  return {
    pos,
    idx,
    mat,
    ...(s.lean ? { lean: s.lean } : {}),
    ...(s.crisp ? { crisp: s.crisp } : {}),
  };
}

export function lean(s: Skin, f: Field["dist"]): Skin {
  const { pos, idx } = s;
  const out = new Float32Array(idx.length * 3);
  const e = 6e-4,
    near = Math.cos((26 * Math.PI) / 180);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t]! * 3, idx[t + 1]! * 3, idx[t + 2]! * 3];
    const at = (k: number, q: number): number => pos[v[k]! + q]!;
    const ux = at(1, 0) - at(0, 0),
      uy = at(1, 1) - at(0, 1),
      uz = at(1, 2) - at(0, 2);
    const vx = at(2, 0) - at(0, 0),
      vy = at(2, 1) - at(0, 1),
      vz = at(2, 2) - at(0, 2);
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const c = [0, 1, 2].map((q) => (at(0, q) + at(1, q) + at(2, q)) / 3);
    for (let k = 0; k < 3; k++) {
      const o = (t + k) * 3;
      out[o] = nx;
      out[o + 1] = ny;
      out[o + 2] = nz;
      const dx = c[0]! - at(k, 0),
        dy = c[1]! - at(k, 1),
        dz = c[2]! - at(k, 2);
      const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (far < 1e-5) continue;
      for (const w of [Math.min(0.5, Math.max(0.08, 0.004 / far)), 0.3, 0.6]) {
        const x = at(k, 0) + dx * w,
          y = at(k, 1) + dy * w,
          z = at(k, 2) + dz * w;
        const e1 = f(x + e, y - e, z - e),
          e2 = f(x - e, y - e, z + e),
          e3 = f(x - e, y + e, z - e),
          e4 = f(x + e, y + e, z + e);
        const gx = e1 - e2 - e3 + e4,
          gy = -e1 - e2 + e3 + e4,
          gz = -e1 + e2 - e3 + e4;
        const m = Math.sqrt(gx * gx + gy * gy + gz * gz);
        if (m < 1e-9 || (gx * nx + gy * ny + gz * nz) / m < near) continue;
        out[o] = gx / m;
        out[o + 1] = gy / m;
        out[o + 2] = gz / m;
        break;
      }
    }
  }
  return { ...s, lean: out };
}

export function plain(s: Skin, mask: number): Skin {
  const ids = weldIds(s.pos);
  const made = new Map<number, number>();
  const map = new Uint32Array(s.mat.length);
  const mat = new Uint16Array(s.mat.length);
  s.mat.forEach((m, v) => {
    const key = ids[v]! * 65536 + (m & mask);
    let k = made.get(key);
    if (k === undefined) {
      k = v;
      made.set(key, v);
      mat[v] = m & mask;
    }
    map[v] = k;
  });
  return compact({ pos: s.pos, mat, idx: s.idx.map((v) => map[v]!) });
}

export async function reduce(s: Skin, error: number, prune = false): Promise<Skin> {
  await MeshoptSimplifier.ready;
  if (!s.idx.length) return s;
  const [idx] = MeshoptSimplifier.simplify(
    s.idx,
    s.pos,
    3,
    0,
    error,
    prune ? ["ErrorAbsolute", "Prune"] : ["ErrorAbsolute"],
  );
  return compact({ pos: s.pos, idx, mat: s.mat });
}

export async function proxy(
  raw: Raw,
  error: number,
): Promise<{ pos: Float32Array; idx: Uint32Array }> {
  await MeshoptSimplifier.ready;
  const [idx] = MeshoptSimplifier.simplify(raw.idx, raw.pos, 3, 0, error, ["ErrorAbsolute"]);
  const s = compact({ pos: raw.pos, idx, mat: new Uint16Array(raw.pos.length / 3) });
  return { pos: s.pos, idx: s.idx };
}

class Union {
  up: Int32Array;
  constructor(n: number) {
    this.up = Int32Array.from({ length: n }, (_, i) => i);
  }
  find(a: number): number {
    while (this.up[a] !== a) {
      this.up[a] = this.up[this.up[a]!]!;
      a = this.up[a]!;
    }
    return a;
  }
  join(a: number, b: number): void {
    const p = this.find(a),
      q = this.find(b);
    if (p !== q) this.up[q] = p;
  }
}

export function weldIds(pos: Float32Array): Int32Array {
  const map = new Map<string, number>();
  const out = new Int32Array(pos.length / 3);
  for (let i = 0; i < out.length; i++) {
    const key = `${pos[i * 3]},${pos[i * 3 + 1]},${pos[i * 3 + 2]}`;
    let id = map.get(key);
    if (id === undefined) {
      id = map.size;
      map.set(key, id);
    }
    out[i] = id;
  }
  return out;
}

const COS = (d: number): number => Math.cos((d * Math.PI) / 180);

export function shade(s: Skin, seed: number): Shaded {
  if (!s.crisp) return smooth(s, seed);
  const { pos, idx, mat, crisp } = s,
    from = crisp.from,
    lean = s.lean!;
  const soft = smooth(
    { pos, idx: idx.subarray(0, from * 3), mat, lean: lean.subarray(0, from * 9) },
    seed,
  );
  const outPos: number[] = [],
    outNor: number[] = [],
    outMat: number[] = [],
    outTone: number[] = [],
    outRidge: number[] = [],
    outIdx: number[] = [];
  const made = new Map<string, number>();
  const base = soft.mat.length;
  for (let i = from * 3; i < idx.length; i++) {
    const t = Math.floor(i / 3) - from,
      v = idx[i]!,
      o = i * 3,
      r = crisp.ridge[t]!,
      q = (crisp.tone[t]! + seed * 53) & 255;
    const key = `${v},${Math.round(lean[o]! * 200)},${Math.round(lean[o + 1]! * 200)},${Math.round(lean[o + 2]! * 200)},${r}`;
    let id = made.get(key);
    if (id === undefined) {
      id = base + outMat.length;
      made.set(key, id);
      outPos.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!);
      outNor.push(lean[o]!, lean[o + 1]!, lean[o + 2]!);
      outMat.push(mat[v]!);
      outTone.push(q);
      outRidge.push(r);
    }
    outIdx.push(id);
  }
  const both = <T extends Float32Array | Uint8Array | Uint16Array | Uint32Array>(
    a: T,
    b: number[],
  ): T => {
    const out = new (a.constructor as new (n: number) => T)(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
  };
  return {
    pos: both(soft.pos, outPos),
    nor: both(soft.nor, outNor),
    mat: both(soft.mat, outMat),
    tone: both(soft.tone, outTone),
    ridge: both(soft.ridge, outRidge),
    idx: both(soft.idx, outIdx),
  };
}

function smooth(s: Skin, seed: number): Shaded {
  const { pos, idx, mat } = s;
  const tris = idx.length / 3;
  const ids = weldIds(pos);
  const fn = new Float32Array(tris * 3),
    area = new Float32Array(tris);
  for (let t = 0; t < tris; t++) {
    const a = idx[t * 3]! * 3,
      b = idx[t * 3 + 1]! * 3,
      c = idx[t * 3 + 2]! * 3;
    const ux = pos[b]! - pos[a]!,
      uy = pos[b + 1]! - pos[a + 1]!,
      uz = pos[b + 2]! - pos[a + 2]!;
    const vx = pos[c]! - pos[a]!,
      vy = pos[c + 1]! - pos[a + 1]!,
      vz = pos[c + 2]! - pos[a + 2]!;
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    const l = Math.sqrt(x * x + y * y + z * z);
    area[t] = l / 2;
    const k = l > 1e-14 ? 1 / l : 0;
    fn[t * 3] = x * k;
    fn[t * 3 + 1] = y * k;
    fn[t * 3 + 2] = z * k;
  }
  const edges = new Map<number, number[]>();
  const big = ids.reduce((a, b) => Math.max(a, b), 0) + 1;
  for (let t = 0; t < tris; t++)
    for (let k = 0; k < 3; k++) {
      const a = ids[idx[t * 3 + k]!]!,
        b = ids[idx[t * 3 + ((k + 1) % 3)]!]!;
      const key = Math.min(a, b) * big + Math.max(a, b);
      const l = edges.get(key);
      if (l) l.push(t);
      else edges.set(key, [t]);
    }
  const flat = new Union(tris),
    panel = new Union(tris);
  const dot = (a: number, b: number): number =>
    fn[a * 3]! * fn[b * 3]! + fn[a * 3 + 1]! * fn[b * 3 + 1]! + fn[a * 3 + 2]! * fn[b * 3 + 2]!;
  const near = COS(2.2);
  for (const l of edges.values())
    if (l.length === 2 && (dot(l[0]!, l[1]!) > near || area[l[0]!]! < 1e-9 || area[l[1]!]! < 1e-9))
      flat.join(l[0]!, l[1]!);
  const region = new Float64Array(tris),
    around = new Float64Array(tris);
  for (let t = 0; t < tris; t++) region[flat.find(t)]! += area[t]!;
  const span = (key: number): number => {
    const a = Math.floor(key / big),
      b = key % big;
    const p = first[a]! * 3,
      q = first[b]! * 3;
    return Math.hypot(pos[p]! - pos[q]!, pos[p + 1]! - pos[q + 1]!, pos[p + 2]! - pos[q + 2]!);
  };
  const first = new Int32Array(big).fill(-1);
  ids.forEach((id, v) => {
    if (first[id]! < 0) first[id] = v;
  });
  const bend = new Float64Array(tris);
  const hinge = (key: number, a: number, b: number): number => {
    const p = Math.floor(key / big),
      q = key % big;
    const third = [0, 1, 2].map((k) => idx[b * 3 + k]!).find((v) => ids[v] !== p && ids[v] !== q);
    if (third === undefined) return 0;
    const base = first[p]! * 3;
    return (
      (pos[third * 3]! - pos[base]!) * fn[a * 3]! +
      (pos[third * 3 + 1]! - pos[base + 1]!) * fn[a * 3 + 1]! +
      (pos[third * 3 + 2]! - pos[base + 2]!) * fn[a * 3 + 2]!
    );
  };
  for (const [key, l] of edges) {
    if (l.length === 2 && flat.find(l[0]!) === flat.find(l[1]!)) continue;
    const w = span(key);
    for (const t of l) around[flat.find(t)]! += w;
    if (l.length !== 2) continue;
    const angle =
      Math.acos(Math.max(-1, Math.min(1, dot(l[0]!, l[1]!)))) *
      (hinge(key, l[0]!, l[1]!) > 0 ? -1 : 1);
    for (const t of l) bend[flat.find(t)]! += w * angle;
  }
  const ridgeOf = (t: number): number => {
    const r = flat.find(t);
    if (!narrow(t)) return 0;
    const turn = (bend[r]! / Math.max(1e-9, around[r]! / 2)) * (180 / Math.PI);
    return turn < 44 ? 0 : turn < 64 ? 136 : 255;
  };
  const narrow = (t: number): boolean => {
    const r = flat.find(t);
    return (region[r]! * 2) / Math.max(1e-9, around[r]!) < 0.15;
  };
  const corner = new Union(tris * 3);
  const slot = (t: number, id: number): number => {
    for (let k = 0; k < 3; k++) if (ids[idx[t * 3 + k]!] === id) return t * 3 + k;
    return -1;
  };
  const soft = COS(15),
    strip = COS(52),
    dent = COS(40);
  for (const [key, l] of edges) {
    if (l.length !== 2) continue;
    const [a, b] = l as [number, number];
    const c = dot(a, b);
    const p = Math.floor(key / big),
      q = key % big;
    const lift = hinge(key, a, b);
    const m = mat[idx[a * 3]!] === mat[idx[b * 3]!];
    if (m && !(lift > 0 && c < dent)) panel.join(a, b);
    if (c > soft || (c > strip && (narrow(a) || narrow(b))))
      for (const id of [p, q]) {
        const i = slot(a, id),
          j = slot(b, id);
        if (i >= 0 && j >= 0) corner.join(i, j);
      }
  }
  const sum = new Float64Array(tris * 9);
  const done = new Map<number, Set<number>>();
  for (let t = 0; t < tris; t++) {
    const r = flat.find(t);
    const w = Math.max(1e-12, region[r]!) ** 2;
    for (let k = 0; k < 3; k++) {
      const c = corner.find(t * 3 + k);
      let set = done.get(c);
      if (!set) done.set(c, (set = new Set()));
      if (set.has(r)) continue;
      set.add(r);
      const n = s.lean,
        o = (t * 3 + k) * 3;
      for (let q = 0; q < 3; q++) sum[c * 3 + q]! += (n ? n[o + q]! : fn[t * 3 + q]!) * w;
    }
  }
  const outPos: number[] = [],
    outNor: number[] = [],
    outMat: number[] = [],
    outTone: number[] = [],
    outRidge: number[] = [];
  const outIdx = new Uint32Array(idx.length);
  const made = new Map<string, number>();
  const tone = (t: number): number => {
    const r = panel.find(t);
    let h = Math.imul(r + 1, 2654435761) ^ Math.imul(seed + 17, 1597334677);
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519);
    return (h >>> 13) & 255;
  };
  for (let t = 0; t < tris; t++)
    for (let k = 0; k < 3; k++) {
      const v = idx[t * 3 + k]!,
        c = corner.find(t * 3 + k),
        q = tone(t),
        e = ridgeOf(t);
      const l = Math.hypot(sum[c * 3]!, sum[c * 3 + 1]!, sum[c * 3 + 2]!) || 1;
      const nx = sum[c * 3]! / l,
        ny = sum[c * 3 + 1]! / l,
        nz = sum[c * 3 + 2]! / l;
      const key = `${ids[v]},${mat[v]},${Math.round(nx * 90)},${Math.round(ny * 90)},${Math.round(nz * 90)},${q},${e >> 4}`;
      let id = made.get(key);
      if (id === undefined) {
        id = outMat.length;
        made.set(key, id);
        outPos.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!);
        outNor.push(nx, ny, nz);
        outMat.push(mat[v]!);
        outTone.push(q);
        outRidge.push(e);
      }
      outIdx[t * 3 + k] = id;
    }
  return {
    pos: Float32Array.from(outPos),
    nor: Float32Array.from(outNor),
    mat: Uint16Array.from(outMat),
    tone: Uint8Array.from(outTone),
    ridge: Uint8Array.from(outRidge),
    idx: outIdx,
  };
}

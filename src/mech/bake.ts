import { ShapeUtils, Vector2 } from "three/webgpu";
import { cross, dot, type V3 } from "#/vec.ts";
import type { Face, Poly } from "./poly.ts";

export interface Baked {
  pos: number[];
  nor: number[];
  info: number[];
  idx: number[];
}

const HARD = Math.cos((24 * Math.PI) / 180);
const ROUND = Math.cos((50 * Math.PI) / 180);
const GRID = 5e3;
const LEAN = 200;
const KEYS = 6;

const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

class Mesh {
  readonly p: Poly;
  readonly faces: readonly Face[];
  readonly from: Int32Array;
  readonly own: Int32Array;
  readonly vert: Int32Array;
  readonly next: Int32Array;
  readonly prev: Int32Array;
  readonly mate: Int32Array;
  readonly hard: Uint8Array;
  readonly seams: [number, number][] = [];
  readonly normal: Float64Array;
  readonly area: Float64Array;

  constructor(p: Poly) {
    this.p = p;
    this.faces = p.faces;
    const n = p.faces.length;
    this.from = new Int32Array(n + 1);
    p.faces.forEach((f, i) => (this.from[i + 1] = this.from[i]! + f.v.length));
    const corners = this.from[n]!;
    this.own = new Int32Array(corners);
    this.vert = new Int32Array(corners);
    this.next = new Int32Array(corners);
    this.prev = new Int32Array(corners);
    this.mate = new Int32Array(corners).fill(-1);
    this.hard = new Uint8Array(corners).fill(1);
    this.normal = new Float64Array(n * 3);
    this.area = new Float64Array(n);
    p.faces.forEach((f, i) => this.lay(f, i));
    this.join();
  }

  private lay({ v }: Face, f: number): void {
    const { pos } = this.p;
    const at = this.from[f]!,
      n = v.length;
    for (let i = 0; i < n; i++) {
      this.own[at + i] = f;
      this.vert[at + i] = v[i]!;
      this.next[at + i] = at + ((i + 1) % n);
      this.prev[at + i] = at + ((i + n - 1) % n);
    }
    const o = pos[v[0]!]!;
    let x = 0,
      y = 0,
      z = 0;
    for (let i = 1; i + 1 < n; i++) {
      const a = pos[v[i]!]!,
        b = pos[v[i + 1]!]!;
      const ax = a[0] - o[0],
        ay = a[1] - o[1],
        az = a[2] - o[2];
      const bx = b[0] - o[0],
        by = b[1] - o[1],
        bz = b[2] - o[2];
      x += ay * bz - az * by;
      y += az * bx - ax * bz;
      z += ax * by - ay * bx;
    }
    const l = long(x, y, z);
    this.area[f] = l / 2;
    this.normal.set(l > 1e-12 ? [x * (1 / l), y * (1 / l), z * (1 / l)] : [0, 1, 0], f * 3);
  }

  private join(): void {
    const { vert, next, own, mate, hard, faces, normal } = this;
    const head = new Int32Array(this.p.pos.length).fill(-1);
    const link: number[] = [],
      far: number[] = [],
      first: number[] = [],
      second: number[] = [],
      count: number[] = [];
    for (let c = 0; c < vert.length; c++) {
      const a = Math.min(vert[c]!, vert[next[c]!]!),
        b = Math.max(vert[c]!, vert[next[c]!]!);
      let e = head[a]!;
      while (e >= 0 && far[e] !== b) e = link[e]!;
      if (e < 0) {
        link.push(head[a]!);
        head[a] = far.push(b) - 1;
        first.push(c);
        second.push(-1);
        count.push(1);
      } else if (count[e]!++ === 1) second[e] = c;
    }
    for (let e = 0; e < far.length; e++) {
      if (count[e] !== 2) continue;
      const a = first[e]!,
        b = second[e]!;
      const f = own[a]! * 3,
        g = own[b]! * 3;
      const bend =
        normal[f]! * normal[g]! + normal[f + 1]! * normal[g + 1]! + normal[f + 2]! * normal[g + 2]!;
      mate[a] = b;
      mate[b] = a;
      hard[a] = hard[b] =
        bend < (faces[own[a]!]!.soft && faces[own[b]!]!.soft ? ROUND : HARD) ? 1 : 0;
      this.seams.push([a, b]);
    }
  }

  sharing(c: number, f: number): number {
    let q = this.from[f]!;
    while (this.vert[q] !== this.vert[c]) q++;
    return q;
  }

  face(c: number): Face {
    return this.faces[this.own[c]!]!;
  }

  facing(c: number): V3 {
    const { normal } = this;
    const f = this.own[c]! * 3;
    return [normal[f]!, normal[f + 1]!, normal[f + 2]!];
  }
}

function chamfer(m: Mesh, bevel: number): Float64Array {
  const { vert, next, prev, own, mate, hard, normal, faces } = m;
  const { pos } = m.p;
  const out = new Float64Array(vert.length * 3);
  const width = (c: number): number => {
    if (!hard[c]) return 0;
    const deep = faces[own[c]!]!.cav >= 1 || (mate[c]! >= 0 && m.face(mate[c]!).cav >= 1);
    return deep ? Math.min(bevel, 0.012) : bevel;
  };
  for (let c = 0; c < vert.length; c++) {
    const f = own[c]! * 3;
    const nx = normal[f]!,
      ny = normal[f + 1]!,
      nz = normal[f + 2]!;
    const at = pos[vert[c]!]!,
      o = pos[vert[prev[c]!]!]!,
      q = pos[vert[next[c]!]!]!;
    let ax = at[0] - o[0],
      ay = at[1] - o[1],
      az = at[2] - o[2];
    let bx = q[0] - at[0],
      by = q[1] - at[1],
      bz = q[2] - at[2];
    const la = long(ax, ay, az),
      lb = long(bx, by, bz);
    if (la > 1e-12) [ax, ay, az] = [ax * (1 / la), ay * (1 / la), az * (1 / la)];
    else [ax, ay, az] = [0, 1, 0];
    if (lb > 1e-12) [bx, by, bz] = [bx * (1 / lb), by * (1 / lb), bz * (1 / lb)];
    else [bx, by, bz] = [0, 1, 0];
    const ix = ny * az - nz * ay,
      iy = nz * ax - nx * az,
      iz = nx * ay - ny * ax;
    const jx = ny * bz - nz * by,
      jy = nz * bx - nx * bz,
      jz = nx * by - ny * bx;
    const wa = width(prev[c]!),
      wb = width(c);
    const k = ix * jx + iy * jy + iz * jz;
    const det = 1 - k * k;
    const s = det < 0.02 ? Math.max(wa, wb) : (wa - k * wb) / det;
    const t = det < 0.02 ? 0 : (wb - k * wa) / det;
    let ux = ix * s + jx * t,
      uy = iy * s + jy * t,
      uz = iz * s + jz * t;
    const l = long(ux, uy, uz);
    const lim = 0.36 * Math.min(la, lb);
    if (l > lim) {
      ux *= lim / l;
      uy *= lim / l;
      uz *= lim / l;
    }
    out[c * 3] = at[0] + ux;
    out[c * 3 + 1] = at[1] + uy;
    out[c * 3 + 2] = at[2] + uz;
  }
  return out;
}

function smooth(m: Mesh): Float64Array {
  const { vert, prev, own, mate, hard, normal, area } = m;
  const out = new Float64Array(vert.length * 3);
  const seen = new Int32Array(m.faces.length).fill(-1);
  for (let c = 0; c < vert.length; c++) {
    const f = own[c]!;
    const w = area[f]! + 1e-6;
    let x = normal[f * 3]! * w,
      y = normal[f * 3 + 1]! * w,
      z = normal[f * 3 + 2]! * w;
    seen[f] = c;
    for (let way = 0; way < 2; way++) {
      let q = c;
      for (let guard = 0; guard < 24; guard++) {
        const e = way ? q : prev[q]!;
        if (hard[e]) break;
        const g = own[mate[e]!]!;
        if (seen[g] === c) break;
        seen[g] = c;
        q = m.sharing(c, g);
        x += normal[g * 3]! * area[g]!;
        y += normal[g * 3 + 1]! * area[g]!;
        z += normal[g * 3 + 2]! * area[g]!;
      }
    }
    const l = long(x, y, z);
    out[c * 3] = l > 1e-12 ? x * (1 / l) : 0;
    out[c * 3 + 1] = l > 1e-12 ? y * (1 / l) : 1;
    out[c * 3 + 2] = l > 1e-12 ? z * (1 / l) : 0;
  }
  return out;
}

class Weld {
  private readonly at: Float64Array;
  private readonly lean: Float64Array;
  readonly out: Baked = { pos: [], nor: [], info: [], idx: [] };
  private readonly keys: number[] = [];
  private table = new Int32Array(1024).fill(-1);
  private readonly now = new Int32Array(KEYS);

  constructor(at: Float64Array, lean: Float64Array) {
    this.at = at;
    this.lean = lean;
  }

  private hash(k: ArrayLike<number>, o: number): number {
    let h = 0;
    for (let i = 0; i < KEYS; i++) h = Math.imul(h ^ k[o + i]!, 0x9e3779b1) ^ (h >>> 15);
    return (h ^ (h >>> 13)) & (this.table.length - 1);
  }

  private grow(): void {
    this.table = new Int32Array(this.table.length * 2).fill(-1);
    const { table, keys } = this;
    for (let v = 0; v * KEYS < keys.length; v++) {
      let h = this.hash(keys, v * KEYS);
      while (table[h]! >= 0) h = (h + 1) & (table.length - 1);
      table[h] = v;
    }
  }

  put(c: number, mat: number, edge: number, cav: number, rnd: number): number {
    const {
      at,
      lean,
      now,
      keys,
      out: { pos, nor, info },
    } = this;
    const o = c * 3;
    for (let i = 0; i < 3; i++) {
      now[i] = Math.round(at[o + i]! * GRID);
      now[i + 3] = Math.round(lean[o + i]! * LEAN);
    }
    let h = this.hash(now, 0);
    for (let v = this.table[h]!; v >= 0; v = this.table[h]!) {
      const k = v * KEYS;
      if (
        keys[k] === now[0] &&
        keys[k + 1] === now[1] &&
        keys[k + 2] === now[2] &&
        keys[k + 3] === now[3] &&
        keys[k + 4] === now[4] &&
        keys[k + 5] === now[5] &&
        info[v * 4] === mat &&
        info[v * 4 + 1] === edge &&
        info[v * 4 + 2] === cav
      )
        return v;
      h = (h + 1) & (this.table.length - 1);
    }
    const v = pos.length / 3;
    this.table[h] = v;
    keys.push(now[0]!, now[1]!, now[2]!, now[3]!, now[4]!, now[5]!);
    pos.push(at[o]!, at[o + 1]!, at[o + 2]!);
    nor.push(lean[o]!, lean[o + 1]!, lean[o + 2]!);
    info.push(mat, edge, cav, rnd);
    if (v * 2 > this.table.length) this.grow();
    return v;
  }

  tri(
    a: number,
    b: number,
    c: number,
    { mat, rnd }: Face,
    cav: number,
    worn: number,
    want: V3,
  ): void {
    const { at } = this;
    const [i, j, k] = [a * 3, b * 3, c * 3];
    const ax = at[j]! - at[i]!,
      ay = at[j + 1]! - at[i + 1]!,
      az = at[j + 2]! - at[i + 2]!;
    const bx = at[k]! - at[i]!,
      by = at[k + 1]! - at[i + 1]!,
      bz = at[k + 2]! - at[i + 2]!;
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    if (long(x, y, z) < 1e-9) return;
    const [p, q, r] = [
      this.put(a, mat, worn, cav, rnd),
      this.put(b, mat, worn, cav, rnd),
      this.put(c, mat, worn, cav, rnd),
    ];
    if (x * want[0] + y * want[1] + z * want[2] >= 0) this.out.idx.push(p, q, r);
    else this.out.idx.push(p, r, q);
  }

  convex(from: number, n: V3): boolean {
    const { at } = this;
    for (let i = 0; i < 4; i++) {
      const a = (from + i) * 3,
        b = (from + ((i + 1) % 4)) * 3,
        c = (from + ((i + 2) % 4)) * 3;
      const ax = at[b]! - at[a]!,
        ay = at[b + 1]! - at[a + 1]!,
        az = at[b + 2]! - at[a + 2]!;
      const bx = at[c]! - at[b]!,
        by = at[c + 1]! - at[b + 1]!,
        bz = at[c + 2]! - at[b + 2]!;
      if ((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] < 0)
        return false;
    }
    return true;
  }

  fill(from: number, to: number, face: Face, n: V3): void {
    const {
      at,
      out: { idx },
    } = this;
    const ids: number[] = [];
    for (let c = from; c < to; c++) ids.push(this.put(c, face.mat, 0, face.cav, face.rnd));
    if (ids.length === 3) idx.push(ids[0]!, ids[1]!, ids[2]!);
    else if (ids.length === 4 && this.convex(from, n))
      idx.push(ids[0]!, ids[1]!, ids[2]!, ids[0]!, ids[2]!, ids[3]!);
    else {
      const [x, y, z] = cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n);
      const l = 1 / long(x, y, z);
      const ax: V3 = [x * l, y * l, z * l];
      const ay = cross(n, ax);
      const flat = ids.map((_, i) => {
        const q: V3 = [at[(from + i) * 3]!, at[(from + i) * 3 + 1]!, at[(from + i) * 3 + 2]!];
        return new Vector2(dot(q, ax), dot(q, ay));
      });
      for (const [a, b, c] of ShapeUtils.triangulateShape(flat, []) as [number, number, number][]) {
        const w =
          (flat[b]!.x - flat[a]!.x) * (flat[c]!.y - flat[a]!.y) -
          (flat[c]!.x - flat[a]!.x) * (flat[b]!.y - flat[a]!.y);
        if (w >= 0) idx.push(ids[a]!, ids[b]!, ids[c]!);
        else idx.push(ids[a]!, ids[c]!, ids[b]!);
      }
    }
  }
}

function strip(m: Mesh, w: Weld): void {
  const { vert, next } = m;
  for (const [a, b] of m.seams) {
    const fa = m.face(a),
      fb = m.face(b);
    const [na, nb] = [m.facing(a), m.facing(b)];
    const same = vert[b] === vert[a];
    const [near, far] = same ? [b, next[b]!] : [next[b]!, b];
    const want: V3 = [na[0] + nb[0], na[1] + nb[1], na[2] + nb[2]];
    const cav = Math.min(fa.cav, fb.cav);
    const worn = fa.cav >= 0.5 || fb.cav >= 0.5 ? 0 : 1;
    const src = fa.cav <= fb.cav ? fa : fb;
    w.tri(a, next[a]!, far, src, cav, worn, want);
    w.tri(a, far, near, src, cav, worn, want);
  }
}

function fans(m: Mesh, w: Weld): void {
  const { vert, prev, own, mate } = m;
  const many = new Int32Array(m.p.pos.length);
  for (const v of vert) many[v]!++;
  const met = new Uint8Array(many.length);
  for (let start = 0; start < vert.length; start++) {
    const v = vert[start]!;
    if (met[v]) continue;
    met[v] = 1;
    if (many[v]! < 3) continue;
    const ring = [start];
    for (let q = start; ring.length <= many[v]!; ring.push(q)) {
      const o = mate[prev[q]!]!;
      if (o < 0 || own[o] === own[start]) break;
      q = m.sharing(start, own[o]!);
    }
    if (ring.length < 3) continue;
    const want: V3 = [0, 0, 0];
    for (const q of ring)
      for (const k of [0, 1, 2] as const) (want as [number, number, number])[k] += m.facing(q)[k];
    const src = m.face(start);
    const worn = ring.some((q) => m.face(q).cav >= 0.5) ? 0 : 1;
    for (let i = 1; i + 1 < ring.length; i++)
      w.tri(start, ring[i]!, ring[i + 1]!, src, src.cav, worn, want);
  }
}

export function bake(p: Poly, bevel: number): Baked {
  const m = new Mesh(p);
  const w = new Weld(chamfer(m, bevel), smooth(m));
  p.faces.forEach((f, i) => w.fill(m.from[i]!, m.from[i + 1]!, f, m.facing(m.from[i]!)));
  strip(m, w);
  fans(m, w);
  return w.out;
}

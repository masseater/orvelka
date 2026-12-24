import { Box3, Triangle, Vector3, type Vector3Like } from "three/webgpu";
import type { MechModel } from "./build.ts";

export const CELL = 0.25;
const PAD = 2;
const SPREAD = 0.5;
export const CLUMP = { most: 16, wide: 0.9, slack: 1e-3, step: 5 };
export const VEIL = 2;
export const DENT = 1 / 32;
const WEAVE = 0.5;

type Spot = [x: number, y: number, z: number];

export interface Shell {
  points: Float32Array;
  clumps: Float32Array;
  lo: Vector3Like;
  size: [number, number, number];
  sd: Float32Array;
  dents: Uint8Array;
  veil: Veil;
  mid: Vector3Like;
  radius: number;
}
interface Veil {
  rim: number;
  size: [number, number, number];
  dents: Uint8Array;
}
export type Shells = Map<string, Shell>;

const tri = new Triangle();
const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

function shellOf(model: MechModel, bone: string, rest: Vector3): Shell | null {
  const pos = model.solid.getAttribute("position").array as Float32Array;
  const index = model.solid.getIndex()!.array;
  const parts = model.parts.filter((p) => p.armor && p.bone === bone);
  if (!parts.length) return null;
  const faces: Float32Array[] = parts.map(() => new Float32Array(0));
  const lists: number[][] = parts.map(() => []);
  const owner = new Map<number, number>();
  parts.forEach((p, i) => {
    for (let k = p.from; k < p.to; k++) owner.set(k, i);
  });
  for (let i = 0; i < index.length; i += 3) {
    const o = owner.get(index[i]!);
    if (o === undefined) continue;
    for (let k = 0; k < 3; k++) {
      const v = index[i + k]! * 3;
      lists[o]!.push(pos[v]! - rest.x, pos[v + 1]! - rest.y, pos[v + 2]! - rest.z);
    }
  }
  lists.forEach((l, i) => {
    faces[i] = new Float32Array(l);
  });
  const lo = new Vector3(1e9, 1e9, 1e9);
  const hi = new Vector3(-1e9, -1e9, -1e9);
  const kept = new Map<number, Spot>();
  const v = new Vector3();
  for (const f of faces) {
    for (let i = 0; i < f.length; i += 9) {
      tri.a.fromArray(f, i);
      tri.b.fromArray(f, i + 3);
      tri.c.fromArray(f, i + 6);
      lo.min(tri.a).min(tri.b).min(tri.c);
      hi.max(tri.a).max(tri.b).max(tri.c);
      const long = Math.max(tri.a.distanceTo(tri.b), tri.b.distanceTo(tri.c), tri.c.distanceTo(tri.a));
      const n = Math.max(1, Math.ceil(long / SPREAD));
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
        v.copy(tri.a).multiplyScalar(a / n).addScaledVector(tri.b, b / n).addScaledVector(tri.c, (n - a - b) / n);
        const key = ((Math.round(v.x / SPREAD) + 512) * 1024 + Math.round(v.y / SPREAD) + 512) * 1024 + Math.round(v.z / SPREAD) + 512;
        if (!kept.has(key)) kept.set(key, [v.x, v.y, v.z]);
      }
    }
  }
  const mid = lo.clone().add(hi).multiplyScalar(0.5);
  const radius = lo.distanceTo(hi) / 2;
  lo.addScalar(-PAD * CELL);
  const size = (["x", "y", "z"] as const).map((k) => Math.ceil((hi[k] - lo[k]) / CELL) + PAD + 1) as [number, number, number];
  const [nx, ny, nz] = size;
  const sd = new Float32Array(nx * ny * nz).fill(1);
  for (const f of faces) if (f.length) carve(f, lo, size, sd);
  const points = new Float32Array(woven([...kept.values()], lo).flat());
  const least = leastOf(size, sd);
  return { points, clumps: clumpsOf(points), lo, size, sd, dents: dentsOf(least), veil: veilOf(size, least), mid, radius };
}

function woven(list: Spot[], lo: Vector3): Spot[] {
  const codeOf = ([x, y, z]: Spot): number => {
    let code = 0;
    const cells = [x - lo.x, y - lo.y, z - lo.z].map((v) => Math.floor(v / WEAVE));
    for (let bit = 7; bit >= 0; bit--) for (const c of cells) code = code * 2 + ((c >> bit) & 1);
    return code;
  };
  return list.map((at) => ({ at, code: codeOf(at) })).toSorted((a, b) => a.code - b.code).map((q) => q.at);
}

function clumpsOf(points: Float32Array): Float32Array {
  const out: number[] = [];
  const at = new Vector3();
  const mid = new Vector3();
  const box = new Box3();
  const farOf = (from: number, to: number): number => {
    box.setFromArray(points.subarray(from, to)).getCenter(mid);
    let far = 0;
    for (let k = from; k < to; k += 3) far = Math.max(far, at.fromArray(points, k).distanceTo(mid));
    return far;
  };
  for (let from = 0, to = 0; from < points.length; from = to) {
    for (to = from + 3; to < points.length && to - from < CLUMP.most * 3 && farOf(from, to + 3) <= CLUMP.wide; ) to += 3;
    const far = farOf(from, to);
    out.push(to, mid.x, mid.y, mid.z, far + CLUMP.slack);
  }
  return new Float32Array(out);
}

function leastOf([nx, ny, nz]: Shell["size"], sd: Float32Array): Float32Array {
  const out = new Float32Array(sd.length).fill(1);
  const [a, b] = [nx, nx * ny];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + a * j + b * k;
    out[o] = Math.min(sd[o]!, sd[o + 1]!, sd[o + a]!, sd[o + a + 1]!, sd[o + b]!, sd[o + b + 1]!, sd[o + a + b]!, sd[o + a + b + 1]!);
  }
  return out;
}

const dentsOf = (least: Float32Array): Uint8Array => Uint8Array.from(least, (d) => Math.min(255, Math.ceil(Math.max(0, -d) / DENT)));

function veilOf(size: Shell["size"], least: Float32Array): Veil {
  const rim = Math.ceil((CLUMP.wide + CLUMP.slack) / CELL);
  let from = least;
  let now: [number, number, number] = [...size];
  for (const axis of [0, 1, 2] as const) {
    const next: [number, number, number] = [...now];
    next[axis] = Math.ceil((now[axis] + rim * 2) / VEIL);
    const out = new Float32Array(next[0] * next[1] * next[2]).fill(1);
    for (let k = 0; k < next[2]; k++) for (let j = 0; j < next[1]; j++) for (let i = 0; i < next[0]; i++) {
      const spot = [i, j, k];
      const first = spot[axis]! * VEIL - rim * 2;
      let low = 1;
      for (let q = Math.max(0, first); q < Math.min(now[axis], first + VEIL + rim * 2); q++) {
        spot[axis] = q;
        low = Math.min(low, from[spot[0]! + now[0] * (spot[1]! + now[1] * spot[2]!)]!);
      }
      out[i + next[0] * (j + next[1] * k)] = low;
    }
    from = out;
    now = next;
  }
  return { rim, size: now, dents: dentsOf(from) };
}

function reach(f: Float32Array, t: number, px: number, py: number, pz: number): number {
  const ax = f[t]!, ay = f[t + 1]!, az = f[t + 2]!;
  const bx = f[t + 3]!, by = f[t + 4]!, bz = f[t + 5]!;
  const cx = f[t + 6]!, cy = f[t + 7]!, cz = f[t + 8]!;
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const wx = cx - ax, wy = cy - ay, wz = cz - az;
  const d1 = ux * (px - ax) + uy * (py - ay) + uz * (pz - az);
  const d2 = wx * (px - ax) + wy * (py - ay) + wz * (pz - az);
  if (d1 <= 0 && d2 <= 0) return long(ax - px, ay - py, az - pz);
  const d3 = ux * (px - bx) + uy * (py - by) + uz * (pz - bz);
  const d4 = wx * (px - bx) + wy * (py - by) + wz * (pz - bz);
  if (d3 >= 0 && d4 <= d3) return long(bx - px, by - py, bz - pz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0 && d1 - d3 > 0) {
    const k = d1 / (d1 - d3);
    return long(ax + ux * k - px, ay + uy * k - py, az + uz * k - pz);
  }
  const d5 = ux * (px - cx) + uy * (py - cy) + uz * (pz - cz);
  const d6 = wx * (px - cx) + wy * (py - cy) + wz * (pz - cz);
  if (d6 >= 0 && d5 <= d6) return long(cx - px, cy - py, cz - pz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const k = d2 / (d2 - d6);
    return long(ax + wx * k - px, ay + wy * k - py, az + wz * k - pz);
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const k = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return long(bx + (cx - bx) * k - px, by + (cy - by) * k - py, bz + (cz - bz) * k - pz);
  }
  const all = 1 / (va + vb + vc);
  const v = vb * all, w = vc * all;
  return long(ax + ux * v + wx * w - px, ay + uy * v + wy * w - py, az + uz * v + wz * w - pz);
}

function carve(f: Float32Array, lo: Vector3, [nx, ny, nz]: Shell["size"], sd: Float32Array): void {
  const id = new Int32Array(sd.length).fill(-1);
  const dist = new Float32Array(sd.length).fill(1e9);
  const when = new Uint8Array(sd.length);
  const inside = new Uint8Array(sd.length);
  const [a, b] = [nx, nx * ny];
  let pass = 0;
  const test = (c: number, x: number, y: number, z: number, t: number): void => {
    const d = reach(f, t, lo.x + x * CELL, lo.y + y * CELL, lo.z + z * CELL);
    if (d < dist[c]!) {
      dist[c] = d;
      id[c] = t;
      when[c] = pass;
    }
  };
  const lend = (c: number, x: number, y: number, z: number, from: number): void => {
    const t = id[from]!;
    const known = pass > 2 && when[from]! <= pass - 2 && when[c]! <= pass - 3;
    if (t >= 0 && t !== id[c] && !known) test(c, x, y, z, t);
  };
  const cells = (o: number, n: number, ...v: [number, number, number]): [number, number] => {
    const cell = (at: number): number => Math.min(n - 1, Math.max(0, (at - o) / CELL));
    return [Math.floor(cell(Math.min(...v))), Math.ceil(cell(Math.max(...v)))];
  };
  for (let t = 0; t < f.length; t += 9) {
    const ax = f[t]!, ay = f[t + 1]!, az = f[t + 2]!, bx = f[t + 3]!, by = f[t + 4]!, bz = f[t + 5]!, cx = f[t + 6]!, cy = f[t + 7]!, cz = f[t + 8]!;
    const [x0, x1] = cells(lo.x, nx, ax, bx, cx);
    const [y0, y1] = cells(lo.y, ny, ay, by, cy);
    const [z0, z1] = cells(lo.z, nz, az, bz, cz);
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const c = x + b * z;
      for (let y = y0; y <= y1; y++) test(c + a * y, x, y, z, t);
      if (Math.abs(area) < 1e-10) continue;
      const qx = lo.x + x * CELL + 0.00131 - ax;
      const qz = lo.z + z * CELL + 0.00077 - az;
      const u = (qx * (cz - az) - (cx - ax) * qz) / area;
      const w = ((bx - ax) * qz - qx * (bz - az)) / area;
      if (u < 0 || w < 0 || u + w > 1) continue;
      const top = (ay + u * (by - ay) + w * (cy - ay) - lo.y) / CELL;
      for (let y = 0; y < ny && y < top; y++) inside[c + a * y]! ^= 1;
    }
  }
  for (let round = 0; round < 3; round++) {
    pass++;
    for (let z = 0, c = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, c++) {
      if (x) lend(c, x, y, z, c - 1);
      if (y) lend(c, x, y, z, c - a);
      if (z) lend(c, x, y, z, c - b);
    }
    pass++;
    for (let z = nz - 1, c = sd.length - 1; z >= 0; z--) for (let y = ny - 1; y >= 0; y--) for (let x = nx - 1; x >= 0; x--, c--) {
      if (x < nx - 1) lend(c, x, y, z, c + 1);
      if (y < ny - 1) lend(c, x, y, z, c + a);
      if (z < nz - 1) lend(c, x, y, z, c + b);
    }
  }
  for (let i = 0; i < sd.length; i++) sd[i] = Math.min(sd[i]!, inside[i] ? -dist[i]! : dist[i]!);
}

export function shellsOf(model: MechModel): Shells {
  const found: Shells = new Map();
  for (const b of model.bones) {
    const at = new Vector3();
    for (let q: typeof b | undefined = b; q; q = model.bones.find((n) => n.name === q!.parent)) at.add(new Vector3(...q.at));
    const s = shellOf(model, b.name, at);
    if (s) found.set(b.name, s);
  }
  return found;
}

import { Box3, Vector3 } from "three/webgpu";
import type { MechModel, Shell, Shells, Veil } from "./build.ts";

export const CELL = 0.25;
const PAD = 2;
const SPREAD = 0.5;
export const CLUMP = { most: 16, wide: 0.9, slack: 1e-3, step: 5 };
export const VEIL = 2;
export const DENT = 1 / 32;
const WEAVE = 0.5;
const MARGIN = 4;
const FAR = 1 + CELL;
const ROUNDS = 2;

type Spot = [x: number, y: number, z: number];

const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

function armorOf({ solid, parts }: MechModel): Map<string, Float32Array[]> {
  const pos = solid.getAttribute("position").array;
  const index = solid.getIndex()!.array;
  const owner = new Int16Array(pos.length / 3).fill(-1);
  parts.forEach((p, i) => p.armor && owner.fill(i, p.from, p.to));
  const lists = parts.map((): number[] => []);
  for (let i = 0; i < index.length; i += 3) {
    const o = owner[index[i]!]!;
    if (o < 0) continue;
    for (let k = 0; k < 3; k++) {
      const v = index[i + k]! * 3;
      lists[o]!.push(pos[v]!, pos[v + 1]!, pos[v + 2]!);
    }
  }
  const byBone = new Map<string, Float32Array[]>();
  parts.forEach((p, i) => {
    if (p.armor) byBone.set(p.bone, [...(byBone.get(p.bone) ?? []), Float32Array.from(lists[i]!)]);
  });
  return byBone;
}

function strewn(faces: readonly Float32Array[]): Spot[] {
  const kept = new Map<number, Spot>();
  for (const f of faces)
    for (let i = 0; i < f.length; i += 9) {
      const ax = f[i]!,
        ay = f[i + 1]!,
        az = f[i + 2]!,
        bx = f[i + 3]!,
        by = f[i + 4]!,
        bz = f[i + 5]!,
        cx = f[i + 6]!,
        cy = f[i + 7]!,
        cz = f[i + 8]!;
      const n = Math.max(
        1,
        Math.ceil(
          Math.max(
            long(ax - bx, ay - by, az - bz),
            long(bx - cx, by - cy, bz - cz),
            long(cx - ax, cy - ay, cz - az),
          ) / SPREAD,
        ),
      );
      for (let a = 0; a <= n; a++)
        for (let b = 0; b <= n - a; b++) {
          const u = a / n,
            v = b / n,
            w = (n - a - b) / n;
          const x = ax * u + bx * v + cx * w,
            y = ay * u + by * v + cy * w,
            z = az * u + bz * v + cz * w;
          const key =
            ((Math.round(x / SPREAD) + 512) * 1024 + Math.round(y / SPREAD) + 512) * 1024 +
            Math.round(z / SPREAD) +
            512;
          if (!kept.has(key)) kept.set(key, [x, y, z]);
        }
    }
  return [...kept.values()];
}

function boundsOf(faces: readonly Float32Array[]): [lo: Vector3, hi: Vector3] {
  const lo: Spot = [1e9, 1e9, 1e9];
  const hi: Spot = [-1e9, -1e9, -1e9];
  for (const f of faces)
    for (let i = 0; i < f.length; i += 3)
      for (const k of [0, 1, 2] as const) {
        lo[k] = Math.min(lo[k], f[i + k]!);
        hi[k] = Math.max(hi[k], f[i + k]!);
      }
  return [new Vector3(...lo), new Vector3(...hi)];
}

function shellOf(faces: readonly Float32Array[], rest: Vector3): Shell {
  for (const f of faces)
    for (let i = 0; i < f.length; i += 3) {
      f[i]! -= rest.x;
      f[i + 1]! -= rest.y;
      f[i + 2]! -= rest.z;
    }
  const [lo, hi] = boundsOf(faces);
  const mid = lo.clone().add(hi).multiplyScalar(0.5);
  const radius = lo.distanceTo(hi) / 2;
  lo.addScalar(-PAD * CELL);
  const size = (["x", "y", "z"] as const).map(
    (k) => Math.ceil((hi[k] - lo[k]) / CELL) + PAD + 1,
  ) as Shell["size"];
  const sd = new Float32Array(size[0] * size[1] * size[2]).fill(1);
  for (const f of faces) if (f.length) carve(f, lo, size, sd);
  const points = new Float32Array(woven(strewn(faces), lo).flat());
  const least = leastOf(size, sd);
  return {
    points,
    clumps: clumpsOf(points),
    lo,
    size,
    sd,
    dents: dentsOf(least),
    veil: veilOf(size, least),
    mid,
    radius,
  };
}

function woven(list: Spot[], lo: Vector3): Spot[] {
  const codeOf = ([x, y, z]: Spot): number => {
    let code = 0;
    const cells = [x - lo.x, y - lo.y, z - lo.z].map((v) => Math.floor(v / WEAVE));
    for (let bit = 7; bit >= 0; bit--) for (const c of cells) code = code * 2 + ((c >> bit) & 1);
    return code;
  };
  return list
    .map((at) => ({ at, code: codeOf(at) }))
    .toSorted((a, b) => a.code - b.code)
    .map((q) => q.at);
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
    for (
      to = from + 3;
      to < points.length && to - from < CLUMP.most * 3 && farOf(from, to + 3) <= CLUMP.wide;
    )
      to += 3;
    const far = farOf(from, to);
    out.push(to, mid.x, mid.y, mid.z, far + CLUMP.slack);
  }
  return new Float32Array(out);
}

function leastOf([nx, ny, nz]: Shell["size"], sd: Float32Array): Float32Array {
  const out = new Float32Array(sd.length).fill(1);
  const [a, b] = [nx, nx * ny];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = i + a * j + b * k;
        out[o] = Math.min(
          sd[o]!,
          sd[o + 1]!,
          sd[o + a]!,
          sd[o + a + 1]!,
          sd[o + b]!,
          sd[o + b + 1]!,
          sd[o + a + b]!,
          sd[o + a + b + 1]!,
        );
      }
  return out;
}

function dentsOf(least: Float32Array): Uint8Array {
  const out = new Uint8Array(least.length);
  for (let i = 0; i < least.length; i++)
    out[i] = Math.min(255, Math.ceil(Math.max(0, -least[i]!) / DENT));
  return out;
}

function veilOf(size: Shell["size"], least: Float32Array): Veil {
  const rim = Math.ceil((CLUMP.wide + CLUMP.slack) / CELL);
  let from = least;
  let now = size;
  for (const axis of [0, 1, 2] as const) {
    const next = now.map((n, k) =>
      k === axis ? Math.ceil((n + rim * 2) / VEIL) : n,
    ) as Shell["size"];
    const out = new Float32Array(next[0] * next[1] * next[2]);
    const [step, wide] = [now.slice(0, axis).reduce((a, n) => a * n, 1), now[axis]];
    for (let row = 0, o = 0; o < out.length; row += step * wide)
      for (let i = 0; i < next[axis]; i++) {
        const [first, end] = [Math.max(0, i * VEIL - rim * 2), Math.min(wide, (i + 1) * VEIL)];
        for (let q = row; q < row + step; q++, o++) {
          let low = 1;
          for (let c = q + step * first; c < q + step * end; c += step)
            low = Math.min(low, from[c]!);
          out[o] = low;
        }
      }
    from = out;
    now = next;
  }
  return { rim, size: now, dents: dentsOf(from) };
}

function reach(f: Float32Array, t: number, px: number, py: number, pz: number): number {
  const ax = f[t]!,
    ay = f[t + 1]!,
    az = f[t + 2]!;
  const bx = f[t + 3]!,
    by = f[t + 4]!,
    bz = f[t + 5]!;
  const cx = f[t + 6]!,
    cy = f[t + 7]!,
    cz = f[t + 8]!;
  const ux = bx - ax,
    uy = by - ay,
    uz = bz - az;
  const wx = cx - ax,
    wy = cy - ay,
    wz = cz - az;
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
  const v = vb * all,
    w = vc * all;
  return long(ax + ux * v + wx * w - px, ay + uy * v + wy * w - py, az + uz * v + wz * w - pz);
}

function planesOf(f: Float32Array, lo: Vector3): Float64Array {
  const out = new Float64Array(f.length);
  for (let t = 0; t < f.length; t += 9) {
    const ax = f[t]!,
      ay = f[t + 1]!,
      az = f[t + 2]!;
    const ux = f[t + 3]! - ax,
      uy = f[t + 4]! - ay,
      uz = f[t + 5]! - az;
    const wx = f[t + 6]! - ax,
      wy = f[t + 7]! - ay,
      wz = f[t + 8]! - az;
    const px = uy * wz - uz * wy,
      py = uz * wx - ux * wz,
      pz = ux * wy - uy * wx;
    const l = long(px, py, pz);
    if (l < 1e-9) continue;
    out[t] = (px / l) * CELL;
    out[t + 1] = (py / l) * CELL;
    out[t + 2] = (pz / l) * CELL;
    out[t + 3] = (px * (lo.x - ax) + py * (lo.y - ay) + pz * (lo.z - az)) / l;
  }
  return out;
}

function carve(f: Float32Array, lo: Vector3, size: Shell["size"], sd: Float32Array): void {
  const [low, high] = boundsOf([f]);
  const [sx, sy, sz] = (["x", "y", "z"] as const).map((k) =>
    Math.max(0, Math.floor((low[k] - lo[k]) / CELL) - MARGIN),
  ) as Shell["size"];
  const [nx, ny, nz] = (
    [
      ["x", sx],
      ["y", sy],
      ["z", sz],
    ] as const
  ).map(
    ([k, from], i) => Math.min(size[i]!, Math.ceil((high[k] - lo[k]) / CELL) + MARGIN + 1) - from,
  ) as Shell["size"];
  const [a, b] = [nx, nx * ny];
  const id = new Int32Array(b * nz).fill(-1);
  const dist = new Float32Array(id.length).fill(1e9);
  const inside = new Uint8Array(id.length);
  const planes = planesOf(f, lo);
  const test = (c: number, x: number, y: number, z: number, t: number): void => {
    const gx = x + sx,
      gy = y + sy,
      gz = z + sz;
    if (
      Math.abs(planes[t]! * gx + planes[t + 1]! * gy + planes[t + 2]! * gz + planes[t + 3]!) >=
      dist[c]!
    )
      return;
    const d = Math.fround(reach(f, t, lo.x + gx * CELL, lo.y + gy * CELL, lo.z + gz * CELL));
    if (d >= dist[c]!) return;
    dist[c] = d;
    id[c] = t;
  };
  const lent = (c: number, from: number): number =>
    dist[from]! < FAR || inside[c] ? id[from]! : -1;
  const visit = (
    c: number,
    x: number,
    y: number,
    z: number,
    i: number,
    j: number,
    k: number,
  ): void => {
    const own = id[c]!,
      p = lent(c, i),
      q = lent(c, j),
      r = lent(c, k);
    if (p >= 0 && p !== own) test(c, x, y, z, p);
    if (q >= 0 && q !== own && q !== p) test(c, x, y, z, q);
    if (r >= 0 && r !== own && r !== p && r !== q) test(c, x, y, z, r);
  };
  const cells = (o: number, s: number, n: number, ...v: Spot): [number, number] => {
    const cell = (at: number): number => Math.min(n - 1, Math.max(0, (at - o) / CELL - s));
    return [Math.floor(cell(Math.min(...v))), Math.ceil(cell(Math.max(...v)))];
  };
  for (let t = 0; t < f.length; t += 9) {
    const ax = f[t]!,
      ay = f[t + 1]!,
      az = f[t + 2]!,
      bx = f[t + 3]!,
      by = f[t + 4]!,
      bz = f[t + 5]!,
      cx = f[t + 6]!,
      cy = f[t + 7]!,
      cz = f[t + 8]!;
    const [x0, x1] = cells(lo.x, sx, nx, ax, bx, cx);
    const [y0, y1] = cells(lo.y, sy, ny, ay, by, cy);
    const [z0, z1] = cells(lo.z, sz, nz, az, bz, cz);
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const c = x + b * z;
        for (let y = y0; y <= y1; y++) test(c + a * y, x, y, z, t);
        if (Math.abs(area) < 1e-10) continue;
        const qx = lo.x + (x + sx) * CELL + 0.00131 - ax;
        const qz = lo.z + (z + sz) * CELL + 0.00077 - az;
        const u = (qx * (cz - az) - (cx - ax) * qz) / area;
        const w = ((bx - ax) * qz - qx * (bz - az)) / area;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const top = (ay + u * (by - ay) + w * (cy - ay) - lo.y) / CELL - sy;
        for (let y = 0; y < ny && y < top; y++) inside[c + a * y]! ^= 1;
      }
  }
  for (let round = 0; round < ROUNDS; round++) {
    for (let z = 0, c = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++, c++)
          visit(c, x, y, z, x ? c - 1 : c, y ? c - a : c, z ? c - b : c);
    for (let z = nz - 1, c = id.length - 1; z >= 0; z--)
      for (let y = ny - 1; y >= 0; y--)
        for (let x = nx - 1; x >= 0; x--, c--)
          visit(c, x, y, z, x < nx - 1 ? c + 1 : c, y < ny - 1 ? c + a : c, z < nz - 1 ? c + b : c);
  }
  for (let z = 0, c = 0; z < nz; z++)
    for (let y = 0; y < ny; y++) {
      let o = sx + size[0] * (y + sy + size[1] * (z + sz));
      for (let x = 0; x < nx; x++, c++, o++)
        sd[o] = Math.min(sd[o]!, inside[c] ? -dist[c]! : dist[c]!);
    }
}

export function shellsOf(model: MechModel): Shells {
  const armor = armorOf(model);
  const found: Shells = new Map();
  for (const b of model.bones) {
    const faces = armor.get(b.name);
    if (!faces) continue;
    const at = new Vector3();
    for (let q: typeof b | undefined = b; q; q = model.bones.find((n) => n.name === q!.parent))
      at.add(new Vector3(...q.at));
    found.set(b.name, shellOf(faces, at));
  }
  return found;
}

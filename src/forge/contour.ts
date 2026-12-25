import type { Field } from "./sdf.ts";

export interface Raw {
  pos: Float32Array;
  idx: Uint32Array;
  sharp: Uint8Array;
}

const B = 8;
const C = B + 1;
const EDGE = [
  [0, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 1, 1, 0],
  [0, 0, 0, 1],
  [1, 0, 0, 1],
  [0, 0, 1, 1],
  [1, 0, 1, 1],
  [0, 0, 0, 2],
  [1, 0, 0, 2],
  [0, 1, 0, 2],
  [1, 1, 0, 2],
] as const;

interface Block {
  d: Float32Array;
  cell: Int32Array;
}

const eig = new Float64Array(9);
const vec = new Float64Array(9);
function jacobi(): void {
  vec.fill(0);
  vec[0] = vec[4] = vec[8] = 1;
  for (let sweep = 0; sweep < 12; sweep++) {
    const off = Math.abs(eig[1]!) + Math.abs(eig[2]!) + Math.abs(eig[5]!);
    if (off < 1e-12) return;
    for (let p = 0; p < 2; p++)
      for (let q = p + 1; q < 3; q++) {
        const apq = eig[p * 3 + q]!;
        if (Math.abs(apq) < 1e-15) continue;
        const th = (eig[q * 3 + q]! - eig[p * 3 + p]!) / (2 * apq);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1),
          s = t * c;
        for (let k = 0; k < 3; k++) {
          const a = eig[k * 3 + p]!,
            b = eig[k * 3 + q]!;
          eig[k * 3 + p] = c * a - s * b;
          eig[k * 3 + q] = s * a + c * b;
        }
        for (let k = 0; k < 3; k++) {
          const a = eig[p * 3 + k]!,
            b = eig[q * 3 + k]!;
          eig[p * 3 + k] = c * a - s * b;
          eig[q * 3 + k] = s * a + c * b;
        }
        for (let k = 0; k < 3; k++) {
          const a = vec[k * 3 + p]!,
            b = vec[k * 3 + q]!;
          vec[k * 3 + p] = c * a - s * b;
          vec[k * 3 + q] = s * a + c * b;
        }
      }
  }
}

const sol = new Float64Array(4);
function solve(ps: readonly number[], mx: number, my: number, mz: number): void {
  eig.fill(0);
  let bx = 0,
    by = 0,
    bz = 0;
  for (let i = 0; i < ps.length; i += 6) {
    const ax = ps[i + 3]!,
      ay = ps[i + 4]!,
      az = ps[i + 5]!;
    const r = ax * (ps[i]! - mx) + ay * (ps[i + 1]! - my) + az * (ps[i + 2]! - mz);
    eig[0]! += ax * ax;
    eig[1]! += ax * ay;
    eig[2]! += ax * az;
    eig[4]! += ay * ay;
    eig[5]! += ay * az;
    eig[8]! += az * az;
    bx += ax * r;
    by += ay * r;
    bz += az * r;
  }
  eig[3] = eig[1]!;
  eig[6] = eig[2]!;
  eig[7] = eig[5]!;
  jacobi();
  const big = Math.max(eig[0]!, eig[4]!, eig[8]!);
  const tried: [number, number, number, number][] = [];
  for (let k = 0; k < 3; k++) {
    const e = eig[k * 4]!;
    if (e < big * 0.03) continue;
    const ax = vec[k]!,
      ay = vec[3 + k]!,
      az = vec[6 + k]!;
    const w = (ax * bx + ay * by + az * bz) / e;
    tried.push([e, ax * w, ay * w, az * w]);
  }
  tried.sort((p, q) => q[0] - p[0]);
  let x = mx,
    y = my,
    z = mz;
  for (const [, ax, ay, az] of tried) {
    x += ax;
    y += ay;
    z += az;
  }
  const lim = 0.02;
  if (x < -lim || y < -lim || z < -lim || x > 1 + lim || y > 1 + lim || z > 1 + lim) {
    if (tried.length === 3) {
      x = mx + tried[0]![1] + tried[1]![1];
      y = my + tried[0]![2] + tried[1]![2];
      z = mz + tried[0]![3] + tried[1]![3];
    }
    x = Math.min(1, Math.max(0, x));
    y = Math.min(1, Math.max(0, y));
    z = Math.min(1, Math.max(0, z));
  }
  sol[0] = x;
  sol[1] = y;
  sol[2] = z;
  sol[3] = tried.length;
}

export function contour(
  f: Field["dist"],
  lo: readonly number[],
  hi: readonly number[],
  h: number,
  slack = 0.1,
): Raw {
  const pad = h * 1.5;
  const ox = lo[0]! - pad - h * 0.3719,
    oy = lo[1]! - pad - h * 0.2857,
    oz = lo[2]! - pad - h * 0.4391;
  const nx = Math.ceil((hi[0]! + pad - ox) / h / B),
    ny = Math.ceil((hi[1]! + pad - oy) / h / B),
    nz = Math.ceil((hi[2]! + pad - oz) / h / B);
  const top = 2 ** Math.ceil(Math.log2(Math.max(nx, ny, nz)));
  const blocks = new Map<number, Block>();
  const key = (i: number, j: number, k: number): number => i + (nx + 1) * (j + (ny + 1) * k);
  const list: [number, number, number, Block][] = [];
  const visit = (i: number, j: number, k: number, size: number): void => {
    if (i >= nx || j >= ny || k >= nz) return;
    const w = size * B * h;
    const d = f(ox + i * B * h + w / 2, oy + j * B * h + w / 2, oz + k * B * h + w / 2);
    if (Math.abs(d) > w * 0.8661 * 1.45 + slack) return;
    if (size > 1) {
      const s = size / 2;
      for (let q = 0; q < 8; q++)
        visit(i + (q & 1) * s, j + ((q >> 1) & 1) * s, k + ((q >> 2) & 1) * s, s);
      return;
    }
    const v = new Float32Array(C * C * C);
    let neg = 0;
    for (let c = 0, n = 0; c < C; c++)
      for (let b = 0; b < C; b++)
        for (let a = 0; a < C; a++, n++) {
          const q = f(ox + (i * B + a) * h, oy + (j * B + b) * h, oz + (k * B + c) * h);
          v[n] = q;
          if (q < 0) neg++;
        }
    if (!neg || neg === C * C * C) return;
    const block = { d: v, cell: new Int32Array(B * B * B).fill(-1) };
    blocks.set(key(i, j, k), block);
    list.push([i, j, k, block]);
  };
  visit(0, 0, 0, top);

  const pos: number[] = [];
  const sharp: number[] = [];
  const herm = new Float64Array(C * C * C * 3 * 4);
  const seen = new Int32Array(C * C * C * 3).fill(-1);
  const eps = 2e-4;
  const lean = (x: number, y: number, z: number): [number, number, number] => {
    const e1 = f(x + eps, y - eps, z - eps),
      e2 = f(x - eps, y - eps, z + eps),
      e3 = f(x - eps, y + eps, z - eps),
      e4 = f(x + eps, y + eps, z + eps);
    return [e1 - e2 - e3 + e4, -e1 - e2 + e3 + e4, -e1 + e2 - e3 + e4];
  };
  let stamp = 0;
  const step = [1, C, C * C];
  for (const [bi, bj, bk, block] of list) {
    stamp++;
    const v = block.d;
    const find = (a: number, b: number, c: number, ax: number): number => {
      const o = a + C * (b + C * c);
      const id = o * 3 + ax;
      if (seen[id] === stamp) return id;
      seen[id] = stamp;
      const x = ox + (bi * B + a) * h,
        y = oy + (bj * B + b) * h,
        z = oz + (bk * B + c) * h;
      let t0 = 0,
        t1 = 1,
        d0: number = v[o]!,
        d1: number = v[o + step[ax]!]!;
      let t = 0.5;
      const at = (s: number): number =>
        ax === 0 ? f(x + s * h, y, z) : ax === 1 ? f(x, y + s * h, z) : f(x, y, z + s * h);
      for (let n = 0; n < 14; n++) {
        t = n % 3 === 2 ? (t0 + t1) / 2 : t0 + ((t1 - t0) * d0) / (d0 - d1);
        const d = at(t);
        if (Math.abs(d) < 1e-7 || t1 - t0 < 1e-6) break;
        if (d < 0 === d0 < 0) {
          t0 = t;
          d0 = d;
        } else {
          t1 = t;
          d1 = d;
        }
      }
      const px = ax === 0 ? x + t * h : x,
        py = ax === 1 ? y + t * h : y,
        pz = ax === 2 ? z + t * h : z;
      const [gx, gy, gz] = lean(px, py, pz);
      const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      herm[id * 4] = t;
      herm[id * 4 + 1] = gx / l;
      herm[id * 4 + 2] = gy / l;
      herm[id * 4 + 3] = gz / l;
      return id;
    };
    for (let c = 0; c < B; c++)
      for (let b = 0; b < B; b++)
        for (let a = 0; a < B; a++) {
          const o = a + C * (b + C * c);
          let mask = 0;
          for (let q = 0; q < 8; q++)
            if (v[o + (q & 1) + ((q >> 1) & 1) * C + ((q >> 2) & 1) * C * C]! < 0) mask |= 1 << q;
          if (!mask || mask === 255) continue;
          let count = 0,
            mx = 0,
            my = 0,
            mz = 0;
          const ps: number[] = [];
          for (const [i, j, k, ax] of EDGE) {
            const q = o + i + j * C + k * C * C;
            if (v[q]! < 0 === v[q + step[ax]!]! < 0) continue;
            const id = find(a + i, b + j, c + k, ax) * 4;
            const t = herm[id]!;
            const px = i + (ax === 0 ? t : 0),
              py = j + (ax === 1 ? t : 0),
              pz = k + (ax === 2 ? t : 0);
            ps.push(px, py, pz, herm[id + 1]!, herm[id + 2]!, herm[id + 3]!);
            mx += px;
            my += py;
            mz += pz;
            count++;
          }
          mx /= count;
          my /= count;
          mz /= count;
          solve(ps, mx, my, mz);
          for (let round = 0; round < 3; round++) {
            const wx = ox + (bi * B + a + sol[0]!) * h,
              wy = oy + (bj * B + b + sol[1]!) * h,
              wz = oz + (bk * B + c + sol[2]!) * h;
            const d = f(wx, wy, wz);
            if (Math.abs(d) < h * 0.004) break;
            const [gx, gy, gz] = lean(wx, wy, wz);
            const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
            const k = d / (l / (4 * eps)) / h;
            ps.push(
              sol[0]! - (gx / l) * k,
              sol[1]! - (gy / l) * k,
              sol[2]! - (gz / l) * k,
              gx / l,
              gy / l,
              gz / l,
            );
            solve(ps, mx, my, mz);
          }
          const rank = sol[3]!;
          let wx = ox + (bi * B + a + sol[0]!) * h,
            wy = oy + (bj * B + b + sol[1]!) * h,
            wz = oz + (bk * B + c + sol[2]!) * h;
          for (let round = 0; round < 3; round++) {
            const d = f(wx, wy, wz);
            if (Math.abs(d) < 1e-6) break;
            const [gx, gy, gz] = lean(wx, wy, wz).map((v) => v / 4 / eps) as [
              number,
              number,
              number,
            ];
            const k = Math.max(-h, Math.min(h, d)) / Math.max(0.2, gx * gx + gy * gy + gz * gz);
            wx -= gx * k;
            wy -= gy * k;
            wz -= gz * k;
          }
          block.cell[a + B * (b + B * c)] = pos.length / 3;
          pos.push(wx, wy, wz);
          sharp.push(rank > 1 ? 1 : 0);
        }
  }

  const idx: number[] = [];
  let holes = 0;
  const cellAt = (i: number, j: number, k: number): number => {
    const bi = Math.floor(i / B),
      bj = Math.floor(j / B),
      bk = Math.floor(k / B);
    const b = blocks.get(key(bi, bj, bk));
    if (!b) return -1;
    return b.cell[i - bi * B + B * (j - bj * B + B * (k - bk * B))]!;
  };
  const dist2 = (a: number, b: number): number =>
    (pos[a * 3]! - pos[b * 3]!) ** 2 +
    (pos[a * 3 + 1]! - pos[b * 3 + 1]!) ** 2 +
    (pos[a * 3 + 2]! - pos[b * 3 + 2]!) ** 2;
  for (const [bi, bj, bk, block] of list) {
    const v = block.d;
    for (let c = 0; c < B; c++)
      for (let b = 0; b < B; b++)
        for (let a = 0; a < B; a++) {
          const o = a + C * (b + C * c);
          const s = v[o]! < 0;
          for (let ax = 0; ax < 3; ax++) {
            if (v[o + step[ax]!]! < 0 === s) continue;
            const i = bi * B + a,
              j = bj * B + b,
              k = bk * B + c;
            const q =
              ax === 0
                ? [
                    cellAt(i, j - 1, k - 1),
                    cellAt(i, j, k - 1),
                    cellAt(i, j, k),
                    cellAt(i, j - 1, k),
                  ]
                : ax === 1
                  ? [
                      cellAt(i - 1, j, k - 1),
                      cellAt(i - 1, j, k),
                      cellAt(i, j, k),
                      cellAt(i, j, k - 1),
                    ]
                  : [
                      cellAt(i - 1, j - 1, k),
                      cellAt(i, j - 1, k),
                      cellAt(i, j, k),
                      cellAt(i - 1, j, k),
                    ];
            if (q.some((n) => n < 0)) {
              holes++;
              continue;
            }
            const [p0, p1, p2, p3] = (s ? q : [q[3], q[2], q[1], q[0]]) as [
              number,
              number,
              number,
              number,
            ];
            const s02 = sharp[p0]! + sharp[p2]!,
              s13 = sharp[p1]! + sharp[p3]!;
            const first = s02 !== s13 ? s02 > s13 : dist2(p0, p2) <= dist2(p1, p3);
            if (first) idx.push(p0, p1, p2, p0, p2, p3);
            else idx.push(p0, p1, p3, p1, p2, p3);
          }
        }
  }
  if (holes) console.error(`contour: ${holes} open quads`);
  const out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i]!, idx[i + 1]!, idx[i + 2]!];
    if (a !== b && b !== c && c !== a) out.push(a, b, c);
  }
  return { pos: Float32Array.from(pos), idx: Uint32Array.from(out), sharp: Uint8Array.from(sharp) };
}

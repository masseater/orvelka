import * as THREE from "three";

export type P3 = readonly [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;

export const smin = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);

export const capsule = (a: P3, b: P3, r1: number, r2 = r1): Sdf => {
  const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], q = 1 / Math.max(1e-9, ex * ex + ey * ey + ez * ez);
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = Math.max(0, Math.min(1, (px * ex + py * ey + pz * ez) * q));
    return Math.hypot(px - ex * t, py - ey * t, pz - ez * t) - (r1 + (r2 - r1) * t);
  };
};
export const egg = (c: P3, r: P3): Sdf => (x, y, z) => {
  const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2];
  const k0 = Math.hypot(u, v, w), k1 = Math.hypot(u / r[0], v / r[1], w / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const union = (k: number, ...list: Sdf[]): Sdf => (x, y, z) => {
  let d = list[0]!(x, y, z);
  for (let i = 1; i < list.length; i++) d = smin(d, list[i]!(x, y, z), k);
  return d;
};
export const cutBy = (a: Sdf, b: Sdf, k = 0.004): Sdf => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
export const both = (a: Sdf, b: Sdf, k = 0.004): Sdf => (x, y, z) => smax(a(x, y, z), b(x, y, z), k);
export const halfSpace = (nx: number, ny: number, nz: number, d: number): Sdf => (x, y, z) => x * nx + y * ny + z * nz - d;

export interface Net {
  pos: Float32Array;
  nor: Float32Array;
  idx: Uint32Array;
}

export function net(f: Sdf, lo: P3, hi: P3, h: number): Net {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 2, ny = Math.ceil((hi[1] - lo[1]) / h) + 2, nz = Math.ceil((hi[2] - lo[2]) / h) + 2;
  const v = new Float32Array(nx * ny * nz);
  const o = [lo[0] - h * 0.5, lo[1] - h * 0.5, lo[2] - h * 0.5];
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  const C = 4;
  for (let k = 0; k < nz; k += C) for (let j = 0; j < ny; j += C) for (let i = 0; i < nx; i += C) {
    const cx = o[0]! + (i + C / 2) * h, cy = o[1]! + (j + C / 2) * h, cz = o[2]! + (k + C / 2) * h;
    const d = f(cx, cy, cz);
    const far = Math.abs(d) > h * C * 1.6;
    for (let c = k; c < Math.min(nz, k + C); c++) for (let b = j; b < Math.min(ny, j + C); b++) for (let a = i; a < Math.min(nx, i + C); a++) v[at(a, b, c)] = far ? d : f(o[0]! + a * h, o[1]! + b * h, o[2]! + c * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [], idx: number[] = [];
  const E: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const w = new Float32Array(8);
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const q = v[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!;
      w[c] = q;
      if (q < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) {
      if ((w[a]! < 0) === (w[b]! < 0)) continue;
      const t = w[a]! / (w[a]! - w[b]!);
      x += (a & 1) + ((b & 1) - (a & 1)) * t;
      y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      n++;
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(o[0]! + (i + x / n) * h, o[1]! + (j + y / n) * h, o[2]! + (k + z / n) * h);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const s = v[at(i, j, k)]! < 0;
    if (s !== v[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !s);
    if (s !== v[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !s);
    if (s !== v[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !s);
  }
  const P = Float32Array.from(pos), N = new Float32Array(pos.length);
  const e = h * 0.35;
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i]!, y = P[i + 1]!, z = P[i + 2]!;
    for (let r = 0; r < 2; r++) {
      const d = f(x, y, z);
      const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      if (r === 0) {
        const s = Math.max(-h * 0.5, Math.min(h * 0.5, d));
        x -= (gx / l) * s;
        y -= (gy / l) * s;
        z -= (gz / l) * s;
        P[i] = x;
        P[i + 1] = y;
        P[i + 2] = z;
      } else {
        N[i] = gx / l;
        N[i + 1] = gy / l;
        N[i + 2] = gz / l;
      }
    }
  }
  return { pos: P, nor: N, idx: Uint32Array.from(idx) };
}

export function skinned(n: Net, mat: number, weigh: (x: number, y: number, z: number) => [number, number][], ao?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const count = n.pos.length / 3;
  const g = new THREE.BufferGeometry();
  const si = new Uint8Array(count * 4), sw = new Float32Array(count * 4), look = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const x = n.pos[i * 3]!, y = n.pos[i * 3 + 1]!, z = n.pos[i * 3 + 2]!;
    const w = weigh(x, y, z).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const s = w.reduce((a, q) => a + q[1], 0) || 1;
    w.forEach(([b, k], j) => {
      si[i * 4 + j] = b;
      sw[i * 4 + j] = k / s;
    });
    look[i * 4] = ao ? ao(x, y, z) : 1;
    look[i * 4 + 1] = 0.5;
  }
  g.setAttribute("position", new THREE.BufferAttribute(n.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(n.nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  g.setAttribute("aMat", new THREE.BufferAttribute(new Float32Array(count).fill(mat), 1));
  g.setAttribute("aLook", new THREE.BufferAttribute(look, 4));
  g.setAttribute("aDecal", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  g.setIndex(new THREE.BufferAttribute(n.idx, 1));
  return g;
}

export function plump(w: number, h: number, d: number, r: number, swell = 0): THREE.BufferGeometry {
  const f: Sdf = (x, y, z) => {
    const a = w / 2, b = h / 2, c = d / 2, u = 1 - Math.min(1, (x / a) ** 2), v = 1 - Math.min(1, (y / b) ** 2), t = 1 - Math.min(1, (z / c) ** 2);
    const qx = Math.abs(x) - a + r - swell * v * t, qy = Math.abs(y) - b + r - swell * u * t, qz = Math.abs(z) - c + r - swell * u * v;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
  const e = swell + 0.01, n = net(f, [-w / 2 - e, -h / 2 - e, -d / 2 - e], [w / 2 + e, h / 2 + e, d / 2 + e], Math.max(0.006, Math.max(w, h, d) / 70));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(n.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(n.nor, 3));
  g.setIndex(new THREE.BufferAttribute(n.idx, 1));
  return g;
}

export function hashed(k: number, salt: number): number {
  let a = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d);
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39);
  return ((a ^ (a >>> 15)) >>> 0) / 4294967296;
}

export class Grain {
  readonly n: number;
  readonly f: Float32Array;

  constructor(n: number, f: Float32Array) {
    this.n = n;
    this.f = f;
  }

  at(x: number, y: number, z: number): number {
    const { n, f } = this;
    const m = n - 1;
    x *= n;
    y *= n;
    z *= n;
    const [fx, fy, fz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const a = x - fx;
    const b = y - fy;
    const c = z - fz;
    const i0 = fx & m;
    const i1 = (fx + 1) & m;
    const j0 = (fy & m) * n;
    const j1 = ((fy + 1) & m) * n;
    const k0 = (fz & m) * n * n;
    const k1 = ((fz + 1) & m) * n * n;
    const p0 = f[i0 + j0 + k0]! * (1 - a) + f[i1 + j0 + k0]! * a;
    const p1 = f[i0 + j1 + k0]! * (1 - a) + f[i1 + j1 + k0]! * a;
    const q0 = f[i0 + j0 + k1]! * (1 - a) + f[i1 + j0 + k1]! * a;
    const q1 = f[i0 + j1 + k1]! * (1 - a) + f[i1 + j1 + k1]! * a;
    return (p0 * (1 - b) + p1 * b) * (1 - c) + (q0 * (1 - b) + q1 * b) * c;
  }
}

function knolls(n: number, cells: number, salt: number, share: number, into: Float32Array): void {
  const count = cells ** 3;
  const spots = Float32Array.from({ length: count * 3 }, (_, k) => hashed(k, salt));
  const wrap = (v: number): number => (v + cells) % cells;
  const near = new Int32Array(27);
  const off = new Float32Array(81);
  for (let ck = 0; ck < cells; ck++)
    for (let cj = 0; cj < cells; cj++)
      for (let ci = 0; ci < cells; ci++) {
        let q = 0;
        for (let k = -1; k <= 1; k++)
          for (let j = -1; j <= 1; j++)
            for (let i = -1; i <= 1; i++, q++) {
              near[q] = 3 * (wrap(ci + i) + cells * (wrap(cj + j) + cells * wrap(ck + k)));
              off[q * 3] = ci + i + spots[near[q]!]!;
              off[q * 3 + 1] = cj + j + spots[near[q]! + 1]!;
              off[q * 3 + 2] = ck + k + spots[near[q]! + 2]!;
            }
        const lo = (c: number): number => Math.ceil((c / cells) * n - 1e-6);
        for (let z = lo(ck); z < lo(ck + 1); z++)
          for (let y = lo(cj); y < lo(cj + 1); y++)
            for (let x = lo(ci); x < lo(ci + 1); x++) {
              const [px, py, pz] = [(x / n) * cells, (y / n) * cells, (z / n) * cells];
              let best = 9;
              for (let o = 0; o < 81; o += 3) {
                const d = (off[o]! - px) ** 2 + (off[o + 1]! - py) ** 2 + (off[o + 2]! - pz) ** 2;
                if (d < best) best = d;
              }
              into[x + n * (y + n * z)]! += share * (1 - Math.min(1, Math.sqrt(best)));
            }
      }
}

export function billow(
  n: number,
  octaves: readonly (readonly [cells: number, share: number])[],
  salt: number,
): Grain {
  const f = new Float32Array(n ** 3);
  octaves.forEach(([cells, share], k) => knolls(n, cells, salt + k, share, f));
  let [low, high] = [Infinity, -Infinity];
  for (const v of f) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  for (let o = 0; o < f.length; o++) f[o] = (f[o]! - low) / (high - low);
  return new Grain(n, f);
}

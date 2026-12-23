import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, type Texture, UnsignedByteType } from "three/webgpu";

const SIZE = 512;

function lattice(seed: number, n: number): Float32Array {
  const out = new Float32Array(n * n);
  let s = seed;
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    out[i] = (s >>> 8) / 16777216;
  }
  return out;
}

function value(l: Float32Array, n: number, u: number, v: number): number {
  const x = u * n, y = v * n;
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j;
  const p = a * a * a * (a * (a * 6 - 15) + 10), q = b * b * b * (b * (b * 6 - 15) + 10);
  const at = (c: number, d: number): number => l[(((d % n) + n) % n) * n + (((c % n) + n) % n)]!;
  return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
}

const fractal = (seed: number, from: number, octaves: number, fade = 0.5): ((u: number, v: number) => number) => {
  const layers = Array.from({ length: octaves }, (_, k) => ({ n: from << k, l: lattice(seed + k * 77, from << k), w: fade ** k }));
  const sum = layers.reduce((a, o) => a + o.w, 0);
  return (u, v) => layers.reduce((a, o) => a + value(o.l, o.n, u, v) * o.w, 0) / sum;
};

const spread = (d: Float32Array): void => {
  let lo = Infinity, hi = -Infinity;
  for (const v of d) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < d.length; i++) d[i] = (d[i]! - lo) / (hi - lo);
};

let made: Texture | null = null;
export function grainTexture(): Texture {
  if (made) return made;
  const cloud = new Float32Array(SIZE * SIZE), fine = new Float32Array(SIZE * SIZE), chip = new Float32Array(SIZE * SIZE), hair = new Float32Array(SIZE * SIZE);
  const a = fractal(11, 4, 5), b = fractal(23, 48, 3, 0.7), c = fractal(37, 9, 6, 0.72);
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) {
    const u = x / SIZE, v = y / SIZE;
    cloud[i] = a(u, v);
    fine[i] = b(u, v);
    chip[i] = c(u, v);
  }
  let s = 5;
  const rnd = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 8) / 16777216;
  };
  for (let k = 0; k < 420; k++) {
    const long = 6 + rnd() ** 3 * 90;
    const turn = (rnd() - 0.5) * (k % 5 ? 0.7 : 3.1);
    const bend = (rnd() - 0.5) * 0.004;
    let x = rnd() * SIZE, y = rnd() * SIZE, d = turn;
    const w = 0.25 + rnd() * 0.75;
    for (let t = 0; t < long; t += 0.5) {
      const f = w * Math.sin((Math.PI * t) / long) ** 0.5;
      const px = Math.floor(x), py = Math.floor(y), fx = x - px, fy = y - py;
      for (const [ox, oy, q] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]] as const) {
        const at = ((py + oy + SIZE) % SIZE) * SIZE + ((px + ox + SIZE) % SIZE);
        hair[at] = Math.max(hair[at]!, f * q);
      }
      d += bend;
      x = (x + Math.sin(d) * 0.5 + SIZE) % SIZE;
      y = (y + Math.cos(d) * 0.5 + SIZE) % SIZE;
    }
  }
  spread(cloud);
  spread(fine);
  spread(chip);
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    data[i * 4] = cloud[i]! * 255;
    data[i * 4 + 1] = fine[i]! * 255;
    data[i * 4 + 2] = hair[i]! * 255;
    data[i * 4 + 3] = chip[i]! * 255;
  }
  const t = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return (made = t);
}

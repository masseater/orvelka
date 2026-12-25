import type { Fluid, Tuning } from "./fluid.ts";
import type { Gaze } from "./light.ts";

export interface Plume {
  frames: number;
  seed: number;
  steps: (frame: number) => number;
  set: Tuning;
  gaze: Gaze;
  feed: (f: Fluid, t: number, rnd: () => number) => void;
}

export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type V3 = [number, number, number];

export function sphere(rnd: () => number): V3 {
  const a = rnd() * Math.PI * 2;
  const e = rnd() * 2 - 1;
  const s = Math.sqrt(1 - e * e);
  return [Math.cos(a) * s, e, Math.sin(a) * s];
}

export function ball(
  f: Fluid,
  x0: number,
  y0: number,
  z0: number,
  r: number,
  act: (o: number, k: number) => void,
): void {
  const { n } = f;
  const lo = (c: number): number => Math.max(2, Math.floor(c - r));
  const hi = (c: number): number => Math.min(n - 3, Math.ceil(c + r));
  for (let z = lo(z0); z <= hi(z0); z++)
    for (let y = lo(y0); y <= hi(y0); y++)
      for (let x = lo(x0); x <= hi(x0); x++) {
        const d = ((x - x0) ** 2 + (y - y0) ** 2 + (z - z0) ** 2) / (r * r);
        if (d < 1) act(x + n * (y + n * z), 1 - d);
      }
}

interface Mode {
  k: V3;
  d: V3;
  p: number;
}

function modes(cell: number, count: number, rnd: () => number): Mode[] {
  return Array.from({ length: count }, () => {
    const k = sphere(rnd);
    const q = sphere(rnd);
    const c: V3 = [k[1] * q[2] - k[2] * q[1], k[2] * q[0] - k[0] * q[2], k[0] * q[1] - k[1] * q[0]];
    const l = Math.hypot(...c) || 1;
    const f = (Math.PI / cell) * (0.7 + rnd() * 0.8);
    return {
      k: [k[0] * f, k[1] * f, k[2] * f],
      d: [c[0] / l, c[1] / l, c[2] / l],
      p: rnd() * Math.PI * 2,
    };
  });
}

function embers(
  { n, heat }: Fluid,
  each: (o: number, x: number, y: number, z: number) => void,
): void {
  let o = 0;
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++, o++) if (heat[o]! >= 0.04) each(o, x, y, z);
}

const wave = ({ k, p }: Mode, x: number, y: number, z: number): number =>
  Math.cos(k[0] * x + k[1] * y + k[2] * z + p);

export function stir(f: Fluid, cell: number, power: number, rnd: () => number): void {
  const { u, v, w, heat } = f;
  const list = modes(cell, 18, rnd);
  const amp = (power * 2.4) / Math.sqrt(list.length);
  embers(f, (o, x, y, z) => {
    const h = Math.min(1, heat[o]!);
    let [a, b, c] = [0, 0, 0];
    for (const m of list) {
      const s = wave(m, x, y, z);
      a += m.d[0] * s;
      b += m.d[1] * s;
      c += m.d[2] * s;
    }
    u[o]! += amp * h * a;
    v[o]! += amp * h * b;
    w[o]! += amp * h * c;
  });
}

export const DOMAIN = 96;

const lade =
  (f: Fluid, heat: number, dust: number) =>
  (o: number, k: number): void => {
    f.heat[o] = Math.max(f.heat[o]!, Math.min(1, k * heat));
    f.dust[o] = Math.max(f.dust[o]!, Math.min(1, k * dust));
  };

const cloud = (
  f: Fluid,
  rnd: () => number,
  count: number,
  near: number,
  spread: number,
  small: number,
  big: number,
  y: number,
  act: (o: number, k: number) => void,
): void => {
  const c = f.n / 2;
  const s = f.n / DOMAIN;
  for (let i = 0; i < count; i++) {
    const [a, b, d] = sphere(rnd);
    const far = s * (near + (spread - near) * Math.cbrt(rnd()));
    ball(
      f,
      c + a * far,
      f.n * y + b * far * 0.8,
      c + d * far,
      s * (small + (big - small) * rnd() ** 1.6),
      act,
    );
  }
};

function burn(
  f: Fluid,
  rnd: () => number,
  cell: number,
  act: (o: number, h: number, g: number) => void,
): void {
  const list = modes((cell * f.n) / DOMAIN, 12, rnd);
  const amp = 1 / Math.sqrt(list.length);
  embers(f, (o, x, y, z) => {
    let g = 0;
    for (const m of list) g += wave(m, x, y, z);
    act(o, f.heat[o]!, g * amp);
  });
}

export const PLUMES: Record<string, Plume> = {
  blast: {
    frames: 64,
    seed: 11,
    steps: (k) => (k < 16 ? 1 : 2),
    set: {
      lift: 0.022,
      weigh: 0.002,
      curl: 0.05,
      cool: 0.016,
      chill: 0.0052,
      thin: 0.0004,
      fade: 0.9985,
      drag: 0.03,
      bleed: 0.035,
      floor: false,
    },
    gaze: { thick: 0.7, shade: 0.24, fire: 0, zoom: 1.24, sink: 0.03 },
    feed(f, t, rnd) {
      const s = f.n / DOMAIN;
      if (t === 0) {
        const lay = lade(f, 2.4, 2.2);
        ball(f, f.n / 2, f.n * 0.43, f.n / 2, 9.5 * s, lay);
        cloud(f, rnd, 30, 10, 14, 2.6, 5.6, 0.43, lay);
        stir(f, 9 * s, 0.75 * s, rnd);
        stir(f, 18 * s, 0.5 * s, rnd);
      }
      f.push.fill(0);
      if (t >= 13) return;
      const rate = 0.29 * (1 - t / 13);
      burn(f, rnd, 7, (o, h, g) => {
        f.push[o] = rate * Math.min(1, h * 1.4) * Math.max(0, 1 + 1.1 * g);
        f.heat[o] = Math.min(1.1, h * 1.09);
        f.dust[o] = Math.min(1.1, f.dust[o]! + 0.2 * Math.min(1, h));
      });
      if (t < 10) stir(f, 6 * s, 0.16 * s, rnd);
    },
  },
  puff: {
    frames: 64,
    seed: 5,
    steps: (k) => (k < 10 ? 1 : 2),
    set: {
      lift: 0.01,
      weigh: 0.0005,
      curl: 0.05,
      cool: 0.01,
      chill: 0.004,
      thin: 0.0016,
      fade: 0.991,
      drag: 0.03,
      bleed: 0.03,
      floor: false,
    },
    gaze: { thick: 0.36, shade: 0.32, fire: 0, zoom: 1.2, sink: 0 },
    feed(f, t, rnd) {
      const s = f.n / DOMAIN;
      if (t === 0) {
        const lay = lade(f, 2, 2.4);
        cloud(f, rnd, 40, 3, 17, 3, 7, 0.47, lay);
        stir(f, 9 * s, 0.6 * s, rnd);
        stir(f, 18 * s, 0.4 * s, rnd);
      }
      f.push.fill(0);
      if (t >= 9) return;
      const rate = 0.26 * (1 - t / 9);
      burn(f, rnd, 7, (o, h, g) => {
        f.push[o] = rate * Math.min(1, h * 1.4) * Math.max(0, 1 + 1.1 * g);
        f.dust[o] = Math.min(1, f.dust[o]! + 0.17 * Math.min(1, h));
      });
      stir(f, 7 * s, 0.17 * s, rnd);
    },
  },
  skirt: {
    frames: 64,
    seed: 29,
    steps: (k) => (k < 14 ? 1 : 2),
    set: {
      lift: 0.012,
      weigh: 0.0006,
      curl: 0.1,
      cool: 0.01,
      chill: 0.0035,
      thin: 0.0013,
      fade: 0.9915,
      drag: 0.018,
      bleed: 0.03,
      floor: true,
    },
    gaze: { thick: 0.17, shade: 0.42, fire: 0, zoom: 1.06, sink: 0, tall: 2 },
    feed(f, t, rnd) {
      const { n } = f;
      const s = n / DOMAIN;
      f.push.fill(0);
      if (t === 0) {
        const lay = lade(f, 2, 2.2);
        for (let i = 0; i < 140; i++) {
          const a = ((i + rnd()) / 140) * 2 - 1;
          ball(
            f,
            n / 2 + a * n * 0.4,
            s * (2 + 4.5 * rnd() ** 2),
            n * 0.2 + s * (rnd() * 9 - 4.5),
            s * (2.2 + 3.2 * rnd() ** 1.5) * (1 - 0.35 * a * a),
            lay,
          );
        }
        stir(f, 7 * s, 1.1 * s, rnd);
        stir(f, 12 * s, 0.5 * s, rnd);
      }
      if (t >= 18) return;
      const rush = 0.8 * s * (1 - t / 18);
      burn(f, rnd, 6, (o, h, g) => {
        f.w[o]! += rush * Math.min(1, h * 1.3) * Math.max(0.1, 1 + 0.6 * g);
        f.push[o] = 0.1 * (1 - t / 18) * Math.min(1, h * 1.4) * Math.max(0, 1 + 1.2 * g);
        f.dust[o] = Math.min(1, f.dust[o]! + 0.1 * Math.min(1, h));
      });
      stir(f, 6 * s, 0.24 * s, rnd);
    },
  },
};

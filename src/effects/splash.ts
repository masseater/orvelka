import { TAU } from "#/math.ts";
import type { V } from "#/render/index.ts";
import type { Clouds } from "./clouds.ts";
import { GLOW, type Glows } from "./glows.ts";
import type { Imprints } from "./imprints.ts";
import type { Surge, SurgeOptions } from "./surge.ts";

export const SPUME: V = [0.9, 0.93, 0.94];
const DROP: V = [1.9, 2, 2];
const RIPPLE: V = [1.35, 1.45, 1.45];

export interface Basin {
  clouds: Clouds;
  glows: Glows;
  marks: Imprints;
  surge: Surge;
  r(a?: number, b?: number): number;
}

export interface Spatter {
  size: number;
  speed: number;
  alpha: number;
  life: number;
  ring: number;
  up: number;
  lit: number;
}

export function drops(b: Basin, [x, y, z]: V, n: number, speed: number, ring: number): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + b.r(0.5)) / n) * TAU;
    const up = speed * b.r(1.2, 0.5);
    const out = up * b.r(0.85, 0.35);
    b.glows.add(GLOW.streak, {
      at: [x + Math.cos(a) * ring, y + 0.3, z + Math.sin(a) * ring],
      vel: [Math.cos(a) * out, up, Math.sin(a) * out],
      size: 0.12 + 0.07 * speed,
      color: DROP,
      life: 30,
      fall: 0.055,
      drag: 0.985,
      stretch: 2.4,
      hold: 0.85,
      floor: y,
    });
  }
}

export function ripples(b: Basin, at: V, far: number): void {
  for (const [from, grow, life, alpha] of [
    [0.34, 0.052, 40, 0.5],
    [0.12, 0.034, 54, 0.38],
  ] as const)
    b.marks.ring({
      at,
      size: far * from,
      grow: far * grow,
      color: RIPPLE,
      alpha,
      life,
      hold: 0.9,
    });
}

export function crown(b: Basin, at: V, far: number, o: Omit<SurgeOptions, "tint" | "wet">): void {
  const { from, tall, life, alpha } = o;
  b.surge.add(
    at,
    far * 0.86,
    {
      ...o,
      tall: tall * 1.7,
      life: life * 0.62,
      alpha: Math.min(1, alpha * 1.25),
      tint: SPUME,
      wet: 1,
    },
    () => b.r(1, 0),
  );
  drops(b, at, Math.round(5 + far * 0.55), 0.4 + 0.045 * far, from);
  ripples(b, at, far);
}

export function spatter(b: Basin, at: V, n: number, o: Spatter): void {
  const mist = Math.ceil(n / 2);
  for (let i = 0; i < mist; i++) {
    const a = ((i + b.r(0.42)) / mist) * TAU;
    const k = o.speed * b.r(1.1, 0.6);
    const size = o.size * b.r(1, 0.6);
    b.clouds.add({
      at: [at[0] + Math.cos(a) * o.ring, at[1] + size * 0.5, at[2] + Math.sin(a) * o.ring],
      vel: [Math.cos(a) * k, (0.12 + o.up * 1.6) * b.r(1.3, 0.6), Math.sin(a) * k],
      size,
      grow: size * 0.045,
      life: o.life * 0.62 * b.r(1.2, 0.8),
      tint: SPUME,
      alpha: o.alpha * 0.55,
      drag: 0.92,
      lift: -0.012,
      from: b.r(9, 4),
      lit: o.lit,
      rush: 1.3,
      tilt: 2,
    });
  }
  drops(b, at, n + 2, 0.26 + 0.35 * o.speed + 0.07 * o.size, o.ring);
  b.marks.ring({
    at,
    size: o.size,
    grow: o.size * 0.14,
    color: RIPPLE,
    alpha: 0.34,
    life: 30,
    hold: 0.9,
  });
}

export function column(b: Basin, [x, y, z]: V, R: number, lit: number): void {
  const n = Math.round(3 + R * 0.55);
  for (let i = 0; i < n; i++) {
    const [a, far] = [b.r(Math.PI), R * b.r(0.5, 0)];
    b.clouds.add({
      at: [x + Math.cos(a) * far, y + R * 0.2, z + Math.sin(a) * far],
      vel: [Math.cos(a) * 0.12, R ** 0.5 * b.r(0.36, 0.16), Math.sin(a) * 0.12],
      size: R * b.r(0.42, 0.24),
      grow: R * 0.012,
      life: (34 + R) * b.r(1.1, 0.8),
      tint: SPUME,
      alpha: 0.62,
      drag: 0.955,
      lift: -0.016,
      from: b.r(8, 3),
      lit,
      rush: 1.3,
      tilt: 2,
    });
  }
  drops(b, [x, y, z], Math.round(8 + R), 0.35 * R ** 0.5 + 0.4, R * 0.4);
}

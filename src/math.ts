import type { V3 } from "./vec.ts";

export const PI = 3.141592653589793;
export const TAU = PI * 2;
export const DEG = PI / 180;

export function wrap(a: number): number {
  let r = a - TAU * Math.floor((a + PI) / TAU);
  if (r >= PI) r -= TAU;
  return r;
}

export function sin(a: number): number {
  let x = wrap(a);
  if (x > PI / 2) x = PI - x;
  else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return (
    x *
    (1 +
      q *
        (-1 / 6 +
          q *
            (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))))
  );
}

export function cos(a: number): number {
  return sin(a + PI / 2);
}

function atanUnit(z: number): number {
  if (z > 0.4142135623730951) return PI / 4 + atanUnit((z - 1) / (z + 1));
  const q = z * z;
  return (
    z *
    (1 +
      q *
        (-1 / 3 +
          q *
            (1 / 5 +
              q * (-1 / 7 + q * (1 / 9 + q * (-1 / 11 + q * (1 / 13 + q * (-1 / 15 + q / 17))))))))
  );
}

export function atan2(y: number, x: number): number {
  if (x === 0 && y === 0) return 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let r = ay <= ax ? atanUnit(ay / ax) : PI / 2 - atanUnit(ax / ay);
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const len2 = (x: number, z: number): number => Math.sqrt(x * x + z * z);
export const len3 = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);
export const mixv = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function turnTo(from: number, to: number, max: number): number {
  const d = wrap(to - from);
  return wrap(from + clamp(d, -max, max));
}

export function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const outsideCone = (
  yaw: number,
  dx: number,
  dy: number,
  dz: number,
  arc: number,
): boolean => dx * sin(yaw) + dz * cos(yaw) < cos(arc) * len3(dx, dy, dz);

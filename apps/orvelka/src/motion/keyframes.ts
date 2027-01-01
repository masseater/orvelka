import { clamp } from "#/math.ts";
import type { Channel, Part, Pose } from "./pose.ts";

export type Key = readonly [at: number, part: Part];

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (t: number): number => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

function curve(
  keys: readonly (readonly [at: number, ...unknown[]])[],
  read: (i: number) => number,
  t: number,
): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return read(0);
  if (t >= keys[last]![0]) return read(last);
  let i = 0;
  while (t > keys[i + 1]![0]) i++;
  const slope = (k: number): number => {
    if (k <= 0 || k >= last) return 0;
    const h0 = keys[k]![0] - keys[k - 1]![0];
    const h1 = keys[k + 1]![0] - keys[k]![0];
    const d0 = (read(k) - read(k - 1)) / h0;
    const d1 = (read(k + 1) - read(k)) / h1;
    if (d0 * d1 <= 0) return 0;
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  };
  const h = keys[i + 1]![0] - keys[i]![0];
  const u = (t - keys[i]![0]) / h;
  const a = read(i);
  const b = read(i + 1);
  const ma = slope(i) * h;
  const mb = slope(i + 1) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * b + (u3 - u2) * mb
  );
}

export function play(
  p: Pose,
  keys: readonly Key[],
  t: number,
  lead: (c: Channel) => number = () => 0,
): void {
  const used = new Set<Channel>();
  for (const [, part] of keys) for (const c in part) used.add(c as Channel);
  for (const c of used) {
    const rest = p[c];
    p[c] = curve(keys, (i) => keys[i]![1][c] ?? rest, t + lead(c));
  }
}

export const sample = (
  keys: readonly (readonly [number, number, number])[],
  n: 1 | 2,
  t: number,
): number => curve(keys, (i) => keys[i]![n], t);

const STEP = 1 / 60;

export interface Spring {
  xx: number;
  xv: number;
  vx: number;
  vv: number;
}

export function spring(w: number, z: number): Spring {
  const wd = w * Math.sqrt(1 - z * z);
  const e = Math.exp(-z * w * STEP);
  const co = Math.cos(wd * STEP) * e;
  const si = (Math.sin(wd * STEP) / wd) * e;
  return { xx: co + z * w * si, xv: si, vx: -w * w * si, vv: co - z * w * si };
}

export function settle(x: number, v: number, w: number, z: number): [number, number] {
  const s = spring(w, z);
  return [x * s.xx + v * s.xv, x * s.vx + v * s.vv];
}

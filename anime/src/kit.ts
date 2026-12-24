import { blend } from "./rig.ts";

export type V3 = [number, number, number];
export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ramp = (t: number, a: number, b: number): number => clamp((t - a) / (b - a || 1e-6));
export const ease = {
  lin: (x: number) => x,
  in: (x: number) => x * x,
  in3: (x: number) => x * x * x,
  out: (x: number) => 1 - (1 - x) * (1 - x),
  out3: (x: number) => 1 - (1 - x) ** 3,
  io: (x: number) => x * x * (3 - 2 * x),
  io5: (x: number) => x * x * x * (x * (6 * x - 15) + 10),
  back: (x: number) => 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2,
  snap: (x: number) => 1 - 2 ** (-10 * x),
  hold: (x: number) => (x >= 1 ? 1 : 0),
};
export type Ease = keyof typeof ease;
export const on = (t: number, a: number, b: number, e: Ease = "io"): number => ease[e](ramp(t, a, b));
export const wave = (t: number, hz: number, ph = 0): number => Math.sin((t * hz + ph) * Math.PI * 2);
export const rnd = (n: number): number => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
export const wob = (t: number, s = 0): number => {
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return lerp(rnd(i + s * 57.3), rnd(i + 1 + s * 57.3), u) * 2 - 1;
};
export const hand = (t: number, k: number, s = 0): V3 => [wob(t * 0.7, s) * k, wob(t * 0.8, s + 1) * k * 0.8, wob(t * 0.6, s + 2) * k];
export const jolt = (t: number, k: number, d = 6, hz = 13): number => (t < 0 ? 0 : k * Math.exp(-t * d) * Math.cos(t * hz * 6.283));

export type Key<T> = [number, T, Ease?];
export function keys<T>(t: number, list: Key<T>[]): T {
  if (t <= list[0]![0]) return list[0]![1];
  for (let i = 1; i < list.length; i++) {
    const [b, v, e] = list[i]!;
    if (t < b) {
      const [a, u] = list[i - 1]!;
      return blend(u, v, ease[e ?? "io"](ramp(t, a, b)));
    }
  }
  return list[list.length - 1]![1];
}
export { blend };

import type { CameraCue } from "./moves.ts";

type Tweak = Partial<CameraCue>;

export const snipe = (fire: number, o: Tweak = {}): CameraCue[] => [
  { from: 2, to: fire, ease: fire, dolly: 0.8, orbit: 10, rise: -3, fov: -7, ...o },
  { from: fire, to: fire + 12, ease: 5, back: 30, dolly: 1.1, orbit: 5, fov: 5 },
];

export const beam = (fire: number, end: number, o: Tweak = {}): CameraCue[] => [
  { from: 2, to: fire, ease: fire - 4, dolly: 0.76, orbit: 24, rise: -8, fov: -6, focus: 0.3, ...o },
  { from: fire, to: end, ease: 6, back: 36, dolly: 1, orbit: o.orbit ?? 24, rise: -4, fov: 6, focus: 0.4 },
];

export const burst = (fire: number, o: Tweak = {}): CameraCue[] => [
  { from: 1, to: fire, ease: fire, dolly: 0.86, rise: -3, fov: -4 },
  { from: fire, to: fire + 14, ease: 4, back: 28, dolly: 1.16, fov: 6, ...o },
];

export const wide = (from: number, to: number, o: Tweak = {}): CameraCue[] => [{ from, to, ease: 12, back: 28, dolly: 1.15, fov: 3, ...o }];

export const charge = (from: number, to: number, o: Tweak = {}): CameraCue => ({ from, to, ease: 9, back: 24, dolly: 0.86, rise: -6, fov: 8, ...o });

export const pose = (to: number, o: Tweak = {}): CameraCue[] => [{ from: 1, to, ease: 8, back: 24, dolly: 0.7, orbit: 36, rise: -12, fov: -4, ...o }];

export const reveal = (turn: number, end: number, o: Tweak = {}): CameraCue[] => [
  { from: 0, to: 2, ease: 0, dolly: 0.7, orbit: 166, rise: -8, fov: -8 },
  { from: 2, to: turn, ease: turn * 1.6, dolly: 0.52, orbit: 146, rise: -14, fov: -8 },
  { from: turn, to: turn + 2, ease: 0, dolly: 0.74, orbit: 34, rise: -10 },
  { from: turn + 2, to: end, ease: 24, back: 40, dolly: 1.1, orbit: 14, rise: -3, fov: 7, ...o },
];

export const cut = (orbit: number, o: Tweak = {}): CameraCue[] => [{ from: 0, to: 60, hit: true, ease: 12, back: 26, orbit, ...o }];

export const finish = (to: number, o: Tweak = {}): CameraCue[] => [{ from: 0, to, hit: true, ease: 16, back: 32, orbit: 60, dolly: 0.76, rise: -5, fov: -3, focus: 0.5, ...o }];

export const rally = (i: number): CameraCue[] => [{ from: 0, to: 60, hit: true, ease: 20, back: 30, orbit: 68, dolly: 0.86 - Math.min(i, 6) * 0.045, rise: -5 - i, fov: -1, focus: 0.5 }];

export const press = (fire: number, o: Tweak = {}): CameraCue[] => [
  { from: 0, to: fire, ease: 9, back: 26, orbit: 44, dolly: 0.8, rise: -7, fov: -4, focus: 0.4, ...o },
  { from: fire, to: fire + 18, ease: 4, back: 30, orbit: 38, dolly: 1.04, rise: -5, fov: 6, focus: 0.3 },
];

export const pass = (to: number, o: Tweak = {}): CameraCue[] => [{ from: 0, to, hit: true, ease: 12, back: 30, orbit: 34, dolly: 1.06, rise: -7, fov: 5, focus: 0.3, ...o }];

export const loft = (to: number, o: Tweak = {}): CameraCue[] => finish(to, { orbit: 40, dolly: 0.88, rise: -14, fov: 2, focus: 0.3, ...o });

export const leap = (to: number, o: Tweak = {}): CameraCue[] => [{ from: 1, to, ease: 9, back: 26, orbit: 15, dolly: 0.94, rise: -9, fov: 4, hang: 1, ...o }];

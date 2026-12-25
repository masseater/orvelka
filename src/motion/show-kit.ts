import type { Key } from "./keyframes.ts";
import { armL, armR, type Hold, type Part, type Pose, type Scene } from "./pose.ts";
import type { Reeling } from "./winch.ts";

export type ShowName = "enter" | "win" | "lose" | "fall" | "burst";

export type Holds = readonly (readonly [at: number, hold: Hold | null])[];
export type Poses = Record<Scene, Part>;

export interface Show {
  keys: readonly Key[];
  R?: Holds;
  L?: Holds;
  two?: readonly [from: number, to: number];
  step?: readonly (readonly [foot: 1 | 2, from: number, to: number])[];
  armed?: readonly [from: number, to: number];
  firm?: readonly [from: number, to: number];
  sunk?: number;
  brisk?: number;
  live?: (p: Pose, t: number) => void;
  reel?: Reeling;
}

export const FOREVER = 1e9;
export const at = (t: number, ...parts: Part[]): Key => [t, Object.assign({}, ...parts) as Part];
export const hold = (h: Hold["h"], d: Hold["d"], e: Hold["e"] = [0, -1, 0]): Hold => ({ h, d, e });

export const both = (x: number, z: number, e: number, y = 0): Part => ({
  ...armR([x, z, e, y]),
  ...armL([x, z, e, -y]),
});
export const FISTS: Part = { rg: 1.15, lg: 1.15 };

export const HIP: Part = { ...armL([0.3, 0.95, -1.65]), lt: -1.25, lg: 1.1 };
export const FLEX = both(-1.55, 1.4, -1.75);

export type Shows = (p: Poses) => Record<Exclude<ShowName, "fall" | "burst">, Show>;

export interface Rousing {
  curl?: Part;
  fling?: Part;
  R?: readonly [curl: Hold, fling: Hold];
  L?: readonly [curl: Hold, fling: Hold];
}

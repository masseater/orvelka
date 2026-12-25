import type { CameraCue } from "./cue-kit.ts";

export type Drift = number | readonly [from: number, to: number];
export type When = number | ((reach: number) => number);

export interface Cut {
  from: When;
  on: "own" | "foe";
  turn: Drift;
  far: Drift;
  high: Drift;
  look: Drift;
  fov: Drift;
  aside?: Drift;
  roll?: Drift;
  rush?: number;
}

export interface Board {
  cuts: readonly Cut[];
  back: When;
  home?: Partial<CameraCue>;
}

export type Draft = (span: { start: number; total: number }) => Board;

type Retouch = Partial<Omit<Cut, "from" | "on">>;

export const lands =
  (shot: number, speed: number, lead = 0): When =>
  (reach) =>
    shot + reach / speed + lead;

export const stance = (o: Retouch = {}): Cut => ({
  from: 0,
  on: "own",
  turn: [168, 150],
  far: [27, 19],
  high: [6, 3],
  look: [10, 11],
  fov: 46,
  rush: 1.6,
  ...o,
});

export const under = (from: When, o: Retouch = {}): Cut => ({
  from,
  on: "own",
  turn: [142, 130],
  far: [23, 20],
  high: [2.4, 3],
  look: [10.5, 11],
  fov: [60, 56],
  aside: -5,
  ...o,
});

export const beyond = (from: When, o: Retouch = {}): Cut => ({
  from,
  on: "foe",
  turn: [150, 160],
  far: [40, 34],
  high: [3, 4],
  look: 10,
  fov: 50,
  aside: 4,
  ...o,
});

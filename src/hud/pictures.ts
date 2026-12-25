import type { Stroke } from "#/lettering/index.ts";

const line = (d: string, w: number): Stroke => ({ d, line: w });
const solid = (d: string): Stroke => ({ d, line: 0, fill: true });

export const ORDERS: readonly (readonly Stroke[])[] = [
  [
    line("M-11 -5A12 12 0 0 1 10 -7M11 5A12 12 0 0 1 -10 7", 4),
    solid("M4 -7L15 -13L14 -1Z"),
    solid("M-4 7L-15 13L-14 1Z"),
  ],
  [solid("M0 -15L13 1H5V14H-5V1H-13Z")],
  [solid("M0 15L13 -1H5V-14H-5V-1H-13Z")],
  [line("M0 -9A9 9 0 1 1 0 9A9 9 0 1 1 0 -9M0 -16V-5M0 5V16M-16 0H-5M5 0H16", 3.6)],
];

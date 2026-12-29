import { finale, stance, under } from "#/camera/board-kit.ts";
import { HEAVY, bore, crush, cut, finish } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fender: MachineCues = {
  shots: {
    "spmelee.fore": finish({ orbit: 48 }),
    back: finish({ ease: 6, orbit: 60, dolly: 0.96, fov: 5, rise: -9, roll: 4 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ far: [25, 32], high: [5, 4], look: [10.5, 13], rush: 1.8 }),
        under(start - 6, { far: [31, 26], look: [12, 12.5], fov: [58, 54] }),
        finale({ far: [44, 38] }),
      ],
    }),
  },
  bouts: {
    n: { each: cut({ dolly: 0.88 }), last: bore() },
    s: { last: crush({ orbit: 56, dolly: 0.86, rise: -9 }) },
    slam: HEAVY,
    throw: {
      each: cut({ orbit: 50, dolly: 0.8, rise: -8 }),
      last: crush({ orbit: 64, dolly: 0.86, rise: -14 }),
    },
  },
};

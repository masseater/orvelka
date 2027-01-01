import { finale, stance, under } from "#/camera/board-kit.ts";
import { duet, facing, finish } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const semaphore: MachineCues = {
  shots: { "spmelee.fore": finish({ orbit: 44 }) },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({
          turn: [172, 164],
          far: [22, 34],
          high: [4, 2.6],
          look: [12, 15],
          fov: [48, 44],
          rush: 1.4,
        }),
        under(start - 3, {
          turn: [164, 154],
          far: [54, 47],
          high: [9, 7],
          look: [15, 15],
          fov: [38, 41],
          aside: [-6, -9],
        }),
        under(48, {
          turn: [52, 42],
          far: [35, 41],
          high: [2, 2.6],
          look: [20, 18],
          fov: [60, 57],
          aside: -12,
        }),
        finale({
          turn: [148, 158],
          far: [48, 44],
          high: 2.6,
          look: [34, 15],
          fov: [62, 56],
          aside: [6, 3],
          rush: 0.7,
        }),
      ],
    }),
  },
  bouts: {
    n: {
      each: duet({ hit: false, ease: 12 }),
      last: finish({ orbit: 40, dolly: 1.04, rise: -10, fov: 4 }),
    },
    b: { last: facing() },
  },
};

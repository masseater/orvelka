import { finale, stance, under } from "#/camera/board-kit.ts";
import { RAM, bore, cut } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const bollard: MachineCues = {
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [172, 158], far: [46, 38], high: [5, 2.6], look: [8, 11], fov: [36, 34] }),
        under(start - 2, {
          turn: [146, 126],
          far: [48, 42],
          high: [2.6, 3.4],
          look: [10, 11],
          fov: 36,
          aside: [-6, -8],
        }),
        under(86, {
          turn: [38, 30],
          far: [44, 34],
          high: [2.4, 3],
          look: [11, 10],
          fov: [42, 48],
          aside: [-4, -5],
        }),
        finale({ turn: [152, 162], far: [48, 42], look: [13, 11], fov: 50 }),
      ],
    }),
  },
  bouts: {
    n: { each: cut({ rise: -5 }) },
    f: { last: bore({ orbit: 84, dolly: 0.7 }) },
    s: { each: cut({ rise: -6 }) },
    d: RAM,
  },
};

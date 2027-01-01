import { beyond, stance, under } from "#/camera/board-kit.ts";
import { RAM, finish } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const limpet: MachineCues = {
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [176, 162], far: [25, 30], high: [2.2, 3], look: [8, 9], fov: [48, 52] }),
        under(start - 2, {
          turn: [156, 146],
          far: [32, 38],
          high: [3.4, 5],
          look: [11, 17],
          fov: [56, 60],
          aside: [-6, -9],
        }),
        beyond(40, {
          turn: [162, 152],
          far: [36, 31],
          high: [3, 4],
          look: [9, 11],
          fov: 54,
          aside: 5,
        }),
      ],
      back: 63,
    }),
  },
  bouts: {
    n: { last: finish({ rise: -8 }) },
    s: { last: finish({ orbit: 52 }) },
    d: RAM,
  },
};

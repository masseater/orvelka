import { beyond, stance, under } from "#/camera/board-kit.ts";
import { loft, scope } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const sextant: MachineCues = {
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({
          turn: [170, 158],
          far: [20, 34],
          high: [4, 2.6],
          look: [13, 17],
          fov: [48, 56],
          rush: 1.4,
        }),
        under(start, {
          turn: [146, 128],
          far: [34, 30],
          high: [2.4, 3],
          look: [17, 14],
          fov: 60,
          aside: [-6, -11],
        }),
        beyond(35, {
          turn: [168, 158],
          far: [41, 34],
          high: 2.4,
          look: [17, 15],
          fov: 55,
          aside: [3, 1],
        }),
      ],
      back: 52,
    }),
  },
  bouts: { n: { last: scope() }, b: { last: loft() } },
};

import { finale, stance, under } from "#/camera/board-kit.ts";
import { ABOVE, afar, cut, finish, tilt } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const ballast: MachineCues = {
  shots: { spmelee: finish({ orbit: 48 }) },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [160, 140], far: [23, 31], high: [2, 2.4], look: [11, 15], fov: [50, 54] }),
        under(start - 6, {
          turn: [34, 27],
          far: [28, 26],
          high: [2.2, 2.6],
          look: [19, 14],
          fov: [62, 58],
          aside: [-11, -12],
        }),
        finale({
          turn: [24, 31],
          far: [50, 44],
          high: 2.4,
          look: [27, 21],
          fov: [62, 56],
          aside: 0,
          rush: 0.8,
        }),
      ],
    }),
  },
  bouts: {
    n: { each: cut({ hit: false, ease: 14, orbit: 36 }), last: afar() },
    s: { last: tilt({ ...ABOVE, roll: 10 }) },
  },
};

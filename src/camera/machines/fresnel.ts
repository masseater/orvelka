import { finale, stance, under } from "#/camera/board-kit.ts";
import { beam, finish, snipe, stream, wide, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fresnel: MachineCues = {
  shots: {
    main: stream({ orbit: 6 }),
    sub: wide({ dolly: 1.2 }),
    "sub.fore": wide(),
    spshot: beam({ orbit: 38, dolly: 0.74 }),
    "spshot.side": wide({ dolly: 1.08 }),
    spmelee: wide({ dolly: 1.1 }),
    "spmelee.side": wide({ dolly: 1.1 }),
    cs: snipe(),
    cm: wide({ dolly: 1.1 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ far: [29, 24], high: [5, 3] }),
        under(start - 4, {
          turn: [116, 146],
          far: [62, 56],
          high: [3, 5],
          look: [11, 13.5],
          fov: [34, 38],
          aside: [-10, -13],
        }),
        finale({
          turn: [128, 140],
          far: [46, 42],
          high: 3,
          look: [11, 14],
          fov: [52, 55],
          aside: 8,
        }),
      ],
    }),
  },
  bouts: {
    f: { last: finish({ orbit: 50, dolly: 0.94 }) },
    b: { last: worm({ orbit: 50, dolly: 0.92 }) },
  },
};

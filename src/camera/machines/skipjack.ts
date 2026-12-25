import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { both, cut, pass, sever, volley, wide, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const skipjack: MachineCues = {
  shots: {
    main: volley(3, { orbit: -7 }),
    sub: wide({ dolly: 1.06, rise: -3 }),
    spshot: wide({ dolly: 1.1, rise: -5 }),
    "spshot.side": wide({ dolly: 1.14, rise: -4 }),
    "spshot.back": wide({ dolly: 1.08 }),
    spmelee: wide({ dolly: 1.1 }),
    b: both(wide({ dolly: 1.06 }), cut({ orbit: 40 })),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [166, 152], far: [22, 34], high: [4, 3], look: [9, 14], rush: 1.5 }),
        under(start - 4, {
          turn: [126, 97],
          far: [30, 45],
          high: [3, 4],
          look: [10, 16],
          fov: [58, 60],
          aside: [-10, -20],
          rush: 0.9,
        }),
        beyond(lands(72, 5.6, -12), {
          turn: [134, 146],
          far: [42, 36],
          high: [5, 4],
          look: 12,
          fov: 54,
          aside: [12, 6],
        }),
      ],
      back: lands(72, 5.6, 12),
    }),
  },
  bouts: {
    s: { last: worm({ orbit: 72, rise: -30, dolly: 1, fov: 4 }) },
    f: { last: sever({ orbit: 50, dolly: 0.8 }) },
    pass: { last: pass({ orbit: 50, dolly: 1.12 }) },
  },
};

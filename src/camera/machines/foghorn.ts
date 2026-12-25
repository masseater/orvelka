import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { beam, burst, crush, cut, finish, HEAVY, RAM, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const foghorn: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.22 }),
    "sub.fore": wide(),
    "sub.back": wide({ dolly: 1.25 }),
    spshot: beam({ orbit: 13, rise: -9 }),
    "spshot.side": wide(),
    spmelee: burst({ dolly: 1.22 }),
    cs: beam({ dolly: 0.82, orbit: 9, rise: -3 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [150, 168], far: [32, 24], high: [3, 5], look: [11, 13], fov: [48, 46] }),
        under(start - 3, {
          turn: [152, 140],
          far: [33, 28],
          high: [3, 4],
          look: [11, 12],
          fov: [58, 56],
          aside: [-6, -8],
        }),
        under(77, {
          turn: [164, 171],
          far: [30, 21],
          high: [6, 9],
          look: [13, 15],
          fov: [48, 42],
          aside: [2, 3],
        }),
        beyond(lands(92, 5.6, -10), {
          turn: [150, 160],
          far: [46, 40],
          high: [3, 3.6],
          look: [13, 11],
          fov: 54,
        }),
      ],
      back: 122,
    }),
  },
  bouts: {
    n: { each: cut({ rise: -5 }), last: crush({ dolly: 0.72, rise: -17 }) },
    f: { last: finish({ orbit: 46, dolly: 0.74, rise: -8 }) },
    s: { each: cut({ rise: -6 }) },
    b: HEAVY,
    d: RAM,
  },
};

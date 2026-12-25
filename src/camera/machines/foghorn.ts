import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { beam, burst, cut, finish, RAM, wide, worm, crow } from "#/camera/cue-kit.ts";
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
        stance({ turn: [150, 166], far: [46, 38], high: [3, 5], look: [11, 13], fov: [36, 33] }),
        under(start - 3, {
          turn: [130, 118],
          far: [38, 35],
          high: [3, 4],
          look: [12, 13],
          fov: [52, 50],
          aside: [-13, -16],
        }),
        under(77, {
          turn: [163, 171],
          far: [44, 32],
          high: [6, 9],
          look: [13, 15],
          fov: [36, 30],
          aside: [1, 3],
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
    n: { each: cut({ rise: -5 }), last: worm({ rise: -40, fov: 12 }) },
    f: { last: finish({ orbit: 46, dolly: 0.74, rise: -8 }) },
    s: { each: cut({ rise: -6 }) },
    b: { last: crow() },
    d: RAM,
  },
};

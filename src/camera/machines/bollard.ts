import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { HEAVY, RAM, beam, burst, cut, finish, snipe, wide } from "#/camera/cue-kit.ts";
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
        beyond(lands(98, 6.6, -5), { turn: [152, 162], far: [48, 42], look: [13, 11], fov: 50 }),
      ],
      back: 128,
    }),
  },
  shots: {
    brace: snipe({ dolly: 0.84, orbit: -9 }),
    sub: wide({ rise: -4 }),
    spshot: beam({ dolly: 0.72, rise: -9 }),
    "spshot.side": wide({ rise: 5 }),
    "spshot.back": burst({ rise: 7 }),
    spmelee: wide({ dolly: 1.08 }),
    "spmelee.back": wide({ dolly: 1.25 }),
    cs: snipe({ dolly: 0.86, orbit: 0, fov: -8 }),
  },
  bouts: {
    n: { each: cut({ rise: -5 }), last: finish({ rise: -9 }) },
    f: { last: finish({ orbit: 44, dolly: 0.8, rise: -9 }) },
    s: { each: cut({ rise: -6 }), last: finish({ orbit: 52, rise: -8 }) },
    b: HEAVY,
    d: RAM,
  },
};

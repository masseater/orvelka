import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { HEAVY, RAM, both, charge, cut, finish, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fender: MachineCues = {
  shots: {
    sub: wide(),
    spshot: wide({ dolly: 1.1 }),
    spmelee: wide({ ease: 10, back: 20, dolly: 0.86, orbit: 14, rise: -5, fov: 0 }),
    "spmelee.side": wide({ dolly: 1.08 }),
    "spmelee.fore": both(charge(), finish({ orbit: 48 })),
    "spmelee.back": wide({ dolly: 1.25 }),
    cs: wide({ dolly: 1.12 }),
    back: both(
      ({ start }) => [
        { from: 0, to: start, ease: 9, orbit: 48, dolly: 0.76, rise: -9, focus: 0.5 },
      ],
      finish({ ease: 6, orbit: 60, dolly: 0.96, fov: 5, rise: -9, roll: 4 }),
    ),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ far: [25, 32], high: [5, 4], look: [10.5, 13], rush: 1.8 }),
        under(start - 6, { far: [31, 26], look: [12, 12.5], fov: [58, 54] }),
        beyond(lands(74, 4.8, -13), { far: [44, 38] }),
      ],
      back: lands(74, 4.8, 13),
    }),
  },
  bouts: {
    n: { each: cut({ dolly: 0.88 }), last: finish({ dolly: 0.74, rise: -9 }) },
    f: { last: finish({ orbit: 46, dolly: 0.74 }) },
    s: { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
    b: HEAVY,
    d: RAM,
    slam: HEAVY,
    throw: {
      each: cut({ orbit: 50, dolly: 0.8, rise: -8 }),
      last: finish({ ease: 14, orbit: 70, dolly: 0.92, rise: -13, fov: 4 }),
    },
  },
};

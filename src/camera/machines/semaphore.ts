import { beyond, stance, under } from "#/camera/board-kit.ts";
import { both, charge, duet, finish, pose, wide, facing } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const semaphore: MachineCues = {
  shots: {
    sub: wide({ rise: -5 }),
    "sub.side": wide(),
    "sub.back": wide(),
    spshot: wide({ rise: 4 }),
    spmelee: wide({ dolly: 1.08 }),
    "spmelee.fore": both(charge(), finish({ orbit: 44 })),
    "spshot.back": pose({ ease: 12, dolly: 0.82, orbit: 24, rise: -7 }),
    cs: wide({ rise: -5 }),
    again: wide({ dolly: 1.2 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({
          turn: [172, 164],
          far: [22, 34],
          high: [4, 2.6],
          look: [12, 15],
          fov: [48, 44],
          rush: 1.4,
        }),
        under(start - 3, {
          turn: [164, 154],
          far: [54, 47],
          high: [9, 7],
          look: [15, 15],
          fov: [38, 41],
          aside: [-6, -9],
        }),
        under(48, {
          turn: [34, 22],
          far: [35, 41],
          high: [2, 2.6],
          look: [20, 18],
          fov: [60, 57],
          aside: [-9, -8],
        }),
        beyond(82, {
          turn: [148, 158],
          far: [48, 44],
          high: 2.6,
          look: [34, 15],
          fov: [62, 56],
          aside: [6, 3],
          rush: 0.7,
        }),
      ],
      back: 106,
    }),
  },
  bouts: {
    n: {
      each: duet({ hit: false, ease: 12 }),
      last: finish({ orbit: 40, dolly: 1.04, rise: -10, fov: 4 }),
    },
    b: { last: facing() },
  },
};

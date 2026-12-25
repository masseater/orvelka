import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { duet, finish, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const capstan: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.08 }),
    "sub.back": wide({ dolly: 1.12 }),
    spmelee: wide({ dolly: 1.1 }),
    cs: snipe(),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ far: [24, 21] }),
        under(start - 6, { turn: [132, 116], far: [31, 26], high: [3, 4], aside: [-7, -9] }),
        beyond(lands(93, 11.5, -10), { turn: [160, 168], far: [44, 36], high: [5, 3] }),
      ],
      back: lands(93, 11.5, 17),
    }),
  },
  bouts: {
    f: { last: duet({ hit: false, ease: 14, dolly: 0.88, rise: 3, fov: -2, roll: -3 }) },
    b: { last: finish({ orbit: 40, dolly: 0.86, rise: -12 }) },
  },
};

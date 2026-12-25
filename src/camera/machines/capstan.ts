import { finale, stance, under } from "#/camera/board-kit.ts";
import { duet, snipe, wide, bore } from "#/camera/cue-kit.ts";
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
        finale({ turn: [160, 168], far: [44, 36], high: [5, 3] }),
      ],
    }),
  },
  bouts: {
    f: { last: duet({ hit: false, ease: 14, dolly: 0.88, rise: 3, fov: -2, roll: -3 }) },
    s: { last: bore({ orbit: 76, dolly: 0.66 }) },
    d: {
      each: duet({ hit: false, ease: 12, back: 30 }),
      last: duet({ hit: false, ease: 10, dolly: 0.78, rise: -6, fov: -4, roll: -7 }),
    },
  },
};

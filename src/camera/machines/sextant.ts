import { beyond, stance, under } from "#/camera/board-kit.ts";
import { beam, burst, loft, snipe, wide, scope, pass, crow } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const sextant: MachineCues = {
  shots: {
    main: snipe({ dolly: 0.9, orbit: 8, fov: -6 }),
    spshot: wide({ dolly: 1.08 }),
    spmelee: wide({ rise: 4, dolly: 1.1 }),
    "spmelee.fore": wide({ rise: 5, dolly: 1.14 }),
    "spmelee.back": burst({ rise: 6 }),
    cs: beam({ orbit: 15 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({
          turn: [170, 158],
          far: [20, 34],
          high: [4, 2.6],
          look: [13, 17],
          fov: [48, 56],
          rush: 1.4,
        }),
        under(start, {
          turn: [146, 128],
          far: [34, 30],
          high: [2.4, 3],
          look: [17, 14],
          fov: 60,
          aside: [-6, -11],
        }),
        beyond(35, {
          turn: [168, 158],
          far: [41, 34],
          high: 2.4,
          look: [17, 15],
          fov: 55,
          aside: [3, 1],
        }),
      ],
      back: 52,
    }),
  },
  bouts: {
    n: { last: scope() },
    b: { last: loft() },
    d: {
      each: pass({ hit: false, ease: 14, orbit: 74, dolly: 1.14, rise: -4 }),
      last: crow({ orbit: 60, dolly: 1.3, rise: 34 }),
    },
  },
};

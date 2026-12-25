import { beyond, stance, under } from "#/camera/board-kit.ts";
import { duet, finish, RAM, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const limpet: MachineCues = {
  shots: {
    mouth: snipe({ dolly: 0.86, orbit: 0, fov: -5 }),
    sub: wide({ rise: 5, dolly: 1.08 }),
    "sub.back": wide({ rise: 4, dolly: 1.06 }),
    spshot: wide({ rise: 5 }),
    spmelee: wide({ ease: 14, back: 24, dolly: 0.92, rise: -3, fov: 0 }),
    cs: wide({ dolly: 1.06 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [176, 162], far: [25, 30], high: [2.2, 3], look: [8, 9], fov: [48, 52] }),
        under(start - 2, {
          turn: [156, 146],
          far: [32, 38],
          high: [3.4, 5],
          look: [11, 17],
          fov: [56, 60],
          aside: [-6, -9],
        }),
        beyond(40, {
          turn: [162, 152],
          far: [36, 31],
          high: [3, 4],
          look: [9, 11],
          fov: 54,
          aside: 5,
        }),
      ],
      back: 63,
    }),
  },
  bouts: {
    n: { last: finish({ rise: -8 }) },
    s: { last: finish({ orbit: 52 }) },
    b: { last: duet({ hit: false, ease: 10, dolly: 0.92, rise: -4 }) },
    d: RAM,
  },
};

import { finale, stance, under } from "#/camera/board-kit.ts";
import { ABOVE, beam, charge, crush, cut, DASH, pose, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const halyard: MachineCues = {
  shots: {
    sub: wide(),
    "sub.sail": wide({ dolly: 1.2 }),
    spshot: beam(),
    "spshot.side": wide(),
    cm: wide({ rise: -4 }),
    "spmelee.sail": charge(DASH),
    cs: snipe(),
    spmelee: pose({ to: 24 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ far: [30, 25], high: [5, 3] }),
        under(start - 4, {
          turn: [136, 114],
          far: [60, 52],
          high: [2.6, 4],
          look: [11, 13],
          fov: [33, 38],
          aside: [-9, -13],
        }),
        finale({
          turn: [126, 138],
          far: [47, 43],
          high: 2.6,
          look: [12, 15],
          fov: [52, 55],
          aside: 8,
        }),
      ],
    }),
  },
  bouts: {
    n: { each: cut({ hit: false, ease: 12, orbit: 46 }) },
    f: { each: cut({ orbit: 47, dolly: 0.84 }) },
    s: { last: crush({ ...ABOVE, orbit: 50 }) },
  },
};

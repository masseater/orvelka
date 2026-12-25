import { both, charge, crush, cut, DASH, finish, loft, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fid: MachineCues = {
  shots: {
    sub: snipe({ dolly: 0.88, orbit: 0, fov: -5 }),
    spshot: wide(),
    "spshot.back": wide({ dolly: 1.08 }),
    spmelee: charge(DASH),
    "spmelee.back": wide({ dolly: 1.1 }),
    cs: snipe(),
    drop: both(charge({ to: 18, orbit: 30, rise: -9 }), finish()),
  },
  bouts: {
    n: { each: cut({ dolly: 1 }), last: crush({ orbit: 48, dolly: 0.74, rise: -12 }) },
    f: { each: cut({ orbit: 48, dolly: 0.9 }), last: crush({ orbit: 44, dolly: 0.8, rise: -8 }) },
    b: { last: loft() },
  },
};

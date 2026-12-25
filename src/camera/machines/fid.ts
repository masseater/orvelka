import { DASH, both, charge, cut, finish, loft, pass, snipe, wide } from "#/camera/cue-kit.ts";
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
    n: { each: cut({ dolly: 1 }), last: finish({ ease: 8, orbit: 44, dolly: 0.98, fov: 6 }) },
    f: { each: cut({ orbit: 48, dolly: 0.9 }), last: pass({ orbit: 48, dolly: 0.96, fov: 2 }) },
    b: { last: loft() },
  },
};

import { both, charge, finish, loft, pose, reveal, wide } from "#/camera/cue-kit.ts";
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
    super: reveal({ dolly: 1.25, rise: -7 }),
    again: wide({ dolly: 1.2 }),
  },
  bouts: {
    f: { last: finish({ orbit: 50, dolly: 0.74, fov: -5 }) },
    s: { last: finish({ dolly: 0.84, fov: 0 }) },
    b: { last: loft() },
  },
};

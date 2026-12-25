import { KIT, both, burst, charge, finish, pose, reveal, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const ballast: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.12 }),
    spshot: pose({ ...KIT, orbit: -18 }),
    "spshot.back": burst(),
    spmelee: both(charge(), finish({ orbit: 48 })),
    cs: burst(),
    super: reveal({ dolly: 1.24, rise: -6 }),
    "fly.melee": wide({ dolly: 1.12 }),
  },
  bouts: {
    n: { last: finish({ dolly: 0.84 }) },
    f: { last: finish({ orbit: 48, dolly: 0.8 }) },
  },
};

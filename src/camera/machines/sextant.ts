import { beam, burst, finish, loft, reveal, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const sextant: MachineCues = {
  shots: {
    main: snipe({ dolly: 0.9, orbit: 8, fov: -6 }),
    spshot: wide({ dolly: 1.08 }),
    spmelee: wide({ rise: 4, dolly: 1.1 }),
    "spmelee.fore": wide({ rise: 5, dolly: 1.14 }),
    "spmelee.back": burst({ rise: 6 }),
    cs: beam({ orbit: 15 }),
    super: reveal({ dolly: 1.22 }),
  },
  bouts: {
    f: { last: finish({ orbit: 48, dolly: 0.8, fov: -6 }) },
    b: { last: loft() },
  },
};

import { RAM, finish, reveal, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const limpet: MachineCues = {
  shots: {
    mouth: snipe({ dolly: 0.86, orbit: 0, fov: -5 }),
    sub: wide({ rise: 5, dolly: 1.08 }),
    "sub.back": wide({ rise: 4, dolly: 1.06 }),
    spshot: wide({ rise: 5 }),
    spmelee: wide({ ease: 14, back: 24, dolly: 0.92, rise: -3, fov: 0 }),
    cs: wide({ dolly: 1.06 }),
    super: reveal({ dolly: 1.22 }),
  },
  bouts: {
    n: { last: finish({ rise: -8 }) },
    f: { last: finish({ orbit: 46, dolly: 0.74 }) },
    s: { last: finish({ orbit: 52 }) },
    b: { last: finish({ orbit: 40, dolly: 0.84, rise: -12 }) },
    d: RAM,
  },
};

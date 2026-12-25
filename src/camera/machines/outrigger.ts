import { beam, burst, finish, reveal, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const outrigger: MachineCues = {
  shots: {
    sub: wide(),
    spshot: wide({ dolly: 1.2 }),
    "spshot.fore": beam({ orbit: 8, dolly: 1.12 }),
    spmelee: wide({ dolly: 1.06 }),
    cs: burst(),
    super: reveal({ dolly: 1.3 }),
  },
  bouts: {
    f: { last: finish({ orbit: 48 }) },
    b: { last: finish({ orbit: 36, dolly: 0.9, rise: -10 }) },
  },
};

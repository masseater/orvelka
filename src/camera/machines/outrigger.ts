import { beam, burst, crush, finish, reveal, wide } from "#/camera/cue-kit.ts";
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
    n: { last: crush({ dolly: 0.82 }) },
    f: { last: finish({ orbit: 48 }) },
    s: { last: crush({ orbit: 48, dolly: 0.84 }) },
    b: { last: finish({ orbit: 36, dolly: 0.9, rise: -10 }) },
  },
};

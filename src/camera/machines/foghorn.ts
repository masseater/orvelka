import { beam, burst, crush, cut, finish, HEAVY, RAM, reveal, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const foghorn: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.22 }),
    "sub.fore": wide(),
    "sub.back": wide({ dolly: 1.25 }),
    spshot: beam({ orbit: 13, rise: -9 }),
    "spshot.side": wide(),
    spmelee: burst({ dolly: 1.22 }),
    cs: beam({ dolly: 0.82, orbit: 9, rise: -3 }),
    super: reveal({ dolly: 1.18 }),
  },
  bouts: {
    n: { each: cut({ rise: -5 }), last: crush({ dolly: 0.72, rise: -17 }) },
    f: { last: finish({ orbit: 46, dolly: 0.74, rise: -8 }) },
    s: { each: cut({ rise: -6 }) },
    b: HEAVY,
    d: RAM,
  },
};

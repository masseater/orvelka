import { HEAVY, RAM, beam, burst, cut, finish, reveal, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const bollard: MachineCues = {
  shots: {
    brace: snipe({ dolly: 0.84, orbit: -9 }),
    sub: wide({ rise: -4 }),
    spshot: beam({ orbit: 38, dolly: 0.72, rise: -9 }),
    "spshot.side": wide({ rise: 5 }),
    "spshot.back": burst({ rise: 7 }),
    spmelee: wide({ dolly: 1.08 }),
    "spmelee.back": wide({ dolly: 1.25 }),
    cs: snipe({ dolly: 0.86, orbit: 0, fov: -8 }),
    super: reveal({ dolly: 1.2, fov: 9 }),
  },
  bouts: {
    n: { each: cut({ rise: -5 }), last: finish({ rise: -9 }) },
    f: { last: finish({ orbit: 44, dolly: 0.8, rise: -9 }) },
    s: { each: cut({ rise: -6 }), last: finish({ orbit: 52, rise: -8 }) },
    b: HEAVY,
    d: RAM,
  },
};

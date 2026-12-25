import { crush, finish, reveal, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const capstan: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.08 }),
    "sub.back": wide({ dolly: 1.12 }),
    spmelee: wide({ dolly: 1.1 }),
    cs: snipe(),
    super: reveal({ orbit: 18 }),
  },
  bouts: {
    f: { last: crush({ orbit: 48, dolly: 0.82, rise: -9 }) },
    b: { last: finish({ orbit: 40, dolly: 0.86, rise: -12 }) },
  },
};

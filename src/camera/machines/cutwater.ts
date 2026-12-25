import { both, burst, charge, crush, cut, duet, finish, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const cutwater: MachineCues = {
  shots: {
    sub: snipe({ dolly: 0.88, orbit: 6, fov: -4 }),
    spshot: wide({ dolly: 1.2, rise: -5 }),
    "spshot.back": wide(),
    "spshot.side": wide(),
    spmelee: charge(),
    "spmelee.side": charge({ dolly: 0.94, rise: -3 }),
    cs: burst(),
    cm: both(
      charge({ to: 30, ease: 18, orbit: 26, dolly: 0.78, rise: -10, fov: 0 }),
      finish({ orbit: 66, dolly: 0.8, rise: -10, roll: 5 }),
    ),
  },
  bouts: {
    n: { last: crush({ orbit: 60, dolly: 0.68, rise: -17 }) },
    f: {
      each: cut({ ease: 14, orbit: 60, dolly: 0.86, rise: -5, focus: 0.4 }),
      last: crush({ orbit: 52, dolly: 0.8, rise: -7 }),
    },
    s: { last: crush({ orbit: 60, dolly: 0.8, rise: -10, roll: 5 }) },
    fell: { last: crush({ orbit: 52, dolly: 0.62, rise: -18, fov: -9, roll: 7 }) },
    super: { last: duet({ hit: false, ease: 14, dolly: 0.9, rise: -5 }) },
  },
};

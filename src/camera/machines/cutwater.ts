import { both, burst, charge, crush, cut, duet, finish, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

const BLADE = 1;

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
    n: {
      beside: BLADE,
      each: cut({ ease: 9, orbit: 78, dolly: 0.66, rise: -9, fov: -3, focus: 0.5 }),
      last: crush({ orbit: 80, dolly: 0.6, rise: -17 }),
    },
    f: {
      beside: BLADE,
      each: cut({ ease: 12, orbit: 76, dolly: 0.7, rise: -7, focus: 0.45 }),
      last: crush({ orbit: 74, dolly: 0.64, rise: -9 }),
    },
    s: {
      beside: BLADE,
      each: cut({ ease: 10, orbit: 76, dolly: 0.68, rise: -8, fov: -3, focus: 0.5 }),
      last: crush({ orbit: 78, dolly: 0.64, rise: -12, roll: 5 }),
    },
    fell: { beside: BLADE, last: crush({ orbit: 74, dolly: 0.56, rise: -18, fov: -9, roll: 7 }) },
    super: { last: duet({ hit: false, ease: 14, dolly: 0.9, rise: -5 }) },
  },
};

import { crush, cut, duet, finish, loft, type Make, type Tweak } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

const BLADE = 1;
const circling = (o: Tweak = {}): Make =>
  duet({ hit: false, ease: 10, dolly: 0.8, rise: -6, fov: -3, ...o });

export const cutwater: MachineCues = {
  shots: { cm: finish({ orbit: 78, dolly: 0.74, rise: -12, roll: 5, beside: BLADE }) },
  bouts: {
    n: {
      beside: BLADE,
      each: cut({ ease: 9, orbit: 78, dolly: 0.66, rise: -9, fov: -3, focus: 0.5 }),
      last: crush({ orbit: 80, dolly: 0.6, rise: -17 }),
    },
    f: {
      beside: BLADE,
      each: cut({ ease: 10, orbit: 84, dolly: 0.7, rise: -7, focus: 0.55 }),
      last: crush({ orbit: 82, dolly: 0.66, rise: -9 }),
    },
    s: {
      beside: BLADE,
      each: (span, i) =>
        i
          ? circling()(span, i)
          : cut({ ease: 10, orbit: 76, dolly: 0.68, rise: -8, fov: -3, focus: 0.5 })(span, i),
      last: circling({ to: 46, roll: 5 }),
    },
    fell: { beside: BLADE, last: crush({ orbit: 80, dolly: 0.8, rise: -17, fov: -5, roll: 6 }) },
    rush: {
      beside: BLADE,
      each: cut({ ease: 8, orbit: 80, dolly: 0.72, rise: -8, focus: 0.5 }),
      last: crush({ orbit: 82, dolly: 0.6, rise: -17 }),
    },
    lift: { beside: BLADE, last: loft({ ease: 9, orbit: 76, dolly: 0.8, rise: -16 }) },
    reel: {
      beside: BLADE,
      each: cut({ ease: 9, orbit: 76, dolly: 0.7, rise: -8, focus: 0.5 }),
      last: finish({ ease: 10, orbit: 78, dolly: 0.68, rise: -10 }),
    },
    super: { last: duet({ hit: false, ease: 14, dolly: 0.9, rise: -5 }) },
  },
};

import { both, burst, charge, cut, finish, front, snipe, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const harpoon: MachineCues = {
  shots: {
    "sub.a": burst(),
    "sub.b": charge(),
    spshot: snipe({ dolly: 0.74, orbit: 20, rise: -8 }),
    "spshot.back": snipe({ dolly: 0.8, orbit: 16, rise: -12 }),
    "spmelee.a": wide(),
    cs: wide({ rise: 4 }),
    super: both(
      ({ start }) => [
        ...front(14),
        { from: 14, to: 16, ease: 0, dolly: 1, orbit: 30, rise: -10 },
        { from: 16, to: start, ease: 24, dolly: 1.2, orbit: 40, rise: -4 },
      ],
      finish({ orbit: 62, dolly: 0.95, rise: -10, roll: 4 }),
    ),
  },
  bouts: {
    n: { last: finish({ rise: -8 }) },
    f: { last: finish({ dolly: 0.84, fov: -5 }) },
    s: { last: finish({ dolly: 0.84 }) },
    deep: {
      each: cut({ ease: 20, orbit: 64, dolly: 0.74, rise: -10, focus: 0.4 }),
      last: finish({ ease: 6, orbit: 50, dolly: 1.02, rise: -13, fov: 7, roll: 4 }),
    },
  },
};

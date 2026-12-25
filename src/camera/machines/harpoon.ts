import {
  both,
  burst,
  charge,
  crush,
  cut,
  finish,
  front,
  sever,
  snipe,
  wide,
  facing,
  chase,
} from "#/camera/cue-kit.ts";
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
    s: { last: facing({ orbit: 62, dolly: 0.96 }) },
    n: { each: cut({ orbit: 62, rise: -8 }), last: sever({ orbit: 72, dolly: 0.7 }) },
    d: { last: chase({ dolly: 0.75, rise: -16 }, { dolly: 0.83, rise: -18, fov: 3 }) },
    f: { last: crush({ orbit: 46, dolly: 0.84, rise: -8 }) },
    deep: {
      each: cut({ ease: 20, orbit: 64, dolly: 0.74, rise: -10, focus: 0.4 }),
      last: crush({ orbit: 44, dolly: 0.86, rise: -14 }),
    },
  },
};

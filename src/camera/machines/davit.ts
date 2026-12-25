import {
  HEAVY,
  RAM,
  charge,
  cut,
  finish,
  reveal,
  wide,
  type Make,
  type Tweak,
} from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

const whip =
  (o: Tweak = {}): Make =>
  () => [
    {
      from: 0,
      to: 60,
      hit: true,
      ease: 16,
      back: 34,
      orbit: 14,
      dolly: 1.25,
      rise: 14,
      fov: 4,
      ...o,
    },
  ];

export const davit: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.1 }),
    spshot: wide({ rise: 5, dolly: 1.14 }),
    "spshot.back": wide(),
    spmelee: charge(),
    "spmelee.side": wide({ dolly: 1.12 }),
    cs: wide({ dolly: 1.1 }),
    super: reveal({ dolly: 1.24, fov: 9 }),
  },
  bouts: {
    n: { each: cut({ dolly: 0.92 }), last: finish({ dolly: 0.8, rise: -9 }) },
    f: { last: finish({ orbit: 48, dolly: 0.8 }) },
    s: { last: finish({ orbit: 54, dolly: 0.84 }) },
    b: HEAVY,
    d: RAM,
    slam: { each: whip(), last: whip({ to: 50 }) },
  },
};

import {
  both,
  burst,
  charge,
  cut,
  finish,
  KIT,
  pose,
  reveal,
  wide,
  tilt,
  afar,
  ABOVE,
} from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const ballast: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.12 }),
    spshot: pose({ ...KIT, orbit: -18 }),
    "spshot.back": burst(),
    spmelee: both(charge(), finish({ orbit: 48 })),
    cs: burst(),
    super: reveal({ dolly: 1.24, rise: -6 }),
    "fly.melee": wide({ dolly: 1.12 }),
  },
  bouts: {
    n: { each: cut({ hit: false, ease: 14, orbit: 36 }), last: afar() },
    s: { last: tilt({ ...ABOVE, roll: 10 }) },
  },
};

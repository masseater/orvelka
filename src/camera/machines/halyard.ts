import {
  ABOVE,
  beam,
  charge,
  crush,
  cut,
  DASH,
  pose,
  reveal,
  snipe,
  wide,
} from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const halyard: MachineCues = {
  shots: {
    sub: wide(),
    "sub.sail": wide({ dolly: 1.2 }),
    spshot: beam(),
    "spshot.side": wide(),
    cm: wide({ rise: -4 }),
    "spmelee.sail": charge(DASH),
    cs: snipe(),
    spmelee: pose({ to: 24 }),
    super: reveal({ orbit: 28, focus: 0.4 }),
  },
  bouts: {
    n: { each: cut({ hit: false, ease: 12, orbit: 46 }) },
    f: { each: cut({ orbit: 47, dolly: 0.84 }) },
    s: { last: crush({ ...ABOVE, orbit: 50 }) },
  },
};

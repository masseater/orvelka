import { ABOVE, charge, crush, cut, DASH, pose, snipe, unveil, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const halyard: MachineCues = {
  shots: {
    sub: wide(),
    "sub.sail": wide({ dolly: 1.2 }),
    "spshot.side": wide(),
    cm: wide({ rise: -4 }),
    "spmelee.sail": charge(DASH),
    cs: snipe(),
    spmelee: pose({ to: 24 }),
    super: unveil(),
  },
  bouts: {
    n: { each: cut({ hit: false, ease: 12, orbit: 46 }) },
    f: { each: cut({ orbit: 47, dolly: 0.84 }) },
    s: { last: crush({ ...ABOVE, orbit: 50 }) },
  },
};

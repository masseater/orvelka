import { both, cut, pass, reveal, sever, volley, wide } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const skipjack: MachineCues = {
  shots: {
    main: volley(3, { orbit: -7 }),
    sub: wide({ dolly: 1.06, rise: -3 }),
    spshot: wide({ dolly: 1.1, rise: -5 }),
    "spshot.side": wide({ dolly: 1.14, rise: -4 }),
    "spshot.back": wide({ dolly: 1.08 }),
    spmelee: wide({ dolly: 1.1 }),
    super: reveal({ dolly: 1.24, rise: -8 }),
    b: both(wide({ dolly: 1.06 }), cut({ orbit: 40 })),
  },
  bouts: {
    f: { last: sever({ orbit: 50, dolly: 0.8 }) },
    pass: { last: pass({ orbit: 50, dolly: 1.12 }) },
  },
};

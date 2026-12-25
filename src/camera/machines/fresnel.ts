import { beam, finish, reveal, snipe, stream, wide, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fresnel: MachineCues = {
  shots: {
    main: stream({ orbit: 6 }),
    sub: wide({ dolly: 1.2 }),
    "sub.fore": wide(),
    spshot: beam({ orbit: 38, dolly: 0.74 }),
    "spshot.side": wide({ dolly: 1.08 }),
    spmelee: wide({ dolly: 1.1 }),
    "spmelee.side": wide({ dolly: 1.1 }),
    cs: snipe(),
    cm: wide({ dolly: 1.1 }),
    super: reveal({ orbit: 26, focus: 0.4 }),
  },
  bouts: {
    f: { last: finish({ orbit: 50, dolly: 0.94 }) },
    b: { last: worm({ orbit: 50, dolly: 0.92 }) },
  },
};

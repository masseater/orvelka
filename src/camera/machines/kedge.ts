import { KIT, burst, finish, loft, pose, reveal, snipe, wide, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const kedge: MachineCues = {
  shots: {
    "main.b": snipe({ dolly: 0.86, orbit: 8, fov: -9 }),
    second: snipe({ dolly: 0.84, orbit: 8, fov: -9 }),
    "sub.a": wide(),
    "sub.b": burst(),
    spshot: wide({ rise: 5, dolly: 1.12 }),
    "spshot.back": wide({ dolly: 1.25 }),
    spmelee: pose({ ...KIT, orbit: 16 }),
    cs: wide(),
    super: reveal({ dolly: 1.22 }),
  },
  bouts: {
    n: { last: worm({ orbit: 48, dolly: 0.8, rise: -24 }) },
    f: { last: finish({ orbit: 50, dolly: 0.84 }) },
    s: { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
    b: { last: loft() },
  },
};

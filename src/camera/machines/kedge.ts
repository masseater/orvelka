import { finish, loft, reveal, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const kedge: MachineCues = {
  shots: { super: reveal({ dolly: 1.22 }) },
  bouts: {
    n: { last: worm({ orbit: 48, dolly: 0.8, rise: -24 }) },
    f: { last: finish({ orbit: 50, dolly: 0.84 }) },
    s: { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
    b: { last: loft() },
  },
};

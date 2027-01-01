import { crush, cut, finish, loft, tilt } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fid: MachineCues = {
  shots: { drop: finish() },
  bouts: {
    n: { each: cut({ dolly: 1 }), last: tilt() },
    f: { each: cut({ orbit: 48, dolly: 0.9 }), last: crush({ orbit: 44, dolly: 0.8, rise: -8 }) },
    b: { last: loft() },
  },
};

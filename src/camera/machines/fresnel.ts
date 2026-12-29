import { finish, unveil, worm } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const fresnel: MachineCues = {
  shots: { super: unveil() },
  bouts: {
    f: { last: finish({ orbit: 50, dolly: 0.94 }) },
    b: { last: worm({ orbit: 50, dolly: 0.92 }) },
  },
};

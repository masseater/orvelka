import { ABOVE, crush, cut, unveil } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const halyard: MachineCues = {
  shots: { super: unveil() },
  bouts: {
    n: { each: cut({ hit: false, ease: 12, orbit: 46 }) },
    f: { each: cut({ orbit: 47, dolly: 0.84 }) },
    s: { last: crush({ ...ABOVE, orbit: 50 }) },
  },
};

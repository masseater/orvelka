import { stance, under } from "#/camera/board-kit.ts";
import {
  KIT,
  burst,
  chase,
  finish,
  loft,
  pass,
  pose,
  snipe,
  wide,
  worm,
} from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";
import { clamp } from "#/math.ts";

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
  },
  boards: {
    super: ({ start, total }) => ({
      cuts: [
        stance({
          turn: [160, 172],
          far: [24, 28],
          high: [2.4, 2.2],
          look: [10, 14],
          fov: [48, 54],
        }),
        under(start - 1, {
          turn: [160, 150],
          far: [30, 36],
          high: [2.4, 4],
          look: [12, 13],
          fov: [64, 60],
          aside: 5,
        }),
      ],
      back: total - 12,
      close: (gap) => ({ rise: -clamp(gap / 16, 2, 9) }),
    }),
  },
  bouts: {
    n: { last: worm({ orbit: 48, dolly: 0.8, rise: -24 }) },
    f: { last: finish({ orbit: 50, dolly: 0.84 }) },
    s: { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
    b: { last: loft() },
    d: {
      each: pass({ hit: false, ease: 10, orbit: 62, dolly: 0.98, rise: -14, fov: 0 }),
      last: chase(
        { orbit: 44, dolly: 0.86, rise: -14 },
        { orbit: 66, dolly: 1, rise: -20, fov: 9, roll: -6 },
      ),
    },
  },
};

import { finale, stance, under } from "#/camera/board-kit.ts";
import { beam, burst, crush, facing, finish, wide, worm, chase, afar } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

export const outrigger: MachineCues = {
  shots: {
    sub: wide(),
    spshot: wide({ dolly: 1.2 }),
    "spshot.fore": beam({ orbit: 8, dolly: 1.12 }),
    spmelee: wide({ dolly: 1.06 }),
    cs: burst(),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({ turn: [172, 160], far: [34, 30], high: [4, 3], look: [10, 11], fov: [46, 52] }),
        under(start - 2, {
          turn: [58, 50],
          far: [44, 40],
          high: [19, 17],
          look: 9,
          fov: 50,
          aside: [-13, -11],
        }),
        under(76, {
          turn: [176, 171],
          far: [46, 35],
          high: [3, 5],
          look: [10, 11.5],
          fov: [48, 46],
          aside: 0,
        }),
        finale({
          turn: [142, 147],
          far: [58, 52],
          high: [16, 12],
          look: [10, 11],
          fov: 42,
        }),
      ],
    }),
  },
  bouts: {
    n: { last: facing({ orbit: 74, dolly: 0.84, rise: -22 }) },
    f: { last: finish({ orbit: 48 }) },
    s: { last: crush({ orbit: 48, dolly: 0.84 }) },
    b: { last: worm({ dolly: 0.95 }) },
    d: {
      each: chase(
        { orbit: 50, dolly: 1, rise: -24, fov: 6 },
        { orbit: 58, dolly: 1.06, rise: -22 },
      ),
      last: afar({ orbit: 62, dolly: 1.06, rise: 0 }),
    },
  },
};

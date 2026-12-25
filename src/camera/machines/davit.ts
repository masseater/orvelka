import { beyond, lands, stance, under } from "#/camera/board-kit.ts";
import { HEAVY, RAM, charge, cut, finish, wide, type Make, type Tweak } from "#/camera/cue-kit.ts";
import type { MachineCues } from "#/camera/machine-cues.ts";

const whip =
  (o: Tweak = {}): Make =>
  () => [
    {
      from: 0,
      to: 60,
      hit: true,
      ease: 16,
      back: 34,
      orbit: 14,
      dolly: 1.25,
      rise: 14,
      fov: 4,
      ...o,
    },
  ];

export const davit: MachineCues = {
  shots: {
    sub: wide({ dolly: 1.1 }),
    spshot: wide({ rise: 5, dolly: 1.14 }),
    "spshot.back": wide(),
    spmelee: charge(),
    "spmelee.side": wide({ dolly: 1.12 }),
    cs: wide({ dolly: 1.1 }),
  },
  boards: {
    super: ({ start }) => ({
      cuts: [
        stance({
          turn: [172, 160],
          far: [24, 46],
          high: [5, 3],
          look: [11, 21],
          fov: [46, 58],
          rush: 1.3,
        }),
        under(start - 3, {
          turn: [142, 124],
          far: [42, 37],
          high: [2.5, 3],
          look: [20, 17],
          fov: [62, 58],
          aside: [-6, -10],
        }),
        under(62, {
          turn: [40, 27],
          far: [35, 41],
          high: [4, 7],
          look: [18, 16],
          fov: [60, 57],
          aside: [7, 5],
        }),
        beyond(lands(95, 6.6, -12), {
          turn: [108, 118],
          far: [51, 46],
          high: 2.4,
          look: [22, 14],
          fov: [60, 58],
          aside: [15, 7],
        }),
      ],
      back: lands(95, 6.6, 15),
    }),
  },
  bouts: {
    n: { each: cut({ dolly: 0.92 }), last: finish({ dolly: 0.8, rise: -9 }) },
    f: { last: finish({ orbit: 48, dolly: 0.8 }) },
    s: { last: finish({ orbit: 54, dolly: 0.84 }) },
    b: HEAVY,
    d: RAM,
    slam: { each: whip(), last: whip({ to: 50 }) },
  },
};

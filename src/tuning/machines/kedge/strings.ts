import { chain, circle, launch, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  n: chain({
    stretch: 72,
    hold: 11.5,
    stages: [
      {
        way: "around",
        start: 14,
        spot: [28, 9, 1],
        via: [[7, 88, 15, 5.5]],
        exit: [172, 33, 11],
        by: 16,
        total: 46,
        dmg: 82,
        reach: 16.5,
      },
    ],
  }),
  f: thrust({
    stages: [
      {
        way: "over",
        start: 13,
        spot: [0, 8, 5],
        via: [[4, 0, -2, 26]],
        exit: [0, -29, 14],
        by: 14,
        total: 46,
        dmg: 84,
        reach: 16.5,
      },
    ],
  }),
  s: circle({
    stages: [
      {
        way: "around",
        start: 14,
        spot: [16, 13, 0],
        active: 16,
        leave: 18,
        exit: [240, 18, 4],
        total: 50,
        dmg: 28,
        hit: "stun",
        far: true,
        reach: 15,
        arc: 180,
        hits: 3,
        every: 6,
        end: { dmg: 40, hit: "flip" },
      },
    ],
  }),
  b: launch({
    stages: [
      {
        way: "back",
        start: 14,
        spot: [0, 8, 0],
        exit: [0, 33, 17],
        by: 14,
        total: 42,
        dmg: 74,
        corr: 0.2,
        down: 1.7,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    stages: [
      {
        way: "through",
        start: 16,
        spot: [0, 8, 0],
        exit: [0, -46, 2],
        by: 14,
        dmg: 77,
        reach: 15.5,
      },
    ],
  }),
});

import { chain, circle, launch, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  heft: 1.1,
  n: chain({
    stretch: 72,
    hold: 11.5,
    stages: [
      { start: 13, dmg: 46 },
      {
        way: "around",
        start: 23,
        via: [
          [-12, -22, 19, 4],
          [7, 88, 15, 5.5],
        ],
        spot: [28, 9, 1],
        exit: [172, 33, 11],
        by: 16,
        total: 52,
        dmg: 98,
        launch: [2.8, 1.5],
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
        total: 54,
        dmg: 24,
        hit: "stun",
        far: true,
        reach: 15,
        arc: 180,
        hits: 3,
        every: 4,
        end: { dmg: 58, hit: "flip" },
      },
    ],
  }),
  b: launch({
    stages: [
      {
        way: "back",
        start: 15,
        spot: [0, 8, 0],
        exit: [0, 33, 17],
        by: 14,
        total: 44,
        dmg: 78,
        corr: 0.2,
        down: 1.7,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    hold: 34,
    stages: [
      {
        way: "stay",
        start: 15,
        spot: [0, 33, 0],
        leave: 9,
        exit: [0, 32, 0],
        far: true,
        reach: 13,
        arc: 180,
        dmg: 30,
      },
      {
        way: "back",
        start: 15,
        via: [[-7, 0, 20, 9]],
        spot: [0, 8, 3],
        exit: [0, 32, 16],
        by: 16,
        total: 46,
        dmg: 84,
        launch: [3.2, 1.1],
        freeze: 8,
        reach: 15.5,
      },
    ],
  }),
});

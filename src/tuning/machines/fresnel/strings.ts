import { chain, circle, launch, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  n: chain({
    hold: 11.5,
    stages: [
      {
        way: "back",
        start: 13,
        spot: [0, 8, 1],
        exit: [0, 41, 17],
        by: 17,
        total: 46,
        dmg: 88,
        reach: 15.5,
      },
    ],
  }),
  f: thrust({
    stages: [
      {
        way: "over",
        start: 12,
        spot: [0, 8, 6],
        via: [[4, 0, -2, 27]],
        exit: [0, -22, 36],
        by: 14,
        total: 46,
        dmg: 82,
        reach: 15.5,
      },
    ],
  }),
  s: circle({
    stretch: 62,
    bend: 4,
    stages: [
      {
        way: "around",
        start: 14,
        via: [[-6, 24, 20, 1]],
        spot: [58, 8, 1],
        exit: [148, 35, 11],
        by: 16,
        total: 46,
        dmg: 84,
        reach: 15.5,
        arc: 115,
      },
    ],
  }),
  b: launch({
    stages: [
      {
        way: "back",
        start: 13,
        spot: [0, 8, 0],
        exit: [0, 29, 29],
        by: 14,
        total: 40,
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
        exit: [0, -42, 4.5],
        by: 14,
        dmg: 78,
        reach: 15.5,
      },
    ],
  }),
  branches: {
    lift: {
      press: "melee",
      lever: "back",
      to: launch({
        hold: 11.5,
        stages: [
          {
            way: "rise",
            start: 11,
            via: [[-5, 0, 16, 0]],
            spot: [0, 8, 3],
            exit: [0, 10, 30],
            by: 12,
            dmg: 68,
            reach: 15.5,
          },
        ],
      }),
    },
  },
});

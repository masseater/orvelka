import { chain, circle, launch, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  n: chain({
    stretch: 86,
    stages: [
      {
        way: "rise",
        start: 12,
        spot: [18, 8, 2],
        via: [[6, 62, 12, 14]],
        exit: [150, 22, 35],
        by: 15,
        total: 46,
        dmg: 84,
        reach: 15.5,
      },
    ],
  }),
  f: thrust({
    hold: 13.5,
    stages: [
      {
        way: "back",
        start: 11,
        spot: [0, 8, 1],
        exit: [0, 30, 31],
        by: 15,
        total: 46,
        dmg: 82,
        reach: 16.5,
      },
    ],
  }),
  s: circle({
    stretch: 84,
    bend: 4.8,
    hold: 13.5,
    stages: [
      {
        way: "around",
        start: 12,
        via: [[-5, 26, 20, 1]],
        spot: [58, 8, 1],
        exit: [200, 30, 25],
        by: 16,
        total: 46,
        dmg: 80,
        reach: 15.5,
        arc: 95,
      },
    ],
  }),
  b: launch({
    hold: 13.5,
    stages: [
      {
        way: "rise",
        start: 13,
        spot: [0, 8, 1],
        exit: [0, 17, 34],
        by: 13,
        total: 40,
        dmg: 72,
        corr: 0.2,
        down: 1.7,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    stretch: 124,
    stages: [
      {
        way: "through",
        start: 15,
        spot: [0, 8, 0],
        exit: [0, -42, 15],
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
        stages: [
          {
            way: "rise",
            start: 11,
            via: [[-5, 0, 16, 0]],
            spot: [0, 8, 3],
            exit: [0, 10, 36],
            by: 12,
            dmg: 66,
            reach: 15.5,
          },
        ],
      }),
    },
  },
});

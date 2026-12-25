import { chain, circle, launch, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  heft: 0.9,
  n: chain({
    stretch: 86,
    stages: [
      { start: 11, dmg: 52, reach: 15.5 },
      {
        way: "rise",
        start: 23,
        via: [
          [-12, -16, 16, 0],
          [6, 62, 12, 14],
        ],
        spot: [18, 8, 2],
        exit: [150, 22, 35],
        by: 15,
        total: 50,
        dmg: 98,
        reach: 15.5,
      },
    ],
  }),
  f: thrust({
    hold: 13.5,
    stages: [
      { start: 10, dmg: 44, reach: 17.5, lunge: 2.4, grip: { how: "skewer", at: [0, 1, 8] } },
      {
        way: "back",
        start: 21,
        spot: [0, 8, 1],
        exit: [0, 30, 31],
        by: 15,
        total: 50,
        dmg: 92,
        reach: 16.5,
      },
    ],
  }),
  s: circle({
    stretch: 84,
    bend: 4.8,
    hold: 13.5,
    stages: [
      { start: 12, dmg: 50, reach: 15.5, arc: 95 },
      {
        way: "through",
        start: 25,
        via: [
          [-14, 58, 34, 17],
          [-6, 74, 26, 14],
        ],
        spot: [84, 8, 2],
        exit: [84, -42, 18],
        by: 16,
        total: 52,
        dmg: 102,
        freeze: 8,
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
        start: 19,
        spot: [0, 8, 0],
        leave: 13,
        exit: [0, -44, 12],
        dmg: 46,
        reach: 15.5,
      },
      {
        way: "through",
        start: 28,
        via: [
          [-17, 38, -48, 22],
          [-8, 78, -34, 15],
        ],
        spot: [96, -8, 2],
        exit: [96, 50, 10],
        by: 18,
        total: 54,
        dmg: 92,
        freeze: 12,
        reach: 15.5,
        hit: "flip",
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

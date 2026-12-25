import {
  chain,
  circle,
  dive,
  launch,
  smash,
  strings,
  through,
  thrust,
} from "#/tuning/language/index.ts";

export default strings({
  heft: 1.1,
  n: chain({
    stretch: 62,
    hold: 15,
    stages: [
      { start: 14, dmg: 46, reach: 18, arc: 95 },
      {
        way: "stay",
        start: 25,
        via: [[-11, 0, 21, 0]],
        spot: [0, 15, 0],
        exit: [0, 38, 6],
        by: 16,
        total: 54,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 100,
      },
    ],
  }),
  f: thrust({
    stretch: 82,
    hold: 12.5,
    stages: [
      {
        way: "back",
        start: 15,
        spot: [0, 9, 0],
        exit: [0, 34, 8],
        by: 15,
        total: 48,
        dmg: 92,
        reach: 16.5,
      },
    ],
  }),
  s: circle({
    stretch: 56,
    hold: 15,
    stages: [
      { start: 14, dmg: 46, reach: 18, arc: 110 },
      {
        way: "around",
        start: 25,
        via: [[-12, 6, 21, 4]],
        spot: [36, 14, 0],
        exit: [118, 31, 5],
        by: 16,
        total: 54,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 98,
        launch: [2.6, 1.1],
      },
    ],
  }),
  b: smash({
    stretch: 50,
    hold: 14,
    stages: [
      {
        way: "back",
        start: 23,
        via: [
          [-15, 0, 23, 12],
          [-6, 0, 19, 22],
        ],
        spot: [0, 14, 2],
        exit: [0, 30, -4],
        by: 13,
        total: 50,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 96,
      },
    ],
  }),
  d: through({
    stretch: 106,
    stages: [
      {
        way: "through",
        start: 18,
        spot: [0, 9, 0],
        exit: [0, -46, 2],
        by: 16,
        total: 46,
        dmg: 86,
        reach: 17,
        arc: 110,
      },
    ],
  }),
  fly: dive({
    stages: [
      {
        way: "through",
        start: 13,
        spot: [0, 9, 0],
        exit: [0, -42, 4.5],
        by: 14,
        dmg: 68,
        reach: 17,
        arc: 110,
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
            way: "back",
            start: 12,
            via: [[-5, 0, 20, 0]],
            spot: [0, 14, 0],
            exit: [0, 24, 20],
            by: 13,
            far: true,
            reach: 15,
            arc: 180,
            dmg: 62,
          },
        ],
      }),
    },
  },
});

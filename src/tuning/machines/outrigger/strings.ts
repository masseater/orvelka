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
  n: chain({
    stretch: 62,
    hold: 15,
    stages: [
      {
        way: "stay",
        start: 15,
        spot: [0, 15, 0],
        exit: [0, 38, 6],
        by: 16,
        total: 46,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 86,
      },
    ],
  }),
  f: thrust({
    stretch: 82,
    hold: 12.5,
    stages: [
      {
        way: "back",
        start: 14,
        spot: [0, 9, 0],
        exit: [0, 34, 8],
        by: 15,
        total: 46,
        dmg: 84,
        reach: 16.5,
      },
    ],
  }),
  s: circle({
    stretch: 56,
    hold: 15,
    stages: [
      {
        way: "around",
        start: 15,
        spot: [26, 14, 0],
        exit: [118, 31, 5],
        by: 16,
        total: 46,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 78,
      },
    ],
  }),
  b: smash({
    stretch: 50,
    hold: 14,
    stages: [
      {
        way: "back",
        start: 16,
        via: [[-7, 0, 20, 13]],
        spot: [0, 14, 2],
        exit: [0, 30, -4],
        by: 13,
        total: 44,
        far: true,
        reach: 15,
        arc: 180,
        dmg: 74,
      },
    ],
  }),
  d: through({
    stretch: 106,
    stages: [
      {
        way: "through",
        start: 17,
        spot: [0, 9, 0],
        exit: [0, -39, 2],
        by: 14,
        dmg: 76,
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

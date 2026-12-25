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
    stretch: 86,
    stages: [
      {
        way: "carry",
        start: 13,
        spot: [0, 8, 0],
        exit: [0, -20, 0],
        by: 16,
        total: 46,
        dmg: 96,
        reach: 16,
      },
    ],
  }),
  f: thrust({
    stretch: 102,
    early: 0.3,
    ramp: 34,
    speed: 3.6,
    hold: 13.5,
    stages: [
      { start: 13, dmg: 36, lunge: 2.1, grip: { how: "drag", at: [0, 1, 9] } },
      {
        way: "carry",
        start: 17,
        via: [
          [-12, 16, 8.4, 0],
          [-8, 54, 9.6, 0],
          [-4, 61, 15.6, 0],
        ],
        spot: [50, 21, 0],
        exit: [0, 3, 0],
        by: 8,
        total: 48,
        dmg: 68,
        reach: 17,
        hit: "spin",
        stop: 9,
      },
    ],
  }),
  s: circle({
    bend: 4,
    hold: 13.5,
    stages: [
      {
        way: "around",
        start: 14,
        spot: [44, 8, 0],
        exit: [176, 23, 0],
        by: 16,
        total: 46,
        dmg: 90,
        reach: 16.5,
        arc: 130,
      },
    ],
  }),
  b: smash({
    hold: 13.5,
    stages: [
      {
        way: "drop",
        start: 15,
        via: [[-7, 0, 16, 18]],
        spot: [0, 8, 3],
        exit: [0, 10, -8],
        by: 7,
        total: 44,
        dmg: 82,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    stretch: 126,
    stages: [
      { way: "through", start: 15, spot: [0, 8, 0], exit: [0, -36, 2], by: 14, dmg: 94, reach: 16 },
    ],
  }),
  fly: dive({
    stretch: 120,
    speed: 4.1,
    bend: 2,
    stages: [
      { way: "through", start: 12, spot: [0, 9, 1], exit: [0, -44, 4], by: 14, dmg: 98, reach: 16 },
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
            start: 10,
            via: [[-5, 0, 17, 0]],
            spot: [0, 9, 1],
            exit: [0, 24, 12],
            by: 13,
            dmg: 70,
            reach: 16,
          },
        ],
      }),
    },
  },
});

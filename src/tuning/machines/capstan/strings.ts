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
  heft: 1.15,
  n: chain({
    stretch: 86,
    stages: [
      { start: 13, dmg: 52, reach: 16 },
      {
        way: "carry",
        start: 25,
        via: [[-12, 0, 21, 0]],
        spot: [0, 8, 0],
        exit: [0, -26, 0],
        by: 16,
        total: 54,
        dmg: 110,
        launch: [2.6, 0.9],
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
      { start: 13, dmg: 40, lunge: 2.1, grip: { how: "drag", at: [0, 1, 9] } },
      {
        way: "carry",
        start: 27,
        via: [
          [-20, 16, 8.4, 0],
          [-13, 54, 9.6, 0],
          [-6, 61, 15.6, 0],
        ],
        spot: [50, 21, 0],
        exit: [0, 3, 0],
        by: 8,
        total: 56,
        dmg: 98,
        reach: 17,
        hit: "spin",
      },
    ],
  }),
  s: circle({
    bend: 4,
    hold: 13.5,
    stages: [
      { start: 14, dmg: 52, reach: 16.5, arc: 130 },
      {
        way: "around",
        start: 26,
        via: [[-13, 10, 22, 2]],
        spot: [52, 8, 0],
        exit: [176, 23, 0],
        by: 16,
        total: 54,
        dmg: 110,
        launch: [3, 1.2],
        freeze: 6,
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
        start: 22,
        via: [
          [-15, 0, 18, 18],
          [-6, 0, 13, 28],
        ],
        spot: [0, 9, 3],
        leave: 11,
        exit: [28, 21, 0],
        dmg: 52,
        reach: 15.5,
      },
      {
        way: "through",
        start: 23,
        via: [[-11, 20, 30, 0]],
        spot: [16, 11, 0],
        exit: [16, -42, 2],
        by: 16,
        total: 48,
        dmg: 92,
        hit: "spin",
        reach: 17,
      },
    ],
  }),
  d: through({
    stretch: 126,
    stages: [
      {
        way: "through",
        start: 17,
        spot: [0, 8, 0],
        exit: [0, -46, 2],
        by: 16,
        total: 46,
        dmg: 100,
        freeze: 10,
        reach: 16,
      },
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

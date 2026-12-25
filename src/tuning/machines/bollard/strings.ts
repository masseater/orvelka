import { chain, circle, smash, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  heft: 1.05,
  n: chain({
    hold: 11.5,
    stages: [
      { start: 13, dmg: 52, reach: 15.5 },
      {
        way: "back",
        start: 25,
        via: [
          [-13, 0, 18, 3],
          [-5, 0, 15, 8],
        ],
        spot: [0, 8, 1],
        exit: [0, 36, 8],
        by: 18,
        total: 54,
        dmg: 108,
        launch: [2.2, 1.5],
        reach: 15.5,
      },
    ],
  }),
  f: thrust({
    stages: [
      {
        way: "carry",
        start: 14,
        spot: [0, 7, 0],
        exit: [0, -24, 0],
        by: 16,
        total: 50,
        dmg: 98,
        reach: 15.5,
      },
    ],
  }),
  s: circle({
    bend: 4.6,
    stages: [
      { start: 14, dmg: 50, reach: 15.5, arc: 120 },
      {
        way: "around",
        start: 25,
        via: [[-13, 14, 20, 1]],
        spot: [46, 8, 0],
        exit: [118, 31, 2],
        by: 16,
        total: 54,
        dmg: 102,
        launch: [2.6, 1.1],
        reach: 16,
        arc: 130,
      },
    ],
  }),
  b: smash({
    speed: 2.2,
    stages: [
      {
        way: "drop",
        start: 20,
        via: [
          [-15, 0, 17, 17],
          [-6, 0, 13, 27],
        ],
        spot: [0, 8, 3],
        exit: [0, 22, -14],
        by: 12,
        total: 43,
        dmg: 102,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    hold: 11.5,
    stages: [
      {
        way: "through",
        start: 16,
        spot: [0, 7, 0],
        exit: [0, -44, 0],
        by: 16,
        total: 46,
        dmg: 88,
        freeze: 8,
        reach: 15.5,
      },
    ],
  }),
});

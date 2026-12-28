import { chain, circle, smash, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  heft: 1.2,
  n: chain({
    stretch: 68,
    hold: 11.5,
    stages: [
      { start: 15, dmg: 74 },
      {
        way: "drop",
        start: 18,
        via: [[-10, 16, 16, 21]],
        spot: [12, 8, 3],
        leave: 9,
        exit: [6, 11, 2],
        dmg: 66,
        hit: "heavyStagger",
        launch: [0.2, 0],
      },
      {
        way: "drop",
        start: 30,
        via: [
          [-19, -8, 18, 28],
          [-8, -12, 14, 38],
        ],
        spot: [-12, 8, 3],
        exit: [-14, 10, -6],
        by: 7,
        total: 56,
        dmg: 126,
        freeze: 8,
        hit: "bounce",
      },
    ],
  }),
  f: thrust({
    stretch: 82,
    stages: [
      { way: "back", start: 14, spot: [0, 8, 0], exit: [0, 35, 10], by: 14, total: 46, dmg: 100 },
    ],
  }),
  s: circle({
    stretch: 70,
    bend: 3.2,
    stages: [
      { start: 14, dmg: 68 },
      {
        way: "around",
        start: 18,
        via: [[-9, 52, 20, 1]],
        spot: [92, 9, 0],
        leave: 9,
        exit: [120, 21, 1],
        dmg: 58,
        reach: 15.5,
        arc: 120,
        launch: [0.8, 0],
      },
      {
        way: "around",
        start: 28,
        via: [
          [-17, 170, 28, 9],
          [-7, 206, 23, 4],
        ],
        spot: [240, 9, 0],
        exit: [276, 16, 0],
        by: 14,
        total: 54,
        dmg: 114,
        launch: [3, 1.2],
        reach: 15.5,
        arc: 120,
      },
    ],
  }),
  b: smash({
    stretch: 48,
    stages: [
      {
        way: "drop",
        start: 23,
        via: [
          [-16, 0, 18, 21],
          [-7, 0, 14, 32],
        ],
        spot: [0, 8, 4],
        exit: [0, 9, -13],
        by: 8,
        total: 46,
        dmg: 108,
      },
    ],
  }),
  d: through({
    stretch: 94,
    speed: 3,
    hold: 11.5,
    stages: [
      {
        way: "carry",
        start: 16,
        spot: [0, 7, 0],
        exit: [0, -22, 0],
        by: 14,
        active: 4,
        total: 46,
        dmg: 88,
        arc: 70,
      },
    ],
  }),
});

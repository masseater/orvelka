import { chain, circle, smash, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  n: chain({
    hold: 11.5,
    stages: [
      {
        way: "back",
        start: 15,
        spot: [0, 8, 0],
        exit: [0, 38, 9],
        by: 18,
        total: 48,
        dmg: 90,
        reach: 15.5,
      },
    ],
  }),
  f: thrust({
    stages: [
      {
        way: "carry",
        start: 13,
        spot: [0, 7, 0],
        exit: [0, -19, 0],
        by: 16,
        total: 48,
        dmg: 92,
        reach: 15.5,
      },
    ],
  }),
  s: circle({
    bend: 4.6,
    stages: [
      {
        way: "around",
        start: 15,
        spot: [36, 8, 0],
        exit: [112, 31, 2],
        by: 16,
        total: 48,
        dmg: 84,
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
        start: 17,
        via: [[-8, 0, 14, 17]],
        spot: [0, 8, 3],
        exit: [0, 22, -9],
        by: 12,
        total: 44,
        dmg: 86,
        reach: 15.5,
        stop: 10,
      },
    ],
  }),
  d: through({
    hold: 11.5,
    stages: [
      {
        way: "through",
        start: 15,
        spot: [0, 7, 0],
        exit: [0, -36, 0],
        by: 14,
        total: 44,
        dmg: 84,
        reach: 15.5,
      },
    ],
  }),
});

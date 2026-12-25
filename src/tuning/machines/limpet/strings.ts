import { chain, circle, smash, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
  heft: 1.1,
  n: chain({
    hold: 11.5,
    stages: [
      {
        way: "cling",
        start: 14,
        spot: [0, 7, 3],
        active: 12,
        leave: 12,
        via: [[10, 0, 7, 3]],
        exit: [0, 36, 16],
        by: 27,
        total: 50,
        dmg: 26,
        hit: "stun",
        reach: 15.5,
        hits: 2,
        every: 10,
        end: { dmg: 54, hit: "flip" },
      },
    ],
  }),
  f: thrust({
    stages: [
      { start: 12, dmg: 42 },
      {
        way: "back",
        start: 23,
        via: [[-11, 0, 15, 1]],
        spot: [0, 7, 0],
        exit: [0, 34, 17],
        by: 15,
        total: 50,
        dmg: 88,
        reach: 15.5,
      },
    ],
  }),
  s: circle({
    bend: 3.2,
    stages: [
      {
        way: "cling",
        start: 16,
        via: [
          [-9, 28, 9, 2],
          [-4, 86, 7, 3],
        ],
        spot: [128, 7, 3],
        exit: [172, 29, 10],
        by: 15,
        total: 46,
        dmg: 72,
        reach: 15.5,
        arc: 120,
      },
    ],
  }),
  b: smash({
    stages: [
      {
        way: "over",
        start: 21,
        via: [
          [-13, 0, 17, 19],
          [-5, 0, 11, 29],
        ],
        spot: [0, 7, 11],
        exit: [0, -22, 0],
        by: 13,
        total: 48,
        dmg: 84,
        reach: 15.5,
      },
    ],
  }),
  d: through({
    hold: 11.5,
    stages: [
      {
        way: "carry",
        start: 15,
        spot: [0, 7, 0],
        exit: [0, -22, 0],
        by: 15,
        total: 44,
        dmg: 72,
        reach: 15.5,
      },
    ],
  }),
});

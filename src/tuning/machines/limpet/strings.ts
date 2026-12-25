import { chain, circle, smash, strings, through, thrust } from "#/tuning/language/index.ts";

export default strings({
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
      {
        way: "back",
        start: 12,
        spot: [0, 7, 0],
        exit: [0, 34, 17],
        by: 15,
        total: 46,
        dmg: 74,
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
        way: "drop",
        start: 16,
        via: [[-8, 0, 13, 22]],
        spot: [0, 7, 5],
        exit: [0, 9, -12],
        by: 8,
        total: 44,
        dmg: 72,
        reach: 15.5,
        stop: 10,
      },
    ],
  }),
  d: through({
    hold: 11.5,
    stages: [
      {
        way: "carry",
        start: 14,
        spot: [0, 7, 0],
        exit: [0, -18, 0],
        by: 15,
        total: 42,
        dmg: 68,
        reach: 15.5,
      },
    ],
  }),
});

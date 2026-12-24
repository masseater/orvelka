import { chain, circle, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 27, speed: 3.25, hold: 14,
    stages: [
      { start: 11, dmg: 50, corr: 0.18, reach: 15.5 },
      { start: 8, dmg: 44, corr: 0.13 },
      { start: 12, total: 44, dmg: 66, corr: 0.14, launch: [2, 0.8], reach: 15.5 },
    ],
  }),
  f: thrust({
    rush: 29, speed: 3.35, hold: 14,
    stages: [
      { start: 9, total: 44, dmg: 66, down: 1.8, launch: [2.5, 0.4], reach: 17.5, arc: 32, lunge: 2.2 },
    ],
  }),
  s: circle({
    rush: 25, speed: 3.2, bend: 5, hold: 14,
    stages: [
      { start: 11, dmg: 47, corr: 0.18, reach: 15.5, arc: 115 },
      { start: 9, total: 42, dmg: 56, corr: 0.17, launch: [1, 1.2], reach: 15.5, arc: 115 },
    ],
  }),
  b: smash({
    rush: 18, approach: 16, hold: 14,
    stages: [
      { start: 12, total: 40, dmg: 62, down: 1.7, launch: [0.3, 1.8], reach: 15.5 },
    ],
  }),
  d: through({
    rush: 23, speed: 3.4,
    stages: [
      { way: "through", start: 14, speed: 3.6, dmg: 60, launch: [0.6, 1.2], reach: 15.5 },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 58, reach: 15.5 },
      ],
    }) },
  },
});

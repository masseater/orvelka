import { chain, circle, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 24,
    stages: [
      { start: 12, dmg: 62 },
      { start: 9, dmg: 54, corr: 0.14, reach: 14.5 },
      { start: 12, dmg: 78, corr: 0.14 },
    ],
  }),
  f: thrust({
    rush: 26, speed: 3, hold: 13.5,
    stages: [
      { start: 10, dmg: 80, down: 1.8, launch: [2.5, 0.4], reach: 16.5, arc: 34, lunge: 2.2 },
    ],
  }),
  s: circle({
    rush: 24, bend: 4.8, hold: 13.5,
    stages: [
      { start: 12, dmg: 62, corr: 0.18, arc: 95 },
      { start: 11, total: 44, dmg: 72, corr: 0.17, launch: [1.1, 1.15], arc: 70 },
    ],
  }),
  b: smash({
    rush: 18, approach: 16, hold: 13.5,
    stages: [
      { start: 13, total: 40, dmg: 72, down: 1.7, launch: [0.35, 1.75] },
    ],
  }),
  d: through({
    rush: 23, speed: 3.4,
    stages: [
      { way: "through", start: 15, speed: 3.6, dmg: 78, launch: [0.6, 1.2] },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 11, dmg: 66 },
      ],
    }) },
  },
});

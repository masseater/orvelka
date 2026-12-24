import { chain, circle, flurry, launch, pass, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 30, speed: 3.4, bend: 4,
    stages: [
      { start: 9, dmg: 68, corr: 0.18, reach: 15.5 },
      { start: 7, dmg: 48 },
      { start: 7, active: 13, dmg: 25, corr: 0.04, down: 0.15, reach: 16.5, lunge: 1.6, hits: 3, every: 4 },
      { start: 12, total: 44, dmg: 84, corr: 0.12, launch: [2.2, 0.8], reach: 16.5 },
    ],
  }),
  f: thrust({
    rush: 34, speed: 3.6, hold: 13.5,
    stages: [
      { start: 7, dmg: 36, down: 1, reach: 18, arc: 32, lunge: 2.6 },
      { start: 8, total: 44, dmg: 78, corr: 0.16, down: 1.2, launch: [2.7, 0.4], reach: 18 },
    ],
  }),
  s: circle({
    rush: 28, speed: 3.3, bend: 6.4, hold: 13.5,
    stages: [
      { start: 9, dmg: 66, corr: 0.18, reach: 15.5, arc: 105 },
      { start: 10, total: 42, dmg: 72, corr: 0.16, launch: [1, 1.2], reach: 15.5, arc: 105 },
    ],
  }),
  b: smash({
    rush: 20, approach: 16, hold: 13.5,
    stages: [
      { start: 11, total: 38, dmg: 68, corr: 0.18, down: 1.7, launch: [0.3, 1.9], reach: 15.5 },
    ],
  }),
  d: through({
    rush: 30, speed: 3.9,
    stages: [
      { way: "through", start: 13, speed: 4.1, total: 38, dmg: 80, corr: 0.18, launch: [0.6, 1.3], reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 4, start: 7, active: 9, dmg: 15, corr: 0.016, down: 0.02, reach: 16.5, hits: 3, every: 3 },
        { start: 13, dmg: 98, reach: 16.5 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 9, dmg: 64, reach: 15.5 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 8, speed: 4, dmg: 72 },
      ],
    }) },
  },
});

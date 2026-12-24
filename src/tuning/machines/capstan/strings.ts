import { chain, circle, dive, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 24,
    stages: [
      { start: 13, dmg: 76, reach: 15.5 },
      { start: 10, dmg: 66 },
      { start: 12, dmg: 96, corr: 0.12, launch: [2, 0.8], reach: 15.5 },
    ],
  }),
  f: thrust({
    rush: 28, speed: 3.1, hold: 13.5,
    stages: [
      { start: 13, dmg: 92, down: 1.9, launch: [2.7, 0.5], lunge: 2.1 },
    ],
  }),
  s: circle({
    rush: 22, speed: 2.8, bend: 4, hold: 13.5,
    stages: [
      { start: 13, dmg: 66, reach: 16.5 },
      { start: 11, dmg: 82, corr: 0.15, reach: 16.5 },
    ],
  }),
  b: smash({
    rush: 18, approach: 16, hold: 13.5,
    stages: [
      { start: 15, dmg: 80, hit: "bounce", launch: [0.5, -1.1] },
    ],
  }),
  d: through({
    rush: 24, speed: 3.4,
    stages: [
      { way: "through", start: 15, speed: 3.6, dmg: 94, launch: [0.9, 1.1], reach: 16 },
    ],
  }),
  fly: dive({
    rush: 30, speed: 4.1, bend: 2,
    stages: [
      { way: "through", start: 12, speed: 4.4, dmg: 98, launch: [1.6, 1], reach: 16 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 5, start: 7, dmg: 29 },
        { start: 15, dmg: 104 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 70 },
      ],
    }) },
  },
});

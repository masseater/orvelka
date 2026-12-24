import { chain, circle, flurry, launch, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stages: [
      { start: 11, dmg: 75 },
      { start: 9, dmg: 64, corr: 0.15, reach: 14.5 },
      { start: 12, dmg: 90, corr: 0.13, launch: [2.1, 0.75] },
    ],
  }),
  f: thrust({
    rush: 28, speed: 3.1, hold: 13.5,
    stages: [
      { start: 9, dmg: 38, corr: 0.1 },
      { start: 7, total: 48, dmg: 75, corr: 0.18, down: 1.2, launch: [2.6, 0.4], reach: 17.5 },
    ],
  }),
  s: circle({
    rush: 26, bend: 5, hold: 13.5,
    stages: [
      { start: 11, dmg: 69, corr: 0.18, arc: 95 },
      { start: 10, total: 44, dmg: 75, corr: 0.17, launch: [1.1, 1.15], arc: 70 },
    ],
  }),
  b: pounce({ up: 16, lift: 6.4, along: 1.3, hold: 2, speed: 3.3, sink: 5.2, gap: 12.5, blow: { dmg: 84 } }),
  d: through({
    rush: 25, speed: 3.5,
    stages: [
      { way: "through", start: 15, speed: 3.7, dmg: 85, launch: [0.6, 1.25] },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 6, start: 7, dmg: 26 },
        { start: 15, dmg: 95 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 70 },
      ],
    }) },
  },
});

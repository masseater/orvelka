import { chain, circle, dive, flurry, launch, pass, ram, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.2, bend: 3.6,
    stages: [
      { start: 11, dmg: 66 },
      { start: 9, dmg: 56, reach: 14.5 },
      { start: 11, total: 44, dmg: 84, corr: 0.12, launch: [1.8, 0.9] },
    ],
  }),
  f: thrust({
    rush: 30, speed: 3.5, hold: 13.5,
    stages: [
      { start: 11, total: 44, dmg: 86, down: 1.8, launch: [2.4, 0.5], lunge: 2.2 },
    ],
  }),
  s: circle({
    rush: 26, speed: 3.1, bend: 4.6, hold: 13.5,
    stages: [
      { start: 11, dmg: 64, arc: 100 },
      { start: 10, total: 44, dmg: 78, corr: 0.15, launch: [1, 1.1], arc: 100 },
    ],
  }),
  b: ram({ start: 10, total: 38, cost: 400, use: { for: "ward", at: [0, 17], weight: 1.8 }, slip: 0.95, face: "follow", glide: { from: 14, to: 32, speed: 2.8, toward: "lever", lift: 0.6 }, blow: { total: 38, reach: 16.5, hit: "knock", launch: [1.6, 0.9], dmg: 74, arc: 110 } }),
  d: through({
    rush: 28, speed: 3.7,
    stages: [
      { way: "through", start: 14, speed: 3.8, dmg: 88, corr: 0.18, launch: [0.8, 1.2] },
    ],
  }),
  fly: dive({
    bend: 3,
    stages: [
      { way: "through", start: 11, speed: 4, dmg: 94 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 6, start: 6, dmg: 26 },
        { start: 15, dmg: 104 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 66 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 12, speed: 3.8, dmg: 84, corr: 0.18, launch: [0.7, 1.2], reach: 14.5 },
      ],
    }) },
  },
});

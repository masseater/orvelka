import { chain, circle, flurry, launch, plunge, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 22, speed: 2.8, approach: 14, hold: 11.5,
    stages: [
      { start: 13, dmg: 62 },
      { start: 12, total: 45, dmg: 78, down: 1.3 },
    ],
  }),
  f: thrust({
    rush: 25, speed: 3, approach: 14,
    stages: [
      { start: 13, dmg: 81, corr: 0.22, down: 1.9, launch: [2.6, 0.4], lunge: 2.2 },
    ],
  }),
  s: circle({
    speed: 2.6, approach: 14,
    stages: [
      { start: 14, dmg: 54, reach: 15.5, arc: 110 },
      { start: 12, total: 45, dmg: 66, down: 1.3, reach: 15.5, arc: 110 },
    ],
  }),
  b: pounce({ up: 11, lift: 4.4, along: 2.2, hold: 5, speed: 1.6, sink: 7, blow: { reach: 14.5, dmg: 80 } }),
  d: through({
    rush: 20, approach: 44,
    stages: [
      { way: "through", start: 16, speed: 3.4, dmg: 73, launch: [0.9, 1] },
    ],
  }),
  fly: plunge({ start: 8, total: 52, use: { for: "enter", at: [0, 40], weight: 1.4 }, dive: { from: 8, speed: 1.9, sink: 2.7 }, blow: { total: 40, reach: 16, down: 2, launch: [1.2, -1], dmg: 84 } }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 5, start: 7, dmg: 27 },
        { start: 15, dmg: 96 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 12, dmg: 64 },
      ],
    }) },
  },
});

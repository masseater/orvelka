import { chain, circle, combo, flurry, launch, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 76, speed: 3.1, approach: 17, hold: 15,
    stages: [
      { start: 12, dmg: 58, corr: 0.18, reach: 17, arc: 40, lunge: 1.8 },
      { start: 9, dmg: 48, corr: 0.13, reach: 17, arc: 95 },
      { start: 13, total: 48, dmg: 74, corr: 0.13, launch: [2.3, 0.7], reach: 17.5 },
    ],
  }),
  f: thrust({
    stretch: 104, speed: 3.4, approach: 18, hold: 15,
    stages: [
      { start: 11, dmg: 80, reach: 20, arc: 28, lunge: 2.6 },
    ],
  }),
  s: circle({
    stretch: 64, bend: 4, approach: 17, hold: 15,
    stages: [
      { start: 12, dmg: 62, corr: 0.18, reach: 18, arc: 130 },
      { start: 12, dmg: 66, corr: 0.16, reach: 18, arc: 130 },
    ],
  }),
  b: pounce({ up: 15, lift: 5.6, along: -1.3, hold: 1, speed: 6.4, sink: 4.4, gap: 14, blow: { reach: 17.5, dmg: 78, arc: 60 } }),
  d: through({
    speed: 3.5,
    stages: [
      { way: "through", start: 15, speed: 3.7, total: 42, dmg: 74, corr: 0.18, down: 1.8, launch: [1, 1], reach: 18, arc: 60 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 15,
      stages: [
        { times: 7, start: 7, dmg: 22, corr: 0.03, reach: 18, arc: 45 },
        { start: 16, dmg: 100, launch: [3, 0.6], reach: 19 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      hold: 15,
      stages: [
        { start: 11, dmg: 66, reach: 17 },
      ],
    }) },
    deep: { press: "spMelee", to: combo({
      stages: [
        { start: 10, dmg: 40, reach: 18 },
        { start: 8, dmg: 12 },
        { start: 22, dmg: 180, launch: [3, 1], reach: 19 },
      ],
    }) },
  },
});

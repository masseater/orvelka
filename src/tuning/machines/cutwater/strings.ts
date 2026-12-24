import { chain, circle, flurry, launch, pass, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 32, speed: 3.3, bend: 4,
    stages: [
      { start: 10, dmg: 68, corr: 0.18, reach: 15.5 },
      { start: 8, dmg: 50 },
      { start: 9, dmg: 54 },
      { start: 13, total: 48, dmg: 82, corr: 0.12, hit: "hard", launch: [1.2, -1.2], reach: 16.5 },
    ],
  }),
  f: thrust({
    rush: 36, speed: 3.6, hold: 13.5,
    stages: [
      { start: 8, dmg: 28, down: 0.9, reach: 17.5, arc: 36, lunge: 2.4 },
      { start: 6, dmg: 17 },
      { start: 10, dmg: 75, corr: 0.13, down: 1.2, reach: 17.5, lunge: 1.3 },
    ],
  }),
  s: circle({
    rush: 30, speed: 3.35, bend: 6, hold: 13.5,
    stages: [
      { start: 10, dmg: 66, corr: 0.18, reach: 15.5, arc: 115 },
      { start: 8, dmg: 48 },
      { start: 11, total: 44, dmg: 70, corr: 0.13, launch: [1, 1.2], reach: 15.5, arc: 115 },
    ],
  }),
  b: pounce({ up: 17, lift: 4.6, along: 2.9, speed: 4, sink: 4.4, gap: 13, blow: { reach: 16.5, dmg: 82, arc: 100 } }),
  d: through({
    rush: 32, speed: 3.9,
    stages: [
      { way: "through", start: 13, speed: 4, dmg: 74, corr: 0.18, launch: [0.6, 1.25], reach: 15.5 },
    ],
  }),
  branches: {
    rush: { from: ["n", "s", "reel"], press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 5, start: 9, active: 4, dmg: 30, reach: 15.5, arc: 95 },
        { start: 18, dmg: 108, launch: [2.4, 0.9], reach: 16.5 },
      ],
    }) },
    lift: { from: ["n", "s", "reel"], press: "melee", lever: "back", to: launch({
      stages: [
        { start: 11, dmg: 68, launch: [0.3, 1.95], reach: 15.5 },
      ],
    }) },
    pass: { from: ["n", "s", "reel"], press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 9, speed: 3.8, dmg: 74 },
      ],
    }) },
    reel: { from: ["sub"], press: "melee", to: chain({
      rush: 30, speed: 3,
      stages: [
        { start: 8, dmg: 60, corr: 0.18, reach: 15.5 },
        { start: 12, dmg: 76, corr: 0.15, launch: [2, 0.8], reach: 16.5 },
      ],
    }) },
  },
});

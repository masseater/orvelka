import { chain, circle, dive, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 86,
    stages: [
      { way: "carry", start: 13, spot: [0, 8, 0], exit: [0, -20, 0], by: 16, total: 46, dmg: 96, reach: 16, launch: [1.2, 1.7] },
    ],
  }),
  f: thrust({
    stretch: 102, speed: 3.1, hold: 13.5,
    stages: [
      { start: 13, dmg: 36, lunge: 2.1, hit: "stun", launch: [0, 0], grip: { how: "drag", at: [0, 1, 9] } },
      { way: "carry", start: 17, via: [[-12, 16, 8.4, 0], [-8, 54, 9.6, 0], [-4, 61, 15.6, 0]], spot: [50, 21, 0], exit: [0, 3, 0], by: 8, total: 48, dmg: 68, reach: 17, hit: "hard", launch: [2.4, 1.6], stop: 9 },
    ],
  }),
  s: circle({
    speed: 2.8, bend: 4, hold: 13.5,
    stages: [
      { way: "around", start: 14, spot: [44, 8, 0], exit: [176, 23, 0], by: 16, total: 46, dmg: 90, reach: 16.5, arc: 130 },
    ],
  }),
  b: smash({
    hold: 13.5,
    stages: [
      { way: "drop", start: 15, via: [[-7, 0, 16, 18]], spot: [0, 8, 3], exit: [0, 10, -8], by: 7, total: 44, dmg: 82, reach: 15.5 },
    ],
  }),
  d: through({
    stretch: 126, speed: 3.4,
    stages: [
      { way: "through", start: 15, spot: [0, 8, 0], exit: [0, -36, 2], by: 14, dmg: 94, reach: 16 },
    ],
  }),
  fly: dive({
    stretch: 120, speed: 4.1, bend: 2,
    stages: [
      { way: "through", start: 12, spot: [0, 9, 1], exit: [0, -44, 4], by: 14, dmg: 98, reach: 16 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "stay", start: 11, spot: [0, 9, 0], leave: 6, exit: [8, 9, 0], dmg: 30, reach: 16, hit: "stun", launch: [0, 0], stop: 5, grip: { how: "drag", at: [0, 1, 9] } },
        { way: "carry", start: 8, spot: [40, 12, 0], via: [[8, 88, 15, 0], [16, 150, 17, 0], [24, 226, 18, 0], [32, 314, 18.5, 0]], active: 36, leave: 40, total: 50, exit: [406, 19, 0], hits: 5, every: 8, dmg: 14, corr: 0.02, down: 0.05, reach: 17, hit: "stun", launch: [0, 0], stop: 2, grip: { how: "drag", at: [0, 1, 9] } },
        { way: "carry", start: 15, spot: [540, 20, 0], exit: [0, 3, 0], by: 9, total: 56, dmg: 126, reach: 17, hit: "hard", launch: [3.2, 1.2], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "back", start: 10, via: [[-5, 0, 17, 0]], spot: [0, 9, 1], exit: [0, 24, 12], by: 13, dmg: 70, reach: 16 },
      ],
    }) },
  },
});

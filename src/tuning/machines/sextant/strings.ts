import { chain, circle, flurry, launch, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 86,
    stages: [
      { way: "rise", start: 12, spot: [18, 8, 2], via: [[6, 62, 12, 10]], exit: [104, 12, 22], by: 14, total: 46, dmg: 84, reach: 15.5 },
    ],
  }),
  f: thrust({
    speed: 3, hold: 13.5,
    stages: [
      { way: "back", start: 11, spot: [0, 8, 1], exit: [0, 20, 17], by: 14, total: 46, dmg: 82, reach: 16.5 },
    ],
  }),
  s: circle({
    stretch: 84, bend: 4.8, hold: 13.5,
    stages: [
      { way: "around", start: 12, via: [[-5, 26, 14, 1]], spot: [58, 8, 1], exit: [156, 17, 14], by: 15, total: 46, dmg: 80, reach: 15.5, arc: 95 },
    ],
  }),
  b: launch({
    approach: 16, hold: 13.5,
    stages: [
      { way: "rise", start: 13, spot: [0, 8, 1], exit: [0, 12, 18], by: 12, total: 40, dmg: 72, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    stretch: 124, speed: 3.4,
    stages: [
      { way: "through", start: 15, spot: [0, 8, 0], exit: [0, -28, 10], by: 10, dmg: 78, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 12, via: [[-6, 14, 17, 1]], spot: [60, 9, 2], leave: 8, exit: [120, 20, 4], dmg: 30, reach: 15.5, launch: [0, 0.8], stop: 3 },
        { way: "around", start: 10, spot: [180, 9, 6], leave: 8, exit: [240, 20, 9], dmg: 30, reach: 15.5, launch: [0, 0.8], stop: 3 },
        { way: "around", start: 10, spot: [300, 9, 10], leave: 9, exit: [354, 18, 16], dmg: 32, reach: 15.5, launch: [0, 0.6], stop: 4 },
        { way: "stay", start: 25, spot: [360, 15, 36], exit: [360, 20, 40], by: 14, total: 56, far: true, reach: 15, arc: 180, dmg: 128, hit: "hard", launch: [0.2, -2.8], stop: 12, fire: [{ shot: "star", at: -9, dmg: 4, corr: 0.01, down: 0, hit: "stagger", over: 57, speed: 5 }] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 11, via: [[-5, 0, 12, 0]], spot: [0, 8, 3], exit: [0, 9, 24], by: 12, dmg: 66, reach: 15.5 },
      ],
    }) },
  },
});

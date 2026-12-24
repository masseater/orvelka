import { chain, circle, flurry, launch, pass, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 104, speed: 3.25, hold: 14,
    stages: [
      { start: 11, dmg: 46, reach: 15.5 },
      { way: "around", start: 9, via: [[-4, 66, 14, 1]], spot: [90, 8, 0], leave: 5, exit: [90, 13, 0], dmg: 38 },
      { way: "around", start: 9, via: [[-4, 24, 14, 5]], spot: [0, 8, 0], leave: 5, exit: [0, 13, 0], dmg: 38 },
      { way: "around", start: 9, via: [[-4, -66, 14, 1]], spot: [-90, 8, 0], leave: 5, exit: [-90, 13, 0], dmg: 40 },
      { way: "back", start: 23, via: [[-13, -90, 25, 10]], spot: [-90, 26, 5], total: 52, far: true, dmg: 74, reach: 15, arc: 180, launch: [0.8, 1.5], fire: [{ shot: "bolt", at: -21, n: 3, gap: 3, dmg: 9, speed: 4.4, home: 0, radius: 1.6, life: 24, corr: 0.02, down: 0, hit: "stagger", over: 57, blast: 7, from: [0, 0, 0], each: { from: [[0, 0, 0], [6, 0, 4], [-6, 0, -4]] } }] },
    ],
  }),
  f: thrust({
    speed: 3.35, hold: 14,
    stages: [
      { start: 9, dmg: 42, reach: 17.5, arc: 32, lunge: 2.2 },
      { way: "over", start: 14, via: [[-7, 0, 3, 20]], spot: [0, -8, 3], exit: [0, -12, 0], by: 8, total: 44, dmg: 66, hit: "knock", launch: [1.2, 1.3] },
    ],
  }),
  s: circle({
    stretch: 96, speed: 3.2, bend: 5, hold: 14,
    stages: [
      { start: 11, dmg: 42, reach: 15.5, arc: 115 },
      { way: "around", start: 8, via: [[-4, 52, 12, 2]], spot: [84, 8, 1], leave: 5, exit: [112, 11, 3], dmg: 35, launch: [0.1, 0.9] },
      { way: "around", start: 8, via: [[-4, 146, 12, 3]], spot: [178, 8, 1], leave: 5, exit: [206, 11, 3], dmg: 35, launch: [0.1, 0.9] },
      { way: "around", start: 8, via: [[-4, 240, 12, 3]], spot: [272, 8, 1], leave: 5, exit: [300, 12, 6], dmg: 36, launch: [0.1, 0.9] },
      { way: "drop", start: 13, via: [[-6, 336, 11, 16]], spot: [360, 8, 3], exit: [372, 8, -8], by: 8, total: 44, dmg: 72, reach: 15.5, arc: 115, hit: "bounce", launch: [0.6, -1.6] },
    ],
  }),
  b: launch({
    approach: 16, hold: 14,
    stages: [
      { way: "rise", start: 12, via: [[-5, 0, 11, 0]], spot: [0, 8, 3], exit: [0, 9, 18], by: 11, total: 40, dmg: 62, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    speed: 3.4,
    stages: [
      { way: "through", start: 14, spot: [0, 8, 0], leave: 7, exit: [0, -20, 3], dmg: 44, reach: 15.5, stop: 3 },
      { way: "around", start: 14, via: [[-7, -40, -20, 5]], spot: [-80, -8, 1], exit: [-100, -12, 0], by: 8, total: 42, dmg: 56, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 8, via: [[-4, 34, 12, 1]], spot: [64, 8, 1], leave: 5, exit: [88, 11, 3], dmg: 26, launch: [0, 1.2] },
        { way: "around", start: 8, via: [[-4, 118, 12, 3]], spot: [148, 8, 2], leave: 5, exit: [172, 11, 4], dmg: 26, launch: [0, 1.2] },
        { way: "around", start: 8, via: [[-4, 202, 12, 4]], spot: [232, 8, 2], leave: 5, exit: [256, 11, 4], dmg: 26, launch: [0, 1.2] },
        { way: "around", start: 8, via: [[-4, 286, 12, 4]], spot: [316, 8, 2], leave: 5, exit: [340, 11, 4], dmg: 26, launch: [0, 1.2] },
        { way: "around", start: 8, via: [[-4, 370, 12, 4]], spot: [400, 8, 2], leave: 9, exit: [424, 12, 20], dmg: 28, launch: [0, 1.5], stop: 5 },
        { way: "drop", start: 18, via: [[-7, 440, 9, 23]], spot: [446, 10, 14], total: 54, far: true, dmg: 118, reach: 15, arc: 180, launch: [0.6, -2.4], stop: 11, fire: [{ shot: "bolt", at: -17, n: 3, gap: 3, dmg: 9, speed: 4.8, home: 0, radius: 1.6, life: 24, corr: 0.02, down: 0, hit: "stagger", over: 52, blast: 7, from: [0, 0, 0], each: { from: [[0, 0, 0], [5, 0, 3], [-5, 0, -3]] } }] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 10, via: [[-5, 0, 12, 0]], spot: [0, 8, 3], exit: [0, 9, 20], by: 11, dmg: 58, reach: 15.5 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 9, spot: [0, 8, 0], exit: [0, -26, 2], by: 9, dmg: 56 },
      ],
    }) },
  },
});

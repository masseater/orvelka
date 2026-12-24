import { chain, circle, flurry, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 68, speed: 2.6, approach: 14, hold: 11.5,
    stages: [
      { start: 15, dmg: 72 },
      { way: "drop", start: 15, via: [[-8, 18, 11, 14]], spot: [12, 8, 3], leave: 9, exit: [6, 9, 0], dmg: 62, hit: "stagger", launch: [0.2, 0], stop: 6 },
      { way: "drop", start: 18, via: [[-10, -14, 11, 21]], spot: [-12, 8, 3], exit: [-14, 9, -4], by: 7, total: 48, dmg: 88, hit: "bounce", launch: [0.6, -1.6], stop: 10 },
    ],
  }),
  f: thrust({
    stretch: 82, speed: 2.8, approach: 14,
    stages: [
      { way: "back", start: 13, spot: [0, 8, 0], exit: [0, 22, 5], by: 11, total: 44, dmg: 95, stop: 9 },
    ],
  }),
  s: circle({
    stretch: 70, speed: 2.7, bend: 3.2, approach: 14,
    stages: [
      { start: 14, dmg: 66 },
      { way: "around", start: 15, via: [[-8, 48, 15, 0]], spot: [92, 9, 0], leave: 9, exit: [128, 14, 0], dmg: 54, reach: 15.5, arc: 120, launch: [0.8, 0], stop: 5 },
      { way: "around", start: 17, via: [[-9, 178, 17, 2]], spot: [240, 9, 0], exit: [276, 12, 0], by: 9, total: 48, dmg: 80, reach: 15.5, arc: 120, launch: [1.4, 1.4], stop: 9 },
    ],
  }),
  b: smash({
    stretch: 48, speed: 2.4,
    stages: [
      { way: "drop", start: 17, via: [[-8, 0, 12, 17]], spot: [0, 8, 4], exit: [0, 8, -10], by: 8, total: 44, dmg: 86, stop: 10 },
    ],
  }),
  d: through({
    stretch: 94, speed: 3, approach: 14, hold: 11.5,
    stages: [
      { way: "carry", start: 15, spot: [0, 7, 0], exit: [0, -6, 0], by: 8, active: 4, total: 44, dmg: 83, arc: 70, stop: 8 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 11.5,
      stages: [
        { way: "rise", start: 9, via: [[-4, 24, 11, 1]], spot: [22, 8, 1], leave: 7, exit: [22, 12, 5], dmg: 30, launch: [0, 1.9], stop: 5 },
        { way: "rise", start: 11, via: [[-5, -30, 12, 1]], spot: [-34, 8, 2], leave: 8, exit: [-34, 12, 6], dmg: 30, launch: [0, 2.1], stop: 5 },
        { way: "rise", start: 11, via: [[-5, 34, 12, 1]], spot: [38, 8, 2], leave: 8, exit: [38, 12, 6], dmg: 30, launch: [0, 2.3], stop: 5 },
        { way: "rise", start: 12, via: [[-5, -36, 12, 1]], spot: [-42, 8, 2], leave: 10, exit: [-10, 14, -18], dmg: 34, launch: [0, 2.7], stop: 7 },
        { way: "stay", start: 22, spot: [0, 14, -22], exit: [0, 20, -26], by: 14, total: 56, reach: 0, far: true, dmg: 0, hit: "hard", launch: [0.4, 2.6], stop: 12, fire: [{ shot: "wave", at: -5, dmg: 118, speed: 5.4, home: 0, radius: 6, life: 12, corr: 0.1, down: 5, hit: "hard", from: [0, 14, 5], grow: 0.4, over: 57 }] },
      ],
    }) },
  },
});

import { chain, circle, flurry, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 2.5, hold: 11.5,
    stages: [
      { way: "cling", start: 14, spot: [0, 7, 3], active: 12, leave: 12, via: [[10, 0, 7, 3]], exit: [0, 36, 16], by: 27, total: 50, dmg: 26, hit: "stun", launch: [0, 0], reach: 15.5, hits: 2, every: 10, end: { dmg: 54, hit: "knock", launch: [0.5, 1.6], pin: 78 }, without: ["pin"] },
    ],
  }),
  f: thrust({
    speed: 2.8,
    stages: [
      { way: "back", start: 12, spot: [0, 7, 0], exit: [0, 34, 17], by: 15, total: 46, dmg: 74, reach: 15.5 },
    ],
  }),
  s: circle({
    speed: 2.5, bend: 3.2,
    stages: [
      { way: "cling", start: 16, via: [[-9, 28, 9, 2], [-4, 86, 7, 3]], spot: [128, 7, 3], exit: [172, 29, 10], by: 15, total: 46, dmg: 72, reach: 15.5, arc: 120 },
    ],
  }),
  b: smash({
    stages: [
      { way: "drop", start: 16, via: [[-8, 0, 13, 22]], spot: [0, 7, 5], exit: [0, 9, -12], by: 8, total: 44, dmg: 72, reach: 15.5, stop: 10 },
    ],
  }),
  d: through({
    speed: 2.9, hold: 11.5,
    stages: [
      { way: "carry", start: 14, spot: [0, 7, 0], exit: [0, -18, 0], by: 15, total: 42, dmg: 68, reach: 15.5, launch: [1.1, 1.8] },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "cling", start: 11, spot: [0, 7, 3], leave: 6, exit: [40, 20, 9], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 9, spot: [92, 7, 7], leave: 6, exit: [132, 20, 14], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 9, spot: [186, 7, 10], leave: 6, exit: [226, 20, 15], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 9, spot: [280, 7, 6], leave: 7, exit: [322, 21, 12], dmg: 26, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "back", start: 26, via: [[-14, 360, 32, 18]], spot: [360, 42, 4], exit: [360, 54, 0], by: 13, total: 58, far: true, reach: 15, arc: 180, dmg: 140, hit: "hard", launch: [0.6, 2.4], stop: 12 },
      ],
    }) },
  },
});

import { chain, circle, flurry, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 2.5, approach: 14, hold: 11.5,
    stages: [
      { way: "cling", start: 14, spot: [0, 7, 3], active: 12, leave: 12, exit: [0, 22, 7], by: 26, total: 50, dmg: 26, hit: "stun", launch: [0, 0], reach: 15.5, hits: 2, every: 10, end: { dmg: 54, hit: "knock", launch: [0.5, 1.6], pin: 78 }, without: ["pin"] },
    ],
  }),
  f: thrust({
    speed: 2.8, approach: 14,
    stages: [
      { way: "back", start: 12, spot: [0, 7, 0], exit: [0, 20, 8], by: 13, total: 46, dmg: 74, reach: 15.5 },
    ],
  }),
  s: circle({
    speed: 2.5, bend: 3.2, approach: 14,
    stages: [
      { way: "cling", start: 16, via: [[-9, 28, 9, 2], [-4, 86, 7, 3]], spot: [128, 7, 3], exit: [146, 15, 1], by: 12, total: 46, dmg: 72, reach: 15.5, arc: 120 },
    ],
  }),
  b: smash({
    stages: [
      { way: "drop", start: 16, via: [[-8, 0, 10, 15]], spot: [0, 7, 5], exit: [0, 8, -9], by: 8, total: 44, dmg: 72, reach: 15.5, stop: 10 },
    ],
  }),
  d: through({
    speed: 2.9, approach: 14, hold: 11.5,
    stages: [
      { way: "carry", start: 14, spot: [0, 7, 0], exit: [0, -9, 0], by: 12, total: 42, dmg: 68, reach: 15.5, launch: [0.8, 1.5] },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "cling", start: 11, spot: [0, 7, 3], leave: 5, exit: [32, 7, 5], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 8, spot: [92, 7, 7], leave: 5, exit: [126, 7, 9], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 8, spot: [186, 7, 10], leave: 5, exit: [220, 7, 9], dmg: 24, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "cling", start: 8, spot: [280, 7, 6], leave: 6, exit: [320, 8, 4], dmg: 26, hit: "stun", launch: [0, 0], reach: 15.5 },
        { way: "back", start: 26, via: [[-14, 360, 22, 14]], spot: [360, 32, 4], exit: [360, 38, 0], by: 12, total: 58, far: true, reach: 15, arc: 180, dmg: 140, hit: "hard", launch: [0.6, 2.4], stop: 12 },
      ],
    }) },
  },
});

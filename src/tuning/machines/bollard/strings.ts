import { chain, circle, flurry, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 2.5, hold: 11.5,
    stages: [
      { way: "back", start: 15, spot: [0, 8, 0], exit: [0, 38, 9], by: 18, total: 48, dmg: 90, reach: 15.5 },
    ],
  }),
  f: thrust({
    stages: [
      { way: "carry", start: 13, spot: [0, 7, 0], exit: [0, -19, 0], by: 16, total: 48, dmg: 92, reach: 15.5, launch: [1.1, 1.8] },
    ],
  }),
  s: circle({
    speed: 2.5, bend: 4.6,
    stages: [
      { way: "around", start: 15, spot: [36, 8, 0], exit: [112, 31, 2], by: 16, total: 48, dmg: 84, reach: 16, arc: 130 },
    ],
  }),
  b: smash({
    speed: 2.4,
    stages: [
      { way: "drop", start: 17, via: [[-8, 0, 14, 17]], spot: [0, 8, 3], exit: [0, 22, -9], by: 12, total: 44, dmg: 86, reach: 15.5, stop: 10 },
    ],
  }),
  d: through({
    speed: 3, hold: 11.5,
    stages: [
      { way: "through", start: 15, spot: [0, 7, 0], exit: [0, -36, 0], by: 14, total: 44, dmg: 84, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "back", start: 12, spot: [0, 11, 0], leave: 12, exit: [0, 31, 5], reach: 0, dmg: 0, stop: 6, fire: [{ shot: "bolt", at: -2, dmg: 36, speed: 6, radius: 1.6, blast: 5, corr: 0.05, down: 0.05, hit: "stun", from: [5, 13, 6] }] },
        { way: "back", start: 12, spot: [0, 29, 0], leave: 12, exit: [0, 48, 5], reach: 0, dmg: 0, stop: 6, fire: [{ shot: "bolt", at: -5, dmg: 36, speed: 6, radius: 1.6, blast: 5, corr: 0.05, down: 0.05, hit: "stun", from: [-5, 13, 6] }] },
        { way: "back", start: 13, spot: [0, 45, 0], leave: 12, exit: [0, 61, 5], reach: 0, dmg: 0, stop: 6, fire: [{ shot: "bolt", at: -7, dmg: 19, speed: 6.6, radius: 1.6, blast: 5, corr: 0.03, down: 0.05, hit: "stun", twin: true, from: [5, 13, 6] }] },
        { way: "stay", start: 32, spot: [0, 58, 0], exit: [0, 79, 6], by: 15, total: 64, reach: 0, dmg: 0, stop: 12, fire: [
          { shot: "missile", at: -26, n: 6, gap: 2, dmg: 7, speed: 5, over: 60, from: [0, 15, 0], corr: 0.01, down: 0, hit: "stun", blast: 6 },
          { shot: "bolt", at: -9, dmg: 90, speed: 7.4, radius: 2.4, blast: 9, corr: 0.1, down: 5, hit: "hard", from: [0, 14, 7] },
        ] },
      ],
    }) },
  },
});

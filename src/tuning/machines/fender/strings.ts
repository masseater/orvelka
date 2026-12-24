import { chain, circle, combo, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 24, speed: 2.8, approach: 14, hold: 11.5,
    stages: [
      { start: 12, dmg: 62 },
      { start: 10, dmg: 56, corr: 0.14, reach: 14.5 },
      { start: 13, dmg: 84, corr: 0.15, down: 1.1, launch: [2.6, 0.6] },
    ],
  }),
  f: thrust({
    rush: 28, speed: 3, approach: 14,
    stages: [
      { start: 10, dmg: 86, corr: 0.22, launch: [3, 0.4], lunge: 2.4 },
    ],
  }),
  s: circle({
    rush: 20, speed: 2.7, approach: 14,
    stages: [
      { start: 12, dmg: 58, arc: 110 },
      { start: 11, active: 20, total: 50, dmg: 20, corr: 0.05, down: 0.4, hit: "stagger", launch: [0.5, 0.1], reach: 15, arc: 180, hits: 3, every: 6, end: { dmg: 36, hit: "knock", launch: [2, 0.8] } },
    ],
  }),
  b: smash({
    rush: 16,
    stages: [
      { start: 15, dmg: 82, hit: "hard" },
    ],
  }),
  d: through({
    rush: 30, approach: 14, hold: 11.5,
    stages: [
      { start: 13, active: 4, total: 42, dmg: 78, launch: [1.2, 1.1], arc: 70, lunge: 2.8 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 11.5,
      stages: [
        { way: "back", start: 7, spot: [0, 8, 0], leave: 8, exit: [70, 25, 5], by: 7, dmg: 30 },
        { way: "over", start: 7, spot: [85, 8, 3], via: [[3, 85, -3, 17]], leave: 8, exit: [85, -23, 13], dmg: 30 },
        { way: "drop", start: 7, spot: [85, -8, 0], leave: 5, exit: [85, -10, 0], dmg: 30, launch: [0, 0] },
        { way: "rise", start: 8, spot: [85, -7, 2], leave: 7, exit: [85, -8, 7], dmg: 36, corr: 0.05, down: 0.1, launch: [0, 1.6], stop: 5 },
        { way: "drop", start: 9, spot: [85, -6, 6], via: [[6, 85, -12, -14]], leave: 13, exit: [85, -34, -14], dmg: 40, corr: 0.06, down: 0.2, hit: "bounce", launch: [0.2, -2.8], stop: 6 },
        { way: "carry", start: 15, spot: [85, -7, 0], via: [[-8, 85, -38, -15]], leave: 9, exit: [85, 34, 0], dmg: 40, corr: 0.05, down: 0.2, hit: "stun", launch: [0, 0], stop: 4, grip: { how: "drag", at: [0, 1, 7] } },
        { way: "carry", start: 5, spot: [85, 52, 0], exit: [85, 62, 0], by: 12, active: 4, total: 46, dmg: 90, launch: [3.4, 0.8], stop: 11 },
      ],
    }) },
    slam: { press: "melee", lever: "back", to: launch({
      hold: 11.5,
      stages: [
        { start: 12, dmg: 80, hit: "bounce", launch: [0.3, -1.4] },
      ],
    }) },
    throw: { press: "spMelee", to: combo({
      hold: 9,
      stages: [
        { start: 9, dmg: 20, launch: [0, 0], arc: 70, lunge: 1.3 },
        { start: 30, total: 66, dmg: 250 },
      ],
    }) },
  },
});

import { chain, circle, combo, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 82, speed: 2.8, hold: 11.5,
    stages: [
      { start: 12, dmg: 56 },
      { way: "back", start: 11, via: [[-6, 26, 28, 8]], spot: [22, 8, 0], leave: 6, exit: [28, 28, 6.5], dmg: 40, stop: 5 },
      { way: "back", start: 11, via: [[-6, 0, 28, 9.5]], spot: [-24, 8, 0], leave: 6, exit: [-32, 28, 6.5], dmg: 42, stop: 5 },
      { way: "over", start: 11, via: [[-6, -28, 24, 22], [3, -20, -2, 23]], spot: [-20, 8, 7], leave: 8, exit: [-20, -28, 14], dmg: 44, stop: 5 },
      { way: "back", start: 14, via: [[-7, -22, -36, 8]], spot: [-22, -8, 0], exit: [-22, -25, 2], by: 8, total: 46, dmg: 88, stop: 10 },
    ],
  }),
  f: thrust({
    speed: 3,
    stages: [
      { start: 10, dmg: 40, lunge: 2.4 },
      { way: "carry", start: 8, spot: [0, 7, 0], leave: 12, exit: [0, -32, 0], dmg: 34, hit: "stun", launch: [0, 0], stop: 4, grip: { how: "drag", at: [0, 1, 7] } },
      { way: "carry", start: 5, spot: [0, -46, 0], exit: [0, -2, 0], by: 9, total: 46, dmg: 78, launch: [3, 0.9], stop: 10 },
    ],
  }),
  s: circle({
    stretch: 70, speed: 2.7,
    stages: [
      { start: 12, dmg: 54, arc: 110 },
      { way: "back", start: 13, via: [[-8, 56, 28, 6.5]], spot: [76, 8, 0], leave: 6, exit: [84, 28, 6.5], dmg: 38, arc: 110, stop: 5 },
      { way: "back", start: 11, via: [[-6, 136, 27, 8]], spot: [158, 8, 0], leave: 6, exit: [166, 28, 6.5], dmg: 38, arc: 110, stop: 5 },
      { way: "back", start: 11, via: [[-6, 218, 27, 8]], spot: [240, 8, 0], leave: 6, exit: [248, 28, 9.5], dmg: 40, arc: 110, stop: 5 },
      { way: "around", start: 13, via: [[-7, 306, 30, 14]], spot: [330, 8, 1], active: 13, total: 50, dmg: 14, hit: "stagger", launch: [0.3, 0.1], reach: 15, arc: 180, hits: 3, every: 6, exit: [360, 8, 0], by: 14, end: { dmg: 62, hit: "knock", launch: [2, 1.4] } },
    ],
  }),
  b: smash({
    stages: [
      { way: "drop", start: 15, via: [[-6, 0, 16, 21]], spot: [0, 8, 4], exit: [0, 7.5, -10], by: 7, dmg: 82 },
    ],
  }),
  d: through({
    hold: 11.5,
    stages: [
      { start: 13, active: 4, total: 42, dmg: 54, arc: 70, lunge: 2.8 },
      { way: "drop", start: 14, via: [[-7, 0, 24, 27]], spot: [0, 7, 3], exit: [0, 7.5, -10], by: 7, total: 44, dmg: 74, hit: "bounce", launch: [0.5, -1.2] },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 11.5,
      stages: [
        { way: "back", start: 7, spot: [0, 8, 0], leave: 9, exit: [66, 37, 8], by: 9, dmg: 32 },
        { way: "over", start: 8, spot: [85, 8, 5], via: [[4, 85, -4, 23]], leave: 9, exit: [85, -33, 19], dmg: 32 },
        { way: "drop", start: 7, spot: [85, -8, 0], leave: 5, exit: [85, -11, 0], dmg: 32, launch: [0, 0] },
        { way: "rise", start: 8, spot: [85, -7, 2], leave: 8, exit: [85, -9, 27], dmg: 38, corr: 0.05, down: 0.1, launch: [0, 2.6], stop: 6 },
        { way: "drop", start: 9, spot: [85, -6, 6], via: [[6, 85, -12, -19]], leave: 14, exit: [85, -47, -29], dmg: 43, corr: 0.06, down: 0.2, hit: "bounce", launch: [0.2, -3.6], stop: 7 },
        { way: "carry", start: 15, spot: [85, -7, 0], via: [[-8, 85, -38, -15]], leave: 9, exit: [85, 34, 0], dmg: 43, corr: 0.05, down: 0.2, hit: "stun", launch: [0, 0], stop: 4, grip: { how: "drag", at: [0, 1, 7] } },
        { way: "carry", start: 5, spot: [85, 52, 0], exit: [0, -3, 0], by: 12, active: 4, total: 46, dmg: 98, launch: [3.4, 0.8], stop: 11 },
      ],
    }) },
    slam: { press: "melee", lever: "back", to: launch({
      hold: 11.5,
      stages: [
        { way: "drop", start: 12, via: [[-5, 0, 14, 19]], spot: [0, 8, 4], exit: [0, 7.5, 0], by: 7, dmg: 80, hit: "bounce", launch: [0.3, -1.4] },
      ],
    }) },
    throw: { press: "spMelee", to: combo({
      hold: 9,
      stages: [
        { way: "stay", start: 9, spot: [0, 7, 0], leave: 5, exit: [0, 7, 0], dmg: 20, hit: "stun", launch: [0, 0], stop: 5, grip: { how: "grab", at: [0, 1, 7] } },
        { way: "rise", start: 9, spot: [0, 6, 8], leave: 11, exit: [0, -9, 28], dmg: 30, corr: 0.04, down: 0.05, hit: "stun", launch: [0, 0], stop: 3, grip: { how: "lift", at: [0, 11.5, 1] } },
        { way: "drop", start: 11, spot: [0, -16, 27], exit: [0, 11, 22], by: 12, total: 62, dmg: 180, hit: "bounce", launch: [1.4, -4.2], stop: 12 },
      ],
    }) },
  },
});

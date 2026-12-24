import { chain, circle, flurry, launch, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 2.7, hold: 11.5,
    stages: [
      { way: "back", start: 13, spot: [0, 8, 1], exit: [0, 41, 17], by: 17, total: 46, dmg: 88, reach: 15.5 },
    ],
  }),
  f: thrust({
    stages: [
      { way: "over", start: 12, spot: [0, 8, 6], via: [[4, 0, -2, 27]], exit: [0, -22, 36], by: 14, total: 46, dmg: 82, reach: 15.5, launch: [0.3, 1.3] },
    ],
  }),
  s: circle({
    stretch: 62, speed: 2.6, bend: 4,
    stages: [
      { way: "around", start: 14, via: [[-6, 24, 20, 1]], spot: [58, 8, 1], exit: [148, 35, 11], by: 16, total: 46, dmg: 84, reach: 15.5, arc: 115 },
    ],
  }),
  b: launch({
    stages: [
      { way: "back", start: 13, spot: [0, 8, 0], exit: [0, 29, 29], by: 14, total: 40, dmg: 74, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    stages: [
      { way: "through", start: 16, spot: [0, 8, 0], exit: [0, -42, 4.5], by: 14, dmg: 78, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "back", start: 15, spot: [34, 27, 8], leave: 7, exit: [60, 38, 15], reach: 0, dmg: 0, fire: [{ shot: "beam", at: -5, dmg: 28, speed: 6.4, home: 0.4, corr: 0.035, down: 0.05, hit: "stun" }] },
        { way: "around", start: 13, spot: [112, 27, 12], leave: 7, exit: [138, 38, 20], reach: 0, dmg: 0, fire: [{ shot: "beam", at: -5, dmg: 28, speed: 6.4, home: 0.4, corr: 0.035, down: 0.05, hit: "stun" }] },
        { way: "around", start: 13, spot: [190, 27, 14], leave: 7, exit: [216, 38, 22], reach: 0, dmg: 0, fire: [{ shot: "beam", at: -5, dmg: 28, speed: 6.4, home: 0.4, corr: 0.035, down: 0.05, hit: "stun" }] },
        { way: "around", start: 13, spot: [268, 27, 16], leave: 7, exit: [294, 38, 26], reach: 0, dmg: 0, fire: [{ shot: "beam", at: -5, dmg: 28, speed: 6.4, home: 0.4, corr: 0.035, down: 0.05, hit: "stun" }] },
        { way: "stay", start: 26, spot: [330, 32, 15], exit: [330, 42, 12], by: 14, total: 58, reach: 0, dmg: 0, stop: 12, fire: [
          { shot: "beam", at: -7, dmg: 30, speed: 6, home: 0.4, corr: 0.02, down: 0.1, hit: "stun", twin: true, from: [22, 16, 8] },
          { shot: "beam", at: -5, dmg: 92, speed: 6.4, home: 0.4, radius: 2.2, corr: 0.1, down: 5, hit: "hard" },
        ] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      hold: 11.5,
      stages: [
        { way: "rise", start: 11, via: [[-5, 0, 16, 0]], spot: [0, 8, 3], exit: [0, 10, 30], by: 12, dmg: 68, reach: 15.5 },
      ],
    }) },
  },
});

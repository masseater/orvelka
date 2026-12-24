import { chain, circle, combo, flurry, launch, pass, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3, approach: 15, hold: 12,
    stages: [
      { start: 11, dmg: 66 },
      { way: "around", start: 12, spot: [70, 9, 0], leave: 8, exit: [110, 15, 2], dmg: 46 },
      { way: "through", start: 12, spot: [110, 9, 2], leave: 8, exit: [290, 17, 3], dmg: 46 },
      { way: "rise", start: 13, spot: [290, 8, 0], leave: 8, exit: [290, 10, 13], dmg: 48, launch: [0, 1.6] },
      { way: "drop", start: 14, spot: [290, 8, 8], leave: 12, exit: [290, 12, -4], dmg: 80, hit: "bounce", launch: [1.2, -1.6], stop: 9 },
    ],
  }),
  f: thrust({
    speed: 3.2, approach: 15,
    stages: [
      { start: 10, dmg: 56, lunge: 2.4 },
      { way: "carry", start: 9, spot: [0, 9, 0], leave: 12, exit: [180, 34, 0], dmg: 44, hit: "stun", launch: [0, 0], grip: { how: "drag", at: [0, 1, 7] } },
      { way: "carry", start: 8, spot: [180, 48, 0], exit: [180, 58, 0], by: 12, dmg: 74, launch: [3, 1], stop: 10 },
    ],
  }),
  s: circle({
    speed: 2.9, approach: 15,
    stages: [
      { start: 13, dmg: 66, reach: 16.5, arc: 130 },
      { way: "around", start: 12, spot: [-60, 10, 0], leave: 8, exit: [-120, 16, 0], dmg: 46, launch: [-0.6, 0] },
      { way: "around", start: 12, spot: [-150, 10, 0], leave: 8, exit: [-210, 16, 0], dmg: 46 },
      { way: "over", start: 13, spot: [-210, 9, 5], leave: 8, exit: [-30, 17, 11], dmg: 48 },
      { way: "carry", start: 14, spot: [-30, 9, 0], dmg: 80, launch: [2.6, 1.2], stop: 9 },
    ],
  }),
  b: pounce({ rise: 2.4, up: 15, fall: 13, along: [1.4, 3.4, 3.4], gap: 14, blow: { reach: 17.5, dmg: 88, arc: 120 } }),
  d: through({
    speed: 3.5,
    stages: [
      { way: "through", start: 14, spot: [0, 9, 0], exit: [0, -29, 0], by: 10, active: 5, total: 44, dmg: 78, reach: 16, arc: 80 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 12,
      stages: [
        { way: "through", start: 8, spot: [10, 9, 0], leave: 7, exit: [180, 24, 4], dmg: 28 },
        { way: "around", start: 8, spot: [120, 9, 1], leave: 7, exit: [60, 22, 8], dmg: 28 },
        { way: "rise", start: 8, spot: [60, 8, 0], leave: 8, exit: [60, 9, 20], dmg: 34, corr: 0.05, down: 0.1, launch: [0, 2.8], stop: 6 },
        { way: "over", start: 8, spot: [60, 8, 6], leave: 7, exit: [240, 20, 16], dmg: 30, launch: [0, 0.6] },
        { way: "around", start: 8, spot: [240, 8, 4], leave: 7, exit: [150, 18, 14], dmg: 30, launch: [0, 0.4] },
        { way: "drop", start: 10, spot: [150, 7, 8], leave: 12, exit: [150, 12, -16], dmg: 44, corr: 0.06, down: 0.2, hit: "bounce", launch: [0.1, -3.6], stop: 8 },
        { way: "carry", start: 14, spot: [150, 9, 0], dmg: 74, launch: [3.2, 1], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      hold: 12,
      stages: [
        { way: "rise", start: 12, spot: [20, 8, 0], leave: 8, exit: [20, 9, 14], dmg: 68 },
      ],
    }) },
    drag: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 12, spot: [0, 9, 0], exit: [0, -28, 2], by: 10, dmg: 70 },
      ],
    }) },
    slam: { press: "spMelee", to: combo({
      hold: 10,
      stages: [
        { way: "around", start: 10, spot: [0, 9, 0], leave: 6, exit: [20, 9, 0], dmg: 24, launch: [0, 0] },
        { start: 9, active: 26, dmg: 14, hits: 6, every: 4 },
        { start: 26, total: 64, dmg: 140 },
      ],
    }) },
  },
});

import { chain, circle, combo, flurry, launch, pass, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3, hold: 12,
    stages: [
      { start: 11, dmg: 66 },
      { way: "around", start: 12, via: [[-6, 52, 26, 3]], spot: [70, 9, 0], leave: 8, exit: [110, 27, 4], dmg: 46 },
      { way: "through", start: 12, spot: [110, 9, 2], leave: 9, exit: [110, -28, 5], dmg: 46 },
      { way: "rise", start: 13, spot: [110, -8, 0], leave: 8, exit: [110, -11, 21], dmg: 48, launch: [0, 1.6] },
      { way: "drop", start: 14, spot: [110, -8, 8], leave: 12, exit: [110, -13, -5], dmg: 80, hit: "bounce", launch: [1.2, -1.6], stop: 9 },
    ],
  }),
  f: thrust({
    speed: 3.2,
    stages: [
      { start: 10, dmg: 56, lunge: 2.4 },
      { way: "carry", start: 9, spot: [0, 9, 0], leave: 13, exit: [0, -34, 0], dmg: 44, hit: "stun", launch: [0, 0], grip: { how: "drag", at: [0, 1, 7] } },
      { way: "carry", start: 8, spot: [0, -48, 0], exit: [0, -3, 0], by: 10, dmg: 74, launch: [3, 1], stop: 10 },
    ],
  }),
  s: circle({
    speed: 2.9,
    stages: [
      { start: 13, dmg: 66, reach: 16.5, arc: 130 },
      { way: "around", start: 12, spot: [-60, 10, 0], leave: 8, exit: [-120, 27, 0], dmg: 46, launch: [-0.6, 0] },
      { way: "around", start: 12, spot: [-150, 10, 0], leave: 8, exit: [-210, 27, 0], dmg: 46 },
      { way: "over", start: 13, spot: [-210, 9, 6], via: [[4, -210, -3, 22]], leave: 9, exit: [-210, -28, 18], dmg: 48 },
      { way: "carry", start: 14, spot: [-210, -9, 0], dmg: 80, launch: [2.6, 1.2], stop: 9 },
    ],
  }),
  b: pounce({ rise: 2.4, up: 15, fall: 13, along: [1.4, 3.4, 3.4], gap: 14, blow: { reach: 17.5, dmg: 88, arc: 120 } }),
  d: through({
    speed: 3.5,
    stages: [
      { way: "through", start: 14, spot: [0, 9, 0], exit: [0, -47, 0], by: 14, active: 5, total: 44, dmg: 78, reach: 16, arc: 80 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 12,
      stages: [
        { way: "through", start: 9, spot: [10, 9, 0], leave: 9, exit: [10, -29, 6.5], dmg: 28 },
        { way: "around", start: 9, spot: [-50, -9, 1], leave: 8, exit: [-100, -30, 13], dmg: 28 },
        { way: "rise", start: 8, spot: [-120, -8, 0], leave: 8, exit: [-120, -10, 32], dmg: 34, corr: 0.05, down: 0.1, launch: [0, 2.8], stop: 6 },
        { way: "over", start: 8, spot: [-120, -8, 7], via: [[4, -120, 4, 24]], leave: 9, exit: [-120, 28, 22], dmg: 30, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [-130, 8, 4], leave: 8, exit: [-200, 28, 22], dmg: 30, launch: [0, 0.4] },
        { way: "drop", start: 10, spot: [-210, 7, 8], leave: 12, exit: [-210, 13, -21], dmg: 44, corr: 0.06, down: 0.2, hit: "bounce", launch: [0.1, -3.6], stop: 8 },
        { way: "carry", start: 14, spot: [-210, 9, 0], dmg: 74, launch: [3.2, 1], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      hold: 12,
      stages: [
        { way: "rise", start: 12, spot: [20, 8, 0], leave: 8, exit: [20, 10, 22], dmg: 68 },
      ],
    }) },
    drag: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 13, via: [[-5, 0, 28, 1]], spot: [0, 9, 0], exit: [0, -46, 2], by: 14, dmg: 70 },
      ],
    }) },
    slam: { press: "spMelee", to: combo({
      hold: 10,
      stages: [
        { way: "stay", start: 10, spot: [0, 9, 0], leave: 6, exit: [0, 9, 1], dmg: 24, hit: "stun", launch: [0, 0], stop: 5, grip: { how: "grab", at: [0, 1, 10] } },
        { way: "stay", spin: 2, start: 8, spot: [0, 9, 2], active: 36, leave: 36, exit: [0, 9, 7], total: 46, hits: 6, every: 6, dmg: 14, corr: 0.02, down: 0.02, reach: 18, arc: 180, hit: "stun", launch: [0, 0], stop: 0, grip: { how: "swing", at: [0, 2, 15] } },
        { way: "stay", spin: 0.75, start: 8, spot: [0, 9, 7], exit: [0, 18, -9], by: 22, total: 58, dmg: 140, reach: 19, hit: "hard", launch: [4, 1.3], stop: 12 },
      ],
    }) },
  },
});

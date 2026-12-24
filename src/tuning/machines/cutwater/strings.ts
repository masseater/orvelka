import { chain, circle, flurry, launch, pass, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.3, bend: 4,
    stages: [
      { start: 10, dmg: 60, reach: 15.5 },
      { way: "around", start: 9, via: [[-4, 46, 13, 0]], spot: [36, 8, 0], leave: 6, exit: [20, 9, 0], dmg: 42, launch: [2.2, 0], stop: 5 },
      { way: "around", start: 9, via: [[-4, -34, 13, 1]], spot: [-36, 8, 0], leave: 6, exit: [-20, 9, 0], dmg: 42, launch: [2.2, 0], stop: 5 },
      { way: "rise", start: 9, via: [[-4, -10, 11, 0]], spot: [0, 8, 1], leave: 9, exit: [0, 10, 20], dmg: 46, launch: [0.7, 2.1], stop: 6 },
      { way: "drop", start: 13, via: [[-7, 0, 12, 14]], spot: [0, 8, 3], exit: [0, 7, -6], by: 8, total: 48, dmg: 92, hit: "bounce", launch: [1.2, -1.6], reach: 16.5 },
    ],
  }),
  f: thrust({
    speed: 3.6, hold: 13.5,
    stages: [
      { start: 8, dmg: 34, reach: 17.5, arc: 36, lunge: 2.4 },
      { way: "carry", start: 7, spot: [0, 8, 0], active: 13, leave: 14, exit: [0, -34, 0], hits: 4, every: 4, dmg: 13, hit: "stun", launch: [0, 0], stop: 2, grip: { how: "skewer", at: [0, 1, 8] } },
      { way: "carry", start: 8, spot: [0, -48, 0], exit: [0, 2, 0], by: 8, total: 48, dmg: 88, reach: 17.5, hit: "hard", launch: [2.8, 1.1] },
    ],
  }),
  s: circle({
    speed: 3.35, bend: 6, hold: 13.5,
    stages: [
      { start: 10, dmg: 58, reach: 15.5, arc: 115 },
      { way: "around", start: 10, via: [[-5, 45, 14, 0]], spot: [80, 8, 0], leave: 6, exit: [112, 12, 0], dmg: 42, arc: 115, launch: [1.2, 0], stop: 5 },
      { way: "around", start: 10, via: [[-5, 145, 14, 1]], spot: [178, 8, 0], leave: 6, exit: [208, 12, 0], dmg: 42, arc: 115, launch: [1.2, 0], stop: 5 },
      { way: "around", start: 10, via: [[-5, 242, 14, 1]], spot: [274, 8, 0], leave: 6, exit: [300, 15, 2], dmg: 44, arc: 115, launch: [1.2, 0], stop: 5 },
      { way: "around", start: 14, via: [[-7, 330, 20, 4]], spot: [375, 8, 0], exit: [410, 10, 0], by: 8, total: 46, dmg: 88, reach: 15.5, arc: 115 },
    ],
  }),
  b: pounce({ up: 22, lift: 2.5, along: 1.9, speed: 2.8, sink: 3.1, gap: 13, blow: { reach: 16.5, dmg: 82, arc: 100 } }),
  d: through({
    speed: 3.9,
    stages: [
      { way: "through", start: 13, spot: [0, 8, 0], leave: 8, exit: [0, -24, 0], dmg: 54, reach: 15.5, stop: 3 },
      { way: "through", start: 13, via: [[-6, -22, -25, 2]], spot: [-26, -8, 0], exit: [-26, 26, 0], by: 10, total: 38, dmg: 72, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { from: ["n", "s", "reel"], press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "carry", start: 9, spot: [0, 8, 0], active: 23, leave: 24, exit: [0, -54, 0], hits: 6, every: 4, dmg: 14, corr: 0.02, down: 0.02, hit: "stun", launch: [0, 0], stop: 2, grip: { how: "drag", at: [0, 1, 8] } },
        { way: "rise", start: 8, spot: [0, -62, 0], leave: 10, exit: [0, 9, 22], dmg: 36, corr: 0.05, down: 0.1, launch: [0.3, 2.5], stop: 6 },
        { way: "over", start: 10, spot: [0, 8, 6], leave: 9, exit: [0, -14, 20], dmg: 38, corr: 0.05, down: 0.1, launch: [0, 1.5], stop: 5 },
        { way: "drop", start: 18, via: [[-9, 0, -13, 26]], spot: [0, -8, 4], exit: [0, -7, -8], by: 10, dmg: 110, hit: "hard", launch: [2.2, -1.2], reach: 16.5, stop: 12 },
      ],
    }) },
    lift: { from: ["n", "s", "reel"], press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 11, via: [[-5, 0, 12, 0]], spot: [0, 8, 2], exit: [0, 9, 26], by: 13, dmg: 68, launch: [0.3, 1.95], reach: 15.5 },
      ],
    }) },
    pass: { from: ["n", "s", "reel"], press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 9, spot: [0, 8, 0], exit: [0, -28, 2], by: 10, dmg: 74 },
      ],
    }) },
    reel: { from: ["sub"], press: "melee", to: chain({
      stretch: 80, speed: 3,
      stages: [
        { start: 8, dmg: 60, reach: 15.5 },
        { way: "around", start: 11, via: [[-6, 70, 15, 2]], spot: [40, 8, 0], exit: [20, 9, 0], by: 8, dmg: 76, reach: 16.5 },
      ],
    }) },
  },
});

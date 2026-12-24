import { chain, circle, flurry, launch, pass, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.4, bend: 4,
    stages: [
      { start: 9, dmg: 58, reach: 15.5 },
      { way: "around", start: 9, via: [[-4, 42, 24, 2]], spot: [60, 8, 1], leave: 5, exit: [85, 24, 5], dmg: 38 },
      { way: "around", start: 9, via: [[-4, 15, 24, 6.5]], spot: [-40, 8, 1], leave: 5, exit: [-66, 25, 2], dmg: 38 },
      { way: "through", start: 7, spot: [-70, 8, 1], leave: 8, exit: [-70, -31, 6.5], dmg: 40, stop: 2 },
      { way: "through", start: 9, via: [[-4, -95, -32, 6.5]], spot: [-105, -8, 1], leave: 8, exit: [-105, 34, 8], dmg: 40, stop: 2 },
      { way: "through", start: 13, via: [[-6, -78, 36, 13]], spot: [-60, 8, 2], speed: 4.4, total: 46, dmg: 90, reach: 16.5, launch: [1.1, 1.4] },
    ],
  }),
  f: thrust({
    speed: 3.6, hold: 13.5,
    stages: [
      { start: 7, dmg: 44, reach: 18, arc: 32, lunge: 2.6 },
      { way: "through", start: 7, spot: [0, 8, 0], leave: 8, exit: [0, -34, 11], dmg: 48, stop: 2 },
      { way: "through", start: 11, via: [[-5, 14, -38, 19]], spot: [10, -8, 4], exit: [10, 43, 0], by: 14, total: 44, dmg: 90, reach: 18, hit: "hard", launch: [1.6, 1.2] },
    ],
  }),
  s: circle({
    speed: 3.3, bend: 6.4, hold: 13.5,
    stages: [
      { start: 9, dmg: 60, reach: 15.5, arc: 105 },
      { way: "around", start: 8, via: [[-4, 55, 20, 2]], spot: [100, 8, 1], leave: 5, exit: [135, 18, 2], dmg: 42 },
      { way: "around", start: 8, via: [[-4, 175, 20, 5]], spot: [215, 8, 2], leave: 5, exit: [250, 18, 5], dmg: 42 },
      { way: "around", start: 8, via: [[-4, 290, 20, 6.5]], spot: [330, 8, 3], leave: 5, exit: [365, 24, 8], dmg: 44 },
      { way: "through", start: 12, via: [[-5, 395, 34, 16]], spot: [400, 8, 3], exit: [400, -48, 5], by: 14, total: 44, dmg: 92, reach: 15.5, arc: 105, launch: [0.8, 1.6], pin: 60 },
    ],
  }),
  b: launch({
    hold: 13.5,
    stages: [
      { way: "rise", start: 11, via: [[-4, 0, 13, 0]], spot: [0, 8, 3], exit: [0, 10, 27], by: 10, total: 38, dmg: 68, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    speed: 3.9,
    stages: [
      { way: "through", start: 13, spot: [0, 8, 0], leave: 8, exit: [0, -36, 8], dmg: 62, reach: 15.5, stop: 2 },
      { way: "through", start: 12, via: [[-5, 26, -39, 14]], spot: [30, -8, 3], exit: [30, 48, 2], by: 14, total: 40, dmg: 78, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "through", start: 9, via: [[-4, 20, 28, 5]], spot: [16, 8, 1], leave: 7, exit: [16, -30, 2], dmg: 30, reach: 16.5, stop: 2 },
        { way: "through", start: 8, via: [[-4, 40, -32, 6.5]], spot: [52, -8, 2], leave: 7, exit: [52, 30, 5], dmg: 30, reach: 16.5, stop: 2 },
        { way: "through", start: 8, via: [[-4, 76, 30, 8]], spot: [88, 8, 3], leave: 7, exit: [88, -30, 6.5], dmg: 30, reach: 16.5, stop: 2 },
        { way: "through", start: 8, via: [[-4, 112, -32, 9.5]], spot: [124, -8, 4], leave: 7, exit: [124, 30, 8], dmg: 30, reach: 16.5, stop: 2 },
        { way: "through", start: 8, via: [[-4, 148, 30, 11]], spot: [160, 8, 5], leave: 10, exit: [160, -44, 9.5], dmg: 32, reach: 16.5, stop: 2, hit: "stun", launch: [0, 0] },
        { way: "stay", start: 20, spot: [160, -36, 4], total: 52, far: true, dmg: 145, reach: 16.5, launch: [0.4, 1.6] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 9, via: [[-4, 0, 16, 0]], spot: [0, 8, 4], exit: [0, 10, 30], by: 10, dmg: 64, reach: 15.5 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 11, via: [[-5, 0, 28, 1]], spot: [0, 8, 0], exit: [0, -46, 5], by: 14, dmg: 72 },
      ],
    }) },
  },
});

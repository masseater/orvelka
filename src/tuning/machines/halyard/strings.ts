import { chain, circle, flurry, launch, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.1, bend: 3.6,
    stages: [
      { start: 11, dmg: 76 },
      { way: "around", start: 12, via: [[-6, 52, 26, 5]], spot: [40, 8, 1], leave: 7, exit: [6, 27, 6.5], dmg: 64, stop: 4 },
      { way: "through", start: 11, via: [[-5, -30, 26, 6.5]], spot: [-42, 8, 1], exit: [-42, -38, 5], by: 14, total: 46, dmg: 92, reach: 15.5, launch: [0.8, 1.4] },
    ],
  }),
  f: thrust({
    speed: 3.3, hold: 13.5,
    stages: [
      { start: 9, dmg: 48, reach: 17.5, lunge: 2.4 },
      { way: "through", start: 11, via: [[-6, 14, 30, 8]], spot: [0, 8, 1], exit: [0, -46, 6.5], by: 14, total: 46, dmg: 92, reach: 15.5, hit: "knock", launch: [0.8, 1.4], pin: 44 },
    ],
  }),
  s: circle({
    bend: 5, hold: 13.5,
    stages: [
      { start: 11, dmg: 70, arc: 105 },
      { way: "around", start: 11, via: [[-5, 60, 24, 2]], spot: [100, 8, 1], leave: 7, exit: [138, 24, 8], dmg: 60, arc: 105, launch: [0.1, 1], stop: 4 },
      { way: "around", start: 12, via: [[-6, 196, 24, 11]], spot: [234, 8, 3], exit: [272, 24, 14], by: 14, total: 46, dmg: 88, reach: 15.5, arc: 115, launch: [0.9, 1.5] },
    ],
  }),
  b: pounce({ rise: 3.5, up: 17, hold: 2, fall: 14, along: [0, 2.6, 2.6], gap: 12.5, blow: { dmg: 84 } }),
  d: through({
    speed: 3.6,
    stages: [
      { way: "through", start: 15, spot: [0, 8, 0], exit: [0, -46, 5], by: 14, dmg: 85, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 9, via: [[-4, 40, 24, 2]], spot: [56, 8, 1], leave: 6, exit: [36, 26, 8], dmg: 26, launch: [0, 1.5], stop: 3 },
        { way: "around", start: 9, via: [[-4, -24, 23, 6.5]], spot: [-56, 8, 2], leave: 6, exit: [-36, 26, 9.5], dmg: 26, launch: [0, 1.5], stop: 3 },
        { way: "around", start: 9, via: [[-4, 24, 23, 8]], spot: [56, 8, 2], leave: 6, exit: [36, 26, 9.5], dmg: 26, launch: [0, 1.6], stop: 3 },
        { way: "around", start: 9, via: [[-4, -24, 23, 8]], spot: [-56, 8, 2], leave: 6, exit: [-36, 26, 9.5], dmg: 26, launch: [0, 1.6], stop: 3 },
        { way: "around", start: 9, via: [[-4, 24, 23, 8]], spot: [56, 8, 2], leave: 9, exit: [30, 25, 32], dmg: 28, launch: [0, 1.7], stop: 4 },
        { way: "drop", start: 17, via: [[-8, 0, 12, 38]], spot: [0, 8, 5], exit: [0, 7.5, -16], by: 9, total: 54, dmg: 122, reach: 16.5, hit: "hard", launch: [1, -2.8], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", from: ["n"], to: launch({
      stages: [
        { way: "rise", start: 10, via: [[-5, 0, 16, 0]], spot: [0, 8, 3], exit: [0, 10, 32], by: 11, dmg: 68, reach: 15.5 },
      ],
    }) },
  },
});

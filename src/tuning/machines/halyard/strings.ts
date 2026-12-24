import { chain, circle, flurry, launch, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.1, bend: 3.6,
    stages: [
      { start: 11, dmg: 76 },
      { way: "around", start: 12, via: [[-6, 52, 17, 3]], spot: [40, 8, 1], leave: 7, exit: [6, 16, 4], dmg: 64, stop: 4 },
      { way: "through", start: 11, via: [[-5, -30, 17, 4]], spot: [-42, 8, 1], exit: [-42, -22, 3], by: 9, total: 46, dmg: 92, reach: 15.5, launch: [0.8, 1.4] },
    ],
  }),
  f: thrust({
    speed: 3.3, hold: 13.5,
    stages: [
      { start: 9, dmg: 48, reach: 17.5, lunge: 2.4 },
      { way: "through", start: 11, via: [[-6, 14, 20, 5]], spot: [0, 8, 1], exit: [0, -28, 4], by: 9, total: 46, dmg: 92, reach: 15.5, hit: "knock", launch: [0.8, 1.4] },
    ],
  }),
  s: circle({
    bend: 5, hold: 13.5,
    stages: [
      { start: 11, dmg: 70, arc: 105 },
      { way: "around", start: 11, via: [[-5, 60, 14, 2]], spot: [100, 8, 1], leave: 7, exit: [138, 13, 5], dmg: 60, arc: 105, launch: [0.1, 1], stop: 4 },
      { way: "around", start: 12, via: [[-6, 196, 14, 7]], spot: [234, 8, 3], exit: [272, 13, 9], by: 9, total: 46, dmg: 88, reach: 15.5, arc: 115, launch: [0.9, 1.5] },
    ],
  }),
  b: pounce({ up: 16, lift: 6.4, along: 1.3, hold: 2, speed: 3.3, sink: 5.2, gap: 12.5, blow: { dmg: 84 } }),
  d: through({
    speed: 3.6,
    stages: [
      { way: "through", start: 15, spot: [0, 8, 0], exit: [0, -28, 3], by: 9, dmg: 85, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 9, via: [[-4, 40, 15, 2]], spot: [56, 8, 1], leave: 6, exit: [40, 15, 5], dmg: 26, launch: [0, 1.5], stop: 3 },
        { way: "around", start: 9, via: [[-4, -26, 15, 4]], spot: [-56, 8, 2], leave: 6, exit: [-40, 15, 6], dmg: 26, launch: [0, 1.5], stop: 3 },
        { way: "around", start: 9, via: [[-4, 26, 15, 5]], spot: [56, 8, 2], leave: 6, exit: [40, 15, 6], dmg: 26, launch: [0, 1.6], stop: 3 },
        { way: "around", start: 9, via: [[-4, -26, 15, 5]], spot: [-56, 8, 2], leave: 6, exit: [-40, 15, 6], dmg: 26, launch: [0, 1.6], stop: 3 },
        { way: "around", start: 9, via: [[-4, 26, 15, 5]], spot: [56, 8, 2], leave: 9, exit: [30, 14, 20], dmg: 28, launch: [0, 1.7], stop: 4 },
        { way: "drop", start: 17, via: [[-8, 0, 9, 24]], spot: [0, 8, 5], exit: [0, 7, -12], by: 9, total: 54, dmg: 122, reach: 16.5, hit: "hard", launch: [1, -2.8], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", from: ["n"], to: launch({
      stages: [
        { way: "rise", start: 10, via: [[-5, 0, 12, 0]], spot: [0, 8, 3], exit: [0, 9, 20], by: 11, dmg: 68, reach: 15.5 },
      ],
    }) },
  },
});

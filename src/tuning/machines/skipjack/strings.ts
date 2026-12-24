import { chain, circle, dive, flurry, launch, pass, ram, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 98, speed: 3.2, bend: 3.6,
    stages: [
      { start: 11, dmg: 66 },
      { way: "over", start: 12, via: [[-5, 0, 13, 10], [4, 0, -4, 18]], spot: [0, 8, 9], leave: 9, exit: [0, -18, 4], dmg: 54, reach: 15.5, launch: [0.1, 0.4], stop: 4 },
      { way: "over", start: 14, via: [[-6, 6, -14, 9], [5, 12, 4, 18]], spot: [10, -8, 8], exit: [14, 15, 3], by: 14, total: 46, dmg: 82, reach: 15.5, launch: [0.7, 1.4], stop: 9 },
    ],
  }),
  f: thrust({
    stretch: 120, speed: 3.5, hold: 13.5,
    stages: [
      { way: "through", start: 13, via: [[-6, 0, 16, 11]], spot: [0, 8, 5], exit: [0, -24, 0], by: 9, total: 42, dmg: 86, reach: 15.5, arc: 45 },
    ],
  }),
  s: circle({
    stretch: 96, speed: 3.1, bend: 4.6, hold: 13.5,
    stages: [
      { start: 11, dmg: 62, arc: 100 },
      { way: "around", start: 11, via: [[-5, 48, 17, 0]], spot: [86, 8, 0], leave: 7, exit: [128, 17, 0], dmg: 48, reach: 15.5, arc: 110, stop: 4 },
      { way: "through", start: 12, via: [[-5, 158, 20, 0]], spot: [172, 8, 0], exit: [172, -26, 1], by: 9, total: 44, dmg: 78, reach: 15.5, launch: [0.8, 1.4], stop: 9 },
    ],
  }),
  b: ram({ start: 10, total: 38, cost: 400, use: { for: "ward", at: [0, 17], weight: 1.8 }, slip: 0.95, face: "follow", glide: { from: 14, to: 32, speed: 2.8, toward: "lever", lift: 0.6 }, blow: { total: 38, reach: 16.5, hit: "knock", launch: [1.6, 0.9], dmg: 74, arc: 110 } }),
  d: through({
    stretch: 148, speed: 3.7,
    stages: [
      { way: "through", start: 14, spot: [0, 8, 0], exit: [0, -30, 2], by: 9, dmg: 88, reach: 15.5 },
    ],
  }),
  fly: dive({
    bend: 3,
    stages: [
      { way: "through", start: 11, spot: [0, 8, 0], exit: [0, -32, 3], by: 9, dmg: 94, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "over", start: 11, via: [[-4, 0, 12, 9], [4, 0, -4, 20]], spot: [0, 8, 10], leave: 10, exit: [0, -28, 0], dmg: 28 },
        { way: "over", start: 13, via: [[-5, 12, -12, 10], [4, 20, 4, 19]], spot: [16, -8, 9], leave: 9, exit: [24, 22, 0], dmg: 28 },
        { way: "over", start: 10, via: [[-4, 28, 11, 10], [3, 34, -3, 18]], spot: [30, 8, 9], leave: 8, exit: [38, -17, 0], dmg: 28 },
        { way: "over", start: 8, via: [[-3, 42, -10, 9], [3, 48, 3, 18]], spot: [44, -8, 9], leave: 7, exit: [52, 13, 0], dmg: 30 },
        { way: "through", start: 20, via: [[-9, 56, 34, 1]], spot: [56, 8, 0], exit: [56, -38, 2], by: 10, total: 54, dmg: 134, reach: 16.5, hit: "hard", launch: [2.8, 0.9], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 10, via: [[-4, 0, 11, 0]], spot: [0, 8, 3], exit: [0, 9, 24], by: 11, dmg: 66, reach: 15.5 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 11, spot: [0, 8, 0], exit: [0, -28, 0], by: 9, dmg: 84, reach: 15.5 },
      ],
    }) },
  },
});

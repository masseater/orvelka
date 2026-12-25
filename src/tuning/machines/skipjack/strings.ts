import { chain, circle, dive, flurry, launch, pass, ram, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 98, early: 1.7, ramp: 8, speed: 2.2, bend: 3.6,
    stages: [
      { start: 11, dmg: 66 },
      { way: "over", start: 12, via: [[-5, 0, 22, 16], [4, 0, -4, 24]], spot: [0, 8, 9], leave: 9, exit: [0, -29, 6.5], dmg: 54, reach: 15.5, launch: [0.1, 0.4], stop: 4 },
      { way: "over", start: 14, via: [[-6, 6, -26, 14], [5, 12, 4, 24]], spot: [10, -8, 8], exit: [14, 26, 5], by: 14, total: 46, dmg: 82, reach: 15.5, launch: [0.7, 1.4], stop: 9 },
    ],
  }),
  f: thrust({
    stretch: 120, early: 1.7, ramp: 8, speed: 2.4, hold: 13.5,
    stages: [
      { way: "through", start: 13, via: [[-6, 0, 26, 18]], spot: [0, 8, 5], exit: [0, -40, 0], by: 14, total: 42, dmg: 86, reach: 15.5, arc: 45 },
    ],
  }),
  s: circle({
    stretch: 96, early: 1.7, ramp: 8, speed: 2.2, bend: 4.6, hold: 13.5,
    stages: [
      { start: 11, dmg: 62, arc: 100 },
      { way: "around", start: 11, via: [[-5, 48, 26, 0]], spot: [86, 8, 0], leave: 7, exit: [128, 28, 0], dmg: 48, reach: 15.5, arc: 110, stop: 4 },
      { way: "through", start: 12, via: [[-5, 158, 30, 0]], spot: [172, 8, 0], exit: [172, -43, 1], by: 14, total: 44, dmg: 78, reach: 15.5, launch: [0.8, 1.4], stop: 9 },
    ],
  }),
  b: ram({ start: 10, total: 38, cost: 400, use: { for: "ward", at: [0, 17], weight: 1.8 }, slip: 0.95, face: "follow", glide: { from: 14, to: 32, speed: 2.8, toward: "lever", lift: 0.6 }, blow: { total: 38, reach: 16.5, hit: "knock", launch: [1.6, 0.9], dmg: 74, arc: 110 } }),
  d: through({
    stretch: 148, early: 1.7, ramp: 8, speed: 3.4,
    stages: [
      { way: "through", start: 14, spot: [0, 8, 0], exit: [0, -48, 2], by: 14, dmg: 88, reach: 15.5 },
    ],
  }),
  fly: dive({
    bend: 3,
    stages: [
      { way: "through", start: 11, spot: [0, 8, 0], exit: [0, -49, 5], by: 14, dmg: 94, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "over", start: 11, via: [[-4, 0, 20, 14], [5, 0, -7, 27]], spot: [0, 8, 10], leave: 11, exit: [0, -40, 0], dmg: 28 },
        { way: "over", start: 13, via: [[-5, 12, -24, 16], [4, 20, 5, 26]], spot: [16, -8, 9], leave: 10, exit: [24, 34, 0], dmg: 28 },
        { way: "over", start: 10, via: [[-4, 28, 16, 16], [4, 34, -5, 23]], spot: [30, 8, 9], leave: 9, exit: [38, -28, 0], dmg: 28 },
        { way: "over", start: 8, via: [[-3, 42, -14, 14], [3, 48, 3, 21]], spot: [44, -8, 9], leave: 8, exit: [52, 24, 0], dmg: 30 },
        { way: "through", start: 20, via: [[-9, 56, 46, 1]], spot: [56, 8, 0], exit: [56, -54, 2], by: 14, total: 54, dmg: 134, reach: 16.5, hit: "hard", launch: [2.8, 0.9], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "rise", start: 10, via: [[-4, 0, 14, 0]], spot: [0, 8, 3], exit: [0, 10, 38], by: 11, dmg: 66, reach: 15.5 },
      ],
    }) },
    pass: { press: "melee", lever: "side", to: pass({
      stages: [
        { way: "through", start: 12, via: [[-5, 0, 28, 0]], spot: [0, 8, 0], exit: [0, -46, 0], by: 14, dmg: 84, reach: 15.5 },
      ],
    }) },
  },
});

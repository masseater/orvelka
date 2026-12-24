import { chain, circle, dive, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 62, speed: 2.5, approach: 18, hold: 15,
    stages: [
      { way: "stay", start: 15, spot: [0, 15, 0], exit: [0, 20, 0], by: 11, total: 46, far: true, reach: 15, arc: 180, dmg: 86 },
    ],
  }),
  f: thrust({
    stretch: 82, speed: 2.8, approach: 15, hold: 12.5,
    stages: [
      { way: "back", start: 14, spot: [0, 9, 0], exit: [0, 24, 3], by: 15, total: 46, dmg: 84, reach: 16.5 },
    ],
  }),
  s: circle({
    stretch: 56, speed: 2.4, approach: 18, hold: 15,
    stages: [
      { way: "around", start: 15, spot: [26, 14, 0], exit: [66, 19, 1], by: 14, total: 46, far: true, reach: 15, arc: 180, dmg: 78 },
    ],
  }),
  b: smash({
    stretch: 50, speed: 2.4, approach: 16, hold: 14,
    stages: [
      { way: "stay", start: 16, spot: [0, 14, 0], exit: [0, 16, 0], by: 8, total: 44, far: true, reach: 15, arc: 180, dmg: 74 },
    ],
  }),
  d: through({
    stretch: 106, speed: 3,
    stages: [
      { way: "through", start: 17, spot: [0, 9, 0], exit: [0, -26, 2], by: 11, dmg: 76, reach: 17, arc: 110 },
    ],
  }),
  fly: dive({
    speed: 3.1,
    stages: [
      { way: "through", start: 13, spot: [0, 9, 0], exit: [0, -28, 3], by: 11, dmg: 68, reach: 17, arc: 110 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "back", start: 12, spot: [14, 14, 1], leave: 6, exit: [20, 17, 1], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.1], stop: 4 },
        { way: "back", start: 11, spot: [-14, 17, 1], leave: 6, exit: [-22, 20, 2], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.1], stop: 4 },
        { way: "back", start: 11, spot: [16, 21, 2], leave: 6, exit: [24, 24, 3], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.2], stop: 4 },
        { way: "back", start: 11, spot: [-16, 25, 3], leave: 8, exit: [-10, 29, 5], far: true, reach: 15, arc: 180, dmg: 30, launch: [0, 1.5], stop: 6 },
        { way: "stay", start: 27, spot: [0, 36, 4], exit: [0, 44, 2], by: 14, total: 60, reach: 0, dmg: 0, stop: 12, fire: [
          { shot: "bolt", at: -12, n: 3, gap: 3, dmg: 14, speed: 6.4, home: 0.4, corr: 0.02, down: 0.05, hit: "stun", twin: true, from: [9, 11, 8] },
          { shot: "bolt", at: -5, dmg: 84, speed: 7, home: 0.4, radius: 2.2, corr: 0.1, down: 5, hit: "hard", from: [0, 12, 8] },
        ] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "stay", start: 12, spot: [0, 14, 0], exit: [0, 15, 9], by: 12, far: true, reach: 15, arc: 180, dmg: 62 },
      ],
    }) },
  },
});

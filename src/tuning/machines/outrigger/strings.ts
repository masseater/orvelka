import { chain, circle, dive, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 62, speed: 2.5, hold: 15,
    stages: [
      { way: "stay", start: 15, spot: [0, 15, 0], exit: [0, 38, 6], by: 16, total: 46, far: true, reach: 15, arc: 180, dmg: 86 },
    ],
  }),
  f: thrust({
    stretch: 82, speed: 2.8, hold: 12.5,
    stages: [
      { way: "back", start: 14, spot: [0, 9, 0], exit: [0, 34, 8], by: 15, total: 46, dmg: 84, reach: 16.5 },
    ],
  }),
  s: circle({
    stretch: 56, speed: 2.4, hold: 15,
    stages: [
      { way: "around", start: 15, spot: [26, 14, 0], exit: [118, 31, 5], by: 16, total: 46, far: true, reach: 15, arc: 180, dmg: 78 },
    ],
  }),
  b: smash({
    stretch: 50, speed: 2.4, hold: 14,
    stages: [
      { way: "back", start: 16, via: [[-7, 0, 20, 13]], spot: [0, 14, 2], exit: [0, 30, -4], by: 13, total: 44, far: true, reach: 15, arc: 180, dmg: 74 },
    ],
  }),
  d: through({
    stretch: 106, speed: 3,
    stages: [
      { way: "through", start: 17, spot: [0, 9, 0], exit: [0, -39, 2], by: 14, dmg: 76, reach: 17, arc: 110 },
    ],
  }),
  fly: dive({
    speed: 3.1,
    stages: [
      { way: "through", start: 13, spot: [0, 9, 0], exit: [0, -42, 4.5], by: 14, dmg: 68, reach: 17, arc: 110 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "back", start: 12, spot: [24, 14, 1], leave: 7, exit: [40, 25, 4], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.1], stop: 4 },
        { way: "back", start: 11, spot: [-12, 16, 2], leave: 7, exit: [-40, 28, 6], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.1], stop: 4 },
        { way: "back", start: 11, spot: [12, 18, 3], leave: 7, exit: [42, 31, 8], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 1.2], stop: 4 },
        { way: "back", start: 11, spot: [-12, 20, 4], leave: 9, exit: [-30, 40, 13], far: true, reach: 15, arc: 180, dmg: 30, launch: [0, 1.5], stop: 6 },
        { way: "back", start: 27, spot: [0, 52, 6], exit: [0, 68, 2], by: 14, total: 60, reach: 0, dmg: 0, stop: 12, fire: [
          { shot: "bolt", at: -14, n: 3, gap: 3, dmg: 14, speed: 6.4, home: 0.4, corr: 0.02, down: 0.05, hit: "stun", twin: true, from: [9, 11, 8] },
          { shot: "bolt", at: -7, dmg: 84, speed: 7, home: 0.4, radius: 2.2, corr: 0.1, down: 5, hit: "hard", from: [0, 12, 8] },
        ] },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { way: "back", start: 12, via: [[-5, 0, 20, 0]], spot: [0, 14, 0], exit: [0, 24, 20], by: 13, far: true, reach: 15, arc: 180, dmg: 62 },
      ],
    }) },
  },
});

import { chain, circle, flurry, launch, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 72, speed: 2.7, approach: 14, hold: 11.5,
    stages: [
      { way: "around", start: 14, spot: [28, 9, 1], via: [[7, 88, 15, 4]], exit: [148, 17, 6], by: 15, total: 46, dmg: 82, reach: 16.5 },
    ],
  }),
  f: thrust({
    approach: 14,
    stages: [
      { way: "over", start: 13, spot: [0, 8, 5], via: [[4, 0, -2, 19]], exit: [0, -18, 9], by: 13, total: 46, dmg: 84, reach: 16.5, launch: [0.3, 1.3] },
    ],
  }),
  s: circle({
    speed: 2.5, approach: 16,
    stages: [
      { way: "around", start: 14, spot: [16, 13, 0], active: 16, leave: 18, exit: [128, 16, 3], total: 50, dmg: 28, hit: "stun", launch: [0, 0], far: true, reach: 15, arc: 180, hits: 3, every: 6, end: { dmg: 40, hit: "knock", launch: [0.5, 1.6], pin: 78 }, without: ["pin"] },
    ],
  }),
  b: launch({
    stages: [
      { way: "back", start: 14, spot: [0, 8, 0], exit: [0, 20, 7], by: 13, total: 42, dmg: 74, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    speed: 3.1, approach: 44,
    stages: [
      { way: "through", start: 16, spot: [0, 8, 0], exit: [0, -28, 2], by: 10, dmg: 77, reach: 15.5 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "stay", start: 11, spot: [0, 11, 0], leave: 6, exit: [10, 12, 1], dmg: 28, reach: 16.5, hit: "stun", launch: [0, 0], stop: 5, grip: { how: "drag", at: [0, 1, 10] } },
        { way: "rise", start: 8, spot: [50, 14, 4], via: [[8, 122, 16, 9], [16, 206, 17, 16], [24, 298, 16, 24]], active: 28, leave: 34, total: 44, exit: [420, 14, 34], hits: 4, every: 8, dmg: 12, corr: 0.02, down: 0.05, reach: 17, hit: "stun", launch: [0, 0], stop: 2, grip: { how: "drag", at: [0, 1, 10] } },
        { way: "drop", start: 14, spot: [450, 13, 2], exit: [0, 12, 0], by: 8, total: 56, dmg: 128, reach: 17, hit: "hard", launch: [1.6, -2], stop: 12 },
      ],
    }) },
  },
});

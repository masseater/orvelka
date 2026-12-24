import { chain, circle, combo, flurry, launch, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 98, track: 76, speed: 3.1, approach: 17, hold: 15,
    stages: [
      { start: 12, dmg: 62, reach: 17, arc: 40, lunge: 1.8 },
      { way: "around", start: 14, via: [[-7, 48, 18, 6]], spot: [96, 11, 1], leave: 8, exit: [142, 19, 6], dmg: 54, reach: 18, arc: 95, launch: [0.2, 0.6], stop: 4 },
      { way: "through", start: 13, via: [[-6, 158, 27, 9]], spot: [160, 11, 1], exit: [160, -24, 2], by: 9, total: 48, dmg: 82, reach: 18, launch: [0.9, 1.4] },
    ],
  }),
  f: thrust({
    stretch: 134, track: 104, speed: 3.4, approach: 18, hold: 15,
    stages: [
      { start: 11, dmg: 46, reach: 20, arc: 28, lunge: 2.6, hit: "stun", launch: [0, 0], grip: { how: "skewer", at: [0, 1, 10] } },
      { way: "carry", start: 16, spot: [0, -42, 0], exit: [0, 6, 0], by: 9, total: 48, dmg: 78, reach: 19, hit: "hard", launch: [2.8, 1.1], stop: 9 },
    ],
  }),
  s: circle({
    track: 64, bend: 4, approach: 17, hold: 15,
    stages: [
      { start: 12, dmg: 60, reach: 18, arc: 130 },
      { way: "around", start: 14, via: [[-7, 62, 18, 1]], spot: [112, 11, 0], leave: 8, exit: [160, 18, 2], dmg: 52, reach: 18, arc: 130, launch: [0.4, 0.6], stop: 5 },
      { way: "around", start: 14, via: [[-7, 222, 18, 5]], spot: [272, 11, 1], exit: [318, 18, 3], by: 9, total: 48, dmg: 76, reach: 18, arc: 130, launch: [1.2, 1.4] },
    ],
  }),
  b: pounce({ rise: 2.6, up: 15, hold: 1, fall: 12, gather: 4, along: [-2.6, 0, 7], gap: 11, blow: { reach: 17.5, dmg: 78, arc: 60 } }),
  d: through({
    speed: 3.6,
    stages: [
      { way: "through", start: 15, spot: [0, 11, 0], exit: [0, -26, 2], by: 10, total: 42, dmg: 76, reach: 18, arc: 60 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      hold: 15,
      stages: [
        { way: "through", start: 12, via: [[-6, 78, 24, 13]], spot: [84, 10, 0], leave: 10, exit: [84, -26, 14], dmg: 34, reach: 18, launch: [0, 0.4], stop: 4 },
        { way: "through", start: 12, via: [[-6, 104, -25, 13]], spot: [112, -10, 0], leave: 10, exit: [112, 26, 14], dmg: 34, reach: 18, launch: [0, 0.4], stop: 4 },
        { way: "through", start: 12, via: [[-6, 132, 25, 13]], spot: [140, 10, 0], leave: 10, exit: [140, -26, 14], dmg: 34, reach: 18, launch: [0, 0.4], stop: 4 },
        { way: "through", start: 12, via: [[-6, 160, -25, 13]], spot: [168, -10, 0], leave: 10, exit: [168, 26, 16], dmg: 36, reach: 18, hit: "stun", launch: [0, 0], stop: 5 },
        { way: "through", start: 19, via: [[-8, 178, 34, 18]], spot: [180, 11, 3], exit: [180, -30, 0], by: 10, total: 56, dmg: 130, reach: 19, launch: [2, 1.2], stop: 12 },
      ],
    }) },
    lift: { press: "melee", lever: "back", from: ["n"], to: launch({
      hold: 15,
      stages: [
        { way: "rise", start: 11, via: [[-6, 0, 15, 0]], spot: [0, 10, 4], exit: [0, 11, 22], by: 11, dmg: 66, reach: 17 },
      ],
    }) },
    deep: { press: "spMelee", to: combo({
      stages: [
        { way: "stay", start: 10, spot: [0, 10, 0], leave: 6, exit: [0, 9, 0], dmg: 40, reach: 18, hit: "stun", launch: [0, 0], stop: 5, grip: { how: "skewer", at: [0, 1, 9] } },
        { way: "rise", start: 9, spot: [0, 8, 9], active: 17, leave: 18, exit: [60, 5, 34], hits: 5, every: 4, dmg: 12, hit: "stun", launch: [0, 0], stop: 2, grip: { how: "lift", at: [0, 10, 6] } },
        { way: "drop", start: 16, spot: [60, 11, 30], exit: [60, 30, 12], by: 14, total: 62, dmg: 180, reach: 19, hit: "hard", launch: [2.6, -3], stop: 12 },
      ],
    }) },
  },
});

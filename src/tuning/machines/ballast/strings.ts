import { chain, circle, flurry, launch, plunge, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 76, speed: 2.8, approach: 14, hold: 11.5,
    stages: [
      { start: 13, dmg: 62 },
      { way: "around", start: 14, via: [[-7, 74, 17, 2]], spot: [140, 8, 1], leave: 8, exit: [176, 16, 3], dmg: 50, reach: 15.5, arc: 110, launch: [0.2, 0.6], stop: 5 },
      { way: "around", start: 15, via: [[-8, 92, 19, 6]], spot: [20, 8, 2], exit: [-24, 16, 2], by: 9, total: 46, dmg: 78, reach: 15.5, arc: 110, launch: [1.1, 1.4], stop: 9 },
    ],
  }),
  f: thrust({
    stretch: 90, speed: 3, approach: 14,
    stages: [
      { way: "around", start: 13, spot: [0, 8, 0], exit: [78, 14, 2], by: 10, total: 44, dmg: 81, reach: 15.5 },
    ],
  }),
  s: circle({
    stretch: 64, speed: 2.6, approach: 14,
    stages: [
      { start: 14, dmg: 54, reach: 15.5, arc: 110 },
      { way: "around", start: 13, via: [[-6, 62, 15, 3]], spot: [112, 8, 2], leave: 8, exit: [152, 14, 6], dmg: 46, reach: 15.5, arc: 110, launch: [0.1, 1], stop: 5 },
      { way: "drop", start: 17, via: [[-9, 222, 13, 21]], spot: [252, 8, 4], exit: [262, 9, -5], by: 8, total: 46, dmg: 70, reach: 15.5, hit: "bounce", launch: [0.6, -1.6], stop: 10 },
    ],
  }),
  b: pounce({ rise: 2, up: 14, hold: 5, fall: 9, along: [2.8, 1.3, 1.3], gap: 10, blow: { reach: 14.5, dmg: 80 } }),
  d: through({
    stretch: 108, approach: 44,
    stages: [
      { way: "through", start: 16, spot: [0, 8, 0], exit: [0, -26, 2], by: 10, dmg: 73, reach: 15.5 },
    ],
  }),
  fly: plunge({ start: 8, total: 52, use: { for: "enter", at: [0, 40], weight: 1.4 }, dive: { from: 8, speed: 2.2, sink: 5, gather: 12 }, blow: { total: 40, reach: 16, down: 2, launch: [1.2, -1], dmg: 84 } }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 11, via: [[-5, 34, 12, 1]], spot: [70, 11, 2], leave: 6, exit: [112, 13, 3], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 10, spot: [178, 14, 4], leave: 5, exit: [226, 16, 5], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [296, 17, 6], leave: 4, exit: [334, 18, 7], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [416, 20, 8], leave: 4, exit: [452, 21, 9], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [536, 23, 10], leave: 7, exit: [596, 25, 11], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 0.8], stop: 5 },
        { way: "stay", start: 20, spot: [620, 26, 6], exit: [620, 30, 3], by: 9, total: 54, far: true, reach: 15, arc: 180, dmg: 118, hit: "hard", launch: [0.3, 2.2], stop: 12, fire: [
          { shot: "lob", kind: "shot", at: -7, dmg: 3, corr: 0.01, down: 0, hit: "stagger", speed: 3, radius: 2.4, life: 16, twin: true, from: [20, 4, 16] },
          { shot: "lob", kind: "shot", at: -7, dmg: 3, corr: 0.01, down: 0, hit: "stagger", speed: 3, radius: 2.4, life: 16, twin: true, from: [13, 18, 14] },
        ] },
      ],
    }) },
    lift: { press: "melee", lever: "back", from: ["n"], to: launch({
      stages: [
        { way: "rise", start: 12, via: [[-5, 0, 12, 0]], spot: [0, 8, 3], exit: [0, 9, 20], by: 12, dmg: 64, reach: 15.5 },
      ],
    }) },
  },
});

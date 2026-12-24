import { chain, circle, flurry, launch, plunge, pounce, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 76, speed: 2.8, hold: 11.5,
    stages: [
      { start: 13, dmg: 62 },
      { way: "around", start: 14, via: [[-7, 74, 20, 2]], spot: [140, 8, 1], leave: 8, exit: [176, 21, 4], dmg: 50, reach: 15.5, arc: 110, launch: [0.2, 0.6], stop: 5 },
      { way: "around", start: 15, via: [[-8, 104, 21, 8.5]], spot: [34, 8, 2], exit: [-24, 22, 2], by: 14, total: 46, dmg: 78, reach: 15.5, arc: 110, launch: [1.1, 1.4], stop: 9 },
    ],
  }),
  f: thrust({
    stretch: 90, speed: 3,
    stages: [
      { way: "around", start: 13, spot: [0, 8, 0], exit: [122, 27, 5], by: 16, total: 44, dmg: 81, reach: 15.5 },
    ],
  }),
  s: circle({
    stretch: 64, speed: 2.6,
    stages: [
      { start: 14, dmg: 54, reach: 15.5, arc: 110 },
      { way: "around", start: 13, via: [[-6, 62, 18, 4]], spot: [112, 8, 2], leave: 8, exit: [152, 19, 8.5], dmg: 46, reach: 15.5, arc: 110, launch: [0.1, 1], stop: 5 },
      { way: "drop", start: 17, via: [[-9, 222, 16, 29]], spot: [252, 8, 4], exit: [262, 10, -6.5], by: 8, total: 46, dmg: 70, reach: 15.5, hit: "bounce", launch: [0.6, -1.6], stop: 10 },
    ],
  }),
  b: pounce({ rise: 2.8, up: 14, hold: 2, fall: 9, along: [0.6, 2.4, 2.4], gap: 10, blow: { reach: 14.5, dmg: 80 } }),
  d: through({
    stretch: 108,
    stages: [
      { way: "through", start: 16, spot: [0, 8, 0], exit: [0, -36, 2], by: 14, dmg: 73, reach: 15.5 },
    ],
  }),
  fly: plunge({ start: 8, total: 52, use: { for: "enter", at: [0, 40], weight: 1.4 }, dive: { from: 8, speed: 2.2, sink: 5, gather: 12 }, blow: { total: 40, reach: 16, down: 2, launch: [1.2, -1], dmg: 84 } }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { way: "around", start: 11, via: [[-5, 34, 16, 1]], spot: [70, 14, 2], leave: 6, exit: [112, 17, 4], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 10, spot: [170, 18, 6], leave: 5, exit: [208, 20, 8], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [262, 21, 10], leave: 4, exit: [290, 22, 12], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [350, 24, 14], leave: 4, exit: [376, 25, 16], far: true, reach: 15, arc: 180, dmg: 24, launch: [0, 0.6] },
        { way: "around", start: 9, spot: [434, 27, 18], leave: 8, exit: [480, 29, 19], far: true, reach: 15, arc: 180, dmg: 28, launch: [0, 0.8], stop: 5 },
        { way: "stay", start: 20, spot: [520, 28, 6], exit: [520, 38, 3], by: 12, total: 54, far: true, reach: 15, arc: 180, dmg: 118, hit: "hard", launch: [0.3, 2.2], stop: 12, fire: [
          { shot: "lob", kind: "shot", at: -7, dmg: 3, corr: 0.01, down: 0, hit: "stagger", speed: 3, radius: 2.4, life: 16, twin: true, from: [20, 4, 16] },
          { shot: "lob", kind: "shot", at: -7, dmg: 3, corr: 0.01, down: 0, hit: "stagger", speed: 3, radius: 2.4, life: 16, twin: true, from: [13, 18, 14] },
        ] },
      ],
    }) },
    lift: { press: "melee", lever: "back", from: ["n"], to: launch({
      stages: [
        { way: "rise", start: 12, via: [[-5, 0, 16, 0]], spot: [0, 8, 3], exit: [0, 10, 28], by: 12, dmg: 64, reach: 15.5 },
      ],
    }) },
  },
});

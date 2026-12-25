import { chain, circle, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stretch: 68, hold: 11.5,
    stages: [
      { start: 15, dmg: 72 },
      { way: "drop", start: 15, via: [[-8, 18, 14, 20]], spot: [12, 8, 3], leave: 9, exit: [6, 10, 0], dmg: 62, hit: "stagger", launch: [0.2, 0], stop: 6 },
      { way: "drop", start: 18, via: [[-10, -14, 14, 29]], spot: [-12, 8, 3], exit: [-14, 10, -5], by: 7, total: 48, dmg: 88, hit: "bounce", launch: [0.6, -1.6], stop: 10 },
    ],
  }),
  f: thrust({
    stretch: 82,
    stages: [
      { way: "back", start: 13, spot: [0, 8, 0], exit: [0, 35, 10], by: 14, total: 44, dmg: 95, stop: 9 },
    ],
  }),
  s: circle({
    stretch: 70, bend: 3.2,
    stages: [
      { start: 14, dmg: 66 },
      { way: "around", start: 15, via: [[-8, 48, 18, 0]], spot: [92, 9, 0], leave: 9, exit: [128, 19, 0], dmg: 54, reach: 15.5, arc: 120, launch: [0.8, 0], stop: 5 },
      { way: "around", start: 17, via: [[-9, 178, 20, 2]], spot: [240, 9, 0], exit: [276, 16, 0], by: 14, total: 48, dmg: 80, reach: 15.5, arc: 120, launch: [1.4, 1.4], stop: 9 },
    ],
  }),
  b: smash({
    stretch: 48,
    stages: [
      { way: "drop", start: 17, via: [[-8, 0, 16, 24]], spot: [0, 8, 4], exit: [0, 9, -13], by: 8, total: 44, dmg: 86, stop: 10 },
    ],
  }),
  d: through({
    stretch: 94, speed: 3, hold: 11.5,
    stages: [
      { way: "carry", start: 15, spot: [0, 7, 0], exit: [0, -17, 0], by: 14, active: 4, total: 44, dmg: 83, arc: 70, launch: [1.2, 1.7], stop: 8 },
    ],
  }),
});

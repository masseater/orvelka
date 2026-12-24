import { chain, circle, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 20, speed: 2.6, approach: 14, hold: 11.5,
    stages: [
      { start: 15, dmg: 66 },
      { start: 13, total: 48, dmg: 87, corr: 0.2, down: 1.3, launch: [2.2, 0.6] },
    ],
  }),
  f: thrust({
    speed: 2.8, approach: 14,
    stages: [
      { start: 13, dmg: 95, corr: 0.22, launch: [2.7, 0.5] },
    ],
  }),
  s: circle({
    rush: 21, speed: 2.7, bend: 3.2, approach: 14,
    stages: [
      { start: 14, dmg: 66 },
      { start: 13, dmg: 78, down: 1.3, launch: [1.2, 1] },
    ],
  }),
  b: smash({
    speed: 2.4,
    stages: [
      { start: 17, total: 48, dmg: 85, corr: 0.22, hit: "hard" },
    ],
  }),
  d: through({
    speed: 3, approach: 14, hold: 11.5,
    stages: [
      { start: 15, active: 4, total: 44, dmg: 83, corr: 0.22, down: 1.8, arc: 70, lunge: 2.6 },
    ],
  }),
});

import { chain, circle, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 18, speed: 2.5, approach: 14, hold: 11.5,
    stages: [
      { start: 15, dmg: 65 },
      { start: 14, total: 48, dmg: 86, corr: 0.2, down: 1.3, launch: [2.2, 0.6] },
    ],
  }),
  f: thrust({
    rush: 26, approach: 14,
    stages: [
      { start: 13, total: 48, dmg: 91, corr: 0.25, launch: [2.6, 0.5], lunge: 2.4 },
    ],
  }),
  s: circle({
    speed: 2.5, bend: 3.2, approach: 14,
    stages: [
      { start: 15, dmg: 60 },
      { start: 13, total: 48, dmg: 72, down: 1.3, launch: [1.2, 1] },
    ],
  }),
  b: smash({
    speed: 2.4,
    stages: [
      { start: 17, total: 48, dmg: 86, corr: 0.22, hit: "hard" },
    ],
  }),
  d: through({
    speed: 3, approach: 14, hold: 11.5,
    stages: [
      { start: 15, active: 4, total: 44, dmg: 84, corr: 0.22, down: 1.8, arc: 70, lunge: 2.6 },
    ],
  }),
});

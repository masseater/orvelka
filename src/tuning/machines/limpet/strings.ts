import { chain, circle, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 18, speed: 2.5, approach: 14, hold: 11.5,
    stages: [
      { start: 14, dmg: 54 },
      { start: 12, dmg: 68, down: 1.3, launch: [2, 0.7] },
    ],
  }),
  f: thrust({
    speed: 2.8, approach: 14,
    stages: [
      { start: 12, dmg: 73, corr: 0.22, launch: [2.5, 0.5], lunge: 2.4 },
    ],
  }),
  s: circle({
    rush: 16, speed: 2.5, bend: 3.2, approach: 14,
    stages: [
      { start: 14, dmg: 50 },
      { start: 12, dmg: 60, down: 1.3, launch: [1.1, 1.1] },
    ],
  }),
  b: smash({
    stages: [
      { start: 16, dmg: 70, hit: "hard" },
    ],
  }),
  d: through({
    speed: 2.9, approach: 14, hold: 11.5,
    stages: [
      { start: 14, active: 4, total: 42, dmg: 68, arc: 70, lunge: 2.6 },
    ],
  }),
});

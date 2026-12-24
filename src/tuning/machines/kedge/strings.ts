import { chain, circle, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 22, speed: 2.7, approach: 14, hold: 11.5,
    stages: [
      { start: 14, dmg: 62 },
      { start: 11, total: 44, dmg: 78, down: 1.3, launch: [2, 0.8] },
    ],
  }),
  f: thrust({
    rush: 26, approach: 14,
    stages: [
      { start: 12, total: 44, dmg: 82, corr: 0.22, down: 1.9, launch: [2.4, 0.5], reach: 16.5, lunge: 2.1 },
    ],
  }),
  s: circle({
    speed: 2.5, approach: 14,
    stages: [
      { start: 14, dmg: 52, reach: 15.5, arc: 110 },
      { start: 12, active: 20, total: 50, dmg: 22, corr: 0.06, down: 0.5, hit: "stun", launch: [0.5, 0.1], reach: 18.5, arc: 180, hits: 3, every: 6 },
    ],
  }),
  b: smash({
    rush: 16,
    stages: [
      { start: 15, total: 42, dmg: 72, down: 1.7, launch: [0.3, 1.7] },
    ],
  }),
  d: through({
    rush: 18, speed: 3.1, approach: 44,
    stages: [
      { way: "through", start: 16, speed: 3.4, dmg: 77, launch: [0.9, 1] },
    ],
  }),
});

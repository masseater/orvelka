import { chain, circle, launch, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    speed: 3.25, hold: 14,
    stages: [
      { start: 11, dmg: 50, reach: 15.5 },
      { start: 8, dmg: 44 },
      { start: 12, total: 44, dmg: 66, reach: 15.5 },
    ],
  }),
  f: thrust({
    speed: 3.35, hold: 14,
    stages: [
      { start: 9, total: 44, dmg: 66, reach: 17.5, arc: 32, lunge: 2.2 },
    ],
  }),
  s: circle({
    speed: 3.2, bend: 5, hold: 14,
    stages: [
      { start: 11, dmg: 47, reach: 15.5, arc: 115 },
      { start: 9, total: 42, dmg: 56, reach: 15.5, arc: 115 },
    ],
  }),
  b: launch({
    approach: 16, hold: 14,
    stages: [
      { start: 12, total: 40, dmg: 62, corr: 0.2, down: 1.7, reach: 15.5 },
    ],
  }),
  d: through({
    speed: 3.4,
    stages: [
      { way: "through", start: 14, speed: 3.6, dmg: 60, reach: 15.5 },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 58, reach: 15.5 },
      ],
    }) },
  },
});

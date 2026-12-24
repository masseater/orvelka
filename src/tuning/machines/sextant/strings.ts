import { chain, circle, launch, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stages: [
      { start: 12, dmg: 62 },
      { start: 9, dmg: 54, reach: 14.5 },
      { start: 12, dmg: 78 },
    ],
  }),
  f: thrust({
    speed: 3, hold: 13.5,
    stages: [
      { start: 10, dmg: 80, reach: 16.5, arc: 34, lunge: 2.2 },
    ],
  }),
  s: circle({
    bend: 4.8, hold: 13.5,
    stages: [
      { start: 12, dmg: 62, arc: 95 },
      { start: 11, total: 44, dmg: 72, arc: 70 },
    ],
  }),
  b: launch({
    approach: 16, hold: 13.5,
    stages: [
      { start: 13, total: 40, dmg: 72, corr: 0.2, down: 1.7 },
    ],
  }),
  d: through({
    speed: 3.4,
    stages: [
      { way: "through", start: 15, speed: 3.6, dmg: 78 },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 11, dmg: 66 },
      ],
    }) },
  },
});

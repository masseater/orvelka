import { chain, circle, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 22, speed: 2.7, approach: 14, hold: 11.5,
    stages: [
      { start: 13, dmg: 62 },
      { start: 12, dmg: 80, down: 1.3 },
    ],
  }),
  f: thrust({
    approach: 14,
    stages: [
      { start: 11, total: 44, dmg: 80, down: 1.8, launch: [2.6, 0.5] },
    ],
  }),
  s: circle({
    speed: 2.6, bend: 4, approach: 14,
    stages: [
      { start: 13, dmg: 60 },
      { start: 11, dmg: 72, down: 1.3 },
    ],
  }),
  b: smash({
    rush: 16,
    stages: [
      { start: 14, total: 42, dmg: 72, down: 1.7, launch: [0.3, 1.75] },
    ],
  }),
  d: through({
    rush: 18,
    stages: [
      { way: "through", start: 16, speed: 3.5, dmg: 76, launch: [0.9, 1.1] },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      hold: 11.5,
      stages: [
        { start: 11, dmg: 68 },
      ],
    }) },
  },
});

import { chain, circle, dive, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    rush: 18, speed: 2.5, approach: 15, hold: 12.5,
    stages: [
      { start: 14, dmg: 62 },
      { start: 13, dmg: 78, down: 1.3 },
    ],
  }),
  f: thrust({
    speed: 2.8, approach: 15, hold: 12.5,
    stages: [
      { start: 14, dmg: 82, down: 1.9 },
    ],
  }),
  s: circle({
    rush: 16, speed: 2.4, hold: 13,
    stages: [
      { start: 14, dmg: 52, reach: 17, arc: 130 },
      { start: 13, dmg: 62, down: 1.3, launch: [1.4, 1], reach: 17, arc: 130 },
    ],
  }),
  b: smash({
    speed: 2.4, approach: 15, hold: 12.5,
    stages: [
      { start: 16, dmg: 72, hit: "hard", launch: [0.4, -0.9] },
    ],
  }),
  d: through({
    rush: 20, speed: 3,
    stages: [
      { way: "through", start: 17, speed: 3.1, dmg: 76, launch: [1, 1], reach: 17, arc: 110 },
    ],
  }),
  fly: dive({
    rush: 18, speed: 3.1,
    stages: [
      { way: "through", start: 13, speed: 3.2, dmg: 68, launch: [1, 1], reach: 17, arc: 110 },
    ],
  }),
  branches: {
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 12, dmg: 62 },
      ],
    }) },
  },
});

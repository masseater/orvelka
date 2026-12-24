import { chain, circle, dive, flurry, launch, smash, strings, through, thrust } from "../vocabulary.ts";

export default strings({
  n: chain({
    stages: [
      { start: 13, dmg: 76, reach: 15.5 },
      { start: 10, dmg: 66 },
      { start: 12, dmg: 96, reach: 15.5 },
    ],
  }),
  f: thrust({
    speed: 3.1, hold: 13.5,
    stages: [
      { start: 13, dmg: 92, lunge: 2.1 },
    ],
  }),
  s: circle({
    speed: 2.8, bend: 4, hold: 13.5,
    stages: [
      { start: 13, dmg: 66, reach: 16.5 },
      { start: 11, dmg: 82, reach: 16.5 },
    ],
  }),
  b: smash({
    approach: 16, hold: 13.5,
    stages: [
      { start: 15, dmg: 80 },
    ],
  }),
  d: through({
    speed: 3.4,
    stages: [
      { way: "through", start: 15, speed: 3.6, dmg: 94, reach: 16 },
    ],
  }),
  fly: dive({
    stretch: 120, speed: 4.1, bend: 2,
    stages: [
      { way: "through", start: 12, spot: [0, 9, 1], exit: [0, -34, 3], by: 9, dmg: 98, reach: 16 },
    ],
  }),
  branches: {
    rush: { press: "melee", lever: "fore", to: flurry({
      stages: [
        { times: 5, start: 7, dmg: 29 },
        { start: 15, dmg: 104 },
      ],
    }) },
    lift: { press: "melee", lever: "back", to: launch({
      stages: [
        { start: 10, dmg: 70 },
      ],
    }) },
  },
});

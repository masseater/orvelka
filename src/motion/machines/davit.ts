import { arms, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, GLOVE, lunge, mirrored, on, twist, wide } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { KNIGHT, scenes } from "#/motion/scenes.ts";
import { FISTS, FLEX, at, both } from "#/motion/show-kit.ts";

const clasp = (up: number): Part => ({ ...wide, ...armR([up, 0.02, -0.12, 0.3]), ...armL([up, 0.02, -0.12, -0.3]), rg: 1.2, lg: 1.2 });
const HEAVE: Part = { ...clasp(-1), ...twist(0, -0.3), pitch: -0.34, headX: 0.3, py: -1.2, pz: 0, ...legs([1.05, 0.9, 0.2, 0.36], [0.5, 1.0, 0.3, 0.42]) };

export const davit: MachineMotion = {
  style: {
    leg: 7.5, arm: 4.6, stride: 13, gait: { bob: 1.1, sway: 1.2, twist: 1.0, arms: 0.7, high: 1 }, heavy: 0.92, hover: false, gunBody: false, aimWrist: 0, fold: 1.9, bounce: 0.5,
    carry: { ...armR([-0.3, 0.4, -1.1]), ...armL([-0.45, 0.42, -1.15]), gun: 1, rg: 0.9, lg: 0.9 },
    poses: scenes(KNIGHT, {
      stand: { yaw: -0.22, waistY: 0.06, chestY: 0.12, waistX: 0.1, chestX: 0.14, headX: -0.2, py: -1.35, ...feet(1.35, 1.7, 1.3, -1.4, 0.2, 0.6), ...armR([-0.1, 0.5, -1.05]), ...armL([-0.62, 0.46, -1.3]) },
      walk: { pitch: 0.16, chestX: 0.12, py: -0.9, ...feet(0.8, 0, 0.8, 0, 0.15, 0.2) },
      dash: { pitch: 0.9, chestX: -0.1, headX: -0.5, ...legs([-0.2, 0.35, 0.95, 0.14], [0.35, 1.3, 0.65, 0.14]), ...armR([0.7, 0.42, -0.7]), ...armL([0.75, 0.42, -0.65]) },
      cruise: { pitch: 0.6, chestX: 0, headX: -0.4, ...legs([-0.1, 0.55, 0.9, 0.14], [0.55, 1.3, 0.55, 0.14]), ...armR([0.4, 0.5, -0.9]), ...armL([0.45, 0.5, -0.85]) },
      rise: { chestX: -0.1, ...armR([0.25, 0.6, -0.8]), ...armL([0.25, 0.6, -0.8]) },
      float: { ...legs([0.7, 1.2, 0.4, 0.24], [0.15, 0.9, 0.6, 0.24]), ...armR([-0.2, 0.85, -0.9]), ...armL([-0.3, 0.85, -0.9]) },
      reach: { ...armR([-0.3, 1.0, -0.7]), ...armL([-0.3, 1.0, -0.7]) },
      land: { py: -3.5, waistX: 0.2, chestX: 0.3, headX: -0.4, ...feet(1.7, 1.9, 1.6, -1.6, 0.3, 0.5, 0.2), ...armR([-0.75, 0.5, -0.4]), ...armL([0.4, 0.8, -0.7]) },
      kneel: { ...feet(1.4, 2.4, 1.2, -2.4, 0.25, 0.4, 1.0), ...armR([-0.8, 0.3, -0.25]), ...armL([-0.2, 0.6, -0.9]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.24, headX: -0.26, headY: 0, ...feet(1.3, 1.6, 1.3, -1.5, 0.2, 0.45, 0.2), ...armR([-1.25, 0.08, -1.6, 0.35]), ...armL([-1.25, 0.08, -1.6, -0.35]) },
    }),
  },
  acts: {
    main: { ready: { ...lean(-0.1, -0.55), pitch: -0.04, ...arms([0.35, 0.5, -1.4], [-0.9, 0.3, -1.2]) }, fire: { ...lean(0.42, 0.4), pitch: 0.16, headX: -0.4, ...arms([-1.35, 0.25, -0.2], [0.5, 0.6, -1.1]) }, kick: 1.7, legs: "charge" },
    shot: { ready: { ...lean(0.3), headX: -0.2, ...arms([-1.2, 0.2, -1.4, 0.2], [-1.2, 0.2, -1.4, -0.2]) }, fire: { ...lean(-0.05), ...arms([-1.5, 0.12, -0.15], [-1.5, 0.12, -0.15]), rg: -0.3, lg: -0.3 }, kick: 1.9, legs: "charge" },
    sub: { ready: { ...lean(0.5), ...arms([-0.9, 0.05, -1.6, 0.5], [-0.9, 0.05, -1.6, -0.5]) }, fire: { ...lean(-0.3), headX: -0.1, ...arms([-0.9, 1.3, -0.2], [-0.9, 1.3, -0.2]), rg: -0.2, lg: -0.2 }, legs: "wide" },
    spshot: { ready: { ...lean(0.4), ...arms([0.3, 0.4, -1.5], [0.3, 0.4, -1.5]) }, fire: { ...lean(-0.4), headX: -0.3, ...arms([-2.2, 0.9, -0.3], [-2.2, 0.9, -0.3]), rg: -0.2, lg: -0.2 }, legs: "brace" },
    "spshot.back": { ready: { ...lean(0.1, -0.8), ...arms([0.6, 0.6, -1.2], [-0.8, 0.3, -1.4]) }, fire: { ...lean(0.35, 0.6), headX: -0.3, ...arms([-1.4, 0.2, -0.1], [0.6, 0.6, -0.9]), rg: -0.3 }, kick: 1.2, legs: "charge" },
    cs: { ready: { ...lean(0.35), headX: -0.3, ...arms([0.2, 0.35, -1.9], [0.2, 0.35, -1.9]) }, fire: { ...lean(-0.05), headX: -0.1, ...arms([-1.55, 0.1, -0.08], [-1.55, 0.1, -0.08]), rg: -0.35, lg: -0.35 }, kick: 2.4, legs: "wide" },
    super: { ready: { ...lean(-0.3), headX: -0.15, ...arms([-1.3, 1.25, -1.1], [-1.3, 1.25, -1.1]), rg: 1.1, lg: 1.1 }, fire: { ...lean(0.35), headX: -0.4, ...arms([-1.5, 0.6, -0.3], [-1.5, 0.6, -0.3]), rg: 1.1, lg: 1.1 }, kick: 1.2, legs: "wide" },
  },
  strikes: {
    n: [
    on(FIST.straight, { swing: 4, both: wide }), on(FIST.hook, { swing: 4, both: wide }), on(mirrored(FIST.hook), { swing: 4, both: wide }),
    on(FIST.upper, { swing: 4 }), on(FIST.hammer, { swing: 4, both: GLOVE, wind: { ...armL([-2.9, 0.25, -0.7]) }, hit: { ...twist(0, 1.15), ...armL([-0.9, 0.05, -0.1, -0.2]) } }),
  ],
    f: [on(FIST.straight, { swing: 4, both: wide }), on(FIST.shove, { swing: 4, both: GLOVE }), on(FIST.shove, { both: wide, hit: { pz: 2.4, pitch: 0.44 } })],
    s: [on(FIST.whirl, { swing: 4 }), on(mirrored(FIST.straight), { swing: 4 }), on(FIST.swat, { swing: 4, both: GLOVE }), on(FIST.hammer, { swing: 4 }), on(FIST.tackle, { both: wide })],
    d: [on(FIST.shove, { both: wide, hit: { pitch: 0.7, py: -2.2 } })],
    rush: [
    on(FIST.hook, { swing: 4, both: GLOVE }), on(FIST.straight, { swing: 4, both: GLOVE, hit: { ...twist(1.2, 0.2), pitch: 0.7 } }), on(FIST.upper, { swing: 4, both: GLOVE }), on(FIST.whirl, { swing: 4 }),
    on(mirrored(FIST.straight), { swing: 4, both: GLOVE }), on(FIST.hammer, { swing: 4, both: GLOVE }), on(FIST.shove, { both: wide, hit: { ...lunge("L", 4.2, 4.0, 3.4, 1.8), pitch: 0.5 } }),
  ],
    lift: [on(FIST.upper, { hit: { ...armL([-2.55, 0.1, -0.7]), py: 0.6 } })],
    drag: [on(FIST.tackle, { both: wide })],
    slam: [
    on(FIST.shove, { both: wide }),
    on(FIST.shove, { apart: true, wind: { ...clasp(-1.6), ...twist(0, 0.12), pitch: -0.05, headX: 0, py: -2.6, pz: 0, ...legs([0.8, 1.35, 0.5, 0.32], [0.35, 1.2, 0.6, 0.36]) }, hit: HEAVE }),
    on(FIST.shove, {
      apart: true, swing: 1, poise: true, wind: HEAVE,
      hit: { ...twist(1.2, -0.1), pitch: -0.1, roll: 0.16, headX: -0.1, headY: -0.5, pz: 0, ...legs([0.9, 1.1, 0.3, 0.4], [-0.1, 0.9, 0.7, 0.4]), ...armR([-1.4, 0.05, -0.15, 0.85]), ...armL([-1.25, 1.1, -0.1]) },
      after: { ...twist(0.7, 0.1), roll: 0.08, headX: -0.2, headY: -0.3, ...feet(1.9, 1.4, 1.9, -1.6, 0.3, 0.4), py: -2.6, ...legs([0.8, 1.2, 0.4, 0.4], [0.1, 1.0, 0.6, 0.42]), ...armR([-0.5, 1.2, -0.3]), ...armL([-0.6, 1.35, -0.25]) },
    }),
  ],
  },
  might: {
    spmelee: { strike: on(FIST.shove, { both: wide, hit: { pitch: 0.55, py: -2.6 } }) },
    "spmelee.side": { strike: on(FIST.whirl, { both: wide, turns: 3 }) },
    b: { strike: on(FIST.hammer, { leap: true, flip: 1, rise: { ...twist(0, -0.5), pitch: -0.12, headX: 0.2, ...legs([1.7, 1.95, 0.5, 0.14], [0.5, 1.7, 0.9, 0.16]), ...armR([-2.5, 0.4, -0.6]), ...armL([-2.5, 0.4, -0.6]) }, wind: { ...armL([-2.9, 0.25, -0.7]) }, hit: { ...twist(0, 1.2), py: -4.4, ...armL([-0.9, 0.05, -0.1, -0.2]) } }) },
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -4.4, chestX: 0.46 }), at(24, { py: -2, chestX: 0.3, headX: 0.1, ...feet(1.4, 1.4, 1.4, -1, 0.3, 0.5), ...both(-0.6, 0.3, -1.4), ...FISTS }),
        at(38, { py: -0.5, chestX: -0.24, headX: -0.3, ...feet(1.4, 1.4, 1.4, -1, 0.3, 0.5), ...both(0.2, 1.0, -0.9), ...FISTS }), at(54, { py: -1, yaw: -0.24, chestX: 0.06, headX: -0.16, ...feet(1.4, 1.6, 1.4, -1.2, 0.2, 0.6), ...both(-0.35, 0.6, -1.3), ...FISTS }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.24, ...both(-0.4, 0.4, -1.2) }), at(14, { py: -1.6, chestX: 0.3, headX: 0.1, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...both(-1.2, 0.05, -1.8, 0.5), ...FISTS }),
        at(28, { py: -0.6, chestX: -0.24, headX: -0.32, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }), at(58, { py: -0.9, chestX: -0.16, headX: -0.26, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.24, ...both(-0.2, 0.4, -0.6) }), at(22, p.kneel, { py: -4.2, chestX: 0.5, headX: 0.1, ...both(-0.7, 0.3, -0.3) }),
        at(44, p.kneel, { py: -4, chestX: 0.44, headX: 0.5, chestY: 0.1, ...both(-0.7, 0.24, -0.2) }),
      ],
    },
  }),
  click: 38,
};

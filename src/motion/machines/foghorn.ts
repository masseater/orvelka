import { SPREAD, arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, mirrored, on, twist, wide } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { SKI, scenes } from "#/motion/scenes.ts";
import { HIP, at } from "#/motion/show-kit.ts";

export const foghorn: MachineMotion = {
  style: {
    leg: 5.68, arm: 5.23, stride: 11.5, gait: { bob: 1.1, sway: 2.2, twist: 0.7, arms: 0.8, high: 0.85 }, heavy: 0.76, hover: false, gunBody: false, aimWrist: 0, cant: 0.32,
    carry: { ...armR([-0.05, 0.36, -0.95, 0, 0.1]), ...armL([0.05, 0.4, -0.8]), gun: 1, rg: 1, lg: 0.6 },
    poses: scenes(SKI, {
      stand: { yaw: 0.12, chestX: 0.04, waistX: 0.06, chestZ: -0.05, py: -0.75, ...feet(1.0, 0.9, 1.0, -0.7, 0.3, 0.3), ...armR([0.1, 0.42, -0.8]), ...armL([-0.35, 0.5, -1.5]) },
      walk: { py: -0.7, chestX: 0.02, ...feet(0.7, 0, 0.7, 0, 0.2, 0.24) },
      dash: { chestX: -0.04, ...armR([-0.2, 0.42, -1.3]), ...armL([0.55, 0.55, -0.4]) },
      cruise: { chestX: -0.06, ...armR([-0.2, 0.42, -1.2]), ...armL([0.4, 0.55, -0.5]) },
      rise: { chestX: 0.06, ...armR([0.05, 0.5, -0.9]) },
      land: { ...feet(1.5, 1.6, 1.5, -1.6, 0.3, 0.45, 0.2), ...armR([-0.2, 0.7, -1.1]), ...armL([-0.5, 0.85, -0.6]) },
      guard: { ...armL([-1.2, 0.15, -1.3, -0.2]), ...feet(1.2, 1.7, 1.2, -1.7, 0.2, 0.5, 0.2) },
    }),
  },
  acts: {
    main: { ready: { ...armL([0.1, 0.5, -1.2]) }, aim: "R", lead: -0.1, kick: 1.5, legs: "none" },
    shot: jab("gun", "R", { kick: 2, ready: { ...lean(0.45), ...armL([-1.35, 0.35, -0.7, -0.1]), lg: 1 } }),
    sub: { ready: { ...lean(0.75), headX: 0.05, ...arms([0.3, 0.4, -1.3], [0.3, 0.4, -1.3]) }, fire: { ...lean(-0.35), headX: -0.2, ...SPREAD }, legs: "wide" },
    "sub.fore": {
    ready: { ...lean(-0.45), headX: 0.1, ...arms([0.55, 0.45, -1.2], [0.55, 0.45, -1.2]) },
    fire: { ...lean(0.6), pitch: 0.14, headX: -0.4, ...arms([-1.45, 0.4, -0.2], [-1.45, 0.4, -0.2]), rg: -0.2, lg: -0.2 }, kick: 1.6, legs: "charge",
  },
    "sub.back": {
    ready: { ...lean(0.35, 0.6), headX: 0.05, ...arms([0.3, 0.4, -1.0], [-0.85, -0.05, -1.85, 0.2]) },
    fire: { ...lean(-0.15, -0.75), headX: -0.15, ...arms([0.35, 0.5, -0.9], [-0.75, 1.3, -0.1]), lg: -0.3 }, legs: "wide",
  },
    spshot: { ready: { ...lean(-0.55, -0.2), headX: 0.1, ...arms([0.35, 0.5, -1.0], [-0.7, 0.45, -1.5]) }, fire: { ...lean(0.45, 0.2), headX: -0.35, ...arms([0.6, 0.65, -0.7], [0.55, 0.75, -0.6]) }, kick: 3, legs: "brace" },
    "spshot.side": {
    ready: { ...lean(0.4), headX: 0.15, ...arms([0.15, 0.4, -0.9], [-1.0, 0.15, -2.1, -0.2]) },
    fire: { ...lean(-0.4, -0.25), headX: -0.35, ...arms([-1.5, 0.25, -0.1], [-1.55, 0.35, -2.1, -0.3]), lg: -0.2 }, kick: 0.9, legs: "wide", late: 5,
  },
    spmelee: { ready: { ...lean(0.85), headX: 0.2, ...arms([-0.75, 0.05, -1.9, 0.3], [-0.75, 0.05, -1.9, -0.3]) }, fire: { ...lean(-0.55), headX: -0.3, ...arms([0.1, 1.25, -0.12], [0.1, 1.25, -0.12]) }, legs: "wide" },
    cs: { ready: { ...lean(0.2), ...arms([0.4, 0.5, -0.8], [0.4, 0.6, -0.8]) }, kick: 2.2, legs: "brace" },
    super: { ready: { ...lean(0.25), headX: -0.3, ...arms([0.3, 0.95, -0.7], [0.3, 1.0, -0.7]) }, kick: 1.6, legs: "wide" },
  },
  strikes: {
    n: [
    on(FIST.hook, { hit: { ...armL([-1.3, 0.25, -0.4, -0.6]) } }),
    on(FIST.stomp, { press: 0 }),
    on(mirrored(FIST.stomp), {
      wind: { ...twist(-0.12, -0.55), pitch: -0.24, py: 4.4, ...legs([2.15, 2.1, -0.25, 0.14], [1.2, 1.9, 0.5, 0.2]), ...armR([-2.4, 0.9, -0.5]), ...armL([-2.4, 0.9, -0.5]) },
      hit: { ...twist(0.1, 0.45), pitch: -0.06, ...legs([1.2, 0.1, -0.25, 0.04], [0.9, 1.9, 0.6, 0.2]), ...armR([0.6, 1.35, -0.4]), ...armL([0.6, 1.35, -0.4]) },
    }),
  ],
    f: [on(FIST.push, {})],
    s: [
    on(FIST.swat, { hit: { ...twist(1.05, 0.3, -0.2), ...armR([-1.3, 0.1, -0.08, 0.55]) } }),
    on(mirrored(FIST.swat), { both: wide, wind: { ...twist(1.2, 0.1, -0.1) }, hit: { ...twist(-1.15, 0.3, 0.2), roll: 0.14, ...armL([-1.3, 0.1, -0.08, -0.55]) } }),
    on(FIST.whirl, { both: wide }),
  ],
    b: [on(FIST.stomp, {})],
    d: [on(FIST.tackle, { both: wide, wind: { ...armL([-0.7, 0.2, -1.8]) }, hit: { ...armL([-0.9, 0.3, -2.0, 0.2]), pitch: 0.42 } })],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -3.6 }), at(26, { py: -1, pitch: 0.06, chestX: 0.14, headX: -0.2, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([-0.1, 0.44, -1]), ...armL([-0.4, 0.5, -1.3]) }),
        at(38, { py: -1.5, pitch: 0.12, chestX: 0.24, headX: -0.1, aimP: 0, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([-0.1, 0.44, -1]), ...armL([-1.5, 0.3, -1.9]) }),
        at(48, { py: -0.5, pitch: -0.14, waistX: -0.1, chestX: -0.2, headX: -0.3, aimP: 0.5, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([0.3, 0.6, -0.7]), ...armL([-1.7, 0.35, -2]) }),
        at(62, { py: -0.7, pitch: -0.1, waistX: -0.08, chestX: -0.14, headX: -0.24, aimP: 0.42, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([0.24, 0.56, -0.74]), ...armL([-1.66, 0.35, -2]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.4, chestX: 0.14 }), at(18, { py: -1.5, pitch: 0.04, waistX: 0.04, chestX: 0.12, chestZ: 0, headX: -0.1, aimP: 0, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.7, 0.4, -1.7]), ...HIP }),
        at(34, { py: -0.5, pitch: -0.1, waistX: -0.1, chestX: -0.24, chestZ: 0.05, headX: -0.3, aimP: 0.5, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.94, 0.66, -2.05]), ...HIP }),
        at(56, { py: -0.75, pitch: -0.06, waistX: -0.08, chestX: -0.18, chestZ: 0.04, headX: -0.24, aimP: 0.42, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.9, 0.64, -2]), ...HIP }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.2, chestX: 0.2 }), at(26, p.kneel, { py: -3.9, chestX: 0.5, headX: 0.1, aimP: -0.3 }),
        at(46, p.kneel, { py: -3.6, chestX: 0.46, headX: 0.42, chestZ: 0.08, aimP: -0.6, ...armR([-0.4, 0.3, -0.3]), ...armL([-0.45, 0.3, -0.3]), lg: 0.3 }),
      ],
    },
  }),
  click: 48,
};

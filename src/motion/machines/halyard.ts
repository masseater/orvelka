import { SPREAD, SUPPORT, arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, DRIVE, SAILS, THRUST, TWO, flash, linger, lunge, on, twist, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { KNIGHT, scenes } from "#/motion/scenes.ts";
import { FOREVER, at, both, hold } from "#/motion/show-kit.ts";

const SAILFALL: Strike = on(BASE.kabuto, {
  ...TWO, trail: "hang", flip: 1, dart: true, wake: 18,
  rise: { ...twist(-0.1, 0.4), pitch: 0.3, headX: -0.2, ...legs([1.5, 1.7, 0.6, 0.12], [0.2, 0.9, 1.0, 0.1]), ...armL([-1.7, 0.35, -1.0]), sail: -0.1, sailUp: -0.45, sailBack: 0.95 },
  wind: { ...twist(-0.3, 0.5), pitch: 0.2, headX: -0.3, ...legs([1.7, 2.0, 0.7, 0.16], [1.35, 1.95, 0.8, 0.18]), sail: 1.35, sailUp: 2, sailBack: -0.2 },
  hit: { ...twist(0.3, 0.95), pitch: 0.36, headX: -0.8, ...legs([0.7, 1.5, 0.6, 0.14], [-0.45, 0.6, 1.05, 0.12]), py: -4.4, pz: 1.6, sail: 0.12, sailUp: -0.35, sailBack: 0.7 },
  after: { ...lunge("L", 3.2, 2.8, 4.6, 1.2), ...twist(0.4, 0.9), pitch: 0.26, headX: -0.8, sail: 0.25, sailUp: -0.4, sailBack: 0.45, ...armL([0.4, 0.6, -0.8]) },
  arc: { tilt: 1.46, hand: [-2.35, 1.0], edge: [-3.05, 1.35] },
});

export const halyard: MachineMotion = {
  style: {
    leg: 7.7, arm: 5.25, stride: 13, gait: { bob: 1, sway: 1, twist: 1, arms: 1, high: 1 }, heavy: 1, hover: false, gunBody: false, aimWrist: 0, swap: true, wield: { reach: 6.1, always: false },
    carry: { ...armR([-0.1, 0.24, -1.25, 0, 0.1]), ...armL([0.12, 0.24, -0.55]), gun: 1, rg: 1, lg: 0.35 },
    poses: scenes(KNIGHT, {
      stand: { sail: 0.12, sailL: 0.42, sailUp: 0.12 },
      walk: { sail: 0.16, ...armR([0.08, 0.2, -1.05]) },
      dash: { sail: 0.62, sailBack: 0.85 },
      cruise: { sail: 0.46, sailBack: 0.55 },
      push: { sail: 0.05, sailBack: 0.5 },
      rise: { sail: 0.3, sailBack: -0.05 },
      float: { sail: 0.5, sailUp: 0.4 },
      reach: { sail: 0.8, sailUp: 0.75 },
      brake: { sail: 0.7, sailUp: 0.25 },
      land: { sail: 0.16, sailUp: -0.4, sailBack: 0.3 },
      kneel: { sail: 0.35, sailUp: -0.45, sailBack: 0.3 },
      guard: { sail: 0.1, sailBack: 0.3 },
    }),
  },
  acts: {
    main: { ready: { ...armL([0.1, 0.35, -0.95, 0.1]) }, aim: "R", lead: -0.2, kick: 1, legs: "none" },
    "main.sail": { ready: { ...lean(-0.08), ...SUPPORT, sail: 0.55, sailUp: 0.35 }, aim: "R", two: true, lead: 0.15, kick: 1.9, legs: "none" },
    shot: jab("gun", "R", { ready: { sail: 0.95, sailBack: 0.3, sailUp: 1.25 }, fire: { sail: 0.55, sailUp: 0.1, sailBack: 0.6 } }),
    sub: {
    ready: { ...lean(-0.4), headX: 0.1, ...arms([0.55, 0.85, -0.7], [0.55, 0.85, -0.7]), sail: 1.15, sailUp: 0.6, sailBack: 0.5 },
    fire: { ...lean(0.55), ...arms([-0.5, 0.8, -0.3], [-0.5, 0.8, -0.3]), sail: 0.15, sailUp: -0.1, sailBack: -0.35 }, legs: "brace",
  },
    "sub.sail": {
    ready: { ...lean(-0.12, -1.0), headX: 0.05, ...arms([0.35, 1.15, -0.7], [-1.35, -0.1, -1.55, 0.2]), sail: 1.2, sailUp: 0.75, sailBack: 0.45 },
    fire: { ...lean(0.42, 0.75), headX: -0.2, ...arms([-1.25, 0.6, -0.15], [0.35, 1.2, -0.25]), sail: 0.75, sailUp: -0.1, sailBack: -0.4 }, legs: "brace",
  },
    "sub.side": {
    ready: { ...lean(-0.1, -0.7), headX: 0.05, ...arms([0.65, 0.95, -0.9], [-0.5, 0.3, -1.2]), sail: 0.95, sailUp: 0.6, sailBack: 0.4, sailL: -0.7 },
    fire: { ...lean(0.3, 0.55), headX: -0.2, ...arms([-1.35, 0.45, -0.12], [0.5, 0.9, -0.5]), sail: 0.35, sailUp: -0.05, sailBack: -0.35, sailL: -0.2 }, legs: "charge", hand: true,
  },
    spshot: { ready: { ...SUPPORT, sail: 0.8, sailBack: 0.3, sailUp: 0.2 }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1 },
    "spshot.side": {
    ready: { ...lean(-0.2, 0.35), headX: -0.1, ...arms([0.25, 0.35, -0.7], [-2.85, 0.25, -0.2]), lg: -0.2, sail: 0.6, sailUp: 0.5 },
    fire: { ...lean(0.2, -0.45), ...arms([0.35, 0.4, -0.7], [-1.55, 0.1, -0.04]), lg: 0.4, sail: 0.3, sailUp: 0.1 }, legs: "stand", late: 6,
  },
    spmelee: {
    ready: { ...lean(0.55, -0.75), headX: -0.2, headY: 0.3, py: -3.2, ...arms([0.55, 0.55, -0.9], [0.35, 0.3, -0.5]), lg: 0.6, sail: 0.35, sailUp: -0.2, sailBack: 0.5 },
    fire: { ...lean(0.5, 0.75), pitch: 0.18, headX: -0.55, headY: -0.3, py: -2.9, ...arms([0.75, 0.7, -0.6], [-1.15, 0.1, -0.06]), lg: -0.35, sail: 1.15, sailUp: 0.55, sailBack: -0.3 }, legs: "kneel",
  },
    "spmelee.sail": { ready: { ...lean(0.1), headX: -0.15, ...arms([0.6, 0.3, -2.05, 0.2], [-0.55, 0.95, -1.0]), sail: 0.75, sailUp: 0.25, sailBack: 0.55, sailL: 0.55 }, legs: "charge", slip: 1.35, hand: true },
    cs: { ready: { ...SUPPORT, sail: 0.35 }, aim: "R", two: true, kick: 2.4, legs: "brace" },
    cm: {
    ready: { ...lean(0.75), headX: 0.2, ...arms([-0.75, 0.05, -1.95, 0.35], [-0.75, 0.05, -1.95, -0.35]), sail: -0.1, sailBack: 0.7 },
    fire: { ...lean(-0.55), headX: -0.2, ...SPREAD, sail: 1.2, sailUp: 0.75, sailBack: -0.1 }, legs: "brace",
  },
    super: { ready: { ...SUPPORT, ...lean(0.12), sail: 1.25, sailUp: 0.65 }, aim: "R", two: true, kick: 0.6, legs: "kneel", shake: 1.6 },
  },
  strikes: {
    n: [
    on(BASE.gyaku, { arc: { tilt: 0.24 }, hit: { sail: 0.4 } }),
    on(BASE.kesa, { trick: "spin", arc: { tilt: 0.62 }, hit: { roll: -0.16, sail: 0.9, sailUp: 0.2 } }),
    on(flash(1), { wind: SAILS.furled, hit: { sail: 0.7 }, ...linger(1, SAILS.open) }),
  ],
    f: [
    on(BASE.tsuki, { hit: { sail: 0.2, sailBack: 0.6 } }),
    on(THRUST, { wind: SAILS.furled, hit: { ...DRIVE("L"), pitch: 1.2, sail: 0.3, sailBack: 0.8 }, ...linger(-1, SAILS.open) }),
  ],
    s: [
    on(BASE.dou, { arc: { tilt: 0.05 }, hit: { sail: 0.4 } }),
    on(BASE.gyaku, { arc: { tilt: 0.34 }, hit: { roll: 0.22, sail: 0.8, sailUp: 0.2 } }),
    on(BASE.age, { turns: -1, poise: true, wind: SAILS.furled, hit: { py: 0.8, sail: 1.0, sailUp: 0.9 }, after: { ...twist(0.5, -0.45), pitch: -0.1, headX: -0.3, ...legs([-0.1, 0.4, 1.05, 0.1], [0.7, 1.3, 0.8, 0.12]), ...armL([0.6, 1.1, -0.3]), ...SAILS.open, sailUp: 1.1 } }),
  ],
    d: [on(flash(1, 0.2), { wind: SAILS.furled, hit: { sail: 0.7 }, ...linger(1, SAILS.open) })],
    rush: [
    on(BASE.gyaku, { swing: 4, arc: { tilt: 0.45 }, hit: { roll: 0.2, sail: 0.6 } }),
    on(BASE.kesa, { swing: 4, arc: { tilt: 0.85 }, hit: { sail: 0.9, sailUp: 0.3 } }),
    on(BASE.gyaku, { swing: 4, arc: { tilt: 0.8 }, hit: { ...twist(-0.9, -0.2), roll: 0.24, sail: 0.7 } }),
    on(BASE.dou, { swing: 4, arc: { tilt: -0.55 }, hit: { ...twist(0.95, -0.1, -0.2), roll: -0.28, sail: 1.0, sailUp: 0.4 } }),
    on(BASE.age, { swing: 4, wind: SAILS.furled, hit: { py: 0.9, ...SAILS.open, sailUp: 1.1 } }),
    SAILFALL,
  ],
    lift: [on(BASE.age, { wind: { sail: -0.1, sailBack: 0.6 }, hit: { sail: 1.25, sailUp: 0.95, sailBack: -0.2, py: 0.7 } })],
  },
  might: {
    b: { strike: SAILFALL },
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -4.7, chestX: 0.56 }),
        at(24, { py: -1.2, pitch: 0.04, waistX: 0.02, chestX: 0.08, chestY: 0.1, headX: -0.3, sail: 0.3, sailUp: -0.3, ...feet(0.85, 2, 0.95, -1.6, 0.1, 0.7), ...armR([-0.6, 0.45, -1.8]), ...armL([0.35, 0.5, -0.8]) }),
        at(37, { py: -0.35, pitch: -0.06, waistX: -0.08, chestX: -0.24, chestY: 0.2, headX: -0.14, sail: 1.15, sailUp: 0.75, sailBack: -0.2, ...armR([-1.02, 0.34, -2.2]), ...armL([0.3, 0.7, -0.35]) }),
        at(52, { py: -0.55, pitch: -0.02, waistX: -0.04, chestX: -0.14, chestY: 0.18, headX: -0.06, sail: 0.8, sailUp: 0.4, sailBack: 0, ...armR([-0.98, 0.32, -2.14]), ...armL([0.22, 0.56, -0.45]) }),
      ],
    },
    win: {
      armed: [4, FOREVER],
      R: [[0, hold([-4.4, -1.6, 3], [-0.3, -0.5, 0.8])], [14, hold([-1.5, 1.5, 4.5], [0.03, 1, 0.12], [0, -0.1, 1])], [34, hold([-1.5, 1.5, 4.5], [0.03, 1, 0.12], [0, -0.1, 1])], [40, hold([-3.6, 1.4, 4.4], [-0.6, 0.5, 0.65], [-0.7, -0.7, 0])], [46, hold([-5.5, -1.3, 1.4], [-0.8, -0.44, 0.42], [-0.4, -0.9, -0.2])]],
      keys: [
        at(0, { py: -1.4, chestX: 0.14, chestY: 0.1, headX: -0.1, ...armL([-0.2, 0.3, -1]) }),
        at(14, { py: -0.3, yaw: -0.2, chestX: -0.06, chestY: 0.12, headX: 0.12, sail: 0.2, ...armL([0.2, 0.32, -0.6]) }), at(34, { py: -0.45, yaw: -0.2, chestX: -0.04, chestY: 0.14, headX: 0.14, sail: 0.14, ...armL([0.2, 0.32, -0.6]) }),
        at(47, { py: -0.9, yaw: -0.5, waistY: 0.1, chestX: -0.24, chestY: -0.02, headX: -0.14, headY: 0.34, sail: 1.25, sailUp: 0.8, sailBack: -0.2, ...feet(0.9, 2.2, 1, -1.7, 0.05, 0.8), ...armL([0.55, 0.75, -0.3]) }),
        at(62, { py: -0.8, yaw: -0.46, waistY: 0.1, chestX: -0.2, chestY: 0.02, headX: -0.1, headY: 0.3, sail: 1.05, sailUp: 0.55, sailBack: -0.1, ...feet(0.9, 2.2, 1, -1.7, 0.05, 0.8), ...armL([0.45, 0.7, -0.35]) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.3, headX: 0.1, ...both(-0.1, 0.24, -0.5) }),
        at(24, p.kneel, { py: -4.6, chestX: 0.66, headX: 0.25, sail: 0.3, sailUp: -0.3, sailBack: -0.5 }),
        at(42, p.kneel, { py: -4.4, chestX: 0.56, chestY: 0.1, headX: 0.52, sail: 0.06, sailUp: -0.5, sailBack: -1.35, ...armR([-0.3, 0.32, -0.35]), ...armL([-1.05, 0.12, -0.75]) }),
      ],
    },
  }),
  click: 38,
};

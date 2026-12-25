import { arms, jab, lean } from "#/motion/action-kit.ts";
import { ease, type Key } from "#/motion/keyframes.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, DRIVE, SAILS, THRUST, flash, linger, lunge, on, twist } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { DART, scenes } from "#/motion/scenes.ts";
import { FOREVER, HIP, at, both, hold } from "#/motion/show-kit.ts";

const SOW: Part = { ...lean(0.42, -0.95, 0.24), pitch: 0.12, headX: -0.32, headY: 0.4, py: -2.5, ...arms([0.75, 1.15, -0.55], [-0.95, 0.35, -1.0]), rg: 0.4, sail: 1.0, sailUp: 0.35 };
const REAP: Part = { ...lean(0.5, 0.95, 0.12), pitch: 0.2, headX: -0.42, headY: -0.4, py: -3.1, ...arms([-1.05, 0.5, -0.12, 0.5], [0.6, 1.0, -0.6]), rg: -0.3, sail: 0.55, sailUp: 0.1 };

export const skipjack: MachineMotion = {
  style: {
    leg: 8, arm: 4.8, stride: 13.4, gait: { bob: 1.4, sway: 0.4, twist: 1.1, arms: 0.9, high: 1.3 }, heavy: 1.16, hover: false, gunBody: false, aimWrist: 0, swap: true, bounce: 0.8, prop: 0.3, wield: { reach: 6, always: false },
    carry: { ...armR([0.18, 0.3, -0.75]), ...armL([-0.4, 0.26, -1.05]), gun: 1, rg: 0.7, lg: 0.8 },
    poses: scenes(DART, {
      stand: { yaw: 0.42, waistX: 0.14, chestX: 0.2, chestY: -0.2, waistY: -0.08, headX: -0.3, py: -1.35, ...feet(0.8, -1.5, 0.75, 1.9, 0.75, 0.05, 0, 0.35), ...armR([0.3, 0.42, -0.95]), ...armL([-0.6, 0.22, -0.92]), sail: 0.06 },
      walk: { pitch: 0.24, chestX: 0.14, waistX: 0.08, headX: -0.3, py: -0.95, ...armR([0.24, 0.34, -0.9]), ...armL([-0.35, 0.28, -1.05]), sail: 0.1 },
      dash: { pitch: 1.4, ...armR([0.95, 0.3, -0.12]), ...armL([0.6, 0.34, -0.4]), sail: 0.1, sailBack: 0.05 },
      cruise: { pitch: 1.16, ...armR([0.85, 0.34, -0.2]), ...armL([0.4, 0.36, -0.6]), sail: 0.14, sailBack: 0.1 },
      push: { ...armR([0.5, 0.5, -0.3]), ...armL([0.2, 0.5, -0.5]), sail: 0.8, sailUp: 0.3 },
      rise: { chestX: 0.02, ...legs([1.2, 1.85, 0.6, 0.1], [-0.05, 0.3, 1.0, 0.1]), ...armR([0.35, 0.75, -0.4]), ...armL([-0.35, 0.6, -0.8]), sail: 0.7, sailUp: 0.1 },
      float: { ...legs([1.0, 1.6, 0.5, 0.14], [0.3, 1.3, 0.6, 0.16]), ...armR([-0.2, 1.05, -0.45]), ...armL([-0.45, 0.9, -0.7]), sail: 0.7, sailUp: 0.3 },
      reach: { ...armR([-0.2, 1.2, -0.35]), ...armL([-0.4, 1.05, -0.6]), sail: 0.85, sailUp: 0.45 },
      brake: { sail: 0.55, sailUp: 0.2 },
      land: { py: -4.0, chestY: -0.3, ...feet(1.0, -1.8, 1.1, 2.0, 0.8, 0.1, 0, 0.6), ...armR([0.6, 0.85, -0.35]), ...armL([-0.6, 0.6, -0.6]), sail: 0.35, sailUp: 0.1 },
      kneel: { py: -4.4, chestY: -0.26, ...feet(0.9, -2.6, 0.9, 2.3, 0.45, 0.15, 0, 1.1), ...armR([0.4, 0.7, -0.4]), ...armL([-0.7, 0.4, -0.3]), sail: 0.45, sailUp: 0.1 },
      guard: { py: -1.9, waistY: 0.3, chestY: 0.42, headY: -0.6, ...feet(0.9, -1.8, 0.85, 1.8, 0.6, 0.1, 0, 0.3), ...armR([-1.3, 0.05, -1.45, 0.4]), ...armL([-0.5, 0.3, -1.6, -0.2]), sail: 0.24 },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.08), rx: 0.5, rz: 0.4, re: -0.7 }, aim: "L", lead: -0.5, cuff: 0.2, kick: 0.8, legs: "none" },
    shot: jab("lamp", "L", { cuff: 0.2, kick: 1.5, ready: { ...lean(0.4), rx: 0.75, rz: 0.5, re: -0.7, sail: 0.9, sailUp: 0.4 }, fire: { ...lean(-0.12, 0.35), rx: 0.8, rz: 0.8, re: -0.4, sail: 0.35, sailBack: 0.4 } }),
    sub: {
    ready: { ...lean(0.3, -1.15, 0.3), pitch: 0.06, headX: -0.2, ...arms([0.85, 1.05, -0.7], [-1.15, 0.3, -0.7]), rg: 0.5, sail: 0.9, sailUp: 0.3 },
    fire: { ...lean(0.52, 1.05, 0.2), pitch: 0.24, headX: -0.42, ...arms([-1.05, 0.42, -0.08, 0.42], [0.75, 0.9, -0.5]), rg: -0.3, sail: 0.4, sailUp: 0.1 }, legs: "charge",
  },
    spshot: {
    ready: { ...lean(0.25, -1.25, 0.2), headX: -0.15, headY: 0.4, py: -2.7, ...arms([0.95, 0.95, -0.25], [-1.2, 0.55, -0.5]), rg: 0.9, sail: 0.8, sailUp: 0.4 },
    fire: { ...lean(0.6, 1.3, 0.1), pitch: 0.24, headX: -0.5, headY: -0.45, py: -2.9, ...arms([-1.2, 0.18, -0.06, 0.3], [0.9, 0.95, -0.4]), rg: -0.3, sail: 1.1, sailUp: 0.2 }, legs: "charge", whirl: [1, 2, 18],
  },
    "spshot.side": {
    ready: { ...lean(-0.12, 0, 0.1), headX: -0.1, rx: 0.35, rz: 1.15, re: -0.35, rg: -0.2, sail: 1.25, sailUp: 0.35, sailBack: 0.5 },
    aim: "L", lead: -0.5, cuff: 0.2, kick: 0.5, legs: "leap", slip: 0.35, cant: 1.35, shake: 0.8,
  },
    "spshot.back": {
    ready: { ...lean(-0.22), headX: 0, ...arms([-1.35, 0.75, -1.0], [-1.35, 0.75, -1.0]), rg: -0.1, lg: 0.2, py: 0.3, sail: 1.15, sailUp: 0.8 },
    fire: { ...lean(0.62), pitch: 0.1, headX: -0.4, ...arms([-0.2, 0.75, -0.12], [-0.2, 0.75, -0.12]), rg: -0.3, lg: 0, py: -2.6, sail: 0.25, sailUp: -0.1 }, legs: "wide",
  },
    spmelee: { ready: { ...lean(0.16), headX: -0.2, ...arms([0.1, 1.2, -0.3], [0.1, 1.1, -0.5]), sail: 1.05, sailUp: 0.5 }, legs: "leap", slip: 0.9, spin: 1 },
    cs: {
    ready: { ...lean(0.2), py: -1.6, rx: 0.55, rz: 0.4, re: -0.7, sail: 0.2 },
    fire: { ...lean(-0.1), headX: -0.1, py: -0.6, rx: 0.4, rz: 0.55, re: -0.5, sail: 0.6, sailUp: 0.3 }, aim: "L", lead: -0.5, cuff: 0.2, kick: 0.4, legs: "none",
  },
    super: {
    ready: SOW, legs: "charge",
    score: [
      [0, {}], [8, { ...lean(0.6), headX: 0.1, py: -3.4, ...arms([-0.5, 0.2, -1.7], [-0.5, 0.2, -1.7]), sail: 0.1 }], [17, { ...lean(-0.3), headX: -0.15, py: -0.6, ...arms([-0.2, 1.4, -0.3], [-0.2, 1.4, -0.3]), sail: 1.3, sailUp: 0.9 }], [23, SOW],
      ...Array.from({ length: 8 }, (_, i): Key => [27 + i * 5, i % 2 ? SOW : REAP]),
      [67, { ...lean(-0.4, -0.5, 0.1), pitch: -0.12, headX: -0.1, py: -1.2, ...arms([-2.5, 0.55, -0.9], [-2.3, 0.5, -0.9]), rg: 0.3, lg: 0.3, sail: 1.35, sailUp: 0.9 }],
      [74, { ...lean(0.95, 0.3), pitch: 0.34, headX: -0.7, py: -4.2, ...arms([-1.0, 0.3, -0.1], [-0.95, 0.3, -0.1]), rg: -0.3, lg: -0.3, sail: 0.3 }],
      [86, { ...lean(0.8, 0.2), pitch: 0.28, headX: -0.65, py: -3.8, ...arms([-0.8, 0.4, -0.2], [-0.75, 0.4, -0.2]), sail: 0.5 }], [99, {}],
    ],
  },
  },
  strikes: {
    n: [
    on(BASE.kesa, { arc: { tilt: 0.7 }, hit: { sail: 0.7, sailUp: 0.2 } }),
    on(BASE.kaeshi, { swing: 4, arc: { tilt: -0.75 }, wind: SAILS.furled, hit: { ...twist(-0.9, 0.35), pitch: 0.4, headX: -0.5, sail: 0.8, sailUp: 0.4 } }),
    on(BASE.kabuto, { flip: 1, reap: true, wake: 12, wind: { ...SAILS.furled, ...legs([1.6, 2.0, 0.6, 0.12], [1.2, 1.95, 0.7, 0.14]) }, hit: { ...twist(0.2, 0.9), pitch: 0.42, headX: -0.7, sail: 1.0, sailUp: 0.5 }, arc: { tilt: 1.4, hand: [-1.9, 1.0], edge: [-2.6, 1.3] } }),
  ],
    f: [on(THRUST, { swing: 5, wind: { ...SAILS.open, sailUp: 0.9 }, hit: { ...DRIVE("L"), pitch: 1.2, headX: -0.8, sail: 0.15, sailUp: -0.1, sailBack: 0.8 }, ...linger(-1, SAILS.open) })],
    s: [
    on(BASE.dou, { arc: { tilt: 0.1 }, hit: { py: -3.4, sail: 0.5 } }),
    on(BASE.gyaku, { arc: { tilt: 0.16 }, wind: { roll: -0.2, ...SAILS.open }, hit: { roll: 0.42, py: -4.0, ...armL([0.3, 1.2, -0.3]), ...SAILS.open } }),
    on(flash(1, 0.05), { wind: SAILS.open, hit: { sail: 0.9, py: -3.2 }, ...linger(1, SAILS.open) }),
  ],
    d: [on(BASE.nuki, { arc: { tilt: 0.2 }, wind: { roll: -0.18, py: -3.0, pitch: 0.5 }, hit: { roll: -0.26, pitch: 0.52, py: -3.9 }, after: { ...twist(1.15, 0.3, -0.1), pitch: 0.2, headY: -0.5, ...lunge("R", 4.2, 4.0, 4.2, 0.6), ...armL([1.0, 0.9, -0.3]) } })],
    lift: [on(BASE.age, { wind: { py: -4.6, ...twist(-0.5, 1.15), pitch: 0.32, headX: -0.6 }, hit: { py: 0.8, ...twist(0.45, -0.68), pitch: -0.14, sail: 1.3, sailUp: 0.9 }, arc: { tilt: 1.46, edge: [2.1, -2.3], hand: [0.4, -2.1], cross: 0.3 } })],
    pass: [on(BASE.nuki, { arc: { tilt: -0.12 }, wind: { pitch: 0.56, py: -3.2, sail: 0.2 }, hit: { pitch: 0.5, py: -3.6, sail: 1.1, sailUp: 0.3 }, after: { ...twist(1.2, 0.3, -0.1), pitch: 0.16, headY: -0.55, ...lunge("R", 4.4, 4.0, 4.0, 0.5), ...armL([1.0, 1.0, -0.2]), sail: 0.9, sailUp: 0.3 } })],
    fly: [on(BASE.nuki, { arc: { tilt: 0.1 }, wind: { pitch: 0.7, py: -2.6 }, hit: { pitch: 0.56, py: -3.4, sail: 0.8 }, after: { ...twist(1.15, 0.3), pitch: 0.2, headY: -0.5, ...lunge("R", 4.4, 4.2, 4.2, 0.4), ...armL([1.05, 0.9, -0.2]) } })],
  },
  might: {
    b: {
    strike: on(BASE.dou, {
      turns: 1, arc: { tilt: 0.06 },
      wind: { py: -3.0, sail: 0.9, sailUp: 0.4 },
      hit: { ...lunge("R", 2.6, 2.6, 3.0, 0.4), pitch: 0.12, sail: 1.15, sailUp: 0.5 },
      after: { ...twist(0.3, 0.45), pitch: -0.42, headX: 0.05, py: -0.4, ...legs([1.35, 1.6, 0.3, 0.16], [0.85, 1.75, 0.5, 0.2]), ...feet(0.9, 1.6, 0.9, -1.2), ...armL([0.2, 1.1, -0.4]), sail: 1.2, sailUp: 0.8 },
    }),
  },
  },
  shows: (p) => ({
    enter: {
      armed: [26, FOREVER],
      R: [[0, null], [26, hold([-3.2, 3.4, -1.6], [0.1, 0.4, -0.9], [0, 0.9, 0.4])], [33, hold([-4.4, 3.6, 1.6], [-0.2, 0.9, 0.36], [0, -0.36, 0.9])], [40, hold([-4.6, -0.2, 2.8], [-0.5, -0.36, 0.78])]],
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -4.7 }), at(15, { py: 0.3, chestX: 0, headX: -0.2, ...feet(0.7, -0.6, 0.7, 0.8, 0.8, 0.7), ...both(0.3, 0.9, -0.6) }), at(21, { py: -2.9, waistX: 0.2, chestX: 0.3, headX: -0.4, ...feet(0.85, -1.1, 0.8, 1.4, 0.6, 0.3), ...armR([0.5, 0.7, -0.6]), ...armL([-0.6, 0.4, -0.8]) }),
        at(33, { py: -0.4, yaw: 0.3, chestX: -0.04, chestY: 0.2, headX: -0.1, ...feet(0.8, -1.3, 0.75, 1.7, 0.75, 0.05), ...armL([-0.5, 0.5, -0.9]) }),
        at(41, { py: -2.6, yaw: 0.44, waistX: 0.16, chestX: 0.24, chestY: -0.26, headX: -0.34, ...feet(0.85, -1.7, 0.8, 2.1, 0.75, 0.05, 0, 0.3), ...armL([-1.3, 0.2, -0.3]) }),
        at(54, { py: -2.1, yaw: 0.44, waistX: 0.14, chestX: 0.2, chestY: -0.24, headX: -0.3, ...feet(0.85, -1.7, 0.8, 2.1, 0.75, 0.05, 0, 0.3), ...armL([-1.15, 0.2, -0.45]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.2, ...both(-0.2, 0.5, -0.8) }), at(12, { py: -2.6, yaw: 0.7, waistY: 0.2, chestX: 0.3, chestY: 0.4, headX: -0.3, headY: -0.7, ...feet(1, -1.6, 0.9, 1.8, 0.7, 0.1), ...armR([0.9, 0.8, -0.7]), ...armL([-0.6, 0.6, -0.6]) }),
        at(20, { py: -2.4, yaw: -0.2, waistY: -0.2, chestX: 0.24, chestY: -0.5, headX: -0.2, headY: 0.4, ...feet(1, -1.6, 0.9, 1.8, 0.7, 0.1), ...armR([-1.1, 0.7, -0.1]), ...armL([0.5, 0.7, -0.6]) }),
        at(36, { py: -0.6, yaw: 0.1, waistY: 0, chestX: -0.08, chestY: -0.1, headX: -0.1, headY: 0, ...feet(0.7, -0.6, 0.7, 0.8, 0.5, 0.2), ...armR([-2.75, 0.4, -0.35]), ...HIP }), at(56, { py: -0.8, yaw: 0.1, waistY: 0, chestX: -0.06, chestY: -0.1, headX: -0.08, headY: 0, ...feet(0.7, -0.6, 0.7, 0.8, 0.5, 0.2), ...armR([-2.7, 0.4, -0.4]), ...HIP }),
      ],
      live: (q, t) => {
        q.py += 0.5 * Math.abs(Math.sin((t - 36) * 0.16)) * ease((t - 34) / 10);
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.8, chestX: 0.3, ...both(-0.2, 0.4, -0.6) }), at(22, p.kneel, { py: -4.8, chestX: 0.5, headX: 0.1 }),
        at(42, p.kneel, { py: -4.6, chestX: 0.46, chestY: 0.1, headX: 0.52, headZ: 0.14, ...armR([-0.3, 0.3, -0.3]), ...armL([-0.8, 0.16, -0.7]) }),
      ],
    },
  }),
  click: 40,
};

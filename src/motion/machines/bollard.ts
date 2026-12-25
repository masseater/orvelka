import { REFILL, arms, lean, type Act } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, lunge, on, twist, wide, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { SKI, scenes } from "#/motion/scenes.ts";
import { FISTS, FLEX, at, both } from "#/motion/show-kit.ts";

const MORTAR: Act = { ready: { ...lean(0.6), headX: -0.3, ...arms([-0.75, 0.35, -0.6], [-0.75, 0.35, -0.6]), pack: 1 }, kick: 2, legs: "kneel" };

const GUNSTOCK: Strike = {
  tool: "cannonL", lead: "L", apart: true, swing: 4.5, wake: 12,
  wind: { ...twist(0.1, -0.85), pitch: -0.2, headX: 0.35, aimP: 1.5, ...lunge("L", 1.6, 2.6, 1.0, -1.6), ...wide, ...armR([-0.7, 1.25, -1.2]), ...armL([-0.7, 1.25, -1.2]) },
  hit: { ...twist(0, 0.7), pitch: 0.5, headX: -0.75, aimP: -0.1, ...lunge("L", 4.0, 3.8, 4.0, 2.2), ...wide, ...armR([0.8, 0.9, -0.7]), ...armL([0.8, 0.9, -0.7]) },
  after: { ...twist(0, 0.8), pitch: 0.42, headX: -0.8, aimP: -0.3, ...lunge("L", 4.0, 3.8, 4.4, 1.6), ...wide, ...armR([0.5, 1.1, -0.7]), ...armL([0.5, 1.1, -0.7]) },
};
const TURNTABLE: Strike = {
  tool: "cannonR", lead: "R", apart: true, turns: -1, swing: 5, sweep: true, reap: true, wake: 14,
  wind: { ...twist(1.1, 0.1, -0.3), pitch: 0, headX: 0, aimP: 0.42, ...lunge("R", 1.4, 2.0, 3.0, -1.0), ...wide, ...armR([-0.4, 1.2, -1.0]), ...armL([-0.4, 1.2, -1.0]) },
  hit: { ...twist(0.12, 0.35), pitch: 0.16, headX: -0.4, aimP: 0.25, ...lunge("R", 3.8, 3.6, 4.0, 2.6), ...wide, ...armR([-0.2, 1.4, -0.6]), ...armL([-0.2, 1.4, -0.6]) },
  after: { ...twist(-1.25, 0.55, 0.3), pitch: 0.22, headX: -0.45, headY: 0.6, aimP: 0, ...lunge("R", 3.8, 3.6, 4.4, 1.4), ...wide, ...armR([-0.1, 1.3, -0.7]), ...armL([-0.1, 1.3, -0.7]) },
};

export const bollard: MachineMotion = {
  style: {
    leg: 5.41, arm: 4.96, stride: 11, gait: { bob: 1, sway: 1, twist: 0, arms: 0, high: 1 }, heavy: 0.72, hover: true, gunBody: true, aimWrist: 0, knee: 1.7,
    carry: { ...armR([-0.2, 0.42, -0.75]), ...armL([-0.2, 0.42, -0.75]), gun: 1, blade: 1, rg: 0.8, lg: 0.8 },
    poses: scenes(SKI, {
      stand: { ...armR([0.12, 0.55, -0.95]), ...armL([0.12, 0.55, -0.95]), aimP: 0.12 },
      walk: { pitch: 0.14, py: -1.35, ...feet(1.5, 1.2, 1.5, -1.0, 0.2, 0.3), ...armR([0.25, 0.55, -0.9]), ...armL([0.25, 0.55, -0.9]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.3, headX: -0.3, headY: 0, ...feet(1.6, 1.4, 1.6, -1.3, 0.3, 0.35), ...armR([-1.15, 0.02, -1.4, 0.55]), ...armL([-1.15, 0.02, -1.4, -0.55]) },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.2), ...arms([-0.35, 0.5, -1.0], [-0.35, 0.5, -1.0]) }, aim: "body", kick: 2.6, legs: "wide" },
    shot: { ready: { ...lean(0.35), pitch: 0.3, headX: -0.4, ...arms([-1.35, 0.3, -0.35, 0.1], [-1.35, 0.3, -0.35, -0.1]), rg: 1.1, lg: 1.1 }, fire: { ...lean(0.02), pitch: 0.02, headX: -0.1, pz: -0.4, ...arms([-0.5, 0.9, -0.6], [-0.5, 0.9, -0.6]) }, aim: "body", kick: 2.4, legs: "charge", jab: "cannonL" },
    sub: {
    ready: { ...lean(-0.35, 0.6), ...arms([0.5, 0.7, -1.0], [-1.45, 0.9, -0.5]), pack: 1 },
    fire: { ...lean(0.2, -0.3), ...arms([-0.2, 0.8, -0.7], [0.4, 0.8, -0.7]), pack: 1 }, kick: 1.2, legs: "wide",
  },
    spshot: { ready: { ...lean(0.34), headX: -0.12, ...arms([-0.95, 0.2, -1.15], [-0.95, 0.2, -1.15]), pack: 1 }, aim: "body", kick: 0.8, legs: "kneel", shake: 1.8 },
    "spshot.side": MORTAR,
    "spshot.back": MORTAR,
    brace: { ready: { ...lean(0.4), headX: -0.15, ...arms([-0.6, 0.5, -0.9], [-0.6, 0.5, -0.9]) }, aim: "body", kick: 2.2, legs: "kneel" },
    spmelee: {
    ready: { ...lean(-0.45), ...arms([-2.5, 0.35, -0.7], [-2.5, 0.35, -0.7]), rg: 1.2, lg: 1.2 },
    fire: { ...lean(0.85), headX: -0.5, ...arms([-0.95, 0.2, -0.1], [-0.95, 0.2, -0.1]), rg: 1.2, lg: 1.2 }, legs: "brace",
  },
    "spmelee.back": {
    ready: { ...lean(0.75), headX: -0.45, ...arms([-0.45, 0.45, -0.35], [-0.45, 0.45, -0.35]), rg: -0.1, lg: -0.1, py: -0.9 },
    fire: { ...lean(-0.3), headX: -0.1, ...arms([-2.45, 0.45, -0.25], [-2.45, 0.45, -0.25]), rg: -0.1, lg: -0.1, py: 0.6 }, legs: "wide",
  },
    cs: { ready: { ...lean(0.3), headX: -0.1, ...arms([-0.6, 0.42, -0.85], [-0.6, 0.42, -0.85]) }, aim: "body", kick: 3, legs: "brace", shake: 0.6 },
    super: { ready: { ...lean(0.1), ...arms([-0.3, 0.95, -0.7], [-0.3, 0.95, -0.7]), pack: 1 }, aim: "body", kick: 0.9, legs: "kneel", shake: 0.6 },
  },
  refills: {
    main: [
    [0, {}],
    [8, { ...lean(-0.3), py: 0.3, ...arms([-2.55, 0.5, -1.35], [-2.55, 0.5, -1.35]), aimP: 0.85 }],
    [14, { ...lean(-0.42), ...arms([-2.3, 0.75, -1.8], [-2.3, 0.75, -1.8]), aimP: 0.95 }],
    [28, { ...lean(-0.38), ...arms([-2.35, 0.72, -1.75], [-2.35, 0.72, -1.75]), aimP: 0.92 }],
    [33, { ...lean(0.42), py: -1.4, ...arms([-1.35, 0.42, -0.5], [-1.35, 0.42, -0.5]), aimP: -0.1 }],
    [39, { ...lean(0.3), py: -0.9, ...arms([-1.0, 0.45, -0.7], [-1.0, 0.45, -0.7]), aimP: 0 }],
    [REFILL, {}],
  ],
  },
  strikes: {
    n: [GUNSTOCK],
    f: [on(FIST.tackle, { both: wide })],
    s: [TURNTABLE],
    b: [on(FIST.stomp, {})],
    d: [on(FIST.butt, { both: wide, wind: { ...twist(0, 0.2) }, hit: { ...twist(0, 0.5), pitch: 0.5, ...armR([-0.9, 0.3, -1.1]), ...armL([-0.9, 0.3, -1.1]) } })],
  },
  shows: (p) => ({
    enter: {
      step: [[2, 13, 30]],
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -3.6 }),
        at(22, { py: -1.2, px: 1.6, roll: -0.26, chestZ: 0.12, pitch: 0.04, headX: -0.2, headZ: 0.1, ...feet(1.9, 0.6, 2.6, 0.4, 0.4, 0.5), ...legs([0.4, 0.8], [0.7, 1.3, 0.3, 0.95, 0.3]), ...both(-0.35, 0.75, -0.8) }),
        at(32, { py: -3.7, px: 0, roll: 0, chestZ: 0, pitch: 0.26, chestX: 0.3, headX: -0.62, ...feet(2.6, 0.7, 2.6, 0.5, 0.5, 0.5), ...both(-0.85, 0.5, -0.6) }),
        at(48, { py: -2.7, px: 0, roll: 0, chestZ: 0, pitch: 0.14, chestX: 0.16, headX: -0.4, aimP: 0.25, ...feet(2.6, 0.7, 2.6, 0.5, 0.5, 0.5), ...both(-0.7, 0.62, -0.9) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -2.4, pitch: 0.2, headX: -0.4, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.9, 0.1, -1.2) }),
        at(16, { py: -2.2, pitch: 0.04, chestX: 0, headX: -0.1, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.3, 1.42, -0.12), aimP: 0 }), at(30, { py: -2.3, pitch: 0.04, headX: -0.1, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.3, 1.42, -0.12), aimP: 0 }),
        at(44, { py: -2.9, pitch: 0.06, chestX: 0.06, headX: -0.2, aimP: 0.68, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...FLEX, ...FISTS }),
        at(58, { py: -2.4, pitch: 0.02, chestX: 0, headX: -0.14, aimP: 0.62, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...FLEX, ...FISTS }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.2, ...both(-0.2, 0.4, -0.5) }), at(22, p.kneel, { py: -4, pitch: 0.34, headX: 0.1, aimP: -0.3 }),
        at(40, p.kneel, { py: -3.7, pitch: 0.3, chestX: 0.36, headX: 0.5, aimP: -0.7, ...both(-0.5, 0.26, -0.12), rg: 0.2, lg: 0.2 }),
      ],
    },
  }),
  click: 32,
};

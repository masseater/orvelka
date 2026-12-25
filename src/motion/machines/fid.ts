import { jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, DRIVE, FIST, THRUST, air, flash, linger, lunge, on, twist, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { DART, scenes } from "#/motion/scenes.ts";
import { at, hold } from "#/motion/show-kit.ts";

const SHEATHE: Strike = {
  tool: "blade", lead: "L", apart: true, about: true, swing: 7,
  wind: { ...twist(0.55, 0.3), pitch: 0.12, headX: -0.5, ...lunge("L", 2.4, 3.0, 3.6, 0), ...air("L", [1.2, 1.5, 0.3, 0.2], [-0.4, 0.9, 0.9, 0.24]), ...armL([-1.5, 0.35, -0.5, -0.2]), lg: -0.2 },
  hit: { ...twist(-0.75, 0.55), pitch: 0.18, headX: 0.3, ...lunge("L", 2.8, 3.4, 4.6, 0.4), ...air("L", [1.4, 1.8, 0.3, 0.2], [-0.4, 1.1, 0.9, 0.24]), ...armL([0.5, 0.5, -1.9, 0.3]), lg: 1.2 },
  after: { ...twist(-0.6, 0.45), pitch: 0.16, headX: 0.34, ...lunge("L", 2.8, 3.4, 4.4, 0.4), ...air("L", [1.3, 1.6, 0.3, 0.2], [-0.4, 1.0, 0.9, 0.24]), ...armL([0.45, 0.5, -1.85, 0.3]), lg: 1.2 },
  arc: { tilt: 0.5, hand: [0.9, -1.5], edge: [1.7, -2.3], cross: -1.2 },
  poise: true,
};

export const fid: MachineMotion = {
  style: {
    leg: 8.55, arm: 5.65, stride: 13.5, gait: { bob: 0.5, sway: 0.5, twist: 1.2, arms: 0.7, high: 0.9 }, heavy: 1.1, hover: false, gunBody: false, aimWrist: -1.35, grasp: -1.6,
    wield: {
      reach: 6.1, always: true,
      keel: {
        rest: { h: [-3.9, -0.4, -0.6], d: [-0.22, -0.32, -0.92], e: [0, -1, 0.3] },
        trail: { h: [-4.4, -0.2, -1.6], d: [-0.3, 0.12, -0.94], e: [0, -1, 0] },
        lift: { h: [-4.8, 0.4, -0.6], d: [-0.42, 0.42, -0.8], e: [0, -1, -0.3] },
        side: { h: [-4.6, 0.6, 0.4], d: [-0.55, 0.5, -0.66], e: [0, -1, -0.4] },
      },
    },
    carry: { ...armR([0.1, 0.34, -0.8]), ...armL([-0.1, 0.32, -0.95]), blade: 1, rg: 1, lg: 0.5 },
    poses: scenes(DART, {
      stand: { yaw: -0.62, waistY: 0.12, chestY: 0.24, waistX: 0.08, chestX: 0.12, py: -1.6, ...feet(0.95, 2.6, 0.95, -2.0, 0.05, 0.95), ...armL([-0.75, 0.2, -0.95]) },
      walk: { pitch: 0.24, chestX: 0.08, py: -1.0, ...armL([-0.1, 0.3, -1.1]) },
      dash: { ...armL([1.05, 0.36, -0.1]) },
      cruise: { ...armL([0.95, 0.4, -0.15]) },
      push: { roll: 0.1, ...armL([0.3, 0.7, -0.3]) },
      rise: { roll: 0.08, chestY: 0.3, ...legs([1.15, 1.8, 0.7, 0.08], [-0.1, 0.35, 0.95, 0.1]), ...armL([-0.6, 0.6, -0.9]) },
      float: { ...legs([1.0, 1.5, 0.5, 0.14], [-0.3, 1.0, 0.8, 0.16]), ...armL([-0.9, 0.9, -0.5]) },
      reach: { ...armL([-0.7, 0.8, -0.4]) },
      land: { py: -3.9, chestY: 0.45, roll: -0.08, ...feet(1.6, 2.4, 1.0, -1.5, 0.35, 0.7, 0.8), ...armL([-0.7, 0.5, -0.2]), lg: -0.2 },
      kneel: { py: -4.3, chestY: 0.5, roll: -0.12, ...feet(2.6, 2.4, 0.9, -1.4, 0.5, 0.6, 1.1), ...armL([-0.8, 0.35, -0.1]), lg: -0.2 },
      guard: { ...armL([-1.3, 0.1, -1.0, 0.2]) },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.1, 0.8), ...armL([-1.0, 0.6, -2.0, 0.2]) }, fire: { ...lean(0.2, -0.6), ...armL([-1.55, 0.25, -0.05, 0.1]) }, legs: "none" },
    shot: jab("palm", "L", { kick: 1.6, pump: 1.15, ready: { ...lean(0.4), rx: 0.65, rz: 0.5, re: -0.8 }, fire: { ...lean(-0.1, 0.8), rx: 0.6, rz: 0.8, re: -0.5 } }),
    sub: { ready: { ...lean(0.2, 1.1), ...armL([-1.7, 0.4, -1.8, 0.3]) }, fire: { ...lean(0.45, -0.9), pitch: 0.15, ...armL([-1.3, 0.15, -0.05, -0.15]) }, legs: "charge" },
    spshot: { ready: { ...lean(0.5, 0.9), headX: -0.2, ...armL([-0.5, -0.05, -1.95, -0.6]) }, fire: { ...lean(-0.15, -0.9), ...armL([-1.35, 1.2, -0.04, 0.3]), lg: -0.2 }, legs: "charge" },
    "spshot.back": { ready: { ...lean(0.25, -0.7), pitch: 0.08, ...armL([-1.5, 0.55, -0.1, 0.35]), lg: 1.2 }, fire: { ...lean(-0.3, 1.05), pitch: -0.1, ...armL([0.85, 0.75, -1.15]), lg: 1.2 }, legs: "charge", whirl: [1, 2, 20] },
    spmelee: { ready: { ...lean(0.34), pitch: 0.92, headX: -1, ...feet(0.7, 3.5, 0.8, -5, 0.05, 0.2, 0.92), py: -4.5, ...armL([1.05, 0.45, -0.2]) }, legs: "charge", slip: 0.4 },
    "spmelee.back": { ready: { ...lean(0.5), headX: 0.1, ...armL([-0.6, 0.35, -1.6]) }, legs: "leap", slip: 0.3, flip: -1 },
    cs: { ready: { ...lean(0.05, -0.8), ...armL([-1.3, 0.3, -0.4]) }, aim: "R", lead: -0.5, kick: 1.8, legs: "brace", point: true },
  },
  strikes: {
    n: [
    on(BASE.kesa, { arc: { tilt: 0.6 }, swing: 4, wind: { ...armL([-0.9, 0.6, -0.8]) } }),
    on(BASE.gyaku, { arc: { tilt: -0.2 }, swing: 4 }),
    on(BASE.dou, { arc: { tilt: 0.24 }, swing: 4, trick: "spin" }),
    on(flash(1, 0.3), {}),
    on(flash(-1, -0.25), { trick: "barrel" }),
    on(flash(1), linger(1)),
  ],
    f: [
    on(BASE.tsuki, { swing: 4 }),
    on(THRUST, { trick: "barrel" }),
    on(THRUST, { ...linger(-1), hit: { ...DRIVE("L"), pitch: 1.2 } }),
  ],
    s: [
    on(BASE.dou, { arc: { tilt: 0.3 }, swing: 4, hit: { py: -4.0 } }),
    on(BASE.gyaku, { arc: { tilt: -0.1 }, swing: 4, trick: "spin" }),
    on(BASE.gyaku, { arc: { tilt: 0.42 }, swing: 4, trick: "spin" }),
    on(BASE.kaeshi, { arc: { tilt: -0.7 }, swing: 4 }),
    on(flash(1, 0.2), linger(1)),
  ],
    b: [on(BASE.age, { flip: -1, trick: "none", arc: { hand: [0.3, -2.2], cross: 0.2 }, hit: { py: 0.8 } })],
    d: [flash(1, -0.1), on(flash(-1, 0.2), linger(-1))],
    rush: [flash(1, 0.24), flash(-1, -0.2), flash(1, -0.36), flash(-1, 0.32), flash(1, 0.05), SHEATHE],
    super: [
    flash(1, -0.75),
    on(flash(-1, -0.7), { trick: "barrel" }),
    flash(1, -0.5),
    on(flash(-1, -0.85), { trick: "barrel" }),
    flash(1, -0.3),
    on(BASE.kabuto, {
      flip: 1, swing: 4, poise: true,
      wind: { ...twist(-0.2, -0.7), pitch: 0.5, headX: -0.5, ...legs([0.9, 1.7, 0.6, 0.14], [0.1, 1.5, 0.9, 0.14]) },
      hit: { ...twist(0.1, 0.7), pitch: 1.0, headX: -0.7, py: -2.4, ...legs([0.1, 0.5, 1.0, 0.1], [-0.3, 0.9, 1.0, 0.12]), ...armL([1.2, 0.8, -0.2]) },
      after: { ...lunge("L", 3.4, 3.4, 4.8, 1.0), ...air("L", [1.4, 1.7, 0.3, 0.2], [-0.4, 1.1, 0.9, 0.24]), ...twist(0.1, 0.6), pitch: 0.3, headX: -0.4, ...armL([1.05, 0.9, -0.3]) },
      arc: { tilt: 1.45, hand: [-1.5, 1.4] },
    }),
  ],
    lift: [on(FIST.high, { trick: "none", lead: "L", wind: { py: -4.0, ...twist(-0.35, 0.9) }, hit: { py: 1.2, pz: 2.6, ...legs([-0.2, 0.9, 0.9, 0.1], [1.6, 0.05, 0.7, 0.05]) } })],
    pass: [on(flash(1), linger(1))],
  },
  might: {
    drop: { strike: on(BASE.kabuto, { flip: 1, swing: 4, wind: { py: 0.4 }, hit: { py: -4.4, pz: 1.6, ...armL([1.2, 0.8, -0.2]) } }) },
  },
  shows: (p) => ({
    enter: {
      firm: [12, 34],
      R: [[0, hold([-4.4, 0.8, -0.6], [-0.42, 0.7, -0.6])], [14, hold([-4.2, 0.6, 3.2], [0, 1, 0], [1, 0, 0])], [32, hold([-4, 0.9, 3.4], [0, 1, 0], [1, 0, 0])], [41, hold([-4.7, 2.2, -0.6], [-0.56, 0.62, -0.55], [-0.4, -0.76, -0.5])]],
      keys: [
        at(0, p.kneel, { twirl: 0 }), at(10, p.kneel, { py: -4.6, twirl: 0 }),
        at(24, { py: -1.6, yaw: -0.4, chestY: 0.2, chestX: 0.06, headX: -0.1, twirl: Math.PI * 2, ...feet(1, 2.4, 1, -2, 0.05, 0.9), ...armL([0.6, 0.6, -0.5]) }), at(33, { twirl: Math.PI * 4, py: -1.8, yaw: -0.5, chestY: 0.24, headX: -0.1, ...feet(1, 2.8, 1, -2.3, 0.05, 0.9), ...armL([0.4, 0.5, -0.8]) }),
        at(42, { py: -3, yaw: -0.66, waistX: 0.1, chestX: 0.16, chestY: 0.36, headX: -0.2, headY: 0.1, twirl: Math.PI * 4, ...feet(1, 3, 1, -2.4, 0.05, 0.95), ...armL([-1.35, 0.16, -0.35]), lg: 0.1 }),
        at(54, { py: -2.6, yaw: -0.64, waistX: 0.08, chestX: 0.12, chestY: 0.34, headX: -0.16, headY: 0.1, twirl: Math.PI * 4, ...feet(1, 3, 1, -2.4, 0.05, 0.95), ...armL([-1.25, 0.16, -0.5]), lg: 0.1 }),
      ],
    },
    win: {
      firm: [0, 30],
      R: [[0, hold([-3.8, 1.2, 3.4], [0, 1, 0], [1, 0, 0])], [28, hold([-4, 1.4, 3.2], [0, 1, 0], [1, 0, 0])], [36, hold([-4.8, 0.6, -0.4], [-0.3, 0.7, -0.64], [0, -0.7, -0.7])], [42, hold([-3.6, -0.6, -3], [0.5, 0.82, -0.2], [0, 0.2, -1])]],
      keys: [
        at(0, { py: -1.6, yaw: -0.3, twirl: 0, ...feet(0.9, 1.6, 0.9, -1.4, 0.05, 0.8), ...armL([0.3, 0.5, -0.8]) }), at(28, { py: -1.1, yaw: -0.3, twirl: Math.PI * 6, chestX: 0, ...feet(0.8, 1.3, 0.8, -1.2, 0.05, 0.8), ...armL([0.2, 0.5, -0.8]) }),
        at(42, { py: -1.9, yaw: -0.74, waistX: 0.06, chestX: 0.12, chestY: 0.1, headX: -0.06, headY: 0.55, twirl: Math.PI * 6, ...feet(0.75, 1.3, 0.75, -1.3, 0.05, 0.9), ...armL([-1.15, -0.02, -1.85]), lt: -0.3, lg: 0.1 }),
        at(56, { py: -1.4, yaw: -0.72, waistX: 0.04, chestX: 0.08, chestY: 0.1, headX: -0.06, headY: 0.52, twirl: Math.PI * 6, ...feet(0.75, 1.3, 0.75, -1.3, 0.05, 0.9), ...armL([-1.12, -0.02, -1.8]), lt: -0.3, lg: 0.1 }),
      ],
    },
    lose: {
      sunk: 3,
      R: [[0, hold([-4.2, 0.2, 2.6], [-0.3, -0.6, 0.7])], [20, hold([-2.6, 0.6, 4.2], [-0.05, -1, 0.1], [0, 0, -1])]],
      keys: [
        at(0, { py: -2, chestX: 0.3 }), at(24, p.kneel, { py: -4.7, chestX: 0.5, chestY: 0.1, headX: 0.2 }),
        at(42, p.kneel, { py: -4.4, chestX: 0.44, chestY: 0.12, headX: 0.52, headZ: -0.14, ...armL([-0.25, 0.26, -0.2]), lg: 0.2 }),
      ],
    },
  }),
  click: 41,
};

import { FREE, REFILL, SUPPORT, arms, jab, lean } from "#/motion/action-kit.ts";
import { ease } from "#/motion/keyframes.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { COIL, FIST, LOOSE, air, lunge, on, twist } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { DART, scenes } from "#/motion/scenes.ts";
import { at } from "#/motion/show-kit.ts";

export const kedge: MachineMotion = {
  style: {
    leg: 7.2, arm: 4.75, stride: 11, gait: { bob: 0.9, sway: 0.7, twist: 0.7, arms: 0.4, high: 0.9 }, heavy: 1.12, hover: false, gunBody: false, aimWrist: 0,
    carry: { ...armR([-0.42, 0.2, -1.15, 0, 0.2]), ...armL([0.05, 0.3, -0.75]), gun: 1, rg: 1, lg: 0.5 },
    poses: scenes(DART, {
      stand: { yaw: 0.3, waistX: 0.16, chestX: 0.26, waistY: -0.08, chestY: -0.16, py: -1.1, ...feet(0.85, -0.9, 0.7, 1.0, 0.5, 0.1), ...armR([-0.42, 0.12, -1.05, 0, 0.35]), hold: 1 },
      walk: { pitch: 0.16, chestX: 0.2, waistX: 0.1, ...armR([-0.42, 0.14, -1.05, 0, 0.3]), hold: 1 },
      dash: { pitch: 1.16, ...armR([-0.2, 0.26, -1.5]), ...armL([0.85, 0.34, -0.2]) },
      cruise: { pitch: 0.94, ...armR([-0.25, 0.26, -1.55]), ...armL([0.7, 0.36, -0.35]) },
      push: { ...armR([0.2, 0.24, -0.9]) },
      rise: { ...legs([0.75, 1.5, 0.6, 0.12], [0.5, 1.2, 0.8, 0.12]), ...armR([0, 0.34, -1.1]), ...armL([0.3, 0.6, -0.4]) },
      float: { ...legs([0.7, 1.2, 0.4, 0.2], [0.1, 0.9, 0.6, 0.2]), ...armR([-0.3, 0.6, -1.0]), ...armL([-0.6, 0.9, -0.4]) },
      land: { py: -3.4, ...feet(1.0, -1.6, 1.0, 1.9, 0.6, 0.15, 0, 0.4), chestY: -0.2, ...armR([-0.1, 0.5, -1.1]), ...armL([0.5, 0.8, -0.3]) },
      kneel: { py: -3.9, chestY: -0.2, ...feet(0.9, -2.4, 0.9, 2.2, 0.4, 0.15, 0, 1.0), ...armR([0.1, 0.6, -0.8]), ...armL([-0.7, 0.35, -0.25]) },
      guard: { py: -1.8, waistY: 0.3, chestY: 0.4, headY: -0.6, ...feet(0.9, -1.8, 0.8, 1.7, 0.6, 0.1, 0, 0.3), ...armR([-1.2, 0.1, -1.3, 0.5]), ...armL([-0.9, 0.2, -1.6, -0.3]) },
    }),
  },
  acts: {
    "main.a": { ready: { ...FREE }, aim: "R", lead: 0.1, kick: 0.45, legs: "none" },
    "main.b": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.4, legs: "kneel" },
    volley: jab("gun", "R", { kick: 0.7, pump: 0.16, shake: 0.9, ready: { ...armL([-1.1, -0.02, -1.0, -0.5]) } }),
    slug: jab("gunLong", "R", { kick: 2.2, ready: { ...armL([-0.95, 0, -1.05, -0.5]) } }),
    second: { ready: { ...lean(-0.15), ...SUPPORT, pitch: -0.05 }, fire: { ...lean(0.12), pitch: 0.04 }, aim: "R", two: true, kick: 3.6, legs: "kneel" },
    "sub.a": {
    ready: { ...lean(0.4, 0.4), ...arms([0.3, 0.35, -1.0], [0.4, 0.3, -1.5]) },
    fire: { ...lean(-0.1, -0.6), ...arms([0.35, 0.45, -0.9], [-1.25, 0.9, -0.15, 0.2]), lg: -0.3 }, legs: "stand",
  },
    "sub.b": { ready: { ...lean(0.2), ...SUPPORT }, aim: "R", two: true, kick: 2.8, legs: "brace" },
    spshot: {
    ready: { ...lean(-0.3), headX: 0.1, py: -1.2, ...arms([-1.4, 0.08, -0.12], [-1.4, 0.08, -0.12]), rg: 1.1, lg: 1.1 },
    fire: { ...lean(-0.5), headX: -0.35, py: 0.4, ...arms([-2.75, 0.35, -0.08], [-2.75, 0.35, -0.08]), rg: -0.2, lg: -0.2 }, legs: "wide", whirl: [1, 3, 23],
  },
    "spshot.back": {
    ready: { ...lean(0.1, 0.7), ...arms([0.2, 0.35, -1.0], [0.35, 0.45, -1.6, 0.2]) },
    fire: { ...lean(0.2, -0.45), ...arms([0.45, 0.4, -0.9], [-1.65, 0.08, -0.04]) }, legs: "charge",
  },
    spmelee: { ready: { ...lean(0.35), headX: 0.25, ...arms([-0.75, 0.05, -1.75, 0.3], [-0.85, 0.02, -1.65, -0.35]), pack: 1 }, legs: "stand" },
    cs: { ready: { ...lean(0.15), ...armL([-0.6, 0.2, -1.7]), rx: 0.2 }, fire: { ...lean(-0.3, 0.15), headX: -0.2, ...armL([-2.75, 0.3, -0.12]), lg: 1.2, rx: 0.35 }, legs: "stand" },
    super: { ready: { ...lean(0.55), headX: 0.2, ...arms([-0.6, 0.1, -1.7], [-0.6, 0.1, -1.7]) }, fire: { ...lean(-0.5), headX: -0.3, ...arms([-0.2, 1.05, -0.3], [-2.75, 0.4, -0.08]), lg: 1.2 }, legs: "brace" },
  },
  refills: {
    "main.b": [
    [0, {}],
    [7, { ...lean(-0.1, 0.42), ...arms([-0.62, 0.28, -1.95, 0.3], [-1.15, -0.05, -1.5, -0.45]) }],
    [12, { ...lean(-0.22, 0.3), ...arms([-0.62, 0.28, -2.0, 0.3], [-0.55, 0.12, -2.0, -0.35]) }],
    [21, { ...lean(-0.05, 0.6), ...arms([-0.66, 0.26, -1.95, 0.3], [0.7, 0.42, -0.85]) }],
    [31, { ...lean(-0.12, 0.36), ...arms([-0.62, 0.28, -1.95, 0.3], [-1.12, -0.05, -1.5, -0.45]) }],
    [35, { ...lean(0.14, 0.2), ...arms([-0.85, 0.25, -1.6, 0.25], [-1.35, 0, -1.1, -0.4]) }],
    [REFILL, {}],
  ],
  },
  strikes: {
    n: [on(FIST.hook, {
    poise: true, moor: ["L"],
    after: { ...twist(-0.45, -0.45, 0.24), pitch: -0.34, roll: 0.46, headX: 0.1, headY: 0.3, ...legs([0.9, 0.7, 0.6, 0.3], [0.25, 0.5, 0.9, 0.36]), ...armL([-1.6, 0.3, -0.08, -0.2]), ...armR([0.3, 1.35, -0.4]), lg: 1.2 },
  })],
    f: [{
    tool: "fistL", lead: "L", moor: ["L"], apart: true, poise: true, trick: "none", swing: 6,
    wind: { ...twist(0.95, 0.1), ...COIL("L"), pz: -1.0, ...armL([0.9, 0.35, -1.7]), ...armR([-1.2, 0.3, -0.8]), lg: 1.2 },
    hit: { ...twist(-0.8, 0.45), pitch: 0.42, headX: 0.15, ...lunge("L", 3.2, 3.0, 2.4, 1.2), ...air("L", [1.7, 1.9, 0.3, 0.14], [0.35, 1.5, 0.8, 0.2]), ...armL([-1.2, 0.05, -0.04, 0.3]), ...armR([0.7, 0.6, -0.7]), lg: 1.2 },
    after: { ...twist(0.55, -0.4, 0.1), pitch: 0.12, headX: 0.4, headY: 0.4, ...legs([-0.35, 0.5, 1.0, 0.16], [0.2, 1.1, 0.9, 0.24]), ...armL([0.95, 0.45, -0.06]), ...armR([-1.7, 0.7, -0.4]), lg: 1.2 },
  }],
    s: [{
    tool: "fistR", lead: "L", lash: true, sweep: true, apart: true, poise: true, swing: 8,
    wind: { ...twist(-0.7, -0.1, 0.1), ...COIL("L"), py: -2.6, ...armR([-1.9, 0.9, -1.2]), ...armL([-0.9, 0.9, -0.5]), rg: 1.2 },
    hit: { ...twist(0.1, -0.16), pitch: -0.04, headX: 0.12, ...lunge("L", 2.8, 2.8, 2.6), ...air("L", [0.7, 0.9, 0.5, 0.26], [-0.3, 0.8, 0.9, 0.26]), ...armR([-2.95, 0.3, -0.12]), ...armL([-0.4, 1.35, -0.5]), rg: 1.2 },
    after: { ...twist(-0.7, 0.3, -0.12), pitch: 0.12, headX: -0.1, ...LOOSE("L"), py: -3.2, ...armR([-1.2, 0.4, -1.5, 0.3]), ...armL([-0.2, 1.1, -0.7]), rg: 1.2 },
  }],
    b: [FIST.high],
    d: [FIST.flying],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -4.2 }),
        at(22, { py: -1.6, yaw: 0.26, chestX: 0.2, waistX: 0.1, headX: -0.2, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-0.7, 0.14, -1.3, 0, 0.3]) }),
        at(32, { py: -0.7, yaw: 0.2, chestX: 0, waistX: 0, headX: 0.08, headZ: -0.12, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-1.2, 0.1, -1.55]) }),
        at(38, { py: -1.2, yaw: 0.2, chestX: 0.1, chestY: -0.14, headX: 0.1, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-1.05, 0.12, -1.7]) }),
        at(52, { py: -0.8, yaw: 0.2, chestX: 0.02, waistX: 0.04, headX: -0.16, hold: 0, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-0.86, 0.36, -2.28]), ...armL([0.2, 0.55, -0.5]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.2, hold: 0, ...armR([-0.86, 0.36, -2.28]), ...armL([-0.6, 0.4, -1.2]) }),
        at(14, { py: -0.4, yaw: 0.14, chestX: -0.1, waistX: 0, chestZ: 0.12, headX: -0.2, headZ: 0.16, hold: 0, ...feet(0.8, -0.4, 0.8, 0.6, 0.4, 0.2), ...armR([-0.86, 0.36, -2.28]), ...armL([-2.95, 0.32, -0.3]), lg: -0.3 }),
        at(30, { py: -0.6, yaw: 0.14, chestX: -0.06, waistX: 0, chestZ: 0.1, headX: -0.16, headZ: 0.14, hold: 0, ...feet(0.8, -0.4, 0.8, 0.6, 0.4, 0.2), ...armR([-0.86, 0.36, -2.28]), ...armL([-2.95, 0.32, -0.3]), lg: -0.3 }),
      ],
      live: (q, t) => {
        const k = ease((t - 12) / 8);
        const wave = Math.sin(t * 0.2);
        q.lz += 0.3 * wave * k;
        q.le -= 0.14 * wave * k;
        q.lw += 0.2 * Math.sin(t * 0.2 - 0.8) * k;
        q.py += 0.14 * Math.abs(Math.sin(t * 0.1)) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.3, hold: 0 }), at(22, { py: -4.6, yaw: 0, pitch: 0.1, waistX: 0.3, chestX: 0.5, headX: 0.2, hold: 0, ...feet(1, 1.4, 0.9, 1, 0.3, 0.3, 0.5, 0.5), ...armR([-0.9, 0.16, -0.5]), ...armL([-0.9, 0.16, -0.7]) }),
        at(40, { py: -4.5, yaw: 0, pitch: 0.08, waistX: 0.3, chestX: 0.46, headX: 0.55, hold: 0, ...feet(1, 1.4, 0.9, 1, 0.3, 0.3, 0.5, 0.5), ...armR([-0.72, 0.18, -0.3]), ...armL([-1.05, 0.1, -1.1]), lg: 0.3 }),
      ],
    },
  }),
  click: 38,
};

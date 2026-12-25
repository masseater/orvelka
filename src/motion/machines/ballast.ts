import { arms, jab, lean } from "#/motion/action-kit.ts";
import type { Heft } from "#/motion/lead.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, lunge, mirrored, on, twist, wide, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { SKI, scenes } from "#/motion/scenes.ts";
import { at, both } from "#/motion/show-kit.ts";

const FISTS: Heft = { R: "fist", L: "fist" };
const MAULS: Heft = { R: "maulZ", L: "maulZ" };

const BOULDER: Strike = on(FIST.hammer, {
  heft: MAULS, sweep: true, heat: 0.3, wheel: 1,
  rise: { ...twist(0, -0.2), pitch: -0.05, headX: 0.1, ...legs([0.15, 0.35, 0.9, 0.5], [0.15, 0.35, 0.9, 0.5]), ...armR([-0.2, 1.75, -0.12]), ...armL([-0.2, 1.75, -0.12]), rg: 1.2, lg: 1.2 },
  wind: { ...twist(0, -0.75), pitch: -0.3, headX: 0.1, ...legs([0.7, 1.9, 0.7, 0.2], [0.5, 1.9, 0.7, 0.2]), ...armR([-3.0, 0.25, -0.85]), ...armL([-3.0, 0.25, -0.85]), rg: 1.2, lg: 1.2 },
  hit: { ...twist(0, 0.75), pitch: 0.6, headX: -0.85, ...legs([1.1, 1.5, 0.3, 0.26], [0.7, 1.4, 0.6, 0.22]), py: -3.6, pz: 1.4, ...armR([-1.0, 0.12, -0.12]), ...armL([-1.0, 0.12, -0.12]), rg: 1.2, lg: 1.2 },
  after: { ...feet(1.9, 1.4, 1.9, -1.2, 0.3, 0.45, 0.2), ...twist(0, 0.7), py: -4.4, pitch: 0.42, headX: -0.85, ...armR([-0.75, 0.35, -0.2]), ...armL([-0.75, 0.35, -0.2]), rg: 1, lg: 1 },
});

const DROP: Strike = on(FIST.stomp, {
  apart: true, heat: 0.3,
  wind: { ...twist(0, 0.45), pitch: 0.08, headX: 0.3, py: 0.4, pz: 0, ...legs([1.7, 2.0, 0.5, 0.02], [1.65, 2.0, 0.5, 0.02]), ...armR([-0.6, 0.9, -1.2]), ...armL([-0.6, 0.9, -1.2]) },
  hit: { ...twist(0, 0.1), pitch: -0.1, headX: -0.5, py: 0.5, pz: 0.4, ...legs([0.34, 0.14, -0.2, -0.02, 0], [0.34, 0.14, -0.2, -0.02, 0]), ...armR([-2.2, 0.75, -0.7]), ...armL([-2.2, 0.75, -0.7]) },
  after: { ...feet(1.7, 1.0, 1.7, -1.0, 0.35, 0.4, 0.2), ...twist(0, 0.75), py: -4.4, pz: 0.2, pitch: 0.24, headX: -0.7, ...armR([-0.35, 1.15, -0.5]), ...armL([-0.35, 1.15, -0.5]) },
});

export const ballast: MachineMotion = {
  style: {
    leg: 7.05, arm: 4.9, stride: 11, gait: { bob: 1.3, sway: 1.5, twist: 0.6, arms: 0.2, high: 0.95 }, heavy: 0.86, hover: false, gunBody: false, aimWrist: 0, twin: true, curl: 0.2, heel: 0.35,
    carry: { ...armR([-0.46, 0.36, -1.06]), ...armL([-0.46, 0.36, -1.06]), gun: 1, rg: 1, lg: 1 },
    poses: scenes(SKI, {
      stand: { yaw: 0.16, waistX: 0.14, chestX: 0.18, headX: -0.26, py: -1.0, ...feet(1.25, 1.3, 1.2, -1.2, 0.2, 0.5), ...armR([-0.5, 0.36, -1.02]), ...armL([-0.62, 0.34, -0.94]) },
      walk: { pitch: 0.14, waistX: 0.1, chestX: 0.16, headX: -0.22, py: -0.95, ...feet(0.85, 0, 0.85, 0, 0.16, 0.2), ...armR([-0.46, 0.36, -1.04]), ...armL([-0.46, 0.36, -1.04]) },
      dash: { pitch: 0.72, waistX: 0.1, chestX: 0.06, headX: -0.64, ...legs([0.8, 1.6, 0.4, 0.2, 0.16], [0.05, 0.9, 0.9, 0.2, 0.16]), ...armR([0.1, 0.5, -1.45]), ...armL([0.1, 0.5, -1.45]) },
      cruise: { pitch: 0.52, waistX: 0.08, chestX: 0.06, headX: -0.5, ...legs([0.7, 1.3, 0.4, 0.2, 0.16], [0.1, 0.8, 0.8, 0.2, 0.16]), ...armR([-0.05, 0.48, -1.4]), ...armL([-0.05, 0.48, -1.4]) },
      rise: { ...armR([0.0, 0.5, -1.2]), ...armL([0.0, 0.5, -1.2]) },
      float: { ...armR([-0.35, 0.8, -1.0]), ...armL([-0.35, 0.8, -1.0]) },
      reach: { ...armR([-0.3, 0.95, -0.9]), ...armL([-0.3, 0.95, -0.9]) },
      brake: { ...armR([-0.7, 0.6, -1.0]), ...armL([-0.7, 0.6, -1.0]) },
      land: { py: -3.2, ...feet(1.6, 1.6, 1.5, -1.5, 0.3, 0.5, 0.3), ...armR([-0.15, 0.85, -1.1]), ...armL([-0.15, 0.85, -1.1]) },
      kneel: { ...feet(1.5, 2.0, 1.4, -2.1, 0.3, 0.5, 0.8), ...armR([-0.5, 0.5, -0.5]), ...armL([-0.5, 0.5, -0.5]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.3, headX: -0.3, headY: 0, ...feet(1.3, 1.5, 1.3, -1.5, 0.2, 0.45, 0.2), ...armR([-1.2, 0.06, -1.5, 0.45]), ...armL([-1.2, 0.06, -1.5, -0.45]) },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.14), headX: -0.1 }, aim: "both", bend: 0.55, kick: 1, legs: "none" },
    "main.aft": { ready: { ...lean(0.28), headX: -0.2 }, aim: "both", bend: 0.72, kick: 0.5, legs: "none" },
    "main.light": { ready: { ...lean(-0.08), headX: 0.05 }, aim: "both", bend: 0.36, kick: 1.9, legs: "none" },
    "fly.main": { ready: {}, kick: 1.1, legs: "none" },
    sub: { ready: { ...lean(0.24), headX: -0.2 }, aim: "both", bend: 0.4, fan: [0.52, 12, 30], kick: 1.3, legs: "wide" },
    shot: jab("gunR", "R", { kick: 2.2, heft: { R: "plug" }, ready: { ...armL([0.35, 0.55, -1.2]) } }),
    spshot: {
    ready: { ...lean(-0.1, 0.1, 0.1), px: 0.75, roll: 0.13, headX: 0.05, ...arms([-0.75, 1.0, -0.95], [-0.75, 1.0, -0.95]) },
    fire: { ...lean(0.12, -0.1, -0.12), px: -0.75, roll: -0.13, headX: -0.1, ...arms([-0.55, 1.2, -0.8], [-0.55, 1.2, -0.8]) }, legs: "wide",
  },
    "spshot.back": {
    ready: { ...lean(0.12, -0.55), headX: 0, ...arms([-0.25, 1.35, -0.3], [-0.25, 1.35, -0.3]) },
    fire: { ...lean(0.34, 0.3), headX: -0.3, ...arms([-1.25, 0.75, -0.3], [-1.25, 0.75, -0.3]) }, legs: "wide", whirl: [1, 1, 14],
  },
    spmelee: {
    ready: { ...lean(-0.3), pitch: -0.1, headX: -0.05, ...arms([0.75, 0.3, -1.35], [0.75, 0.3, -1.35]), rg: 1.1, lg: 1.1 },
    fire: { ...lean(0.08), pitch: 0.72, headX: -0.7, ...arms([-2.36, 0.08, -0.08], [-2.36, 0.08, -0.08]), rg: 1.1, lg: 1.1 }, legs: "charge", slip: 0.7, late: -5, heft: { R: "fist", L: "fist" },
  },
    cs: {
    ready: { ...lean(-0.4, -0.6), headX: 0.15, ...arms([-2.75, 0.35, -1.15], [-1.3, 0.2, -0.35]) },
    fire: { ...lean(0.6, 0.5), pitch: 0.16, headX: -0.4, ...arms([-1.0, 0.02, -0.12], [0.5, 0.7, -0.8]) }, legs: "brace", heft: { R: "plug" },
  },
    super: {
    wind: { ...lean(0.05), headX: 0, ...arms([-0.1, 1.5, -0.12], [-0.1, 1.5, -0.12]) },
    ready: { ...lean(-0.35), headX: -0.25, ...arms([-2.75, 0.55, -0.1], [-2.75, 0.55, -0.1]) },
    fire: { ...lean(0.6), headX: -0.45, ...arms([-1.0, 0.35, -0.15], [-1.0, 0.35, -0.15]) }, legs: "wide", whirl: [2, 1, 21], late: 18,
  },
  },
  strikes: {
    n: [
    on(FIST.straight, { heft: FISTS, both: wide }),
    on(FIST.hook, { heft: FISTS, both: wide, trick: "none", hit: { ...twist(-1.15, 0.35, 0.25), roll: 0.2, ...armL([-1.45, 0.12, -0.55, -0.5]) } }),
    on(mirrored(FIST.hook), { heft: FISTS, both: wide, wind: { ...twist(-1.25, 0.1, 0.1) }, hit: { ...twist(1.2, 0.4, -0.25), roll: -0.24, ...lunge("R", 4.2, 3.8, 3.4, 1.6) } }),
  ],
    f: [on(FIST.straight, { heft: FISTS, both: wide, wind: { ...twist(-1.3, -0.05, 0.1), py: -2.8, pz: -1.7, pitch: -0.1, ...armR([1.05, 0.4, -1.7, 0.1]) }, hit: { ...twist(1.1, 0.45), pitch: 0.36, ...lunge("R", 4.2, 3.8, 3.2, 2.0) } })],
    s: [
    on(FIST.swat, { heft: { R: "maulX" }, both: wide, wind: { ...twist(-1.25, 0.15, 0.1), py: -2.4 }, hit: { ...twist(1.0, 0.35, -0.2), py: -2.8 } }),
    on(mirrored(FIST.swat), { heft: { L: "maulX" }, both: wide, wind: { ...twist(1.25, 0.15, -0.1), py: -2.4 }, hit: { ...twist(-1.0, 0.35, 0.2), py: -2.8 } }),
    on(BOULDER, { flip: 1 }),
  ],
    d: [on(FIST.swat, { apart: true, heft: { R: "maulX" }, wind: { ...twist(-1.3, 0.35), pitch: 0.36, headX: -0.4, py: -2.6, ...armR([-0.2, 1.2, -0.35]) }, hit: { ...twist(1.05, 0.45, -0.22), pitch: 0.42, headX: -0.3, ...lunge("R", 3.6, 3.6, 3.2, 1.0) } })],
    lift: [on(FIST.upper, {
    heft: MAULS, sweep: true, swing: 6,
    wind: { ...twist(0, 1.0), pitch: 0.3, headX: -0.6, py: -3.8, ...armR([0.75, 0.25, -0.3]), ...armL([0.75, 0.25, -0.3]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, -0.7), pitch: -0.14, headX: 0.15, ...armR([-2.6, 0.16, -0.12]), ...armL([-2.6, 0.16, -0.12]), rg: 1.2, lg: 1.2 },
  })],
  },
  might: {
    b: { strike: BOULDER },
    "fly.melee": { strike: DROP },
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -3.9, chestX: 0.44 }),
        at(20, { py: -2.4, yaw: 0.1, waistX: 0.1, chestX: 0.24, headX: -0.3, ...feet(1.5, 1.4, 1.5, -1.3, 0.25, 0.45), ...both(-0.1, 0.9, -1.5) }),
        at(30, { py: -0.7, yaw: 0.1, waistX: 0, chestX: -0.06, headX: -0.1, ...feet(1.5, 1.4, 1.5, -1.3, 0.25, 0.45), ...both(-0.3, 1.1, -2.1) }),
        at(37, { py: -1.9, yaw: 0.16, waistX: 0.14, chestX: 0.24, headX: -0.32, ...feet(1.5, 1.5, 1.4, -1.4, 0.2, 0.5), ...both(-0.62, 0.3, -0.94) }),
        at(52, { py: -1.4, yaw: 0.16, waistX: 0.12, chestX: 0.18, headX: -0.28, ...feet(1.5, 1.5, 1.4, -1.4, 0.2, 0.5), ...both(-0.56, 0.32, -0.98) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.2, ...both(-0.6, 0.3, -1) }), at(12, { py: -2.3, waistX: 0.1, chestX: 0.26, headX: -0.2, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-0.2, 0.6, -1.4) }),
        at(24, { py: -0.4, waistX: -0.06, chestX: -0.16, headX: -0.2, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-2.7, 0.5, -0.5) }), at(40, { py: -0.7, waistX: -0.04, chestX: -0.12, headX: -0.16, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-2.6, 0.5, -0.6) }),
        at(54, { py: -1.2, waistX: 0, chestX: -0.04, headX: -0.12, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-0.7, 0.66, -2.05) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.24, ...both(-0.3, 0.4, -0.7) }), at(22, p.kneel, { py: -4, chestX: 0.5, headX: 0.05 }),
        at(42, p.kneel, { py: -3.8, chestX: 0.44, headX: 0.46, ...both(-0.55, 0.36, -0.2), rg: 0.3, lg: 0.3 }),
      ],
    },
  }),
  rouse: { fling: { waistX: 0.04, chestX: -0.04, headX: 0.06, ...both(-1.4, 1.4, -1.6) } },
  click: 36,
};

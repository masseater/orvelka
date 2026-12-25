import { arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, HEFTY, on, twist } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { over } from "#/motion/posing.ts";
import { KNIGHT, scenes } from "#/motion/scenes.ts";
import { HIP, at } from "#/motion/show-kit.ts";

const HIPSHOT: Part = { ...lean(0.06), headX: -0.06, ...armL([-0.35, 0.75, -0.95]) };
const WINDING: Part = { ...lean(0.16, 0.85), headX: -0.12, headY: -0.45, py: -2.6, ...arms([-0.75, 1.3, -0.35], [0.55, 1.3, -0.5]) };
const BRANDISH: Part = { ...lean(-0.18, -0.7), headX: -0.1, headY: 0.4, py: -3.4, ...arms([-1.55, 1.35, -0.12], [-1.55, 1.35, -0.12]) };

export const capstan: MachineMotion = {
  style: {
    leg: 7.25, arm: 5.05, stride: 12.6, gait: { bob: 0.9, sway: 1.1, twist: 0.5, arms: 0.45, high: 0.9 }, heavy: 0.88, hover: false, gunBody: false, aimWrist: 0, swap: true, stoop: 0.6, grasp: -1.6,
    wield: { reach: 6.4, always: false }, fore: [-0.38, -3.6, -0.55], sling: { at: [-2.5, 1.2, -3.9], turn: [0.15, Math.PI, 0.45] },
    carry: { ...armR([-0.16, 0.32, -1.3, 0, 0.06]), ...armL([-0.3, 0.42, -1.3]), gun: 1, rg: 1.1, lg: 0.9 },
    poses: scenes(KNIGHT, {
      stand: { yaw: 0.34, waistY: -0.08, chestY: -0.16, waistX: 0.04, chestX: 0.04, headX: -0.08, py: -0.85, ...feet(1.0, -1.2, 1.05, 1.6, 0.6, 0.1), ...armR([-0.2, 0.3, -1.22, 0, 0.1]), ...armL([-0.55, 0.5, -1.35]) },
      walk: { pitch: 0.1, chestX: 0.04, py: -0.7, ...feet(0.6, 0, 0.6, 0, 0.12, 0.16), ...armL([-0.4, 0.46, -1.3]) },
      dash: { yaw: 0.24, chestY: -0.1, ...legs([-0.2, 0.3, 0.95, 0.14], [0.4, 1.4, 0.6, 0.14]), ...armR([-0.1, 0.34, -1.6]), ...armL([0.6, 0.5, -0.6]) },
      cruise: { yaw: 0.26, chestY: -0.12, ...legs([-0.1, 0.55, 0.9, 0.14], [0.6, 1.3, 0.55, 0.14]), ...armR([-0.12, 0.34, -1.6]), ...armL([0.4, 0.5, -0.8]) },
      rise: { ...armR([0.1, 0.42, -1.1]), ...armL([0.1, 0.7, -0.7]) },
      float: { ...armR([-0.3, 0.6, -1.0]), ...armL([-0.3, 1.0, -0.7]) },
      land: { py: -3.2, ...feet(1.2, -2.0, 1.2, 2.0, 0.55, 0.15, 0, 0.4), chestY: -0.16, ...armR([-0.2, 0.6, -1.1]), ...armL([-0.2, 0.95, -0.7]) },
      kneel: { ...feet(1.1, -2.6, 1.1, 2.4, 0.4, 0.2, 0, 1.0), chestY: -0.14, ...armR([-0.3, 0.45, -0.8]), ...armL([-0.6, 0.5, -0.4]) },
      guard: { py: -1.7, waistY: 0.24, chestY: 0.4, headY: -0.6, ...feet(1.1, -1.8, 1.0, 1.8, 0.55, 0.1, 0, 0.3), ...armR([-1.15, 0.12, -1.4, 0.5]), ...armL([-1.0, 0.3, -1.6, -0.3]) },
    }),
  },
  acts: {
    main: { ready: HIPSHOT, aim: "R", lead: -0.1, bend: 1.25, kick: 1.5, legs: "none" },
    "main.one": { ready: HIPSHOT, aim: "R", lead: 0.1, bend: 1.2, kick: 2, legs: "none" },
    "main.two": { ready: { ...HIPSHOT, ...lean(0.14) }, aim: "R", two: true, lead: 0.35, bend: 1.1, kick: 2.6, legs: "none" },
    "main.three": { ready: { ...HIPSHOT, ...lean(0.22) }, aim: "R", two: true, lead: 0.35, bend: 1.05, kick: 3.4, legs: "none" },
    "main.reverse": { ready: HIPSHOT, aim: "R", lead: -0.2, bend: 1.3, kick: 0.4, legs: "none" },
    shot: jab("gun", "R", { kick: 2.4 }),
    sub: {
    ready: WINDING, legs: "wide", reel: [[0, 0, 0], [3, 0.05, 0.8], [10, -0.35, 1], [17, -0.85, 1], [24, -1, 0.4], [30, -1, 0]], trail: ["barL", "barR"],
    score: [
      [0, {}], [6, WINDING], [8, over(WINDING, 1.06)],
      [17, { ...lean(0.06, -0.95), headX: -0.1, headY: 0.5, py: -3.0, ...arms([0.1, 1.5, -0.12], [-0.6, 1.25, -0.6]) }],
      [23, { ...lean(-0.08, -0.45), headX: -0.1, headY: 0.25, py: -1.7, ...arms([-0.05, 1.4, -0.3], [-0.4, 1.1, -0.8]) }], [35, {}],
    ],
  },
    "sub.back": {
    ready: BRANDISH, legs: "wide", trail: ["barL", "barR"],
    reel: [[0, 0, 0], [3, 0.12, 0.9], [9, -0.2, 1], [16, -1.1, 1], [24, -2, 1], [34, -2.9, 0.4], [41, -3, 0], [42, -3, 0]],
    score: [
      [0, {}], [5, over(WINDING, 1.1)], [10, BRANDISH], [15, over(BRANDISH, 1.06)],
      [25, { ...lean(-0.12, -0.2), headX: -0.12, headY: 0.1, py: -2.2, ...arms([-1.5, 1.25, -0.25], [-1.5, 1.25, -0.4]) }], [43, {}],
    ],
  },
    "spshot.side": {
    ready: { ...lean(-0.4, 0.55, -0.12), headX: 0.2, headY: -0.3, py: -0.5, ...arms([0.3, 0.7, -1.15], [-2.9, 0.4, -0.8]) },
    fire: { ...lean(0.62, -0.5, 0.1), pitch: 0.2, headX: -0.45, headY: 0.25, py: -3.2, ...arms([0.5, 0.85, -1.05], [-1.05, 0.08, -0.08]) }, legs: "charge", late: -1,
  },
    spshot: {
    ready: { ...lean(-0.12, 0.95), headX: 0.02, headY: -0.5, ...arms([-0.6, 0.45, -1.15], [0.75, 0.85, -1.15]) },
    fire: { ...lean(0.34, -0.75), headX: -0.22, headY: 0.4, ...arms([-0.35, 0.85, -1.25], [-1.5, 0.06, -0.08]) }, legs: "charge", late: -1,
  },
    spmelee: {
    ready: { ...lean(-0.28), headX: -0.1, py: 0.2, ...arms([0.05, 1.45, -0.2], [0.05, 1.4, -0.45]) }, legs: "wide",
    reel: [[0, 0, 0], [3, 0.2, 1], [14, 1.75, 1], [20, 2, 0.5], [21, 2, 0]],
  },
    cs: { ready: { ...lean(0.16) }, aim: "R", two: true, bend: 0.95, kick: 3.2, legs: "brace" },
    super: {
    ready: { ...lean(0.12) }, aim: "R", two: true, bend: 1, kick: 2.2, legs: "wide",
    reel: [[0, 0, 0], [6, -0.2, 1], [24, -2, 1], [30, -2, 0.7], ...Array.from({ length: 8 }, (_, i) => [33 + i * 9, -1.75 + i * 0.25, 1] as const), [112, 0, 0.2], [113, 0, 0]],
  },
    "fly.main": { ready: {}, legs: "none" },
    "fly.sub": { ready: {}, legs: "none", reel: [[0, 0, 0], [3, 0.02, 0], [12, -0.09, 0], [17, -0.09, 0], [26, 0, 0], [27, 0, 0]] },
  },
  strikes: {
    n: [on(BASE.tsuki, { ...HEFTY, swing: 5, wind: { ...twist(-0.95, 0.2), py: -3.0, pz: -1.4 }, hit: { ...twist(0.55, 0.4), pitch: 0.36, py: -3.4, pz: 1.8 }, lance: { wind: [-3.0, 0.4, -2.4], hit: [-0.8, 0.8, 5.0] } })],
    f: [
    on(BASE.kesa, { ...HEFTY, arc: { tilt: 0.85, reach: 5.4 }, reel: [[0, 0, 0], [6, 0.12, 0.4], [14, -0.3, 0.7], [24, -0.9, 0.3], [32, -1, 0]] }),
    on(BASE.gyaku, { ...HEFTY, arc: { tilt: 0.22, reach: 5.5 }, reel: [[0, 0, 0.3], [5, -0.12, 0.6], [12, 0.4, 0.8], [22, 1, 0.3], [30, 1, 0]] }),
  ],
    s: [on(BASE.gyaku, { ...HEFTY, turns: -1, arc: { tilt: 0.12, reach: 5.8 }, hit: { roll: 0.16, py: -3.2 }, reel: [[0, 0, 0], [4, -0.1, 0.7], [15, 1.2, 1], [26, 2, 0.4], [32, 2, 0]] })],
    b: [on(BASE.kabuto, { ...HEFTY, wind: { ...twist(-0.2, -1.0), py: 0.3 }, hit: { ...twist(0.14, 1.2), py: -4.8, pz: 1.7 }, arc: { tilt: 1.46, edge: [-2.7, 1.45], reach: 5.8 } })],
    d: [on(BASE.nuki, { ...HEFTY, arc: { tilt: 0.16, hand: [-1.6, 1.2], reach: 5.7 }, reel: [[0, 0, 0], [8, 0.2, 0.8], [18, -1.2, 1], [30, -2, 0.4], [38, -2, 0]] })],
    fly: [{
    tool: "barL", lead: "R", apart: true,
    wind: { ...twist(0, -0.1), pitch: 1.05, headX: -0.8, ...legs([-0.1, 0.5, 1.0, 0.1], [-0.2, 0.7, 1.0, 0.1]), ...armR([-1.9, 0.12, -0.7]), hold: 1 },
    hit: { ...twist(0, -0.1), pitch: 1.4, headX: -1.0, ...legs([-0.2, 0.15, 1.05, 0.06], [-0.25, 0.3, 1.05, 0.06]), ...armR([-2.75, 0.08, -0.12]), hold: 1 },
    after: { ...twist(0.2, 0.2), pitch: 0.5, headX: -0.5, ...legs([0.6, 1.1, 0.4, 0.14], [0, 0.9, 0.7, 0.16]), ...armR([0.3, 0.8, -0.7]), ...armL([0.3, 0.9, -0.6]) },
    reel: [[0, 0, 0.4], [4, -0.2, 1], [22, -3.4, 1], [34, -4, 0.4], [38, -4, 0]],
  }],
    lift: [on(BASE.age, { ...HEFTY, wind: { py: -4.4, ...twist(-0.4, 1.1), pitch: 0.28 }, hit: { py: 0.6, ...twist(0.4, -0.7), pitch: -0.14 }, arc: { tilt: 1.5, reach: 5.7 }, reel: [[0, 0, 0], [8, 0.2, 0.8], [16, -0.6, 1], [28, -1, 0.3], [34, -1, 0]] })],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -4.4 }), at(24, { py: -1.6, yaw: 0.3, chestX: 0.16, headX: -0.2, ...feet(1.1, -1.3, 1.1, 1.7, 0.6, 0.1), ...armR([-0.3, 0.36, -1.7]), ...armL([-0.8, 0.5, -1.2]) }),
        at(34, { py: -0.5, yaw: 0.34, waistX: -0.04, chestX: -0.12, headX: -0.06, ...feet(1.1, -1.3, 1.1, 1.7, 0.6, 0.1), ...armR([-0.7, 0.34, -2.1]), ...armL([-0.3, 0.8, -1.0]) }),
        at(41, { py: -1.5, yaw: 0.36, waistX: 0.08, chestX: 0.12, headX: -0.18, ...feet(1.1, -1.5, 1.1, 1.9, 0.6, 0.1), ...armR([-0.36, 0.28, -1.2]), ...armL([-0.6, 0.46, -1.3]) }),
        at(56, { py: -1.1, yaw: 0.36, waistX: 0.05, chestX: 0.06, headX: -0.12, ...feet(1.1, -1.5, 1.1, 1.9, 0.6, 0.1), ...armR([-0.32, 0.28, -1.22]), ...armL([-0.56, 0.48, -1.32]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.16 }), at(16, { py: -1.9, yaw: 0.2, chestX: 0.2, headX: -0.1, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.5, 0.4, -1.6]), ...armL([-0.8, 0.4, -1.3]) }),
        at(32, { py: -0.4, yaw: 0.2, waistX: -0.06, chestX: -0.16, headX: -0.18, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.95, 0.36, -2.2]), ...HIP }), at(52, { py: -0.6, yaw: 0.2, waistX: -0.04, chestX: -0.12, headX: -0.14, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.92, 0.36, -2.14]), ...HIP }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.22 }), at(24, p.kneel, { py: -4.4, chestX: 0.46, headX: 0.1 }),
        at(44, p.kneel, { py: -4.2, chestX: 0.42, headX: 0.5, ...armR([-0.5, 0.36, -0.5]), ...armL([-0.8, 0.2, -0.9]) }),
      ],
    },
  }),
  click: 40,
};

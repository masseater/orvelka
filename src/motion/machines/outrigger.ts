import { arms, jab, lean } from "#/motion/action-kit.ts";
import { ease, type Key } from "#/motion/keyframes.ts";
import type { Heft } from "#/motion/lead.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { COIL, DRIVE, FIST, LOOSE, lunge, mirrored, on, twist, wide, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, type Part } from "#/motion/pose.ts";
import { over } from "#/motion/posing.ts";
import { SKI, scenes } from "#/motion/scenes.ts";
import { at, both } from "#/motion/show-kit.ts";

const GONG: Part = { ...lean(-0.34), headX: -0.12, py: -1.9, ...arms([0.3, 0.95, -1.5], [0.3, 0.95, -1.5]), rg: 1.1, lg: 1.1 };
const beat = (at: number, side: number): readonly Key[] => [
  [at - 4, { ...lean(-0.08, side * 0.12), headX: -0.16, headY: -side * 0.1, py: -1.7, ...arms([-1.5, 0.95, -0.75], [-1.5, 0.95, -0.75]), rg: -0.2, lg: -0.2 }],
  [at + 1.5, { ...lean(0.2, -side * 0.08), headX: -0.28, headY: side * 0.06, py: -2.5, ...arms([-0.72, 1.05, -0.16], [-0.72, 1.05, -0.16]), rg: -0.3, lg: -0.3 }],
];

const BEAMS: Heft = { R: "beam", L: "beam" };
const RIGID: Part = { rf: 1, lf: 1 };

const BEAM: Heft = { R: "beam" };

const SWAY: Strike = on(FIST.swat, {
  heft: BEAM, both: wide, sweep: true, at: [-1.2, 0.4],
  wind: { ...twist(-1.05, 0.12, 0.1), py: -2.6, ...armR([-0.3, 1.3, -0.3, -0.5]), rf: 0.7, ...armL([-0.85, 0.45, -0.95]) },
  hit: { ...twist(0.85, 0.3, -0.16), pitch: 0.14, py: -2.9, ...armR([-0.25, 1.35, -0.08, 0.8]), rf: 1, ...armL([0.55, 0.95, -0.7]) },
});

const LAUNCH: Strike = {
  tool: "fistR", lead: "R", apart: true, sweep: true, sling: "one", swing: 5, heft: BEAMS, trick: "none",
  wind: { ...twist(-1.1, 0.25, 0.1), pitch: 0.1, ...COIL("R"), ...wide, py: -2.8, ...armR([0.7, 0.92, -1.1]), ...armL([-1.2, 0.6, -0.5]), rf: 0.6 },
  hit: { ...twist(1.05, 0.2, -0.1), pitch: 0.12, headX: -0.25, ...DRIVE("R"), ...wide, ...armR([-1.55, 0.05, -0.06]), ...armL([0.55, 0.95, -0.7]), rf: 1 },
};

export const outrigger: MachineMotion = {
  style: {
    leg: 7.25, arm: 5, stride: 11.6, gait: { bob: 1, sway: 2, twist: 0.5, arms: 0.3, high: 0.85 }, heavy: 0.76, hover: false, gunBody: false, aimWrist: 0, twin: true,
    carry: { ...armR([-0.34, 0.5, -1.16]), ...armL([-0.34, 0.5, -1.16]), gun: 1, rg: 0.9, lg: 0.9 },
    poses: scenes(SKI, {
      stand: { yaw: -0.1, chestX: 0.04, waistX: 0.08, headX: -0.1, py: -0.9, ...feet(1.3, 0.9, 1.3, -0.8, 0.28, 0.36), ...armR([-0.3, 0.52, -1.16]), ...armL([-0.36, 0.52, -1.12]) },
      walk: { py: -0.8, chestX: 0.04, ...feet(0.85, 0, 0.85, 0, 0.2, 0.24), ...armR([-0.28, 0.5, -1.16]), ...armL([-0.28, 0.5, -1.16]) },
      dash: { pitch: 0.86, chestX: 0, headX: -0.78, ...armR([0.05, 0.66, -0.9]), ...armL([0.05, 0.66, -0.9]) },
      cruise: { pitch: 0.62, chestX: 0.02, headX: -0.56, ...armR([0.02, 0.62, -1.0]), ...armL([0.02, 0.62, -1.0]) },
      rise: { ...armR([0.12, 0.7, -0.8]), ...armL([0.12, 0.7, -0.8]) },
      float: { ...armR([-0.2, 1.1, -0.7]), ...armL([-0.2, 1.1, -0.7]) },
      reach: { ...armR([-0.2, 1.25, -0.6]), ...armL([-0.2, 1.25, -0.6]) },
      land: { py: -3.0, ...feet(1.8, 1.5, 1.8, -1.4, 0.35, 0.45, 0.2), ...armR([-0.2, 1.0, -0.8]), ...armL([-0.2, 1.0, -0.8]) },
      kneel: { ...feet(1.7, 2.0, 1.6, -2.1, 0.35, 0.5, 0.8), ...armR([-0.45, 0.7, -0.35]), ...armL([-0.45, 0.7, -0.35]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, headX: -0.24, headY: 0, ...feet(1.4, 1.6, 1.4, -1.5, 0.25, 0.45, 0.2), chestX: 0.12, ...armR([-1.05, 0.42, -1.58, 0.74]), ...armL([-1.05, 0.42, -1.58, -0.74]), rg: 1.2, lg: 1.2, rf: 1, lf: 1 },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.1), headX: -0.08 }, aim: "both", bend: 1.05, kick: 1.1, legs: "none" },
    "main.away": { ready: { ...lean(0.06), headX: -0.06, ...arms([-1.5, 0.1, -0.1], [-0.34, 0.86, -1.05]), rg: -0.2, lg: 0.4 }, aim: "R", bend: 0.28, hand: true, legs: "none" },
    "fly.main": { ready: {}, legs: "none" },
    shot: jab("gunR+gunL", "both", { kick: 2, heft: { R: "bow", L: "bow" }, ready: { ...lean(0.3), rf: 1, lf: 1 }, fire: { ...lean(-0.12), rf: 1, lf: 1 } }),
    sub: {
    ready: { ...lean(-0.16), headX: 0.02, ...arms([-0.1, 0.72, -1.35], [-0.1, 0.72, -1.35]) },
    fire: { ...lean(0.46), headX: -0.36, ...arms([0.2, 0.95, -1.1], [0.2, 0.95, -1.1]) }, pump: 0.5, legs: "wide",
  },
    spshot: {
    ready: { ...lean(0.42), headX: -0.2, ...arms([-0.75, 0.05, -1.45, 0.25], [-0.75, 0.05, -1.45, -0.25]) },
    fire: { ...lean(-0.2), headX: -0.1, ...arms([-0.45, 1.35, -0.12], [-0.45, 1.35, -0.12]), rg: -0.3, lg: -0.3 }, legs: "wide",
  },
    "spshot.fore": { ready: { ...lean(0.16), headX: -0.12 }, aim: "both", bend: 0.85, fan: [0.157, 22, 45], kick: 0.6, legs: "wide", shake: 0.7 },
    cs: {
    ready: { ...lean(0.02), headX: 0 }, fire: { ...lean(-0.1), headX: -0.05, pz: -0.5 }, aim: "both", bend: 0.75, kick: 2.6, legs: "brace",
  },
    super: {
    ready: GONG, legs: "wide",
    score: [
      [0, {}], [9, { ...lean(0.42), headX: -0.02, py: -3.3, ...arms([-1.15, -0.12, -1.5, 0.75], [-1.15, -0.12, -1.5, -0.75]), rg: 1, lg: 1, sailBack: 0.8 }],
      [17, { ...lean(-0.3), headX: -0.12, py: -1.2, ...arms([-0.35, 1.5, -0.08], [-0.35, 1.5, -0.08]), rg: -0.3, lg: -0.3, sailBack: 0.8 }],
      ...Array.from({ length: 7 }, (_, i) => beat(28 + i * 9, i % 2 ? -1 : 1)).flat(),
      [87, GONG], [91, over(GONG, 1.08)], [94, { ...lean(-0.5), headX: 0.1, py: -2.6, pz: -1.1, ...arms([-1.0, 1.25, -0.3], [-1.0, 1.25, -0.3]), rg: -0.2, lg: -0.2 }],
      [102, { ...lean(-0.1), headX: -0.1, py: -2.2, pz: -0.5, ...arms([-0.5, 1.1, -0.6], [-0.5, 1.1, -0.6]) }], [123, {}],
    ],
  },
  },
  strikes: {
    n: [on(LAUNCH, {
    sling: "both", poise: true, swing: 6,
    wind: { ...twist(0, -0.6), pitch: -0.12, headX: 0.15, py: -2.0, pz: -0.8, ...COIL("L"), ...wide, ...armR([-0.35, 1.55, -0.15]), ...armL([-0.35, 1.55, -0.15]), rf: 0.6, lf: 0.6 },
    hit: { ...twist(0, 0.75), pitch: 0.22, headX: -0.4, ...DRIVE("L"), ...wide, ...armR([-1.5, -0.2, -0.3]), ...armL([-1.5, -0.2, -0.3]), rf: 1, lf: 1 },
    after: { ...twist(0, -0.4), pitch: -0.16, headX: 0.15, ...LOOSE("L"), ...wide, ...armR([-0.6, 0.9, -0.9]), ...armL([-0.6, 0.9, -0.9]), rf: 0.6, lf: 0.6 },
  })],
    f: [on(FIST.shove, {
    tool: "body", both: { ...wide, ...RIGID }, heft: { R: "wall", L: "wall" }, at: [0, 0.6], turns: 1, swing: 5,
    wind: { ...twist(-0.5, 0.35, 0.2), pitch: 0.16, headX: -0.3, py: -3.6, pz: -1.8, ...armR([-0.7, 1.35, -0.7, 0.6]), ...armL([-0.7, 1.35, -0.7, -0.6]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0.3, 0.2), pitch: 0.34, headX: -0.4, ...lunge("L", 4.6, 4.4, 3.4, 2.2), ...armR([-0.45, 1.5, -1.3, 1.5]), rt: 0.5, ...armL([-1.25, 0.35, -1.25, -1.2]), lt: -0.07, rg: 1.2, lg: 1.2 },
  })],
    s: [mirrored(LAUNCH)],
    b: [on(FIST.hammer, {
    heft: BEAMS, both: wide, sweep: true, swing: 6, at: [0, 4.2],
    wind: { ...twist(0, -0.85), pitch: -0.12, headX: 0.3, py: -0.2, ...armR([-2.95, 0.2, -0.4]), ...armL([-2.95, 0.2, -0.4]), rf: 0.4, lf: 0.4, rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, 1.05), pitch: 0.24, headX: -0.7, py: -3.8, ...armR([-0.95, 0.08, -0.06]), ...armL([-0.95, 0.08, -0.06]), ...RIGID, rg: 1.2, lg: 1.2 },
  })],
    d: [on(SWAY, {
    apart: true,
    wind: { ...twist(-1.2, 0.3), pitch: 0.32, headX: -0.4, py: -2.8, ...armR([-0.2, 1.35, -0.2, -0.45]), rf: 1 },
    hit: { ...twist(1.0, 0.4, -0.2), pitch: 0.36, headX: -0.3, ...lunge("R", 3.6, 3.6, 3.2, 1.0) },
  })],
    fly: [on(SWAY, {
    apart: true, heft: BEAMS,
    wind: { ...twist(-1.0, 0.3), pitch: 0.7, headX: -0.5, py: -2.4, ...armR([-0.2, 1.4, -0.12, -0.4]), ...armL([-0.2, 1.4, -0.12, -0.2]), ...RIGID },
    hit: { ...twist(1.0, 0.3, -0.2), pitch: 0.46, headX: -0.3, ...lunge("R", 3.8, 3.8, 3.2, 0.8), ...armR([-0.2, 1.4, -0.08, 0.6]), ...armL([-0.15, 1.4, -0.08, 0.4]), ...RIGID },
  })],
    lift: [on(FIST.upper, {
    heft: BEAMS, both: wide, sweep: true, swing: 6, at: [0, -3.4],
    wind: { ...twist(0, 0.85), pitch: 0.24, headX: -0.55, py: -4.6, pz: -0.6, ...armR([0.35, 0.4, -0.3]), ...armL([0.35, 0.4, -0.3]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, -0.55), pitch: -0.12, headX: 0.1, ...armR([-2.05, 0.16, -0.15]), ...armL([-2.05, 0.16, -0.15]), ...RIGID, rg: 1.2, lg: 1.2 },
  })],
  },
  might: {
    spmelee: { strike: on(FIST.whirl, { heft: BEAMS, both: { ...wide, ...RIGID }, wind: { py: -3.4 }, hit: { py: -1.6, ...armR([-0.2, 1.45, -0.05]), ...armL([-0.2, 1.45, -0.05]) } }) },
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -3.7, ...both(-0.7, 0.2, -1.5) }), at(24, { py: -1.4, chestX: 0.1, headX: -0.2, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.6, 0.5, -1.4) }),
        at(35, { py: -0.7, waistX: -0.04, chestX: -0.14, headX: -0.1, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.2, 1.36, -0.3) }),
        at(48, { py: -1.2, waistX: 0.06, chestX: 0.06, headX: -0.16, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.42, 0.56, -1.08) }),
      ],
      live: (q, t) => {
        q.chestZ += 0.05 * Math.sin(t * 0.09) * ease((t - 40) / 12);
      },
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.14, ...both(-0.4, 0.5, -1.1) }), at(14, { py: -2.4, waistX: 0.1, chestX: 0.24, headX: -0.2, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-0.5, 0.3, -1.6) }),
        at(28, { py: -0.4, waistX: -0.08, chestX: -0.2, headX: -0.26, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-2.2, 1.0, -0.5) }), at(50, { py: -0.7, waistX: -0.06, chestX: -0.16, headX: -0.2, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-2.1, 1.0, -0.6) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.2, ...both(-0.3, 0.5, -0.8) }), at(24, p.kneel, { py: -3.7, chestX: 0.44, headX: 0.05 }),
        at(44, p.kneel, { py: -3.5, chestX: 0.4, headX: 0.44, ...both(-0.5, 0.62, -0.16), rg: 0.3, lg: 0.3 }),
      ],
    },
  }),
  rouse: { fling: { waistX: 0, chestX: -0.04, headX: 0.12, ...both(-0.5, 0.9, -1.5) } },
  click: 34,
};

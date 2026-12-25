import { SUPPORT, arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, FIST, linger, lunge, on, twist } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { SAIL, scenes } from "#/motion/scenes.ts";
import { at } from "#/motion/show-kit.ts";

const BACK: Part = armL([0.55, 0.1, -1.95, -0.35]);

export const sextant: MachineMotion = {
  style: {
    leg: 8.65,
    arm: 5.55,
    stride: 13,
    gait: { bob: 0.7, sway: 0.8, twist: 0.9, arms: 0.6, high: 0.9 },
    heavy: 1,
    hover: false,
    gunBody: false,
    aimWrist: 0,
    swap: true,
    wield: { reach: 6.1, always: false },
    carry: {
      ...armR([-0.1, 0.24, -1.2, 0, 0.1]),
      ...armL([0.1, 0.24, -0.6]),
      gun: 1,
      rg: 1,
      lg: 0.35,
    },
    poses: scenes(SAIL, {
      stand: {
        yaw: 0.36,
        waistY: -0.08,
        chestY: -0.16,
        chestX: -0.05,
        headX: 0.05,
        py: -0.6,
        ...feet(0.7, -1.2, 0.8, 1.5, 0.7, 0.05),
        ...armL([-0.55, 0.1, -1.85, -0.3]),
      },
      walk: { chestX: -0.02, ...armL([0.35, 0.34, -1.35]) },
      dash: {
        yaw: 0.25,
        chestY: -0.14,
        ...legs([-0.05, 1.5, 0.8, 0.14], [0.55, 0.45, 0.85, 0.12]),
        ...armL([0.65, 0.4, -0.9]),
      },
      cruise: {
        yaw: 0.28,
        chestY: -0.18,
        ...legs([0.1, 1.4, 0.75, 0.14], [0.66, 0.6, 0.75, 0.12]),
        ...armL([0.5, 0.42, -1.1]),
      },
      rise: { pack: 0.5, ...armL([0.1, 0.5, -0.9]) },
      float: { pack: 0.35 },
      reach: { pack: 0.4 },
      land: {
        chestZ: 0.1,
        chestX: 0.16,
        ...feet(0.8, -2.0, 0.8, 1.8, 0.5, 0.1, 0, 0.6),
        ...armR([-0.75, 0.4, -0.9]),
        ...armL([0.4, 0.7, -0.9]),
      },
      kneel: {
        ...feet(0.8, -2.8, 0.9, 2.4, 0.35, 0.1, 0, 1.1),
        ...armR([-0.65, 0.35, -0.85]),
        ...armL([0.35, 0.6, -1.2]),
      },
      guard: {
        waistY: 0.3,
        chestY: 0.45,
        headY: -0.7,
        ...feet(0.9, -1.9, 0.8, 1.8, 0.6, 0.1, 0, 0.3),
        ...armR([-1.35, 0.1, -1.15, 0.3]),
        ...armL([0.4, 0.4, -1.3]),
      },
    }),
  },
  acts: {
    main: {
      ready: { ...SUPPORT, ...lean(0.12), headX: 0.06, headZ: -0.24, pack: 0.5 },
      fire: { ...SUPPORT, ...lean(-0.16), headX: -0.06, headZ: -0.1, pz: -0.7, pack: 1.1 },
      aim: "R",
      two: true,
      kick: 3.3,
      legs: "kneel",
    },
    shot: jab("gun", "R", {
      lead: 0.3,
      ready: { ...armL([0.55, 0.1, -1.95, -0.3]) },
      fire: { ...armL([0.5, 0.35, -1.6, -0.2]), pack: 0.5 },
    }),
    sub: {
      ready: { ...lean(0.1, 0.3), ...armL([-1.2, 0.35, -1.7, -0.2]), pack: 0.5 },
      fire: { ...lean(-0.25, -0.1), ...armL([-2.75, 0.3, -0.08]), pack: 1 },
      legs: "none",
    },
    "sub.back": {
      ready: { ...lean(-0.15, 0.15), ...armL([-2.6, 0.4, -0.35]), pack: 1 },
      fire: { ...lean(0.12, -0.1), headX: -0.05, ...armL([-0.95, 0, -1.85, -0.25]), pack: 0.55 },
      legs: "none",
    },
    spshot: { ready: { ...SUPPORT }, aim: "R", two: true, kick: 1.8, legs: "brace" },
    spmelee: {
      ready: {
        ...lean(-0.35, -0.25),
        headX: -0.3,
        ...arms([0.45, 0.65, -0.7], [-2.95, 0.2, -0.15]),
        lg: -0.2,
        pack: 1,
      },
      fire: {
        ...lean(0.45, 0.35),
        headX: -0.2,
        ...arms([0.6, 0.75, -0.6], [-1.05, 0.12, -0.06]),
        lg: 0.6,
        pack: 0.6,
      },
      legs: "stand",
    },
    "spmelee.fore": {
      ready: {
        ...lean(0.3, 0.4),
        headX: 0.1,
        ...arms([0.35, 0.5, -0.9], [-0.95, 0, -1.95, -0.25]),
        pack: 0.5,
      },
      fire: {
        ...lean(-0.45, -0.2),
        headX: -0.4,
        ...arms([0.5, 0.9, -0.45], [-3.0, 0.08, -0.04]),
        lg: -0.35,
        pack: 1.2,
      },
      legs: "stand",
    },
    "spmelee.back": {
      ready: {
        ...lean(0.35, -0.3),
        headX: 0.25,
        ...arms([0.5, 0.7, -0.6], [-2.2, 0.35, -0.5]),
        lg: 0.4,
        pack: 0.6,
      },
      fire: {
        ...lean(-0.4, 0.2),
        headX: 0.45,
        ...arms([0.7, 1.05, -0.4], [-0.55, 0.3, -0.05]),
        lg: 0.8,
        pack: 1.3,
      },
      legs: "leap",
      slip: 0.4,
    },
    cs: {
      ready: { ...SUPPORT, ...lean(0.1) },
      aim: "R",
      two: true,
      kick: 0.5,
      legs: "kneel",
      shake: 1.1,
    },
    super: {
      ready: {
        ...lean(0.5),
        headX: 0.2,
        ...arms([-0.6, 0.05, -1.9, 0.3], [-0.6, 0.05, -1.9, -0.3]),
      },
      fire: {
        ...lean(-0.5),
        headX: -0.2,
        ...arms([-1.9, 1.0, -0.12], [-1.9, 1.0, -0.12]),
        pack: 1.3,
      },
      legs: "stand",
    },
  },
  strikes: {
    n: [
      on(BASE.dou, { both: BACK, swing: 4, arc: { tilt: 0.3 } }),
      on(BASE.age, {
        both: BACK,
        wind: { ...twist(-0.6, 1.0), pitch: 0.3, py: -4.0 },
        hit: { py: 0.8 },
      }),
    ],
    f: [
      on(BASE.tsuki, { hit: { ...lunge("R", 4.8, 4.2, 3.9, 1.8), ...armL([1.15, 0.35, -0.1]) } }),
      on(FIST.push, { swing: 5, trick: "backflip", hit: { ...twist(0.2, -0.45), pitch: -0.46 } }),
    ],
    s: [
      on(BASE.gyaku, { both: BACK, swing: 4, arc: { tilt: 0.2 } }),
      on(BASE.nuki, {
        both: BACK,
        swing: 4.5,
        flip: 1,
        reap: true,
        arc: { tilt: 0.95, hand: [-1.4, 1.5], edge: [-2.5, 2.0] },
        wind: {
          ...twist(-0.9, -0.5),
          pitch: 0.1,
          headX: -0.2,
          ...legs([1.5, 1.95, 0.6, 0.14], [0.7, 1.8, 0.8, 0.14]),
        },
        hit: { pitch: 0.6, py: -3.4 },
        ...linger(1, BACK),
      }),
    ],
    b: [on(BASE.age, { both: BACK })],
    d: [
      on(BASE.nuki, { both: BACK, swing: 4.5, trick: "barrel", ...linger(1, BACK) }),
      on(BASE.nuki, {
        both: BACK,
        swing: 4,
        reap: true,
        arc: { tilt: 1.0, hand: [-1.4, 1.5], edge: [-2.5, 2.0] },
        wind: { ...twist(-1.0, -0.2), pitch: 0.3, headX: -0.35, py: -1.8 },
        hit: { pitch: 0.56, py: -3.6 },
        ...linger(1, BACK),
      }),
    ],
    lift: [
      on(BASE.tsuki, {
        both: BACK,
        wind: { ...twist(-0.5, 0.7), py: -4.2, pitch: 0.16, headX: -0.5 },
        hit: {
          ...twist(0.3, -0.75),
          pitch: -0.14,
          headX: -0.3,
          ...lunge("R", 2.2, 1.9, -0.5, 0.8, 0.95),
          ...legs([-0.3, 0.2, 1.05, 0.1], [0.5, 0.8, 0.9, 0.1]),
        },
        lance: {
          wind: [-3.0, -1.6, -0.4],
          hit: [-1.5, 5.6, 2.6],
          from: [0.1, -0.2, 1],
          dir: [0.02, 1, 0.42],
        },
      }),
    ],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.land),
        at(14, {
          py: -0.8,
          yaw: 0.3,
          chestX: 0.02,
          headX: -0.1,
          ...feet(0.6, -0.8, 0.7, 1.2, 0.6, 0.05),
          ...armR([-0.7, 0.3, -1.5]),
          ...armL([0.4, 0.4, -1]),
        }),
        at(28, SHOULDERED, {
          py: -0.1,
          yaw: 0.4,
          chestX: -0.16,
          chestY: -0.14,
          headX: 0,
          ...armR([-1.02, 0.36, -2.12]),
          ...armL([0.7, 0.3, -1.45]),
        }),
        at(44, SHOULDERED, { py: -0.25, yaw: 0.4, chestX: -0.12, chestY: -0.14, headX: 0 }),
      ],
    },
    win: {
      keys: [
        at(0, {
          py: -0.4,
          yaw: 0.1,
          ...feet(0.55, 0.8, 0.6, -0.6, 0.1, 0.5),
          ...armR([-1.08, 0.14, -2.16]),
          ...armL([0.7, 0.3, -1.45]),
          lt: -1.1,
        }),
        at(8, {
          py: -0.1,
          yaw: 0.1,
          chestX: -0.12,
          headX: -0.1,
          ...feet(0.55, 0.8, 0.6, -0.6, 0.1, 0.5),
          ...armR([-1.2, 0.3, -1.9]),
          ...armL([0.2, 0.8, -0.9]),
          lt: 0,
        }),
        at(26, BOW),
        at(52, BOW, { py: -1.15, pitch: 0.28, headX: 0.28 }),
        at(74, SHOULDERED, {
          py: -0.2,
          yaw: 0.36,
          pitch: 0,
          waistX: 0,
          chestX: -0.14,
          chestY: -0.12,
          headX: -0.02,
        }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1, chestX: 0.24 }),
        at(24, p.kneel, { py: -4.5, chestX: 0.46, headX: 0.14, ...armR([-0.55, 0.26, -0.3]) }),
        at(44, p.kneel, {
          py: -4.3,
          chestX: 0.4,
          headX: 0.5,
          ...armR([-0.52, 0.24, -0.16]),
          ...armL([-1, 0.1, -0.85]),
          lt: -0.3,
          lg: 0.5,
        }),
      ],
    },
  }),
  click: 28,
};

const SHOULDERED: Part = {
  headY: -0.12,
  ...feet(0.55, -0.7, 0.65, 1.1, 0.7, 0.02),
  ...armR([-1, 0.34, -2.1]),
  ...armL([0.68, 0.3, -1.45]),
  lt: -1.1,
  lg: 0.9,
};
const BOW: Part = {
  py: -1.2,
  yaw: 0.1,
  pitch: 0.3,
  waistX: 0.3,
  chestX: 0.34,
  headX: 0.3,
  ...feet(0.6, 1.9, 0.7, -2, 0.1, 0.6),
  ...armR([0.45, 0.95, -0.25]),
  ...armL([-0.7, 0.04, -1.75]),
  lt: -0.7,
  lg: 0,
};

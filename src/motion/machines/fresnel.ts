import { arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, mirrored, on, twist, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { SAIL, scenes } from "#/motion/scenes.ts";
import { HIP, at } from "#/motion/show-kit.ts";

const BRACED = { ...armL([-1.35, -0.3, -0.6, -0.5]), lg: 1 };
const BRACE = { aim: "R", lead: 0.7, two: true } as const;

const LEVELLED: Part = {
  ...BRACED,
  yaw: -0.15,
  waistY: -0.15,
  chestY: -0.2,
  chestX: 0.02,
  headY: 0.3,
  headX: 0.02,
  hold: 1,
};

const PRESS: Strike = {
  tool: "fistR",
  lead: "L",
  pointblank: 5,
  swing: 6,
  leap: true,
  at: [-0.8, 2.6],
  wind: {
    ...twist(-0.85, 0.1),
    px: 1,
    pitch: 0.2,
    headX: -0.25,
    py: -2.6,
    pz: -1.2,
    ...legs([1.5, 1.95, 0.2, 0.1], [0.2, 1.3, 0.7, 0.12]),
    Lx: 0.6,
    Lz: 0.8,
    Rx: 0.7,
    Rz: -1.8,
    ...armR([0.95, 0.25, -2.15]),
    ...armL([-1.05, 0.05, -1.2, -0.35]),
    hold: 1,
  },
  hit: {
    ...twist(-0.4, 0.1),
    pitch: 0.46,
    headX: -0.5,
    px: 2,
    py: -4.6,
    pz: -1.4,
    ...legs([1.6, 1.85, 0.2, 0.12], [-0.3, 1.05, 0.7, 0.14]),
    Lx: 0.8,
    Lz: 3.4,
    Rx: 0.9,
    Rz: -3.6,
    ...armR([0.75, 0.35, -2.3]),
    ...armL([-1.1, 0.05, -1.1, -0.35]),
    hold: 1,
  },
  after: {
    ...twist(-0.85, -0.45),
    pitch: -0.4,
    headX: 0.25,
    py: -0.6,
    ...legs([1.2, 0.7, 0.1, 0.2], [0.75, 1.1, 0.4, 0.22]),
    ...armR([-0.9, 0.3, -0.75]),
    ...armL([-0.3, 1.1, -0.6]),
  },
};

const HURLED: Part = {
  yaw: 0.3,
  waistY: -0.12,
  chestY: -0.4,
  waistX: -0.22,
  chestX: -0.3,
  pitch: -0.42,
  headX: 0.45,
  headY: 0.2,
  py: 0.4,
  pz: -1.2,
  ...legs([-0.35, 0.1, 0.9, 0.08], [1.95, 0.04, 0.5, 0.04]),
  Lx: 0.4,
  Lz: -0.2,
  ...armR([2.1, 0.3, -0.05]),
  ...armL([-0.3, 0.4, -1.7]),
};
const UPWARD: Strike = {
  tool: "legR",
  lead: "L",
  flip: -1,
  at: [0, 10],
  wind: {
    ...twist(-0.6, 0.7),
    pitch: 0.3,
    headX: -0.7,
    headY: 0.35,
    py: -3.8,
    ...legs([1.1, 1.75, 0.3, 0.1], [-0.6, 0.12, 0.5, 0.1]),
    Lx: 0.5,
    Lz: 2.4,
    ...armR([-0.13, 0.32, -0.05]),
    ...armL([-0.6, 0.3, -1.7]),
  },
  hit: HURLED,
  after: HURLED,
};

const THROWN: Part = {
  yaw: -0.85,
  waistY: -0.2,
  chestY: -0.25,
  roll: 0.3,
  pitch: -0.2,
  headY: 1,
  py: 0.4,
  pz: -2.4,
  ...legs([0.6, 0.04, 0.1, 0.96], [-0.54, 0.2, 0.9, 1.1]),
  ...armR([-0.4, 2, -0.05]),
  ...armL([-0.5, 0.15, -2]),
};
const ONWARD: Strike = {
  tool: "legL",
  lead: "R",
  taut: 4,
  wind: {
    yaw: -0.55,
    waistY: -0.25,
    chestY: -0.3,
    waistX: 0.1,
    chestX: 0.15,
    headY: 0.9,
    py: -0.4,
    ...legs([2, 2.1, 0, 0.1], [-0.15, 0.2, 0.9, 0.4]),
    ...armR([0.6, 1, -0.05]),
    ...armL([-0.5, 0.15, -2]),
  },
  hit: THROWN,
  after: THROWN,
};

export const fresnel: MachineMotion = {
  style: {
    leg: 8.4,
    arm: 5.65,
    stride: 13.6,
    gait: { bob: 0.6, sway: 0.7, twist: 0.8, arms: 0.8, high: 0.85 },
    heavy: 0.94,
    hover: false,
    gunBody: false,
    aimWrist: 0,
    inner: 1,
    carry: {
      ...armR([0.05, 0.34, -0.85, 0, 0.1]),
      ...armL([0.1, 0.26, -0.6]),
      gun: 1,
      rg: 1,
      lg: 0.4,
    },
    poses: scenes(SAIL, {
      stand: { ...armR([-0.02, 0.36, -0.7]), ...armL([0.2, 0.32, -0.3]) },
      walk: { chestX: -0.08, ...armR([0, 0.34, -0.8]), ...armL([0.12, 0.28, -0.4]) },
      dash: { pitch: 0.6, chestX: -0.24, ...armL([0.9, 0.5, -0.15]) },
      cruise: { pitch: 0.34, chestX: -0.2, ...armL([0.6, 0.6, -0.2]) },
      rise: { chestX: -0.26, ...armL([0.35, 0.75, -0.25]) },
      land: {
        chestX: 0.1,
        waistX: 0.12,
        py: -2.7,
        ...armR([-0.7, 0.45, -1.1]),
        ...armL([-0.3, 0.75, -0.5]),
      },
      kneel: { chestX: 0.2, ...armR([-0.75, 0.3, -0.75]), ...armL([0.2, 0.55, -0.7]) },
      guard: {
        chestX: 0.02,
        ...armL([-1.45, 0.15, -0.35, 0.1, -0.6]),
        lt: 0,
        ...armR([0.5, 0.4, -1.0]),
      },
    }),
  },
  acts: {
    main: {
      ready: { ...BRACED, ...lean(0.14, 0, 0.1), sail: 0.12 },
      fire: { ...lean(-0.14, 0, -0.08), headX: 0.06, sail: 0.75, sailUp: 0.3 },
      ...BRACE,
      lead: 0.5,
      kick: 1.6,
      legs: "none",
      shake: 1.2,
    },
    shot: jab("gun", "R", {
      pierce: true,
      ready: { ...armL([-0.95, 0.02, -1.05, -0.5]) },
      fire: { ...armL([-0.2, 1.25, -0.2]), lg: -0.3 },
    }),
    sub: {
      ready: {
        ...lean(0.3, -0.4),
        headX: 0.15,
        ...arms([0.35, 0.35, -0.95], [-0.8, -0.05, -1.95, -0.4]),
      },
      fire: {
        ...lean(-0.3, 0.35),
        headX: -0.1,
        ...arms([0.55, 0.8, -0.7], [-1.3, 1.25, -0.06]),
        lg: -0.3,
      },
      legs: "stand",
    },
    "sub.fore": {
      ready: {
        ...lean(-0.15, 0.6),
        headX: 0.05,
        ...arms([0.3, 0.35, -0.95], [-0.55, 0.15, -2.05, -0.3]),
      },
      fire: {
        ...lean(0.35, -0.7),
        pitch: 0.1,
        headX: -0.25,
        ...arms([0.6, 0.6, -0.7], [-1.6, 0.05, -0.05]),
        lg: -0.35,
      },
      legs: "charge",
    },
    spshot: {
      ready: { ...BRACED, ...lean(-0.05) },
      ...BRACE,
      kick: 0.5,
      legs: "kneel",
      shake: 1.1,
    },
    "spshot.side": {
      ready: { ...BRACED, ...lean(-0.08, 0.2, 0.1) },
      ...BRACE,
      kick: 1.7,
      legs: "leap",
      slip: 1.1,
    },
    spmelee: {
      ready: {
        ...lean(0.3, 0.45),
        headX: 0.1,
        ...arms([0.2, 0.3, -1.1], [-0.75, -0.05, -2.0, -0.4]),
      },
      fire: {
        ...lean(-0.2, -0.3),
        headX: -0.1,
        ...arms([0.45, 0.95, -0.35], [-1.75, 1.15, -0.05]),
        lg: -0.35,
      },
      legs: "stand",
    },
    "spmelee.side": {
      ready: {
        ...lean(0.1, 0.55),
        headX: -0.1,
        ...arms([0.35, 0.4, -0.95], [-0.7, -0.1, -1.95, -0.3]),
      },
      fire: {
        ...lean(-0.08, -0.6),
        headX: -0.1,
        ...arms([0.5, 0.75, -0.6], [-0.75, 1.4, -0.06]),
        lg: -0.35,
      },
      legs: "stand",
      hand: true,
    },
    cs: {
      ready: { ...BRACED },
      fire: lean(-0.3),
      ...BRACE,
      kick: 2.3,
      climb: 0.85,
      legs: "brace",
    },
    cm: {
      ready: { ...lean(-0.05), ...armL([-1.5, 0.1, -0.35, -0.3]), lg: -0.35 },
      aim: "R",
      lead: 0.35,
      kick: 2,
      legs: "wide",
    },
    super: {
      ready: { ...BRACED, ...lean(0.1) },
      ...BRACE,
      kick: 0.6,
      legs: "kneel",
      shake: 1.7,
    },
  },
  strikes: {
    n: [
      on(mirrored(FIST.push), { swing: 4, hit: { ...twist(-0.3, -0.3), pitch: -0.3 } }),
      on(PRESS, { trick: "backflip" }),
    ],
    f: [FIST.push],
    s: [
      on(mirrored(FIST.round), { swing: 4, hit: { py: -1.6 } }),
      on(PRESS, { turns: 1, wind: { py: -0.4 } }),
    ],
    b: [UPWARD],
    d: [ONWARD],
    lift: [
      on(FIST.push, {
        wind: {
          ...twist(-0.2, 0.5),
          py: -2.6,
          ...legs([0.3, 0.9, 0.35, 0.1], [0.9, 1.9, 0.5, 0.1]),
        },
        hit: {
          ...twist(0.15, -0.65),
          pitch: -0.5,
          py: 0.1,
          ...legs([-0.4, 0.2, 1.0, 0.1], [2.45, 0.06, 0.8, 0.04]),
        },
      }),
    ],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.land),
        at(14, {
          py: -0.4,
          chestX: -0.04,
          headX: -0.1,
          ...feet(0.55, 1, 0.6, -0.8, 0.1, 0.5),
          ...armR([-0.4, 0.3, -1.4]),
          ...armL([0.1, 0.4, -0.6]),
        }),
        at(30, {
          ...LEVELLED,
          py: -1.4,
          ...feet(0.9, 2, 0.8, -1.8, 0.1, 0.5),
          ...armR([-0.62, 0.12, -0.95, 0.3]),
        }),
        at(46, {
          ...LEVELLED,
          py: -1.1,
          ...feet(0.9, 2, 0.8, -1.8, 0.1, 0.5),
          ...armR([-0.5, 0.12, -0.95, 0.3]),
        }),
      ],
    },
    win: {
      keys: [
        at(0, {
          ...LEVELLED,
          py: -1.2,
          ...feet(0.7, 1.4, 0.7, -1.2, 0.2, 0.4),
          ...armR([-0.5, 0.12, -0.95, 0.3]),
        }),
        at(26, {
          py: 0,
          yaw: 0.2,
          waistY: 0,
          chestX: -0.12,
          chestY: 0.1,
          headX: 0.1,
          headY: -0.16,
          ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3),
          ...armR([-0.35, 0.42, -2.75]),
          ...HIP,
        }),
        at(46, {
          py: -0.15,
          yaw: 0.2,
          waistY: 0,
          chestX: -0.05,
          chestY: 0.1,
          headX: 0.06,
          headY: -0.16,
          ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3),
          ...armR([-0.3, 0.4, -2.68]),
          ...HIP,
        }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1, chestX: 0.24, headX: 0.1 }),
        at(26, p.kneel, { py: -4.4, chestX: 0.42, headX: 0.1 }),
        at(46, p.kneel, {
          py: -4.2,
          chestX: 0.36,
          chestY: 0.06,
          headX: 0.5,
          ...armR([-0.5, 0.28, -0.4]),
          ...armL([-0.75, 0, -1.9]),
          lt: -0.4,
          lg: 0.4,
        }),
      ],
    },
  }),
  click: 32,
};

import { arms, lean } from "#/motion/action-kit.ts";
import type { Side } from "#/motion/leg.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import {
  BASE,
  COIL,
  DRIVE,
  HEFTY,
  TWO,
  linger,
  lunge,
  on,
  twist,
  wide,
  type Strike,
} from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { KNIGHT, scenes } from "#/motion/scenes.ts";
import { FOREVER, HIP, at, hold } from "#/motion/show-kit.ts";

const STAFF = { staff: true, hand: [0, 0], edge: [-1.55, 1.35] } as const;
const CHOP = { staff: true, hand: [0, 0], edge: [-1.75, 0.4], tilt: 1.5, cross: -0.28 } as const;
const LEVER = { staff: true, hand: [0, 0], edge: [0.55, -1.7], tilt: 1.42 } as const;
const SPEAR = { ...TWO, both: wide, swing: 4 } as const;
const spear = (
  lead: Side,
  y: number,
  dir: readonly [number, number, number],
  low = 0,
  lean = 0,
): Strike =>
  on(BASE.tsuki, {
    ...SPEAR,
    lead,
    wind: {
      ...COIL(lead),
      ...twist(-0.86, 0.1 + lean),
      pitch: -0.02,
      pz: -1.1,
      py: -2.0 - low * 0.4,
    },
    hit: {
      ...DRIVE(lead),
      ...twist(-0.5, 0.26 + lean),
      pitch: 0.2 + lean * 0.3,
      headX: -0.2,
      pz: 1.6,
      py: -3.1 - low,
    },
    lance: { wind: [-3.3, 0.2 + y * 0.35, -2.4], hit: [-2.7, 0.5 + y, 2.9], dir },
  });

const COUNTER = { staff: true, hand: [0, 0], edge: [1.55, -1.35] } as const;
const PIERCE: Strike = on(spear("L", 0, [0, 0, 1]), {
  swing: 5,
  apart: true,
  wind: { pitch: 0.8, headX: -0.55, py: -1.6 },
  hit: { pitch: 1.0, headX: -0.75, py: -2.2 },
});

export const harpoon: MachineMotion = {
  style: {
    leg: 7.4,
    arm: 5.42,
    stride: 13,
    gait: { bob: 1.2, sway: 1.3, twist: 1.2, arms: 1.1, high: 1.1 },
    heavy: 0.94,
    hover: false,
    gunBody: false,
    aimWrist: -1.35,
    grasp: 3.4,
    wield: {
      reach: 5.6,
      always: true,
      keel: {
        rest: { h: [-4.6, -0.2, 3.7], d: [-0.12, 0.95, 0.28], e: [0, 0.28, -0.95] },
        trail: { h: [-4.6, -1.3, 1.4], d: [0.1, -0.02, 0.99], e: [0, -1, 0] },
        lift: { h: [-4.7, 0.2, 2.2], d: [0.08, 0.42, 0.9], e: [0, -0.9, 0.42] },
        side: { h: [-4.7, -0.6, 2.4], d: [0.3, 0.42, 0.86], e: [0, -1, 0.4] },
        guard: { h: [-3.0, -0.8, 4.6], d: [0.18, 0.4, 0.9], e: [0, -0.9, 0.4] },
      },
    },
    carry: { ...armR([0.1, 0.38, -0.8]), ...armL([0, 0.4, -0.8]), blade: 1, rg: 1, lg: 0.6 },
    poses: scenes(KNIGHT, {
      stand: {
        yaw: -0.36,
        waistY: 0.08,
        chestY: 0.16,
        chestX: 0.06,
        waistX: 0.06,
        py: -1.15,
        ...feet(1.2, 1.6, 1.2, -1.4, 0.2, 0.7),
        ...armL([0.32, 0.62, -1.35]),
      },
      walk: {
        pitch: 0.16,
        chestX: 0.1,
        py: -0.8,
        ...feet(0.6, 0, 0.6, 0, 0.14, 0.18),
        ...armL([0.1, 0.44, -0.9]),
      },
      dash: {
        yaw: 0.3,
        chestY: 0.14,
        ...legs([-0.3, 0.25, 0.95, 0.16], [0.35, 1.5, 0.65, 0.16]),
        ...armL([0.9, 0.5, -0.4]),
      },
      cruise: {
        yaw: 0.28,
        chestY: 0.12,
        ...legs([-0.2, 0.55, 0.9, 0.16], [0.7, 1.3, 0.55, 0.16]),
        ...armL([0.75, 0.52, -0.5]),
      },
      rise: {
        chestX: 0,
        ...legs([1.0, 1.5, 0.4, 0.18, 0.15], [-0.1, 0.75, 0.75, 0.16]),
        ...armL([-0.4, 0.8, -0.7]),
      },
      float: { chestX: 0.16, ...armL([-0.7, 0.95, -0.6]) },
      land: { py: -3.6, ...feet(1.4, 2.1, 1.3, -2.1, 0.25, 0.6, 0.4), ...armL([-0.6, 0.6, -0.4]) },
      kneel: { ...feet(1.3, 2.5, 1.1, -2.7, 0.25, 0.5, 1.0) },
      guard: { hold: 1, chestY: -0.25, waistY: -0.2, headY: 0.4 },
    }),
  },
  acts: {
    "main.a": {
      ready: { ...lean(0.1), rx: 0.3, rz: 0.4, re: -0.6 },
      aim: "L",
      lead: -0.5,
      kick: 1.4,
      legs: "none",
    },
    shot: {
      ready: {
        ...lean(-0.05, -0.95),
        pitch: 0.05,
        headX: 0,
        ...arms([0.55, 0.45, -1.75, 0.1], [-1.35, 0.1, -0.35]),
        rg: 1.1,
      },
      fire: {
        ...lean(0.55, 0.95),
        pitch: 0.26,
        headX: -0.35,
        ...arms([-1.5, 0.04, -0.04, 0.15], [0.6, 0.6, -0.7]),
        rg: -0.1,
      },
      legs: "charge",
      loose: true,
    },
    "main.b": {
      ready: { ...lean(-0.25, -1.0), ...arms([-2.9, 0.15, -1.6, 0.15], [-1.35, 0.15, -0.4]) },
      fire: { ...lean(0.55, 0.9), ...arms([-1.25, 0.05, -0.06, 0.1], [0.45, 0.5, -0.9]) },
      legs: "none",
      loose: true,
    },
    "sub.b": {
      ready: {
        ...lean(0.45),
        pitch: 0.75,
        headX: -0.8,
        ...arms([0.75, 0.55, -0.9], [-2.4, 0.1, -0.08]),
        lg: 1.2,
      },
      legs: "charge",
      loose: true,
    },
    spshot: {
      ready: {
        ...lean(-0.6, -1.3),
        pitch: -0.12,
        headX: 0.2,
        ...arms([-2.6, 0.35, -1.35, 0.3, 0.3], [-1.6, 0.05, -0.05]),
      },
      fire: {
        ...lean(1.0, 1.3),
        pitch: 0.34,
        headX: -0.6,
        ...arms([-1.1, 0.05, -0.05, 0.3], [0.95, 0.55, -0.6]),
        rg: -0.1,
      },
      legs: "charge",
      loose: true,
    },
    "spshot.back": {
      ready: {
        ...lean(-0.8, -1.1),
        pitch: -0.22,
        headX: -0.1,
        ...arms([-2.2, 0.4, -1.75, 0.3, 0.3], [-2.2, 0.1, -0.1]),
      },
      fire: {
        ...lean(0.35, 1.1),
        pitch: 0.08,
        headX: -0.6,
        ...arms([-2.35, 0.1, -0.06, 0.25], [0.75, 0.75, -0.5]),
        rg: -0.1,
      },
      legs: "brace",
      loose: true,
    },
    "spmelee.a": {
      ready: {
        ...lean(0.1, 1.05),
        headX: -0.1,
        ...arms([0.65, 0.6, -0.8], [-0.75, -0.25, -1.75, 0.2]),
        lg: 1,
      },
      fire: {
        ...lean(0.3, -0.8),
        pitch: 0.1,
        headX: -0.35,
        ...arms([0.45, 0.85, -0.6], [-1.4, 0.75, -0.06]),
        lg: -0.35,
      },
      legs: "charge",
    },
    "spmelee.b": {
      ready: {
        ...lean(-0.2, 0.2),
        ...arms([-1.35, 0.1, -0.35], [-1.5, 0.1, -0.15]),
        rg: 1.2,
        lg: 1.2,
      },
      fire: {
        ...lean(-0.45, -0.4),
        pitch: -0.14,
        ...arms([0.5, 0.3, -1.6], [0.3, 0.45, -1.7]),
        rg: 1.2,
        lg: 1.2,
      },
      legs: "charge",
      loose: true,
    },
    cs: {
      ready: { ...lean(0.75), headX: -0.55, ...arms([0.4, 0.45, -0.95], [0.4, 0.5, -0.95]) },
      kick: 1.1,
      legs: "kneel",
      shake: 0.9,
    },
  },
  strikes: {
    n: [
      on(spear("L", 0.2, [0.02, 0, 1]), { swing: 6 }),
      on(BASE.gyaku, { ...HEFTY, arc: { ...COUNTER, tilt: 0.24 }, hit: { roll: 0.2, py: -3.4 } }),
      on(PIERCE, { swing: 5, wind: { ...twist(-1.2, 0.1), pz: -2.0 }, ...linger(-1) }),
    ],
    f: [
      on(BASE.tsuki, {
        hit: { ...lunge("R", 4.6, 4.2, 3.8, 1.9), pitch: 0.38 },
        lance: { wind: [-3.8, 0.8, -3.0], hit: [-1.4, 1.4, 6.8] },
      }),
      on(BASE.tsuki, {
        ...HEFTY,
        lead: "L",
        swing: 5,
        wind: {
          ...lunge("L", 2.2, 3.0, 3.4, 0.2),
          ...twist(-0.75, 0.6),
          pitch: 0.44,
          headX: -0.55,
        },
        hit: { ...lunge("L", 5.0, 4.4, 4.2, 2.4), ...twist(-0.25, 0.35), pitch: 0.42, headX: -0.5 },
        lance: { wind: [-3.1, 0.3, 0.4], hit: [-2.2, 1.1, 5.4] },
      }),
    ],
    s: [
      on(BASE.dou, { ...HEFTY, arc: { ...STAFF, tilt: 0.1 }, hit: { py: -3.4 } }),
      on(BASE.gyaku, {
        ...HEFTY,
        trick: "spin",
        arc: { ...COUNTER, tilt: 0.14 },
        hit: { roll: 0.2, py: -3.6 },
      }),
      on(BASE.gyaku, {
        ...HEFTY,
        turns: -1,
        swing: 4.5,
        reap: true,
        wake: 14,
        arc: { ...COUNTER, tilt: -0.24 },
        wind: { ...twist(1.35, 0.1, -0.2), py: -2.8 },
        ...linger(-1),
      }),
    ],
    lift: [
      on(BASE.age, {
        ...TWO,
        both: wide,
        wind: { py: -4.4, ...twist(-0.75, 0.9) },
        hit: { py: 0.5, ...twist(-0.3, -0.68), pitch: -0.14 },
        arc: { ...LEVER, edge: [0.6, -1.95] },
      }),
    ],
    deep: [
      on(spear("L", -0.4, [0, -0.05, 1]), {
        swing: 6,
        wind: { ...COIL("L"), ...twist(-0.95, 0.2), py: -2.8, pz: -1.8 },
        hit: { ...lunge("L", 4.4, 4.2, 4.2, 2.2), ...twist(-0.45, 0.45), pitch: 0.32 },
      }),
      on(BASE.tsuki, {
        ...TWO,
        both: wide,
        lead: "L",
        drill: "bore",
        trick: "none",
        swing: 6,
        wind: { ...lunge("L", 4.4, 4.2, 5.4, 2.2), ...twist(-0.45, 0.62), pitch: 0.36 },
        hit: {
          ...lunge("L", 2.2, 2.0, 0.2, 0),
          ...twist(-0.2, -0.6),
          pitch: -0.12,
          headX: -0.55,
          ...legs([0.9, 1.4, 0.6, 0.14], [-0.3, 0.7, 0.95, 0.14]),
        },
        lance: {
          wind: [-2.7, -0.4, 2.8],
          hit: [-1.6, 4.4, 2.4],
          from: [0, -0.06, 1],
          dir: [0, 3, 1],
        },
      }),
      on(BASE.kabuto, {
        ...TWO,
        both: wide,
        wind: {
          ...twist(-0.2, -0.95),
          pitch: -0.12,
          headX: -0.4,
          ...feet(1.3, 1.2, 1.3, -1.8, 0.2, 0.4, 0.1),
          py: -0.6,
        },
        hit: { ...lunge("L", 4.2, 4.0, 4.2, 1.8), pitch: 0.34 },
        arc: { ...CHOP, edge: [-1.5, 0.12] },
      }),
    ],
    d: [on(PIERCE, { swing: 5.5, wind: { ...twist(-1.1, 0.1), pz: -1.8 }, ...linger(-1) })],
  },
  might: {
    b: {
      strike: on(BASE.tsuki, {
        ...TWO,
        flip: -1,
        dart: true,
        trail: "lift",
        rise: {
          ...twist(0, -0.2),
          pitch: -0.3,
          headX: -0.2,
          ...legs([1.65, 2.0, 0.5, 0.16], [1.45, 2.0, 0.6, 0.18]),
          ...armL([-0.8, 0.5, -1.2]),
        },
        wind: {
          ...twist(-0.75, 0.05),
          pitch: 0.35,
          headX: -0.3,
          ...legs([1.3, 1.9, 0.6, 0.16], [0.2, 1.7, 0.95, 0.18]),
        },
        hit: {
          ...twist(-0.35, 0.2),
          pitch: 0.95,
          headX: -0.8,
          ...legs([-0.1, 0.25, 1.05, 0.08], [-0.25, 0.6, 1.05, 0.1]),
          py: 0,
          pz: 0.8,
        },
        after: {
          ...feet(1.5, 1.2, 1.5, -2.2, 0.3, 0.45, 0.6),
          ...twist(-0.1, 0.8),
          py: -5.0,
          pz: 0.6,
          pitch: 0.24,
          headX: -0.7,
        },
        lance: { wind: [-3.6, 1.4, -1.6], hit: [-1.9, 0.3, 4.4], dir: [0.03, -0.12, 1] },
      }),
    },
    super: {
      strike: on(BASE.kabuto, {
        ...TWO,
        both: wide,
        wind: { ...twist(-0.3, -1.0), ...legs([1.1, 1.7, 0.5], [0.6, 1.8, 0.8]) },
        hit: { py: -4.6, pz: 1.4 },
        arc: { ...CHOP, edge: [-2.0, 0.4] },
      }),
    },
    "sub.a": {
      strike: on(BASE.dou, {
        ...TWO,
        both: wide,
        turns: 1,
        arc: { tilt: 0.12, ...STAFF },
        hit: { py: -3.6 },
      }),
    },
  },
  shows: (p) => ({
    enter: {
      firm: [8, 34],
      step: [[2, 30, 40]],
      R: [
        [0, hold([-4.6, 0.2, 2.4], [0.1, 0.5, 0.86])],
        [12, hold([-4.4, 1.2, 3.4], [0, 1, 0], [1, 0, 0])],
        [32, hold([-4.4, 1.9, 3.2], [0, 1, 0], [1, 0, 0])],
        [40, hold([-4.8, -0.4, 3], [-0.08, 0.98, 0.14], [0, 0.14, -0.98])],
      ],
      keys: [
        at(0, p.kneel, { twirl: 0 }),
        at(8, p.kneel, { py: -4.4, twirl: 0 }),
        at(22, {
          py: -1.2,
          twirl: Math.PI * 2.4,
          yaw: -0.1,
          chestY: -0.1,
          chestX: 0,
          headX: -0.2,
          ...feet(1.3, 1.4, 1.3, -1.2, 0.2, 0.6),
          ...armL([0.3, 0.8, -0.7]),
        }),
        at(33, {
          py: -0.4,
          twirl: Math.PI * 4,
          chestX: -0.2,
          chestY: -0.1,
          headX: -0.1,
          ...feet(1.4, 1.2, 1.5, -1, 0.3, 0.6),
          ...legs([0.3, 0.5], [1.15, 1.5, 0.3, 0.3]),
          ...armL([0.4, 0.9, -0.6]),
        }),
        at(41, {
          py: -2.7,
          twirl: Math.PI * 4,
          waistX: 0.1,
          chestX: 0.24,
          chestY: 0.06,
          headX: -0.44,
          ...feet(1.6, 1.3, 1.7, -0.9, 0.3, 0.6),
          ...HIP,
        }),
        at(56, {
          py: -1.5,
          twirl: Math.PI * 4,
          waistX: 0.02,
          chestX: 0,
          chestY: 0.1,
          headX: -0.2,
          ...feet(1.6, 1.3, 1.7, -0.9, 0.3, 0.6),
          ...HIP,
        }),
      ],
    },
    win: {
      R: [
        [0, hold([-4.6, -0.8, 2.6], [0.1, 0.6, 0.8])],
        [12, hold([-4.6, -0.4, 1.6], [0, 0.95, 0.3], [0, 0.3, -0.95])],
        [21, hold([-3.4, 6.2, 1.4], [0.14, 0.98, 0.1], [0, 0.1, -0.98])],
        [34, hold([-3.8, 3.2, 1.8], [0.06, 0.98, 0.18], [0, 0.18, -0.98])],
        [43, hold([-3.3, 6.4, 1.3], [0.16, 0.98, 0.1], [0, 0.1, -0.98])],
      ],
      keys: [
        at(0, { py: -2, chestX: 0.2, ...HIP }),
        at(12, {
          py: -2.3,
          waistX: 0.08,
          chestX: 0.2,
          headX: -0.4,
          ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7),
          ...HIP,
        }),
        at(21, {
          py: -0.4,
          waistX: -0.08,
          chestX: -0.3,
          chestZ: -0.1,
          headX: -0.44,
          ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7),
          ...HIP,
        }),
        at(34, {
          py: -1.8,
          waistX: 0.02,
          chestX: 0.04,
          chestZ: -0.04,
          headX: -0.4,
          ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7),
          ...HIP,
        }),
        at(43, {
          py: -0.3,
          waistX: -0.1,
          chestX: -0.32,
          chestZ: -0.12,
          headX: -0.46,
          ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7),
          ...HIP,
        }),
        at(60, {
          py: -0.7,
          waistX: -0.06,
          chestX: -0.24,
          chestZ: -0.1,
          headX: -0.36,
          ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7),
          ...HIP,
        }),
      ],
    },
    lose: {
      two: [14, FOREVER],
      sunk: 1,
      R: [
        [0, hold([-4.6, -0.2, 3], [0, 0.94, 0.3], [0, 0.3, -0.94])],
        [22, hold([-1.6, 1.8, 4.4], [0.04, 0.99, -0.06], [0, -0.06, -0.99])],
      ],
      keys: [
        at(0, { py: -1.8, chestX: 0.2, headX: 0 }),
        at(24, p.kneel, { py: -4.7, chestX: 0.52, headX: 0.14 }),
        at(44, p.kneel, { py: -4.4, chestX: 0.48, chestY: -0.06, headX: 0.52, headZ: 0.14 }),
      ],
    },
  }),
  rouse: {
    fling: { waistX: -0.06, chestX: -0.16, headX: 0.08, ...armL([0.3, 1.0, -1.1, 0.2]) },
    R: [
      hold([-1.8, -1, 4.6], [0.5, -0.8, 0.3], [0, -0.3, -0.9]),
      hold([-3.9, 1.6, 2.4], [0.1, 0.99, 0.1], [0, 0.1, -0.99]),
    ],
  },
  click: 40,
};

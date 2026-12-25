import { SUPPORT, arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, mirrored, on, twist } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { SAIL, scenes } from "#/motion/scenes.ts";
import { at } from "#/motion/show-kit.ts";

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
    carry: {
      ...armR([-0.05, 0.26, -1.2, 0, 0.1]),
      ...armL([0.1, 0.26, -0.6]),
      gun: 1,
      rg: 1,
      lg: 0.4,
    },
    poses: scenes(SAIL, {
      stand: { ...armR([-0.3, 0.22, -1.5]), ...armL([0.2, 0.32, -0.3]) },
      walk: { chestX: -0.08, ...armR([-0.15, 0.24, -1.3]), ...armL([0.12, 0.28, -0.4]) },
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
    main: { ready: { ...armL([0.35, 0.4, -0.55]) }, aim: "R", lead: -0.15, kick: 1, legs: "none" },
    shot: jab("gun", "R", {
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
      ready: { ...SUPPORT, ...lean(-0.05) },
      aim: "R",
      two: true,
      kick: 0.5,
      legs: "kneel",
      shake: 1.1,
    },
    spmelee: {
      ready: {
        ...lean(0.7, 0.35),
        headX: 0.2,
        py: -2.6,
        ...arms([-0.45, 0.02, -1.7, 0.35], [-0.8, -0.02, -2.1, -0.4]),
      },
      fire: {
        ...lean(-0.4, -0.1),
        headX: -0.35,
        py: -0.6,
        ...arms([0.45, 1.15, -0.25], [-2.95, 0.12, -0.05]),
        lg: -0.4,
      },
      legs: "wide",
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
    cs: { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.3, legs: "brace" },
    super: {
      ready: { ...SUPPORT, ...lean(0.1) },
      aim: "R",
      two: true,
      kick: 0.6,
      legs: "kneel",
      shake: 1.7,
    },
  },
  strikes: {
    n: [on(FIST.push, { trick: "backflip", hit: { ...twist(0.2, -0.5), pitch: -0.5 } })],
    f: [FIST.push],
    s: [on(mirrored(FIST.round), {})],
    b: [FIST.high],
    d: [FIST.flying],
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
        at(32, {
          py: -0.2,
          yaw: -0.24,
          chestX: -0.2,
          chestY: 0.3,
          headX: -0.12,
          headY: -0.1,
          ...feet(0.55, 1.2, 0.6, -1, 0.1, 0.5),
          ...armR([0.1, 0.4, -0.9]),
          ...armL([-1.35, 0.5, -0.2]),
          lw: 0.5,
          lg: -0.35,
        }),
        at(48, {
          py: -0.3,
          yaw: -0.24,
          chestX: -0.16,
          chestY: 0.26,
          headX: -0.08,
          headY: -0.08,
          ...feet(0.55, 1.2, 0.6, -1, 0.1, 0.5),
          ...armR([0.06, 0.36, -0.9]),
          ...armL([-1.22, 0.5, -0.28]),
          lw: 0.5,
          lg: -0.35,
        }),
      ],
    },
    win: {
      keys: [
        at(0, {
          py: -1,
          chestX: 0.14,
          headX: 0.14,
          ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3),
          ...armR([-0.7, 0.1, -1.5]),
          ...armL([-0.8, 0.1, -1.6]),
        }),
        at(26, {
          py: 0,
          yaw: 0,
          waistY: 0,
          chestX: -0.32,
          chestY: 0,
          headX: -0.24,
          ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3),
          ...armR([-0.5, 1.15, -0.16]),
          ...armL([-0.5, 1.3, -0.12]),
          lw: 0.35,
          lg: -0.4,
        }),
        at(46, {
          py: -0.15,
          yaw: 0,
          waistY: 0,
          chestX: -0.24,
          chestY: 0,
          headX: -0.18,
          ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3),
          ...armR([-0.45, 1.05, -0.2]),
          ...armL([-0.45, 1.2, -0.16]),
          lw: 0.35,
          lg: -0.4,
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

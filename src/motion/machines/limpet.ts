import { arms, jab, lean } from "#/motion/action-kit.ts";
import { ease } from "#/motion/keyframes.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, brace, mirrored, on, twist, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { BALL, scenes } from "#/motion/scenes.ts";
import { at, both } from "#/motion/show-kit.ts";

const CREEP: Part = legs([1.5, 2.0, 0.45, 0.34], [1.15, 1.95, 0.55, 0.36]);
const SLAP: Strike = on(FIST.straight, {
  swing: 4,
  trick: "none",
  both: { rg: -0.35, lg: -0.35 },
  wind: {
    ...twist(-0.95, -0.15),
    pitch: -0.05,
    py: 0.5,
    pz: -0.4,
    ...CREEP,
    ...armR([-2.45, 0.75, -1.3]),
    ...armL([-1.5, 0.45, -0.9]),
  },
  hit: {
    ...twist(0.5, 0.6),
    pitch: 0.35,
    headX: -0.4,
    py: 0,
    pz: 1.7,
    ...CREEP,
    ...armR([-1.45, 0.05, -0.08]),
    ...armL([-1.75, 0.65, -0.7]),
  },
});

export const limpet: MachineMotion = {
  style: {
    leg: 4.54,
    arm: 3.95,
    stride: 9,
    gait: { bob: 1, sway: 1, twist: 0, arms: 0, high: 0.7 },
    heavy: 0.86,
    hover: true,
    gunBody: false,
    aimWrist: 0,
    dome: true,
    carry: { ...armR([-0.3, 0.34, -0.8]), ...armL([-0.3, 0.34, -0.8]), gun: 1, rg: 0.8, lg: 0.8 },
    poses: scenes(BALL, {
      stand: {
        yaw: 0,
        chestX: 0.2,
        waistX: 0.16,
        headX: -0.3,
        py: -1.0,
        ...feet(0.9, 0.6, 0.9, -0.5, 0.45, 0.45),
        ...armR([-0.45, 0.4, -0.85]),
        ...armL([-0.45, 0.4, -0.85]),
      },
      walk: {
        pitch: 0.16,
        chestX: 0.22,
        waistX: 0.16,
        py: -1.2,
        ...feet(1.1, 0.9, 1.1, -0.8, 0.35, 0.4),
      },
      dash: { ...armR([0.1, 0.4, -0.8]), ...armL([0.1, 0.4, -0.8]) },
      cruise: { ...armR([0.05, 0.42, -0.8]), ...armL([0.05, 0.42, -0.8]) },
      land: { py: -2.0, ...feet(1.3, 1.0, 1.3, -0.9, 0.45, 0.5) },
      kneel: { py: -2.4, ...feet(1.4, 1.2, 1.4, -1.2, 0.45, 0.5, 0.3) },
      guard: {
        pack: 0.7,
        py: -1.9,
        chestX: 0.5,
        waistX: 0.35,
        headX: -0.4,
        waistY: 0,
        chestY: 0,
        headY: 0,
        ...feet(1.2, 0.9, 1.2, -0.9, 0.4, 0.45),
        ...armR([-0.9, 0.15, -1.4]),
        ...armL([-0.9, 0.15, -1.4]),
      },
    }),
  },
  acts: {
    main: { ready: { ...lean(-0.25), headX: 0.1, py: 0.5 }, aim: "both", kick: 1.6, legs: "none" },
    shot: jab("gunL", "L", {
      kick: 1.7,
      ready: { ...lean(0.5), headX: -0.5, rx: 0.4, rz: 0.6, re: -0.7 },
      fire: { ...lean(-0.12), rx: 0.5, rz: 0.9, re: -0.5 },
    }),
    sub: {
      ready: {
        ...lean(0.75),
        headX: -0.2,
        py: -1.2,
        ...arms([-0.5, 0.25, -1.45, 0.95], [-0.5, 0.25, -1.45, -0.95]),
        rg: 1.1,
        lg: 1.1,
      },
      fire: {
        ...lean(1.0),
        headX: -0.65,
        py: -1.6,
        ...arms([-0.75, 0.95, -0.12], [-0.75, 0.95, -0.12]),
        rg: -0.2,
        lg: -0.2,
      },
      legs: "wide",
    },
    "sub.back": {
      ready: {
        ...lean(-0.35),
        headX: 0.1,
        ...arms([-2.5, 0.7, -0.8], [-2.5, 0.7, -0.8]),
        rg: 1.1,
        lg: 1.1,
        py: 0.9,
      },
      fire: {
        ...lean(0.75),
        headX: -0.6,
        ...arms([-0.45, 0.85, -0.05], [-0.45, 0.85, -0.05]),
        rg: -0.2,
        lg: -0.2,
        py: -1.2,
        pack: 0.4,
      },
      legs: "wide",
    },
    spshot: {
      ready: {
        ...lean(1.15),
        headX: -0.8,
        py: -3.6,
        ...arms([-1.05, 0.4, -0.3], [-1.05, 0.4, -0.3]),
        rg: -0.2,
        lg: -0.2,
        pack: 0.6,
      },
      palm: { out: 1.2, fore: 0.9 },
      kick: 1.4,
      legs: "wide",
    },
    spmelee: {
      ready: {
        ...lean(0.8),
        headX: 0,
        py: -2.2,
        ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]),
        pack: 0.9,
      },
      legs: "wide",
    },
    mouth: {
      ready: {
        ...lean(0.8),
        headX: 0,
        py: -2.2,
        ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]),
        pack: 0.9,
      },
      kick: 1.8,
      legs: "wide",
    },
    cs: {
      ready: { ...lean(-0.2), ...arms([-1.9, 0.3, -1.3], [-1.9, 0.3, -1.3]) },
      fire: { ...lean(0.95), headX: -0.3, ...arms([-0.85, 0.2, -0.1], [-0.85, 0.2, -0.1]) },
      legs: "kneel",
    },
    super: {
      ready: {
        ...lean(0.8),
        headX: -0.6,
        ...arms([0.35, 1.05, -0.4], [0.35, 1.05, -0.4]),
        pack: 0.7,
      },
      kick: 1,
      legs: "wide",
    },
  },
  strikes: {
    n: [
      on(SLAP, {
        next: on(mirrored(SLAP), {
          flip: -1,
          hit: { ...twist(-0.7, 0.5), pz: 1.4 },
          after: {
            ...twist(0, -0.5),
            pitch: -0.4,
            headX: 0.4,
            ...legs([1.6, 0.5, 0.5, 0.24], [1.6, 0.5, 0.5, 0.24]),
            ...armR([-0.4, 1.2, -0.4]),
            ...armL([-0.4, 1.2, -0.4]),
          },
        }),
      }),
    ],
    f: [
      on(FIST.butt, { swing: 4 }),
      on(FIST.butt, {
        swing: 5,
        wind: { ...twist(0, -0.95), pitch: -0.4, headX: 0.5, pz: -1.6 },
        hit: { ...twist(0, 1.05), pitch: 0.72, headX: -0.4, pz: 2.2 },
        ...brace("L"),
      }),
    ],
    s: [
      on(FIST.shove, {
        swing: 5,
        both: { rg: -0.35, lg: -0.35 },
        wind: {
          ...twist(0, -0.3),
          pitch: 0.1,
          py: 0.2,
          pz: 0.8,
          ...CREEP,
          ...armR([-1.9, 0.8, -1.0]),
          ...armL([-1.9, 0.8, -1.0]),
        },
        hit: {
          ...twist(0, 0.85),
          pitch: 0.4,
          headX: -0.55,
          pz: 1.8,
          ...legs([0.9, 0.8, 0.5, 0.3], [0.5, 0.6, 0.7, 0.34]),
        },
      }),
    ],
    b: [on(FIST.stomp, {})],
    d: [on(FIST.butt, { both: { pack: 0.8 }, hit: { ...twist(0, 1.1), pitch: 0.7 } })],
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel, { pack: -0.2 }),
        at(12, p.kneel, { pack: -0.2, py: -2.7 }),
        at(18, { py: -0.4, pack: 1.1, chestX: 0.04, headX: -0.3, ...both(-0.9, 0.9, -0.6) }),
        at(27, { py: -1.4, pack: 0.9, chestX: 0.1, headX: -0.3, ...both(-0.8, 0.8, -0.8) }),
        at(32, { py: -2, pack: 0, chestX: 0.3, headX: -0.3, ...both(-0.6, 0.4, -1.1) }),
        at(39, { py: -0.5, pack: 1.05, chestX: 0.04, headX: -0.34, ...both(-0.9, 0.9, -0.6) }),
        at(54, { py: -0.9, pack: 0.5, chestX: 0.14, headX: -0.3, ...both(-0.6, 0.6, -0.9) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -2.2, pack: 0, chestX: 0.3, ...both(-0.6, 0.3, -1.1) }),
        at(12, { py: -0.2, pack: 1.1, chestX: -0.04, headX: -0.36, ...both(-2.4, 0.8, -0.5) }),
        at(30, { py: -0.7, pack: 1.05, chestX: 0, headX: -0.3, ...both(-2.3, 0.8, -0.5) }),
      ],
      live: (q, t) => {
        const k = ease((t - 14) / 8);
        const beat = (t - 14) * 0.105;
        q.px += 0.9 * Math.sin(beat) * k;
        q.roll -= 0.1 * Math.sin(beat) * k;
        q.py += 0.45 * Math.abs(Math.sin(beat * 2)) * k;
        q.pack += 0.1 * Math.sin(beat * 2) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.4, pack: 0.6, chestX: 0.2 }),
        at(16, { py: -2, pack: 0.3, chestX: 0.4, headX: 0.1, ...both(-0.6, 0.2, -1.2) }),
        at(26, {
          py: -3.6,
          pitch: 0.06,
          waistX: 0.3,
          chestX: 0.5,
          headX: 0.5,
          pack: -0.3,
          ...feet(1.1, 0.6, 1.1, -0.2, 0.5, 0.5),
          ...both(-0.8, 0.05, -1.7),
        }),
        at(40, {
          py: -3.4,
          pitch: 0.05,
          waistX: 0.3,
          chestX: 0.5,
          headX: 0.5,
          pack: -0.25,
          ...feet(1.1, 0.6, 1.1, -0.2, 0.5, 0.5),
          ...both(-0.8, 0.05, -1.7),
        }),
      ],
    },
  }),
  click: 32,
};

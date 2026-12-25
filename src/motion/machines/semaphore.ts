import { arms, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, cut, flash, linger, lunge, on, twist, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Hold, type Part } from "#/motion/pose.ts";
import { SAIL, scenes } from "#/motion/scenes.ts";
import { at, hold } from "#/motion/show-kit.ts";

const mirror = (o: Hold): Hold => ({
  h: [-o.h[0], o.h[1], o.h[2]],
  d: [-o.d[0], o.d[1], o.d[2]],
  e: [-o.e[0], o.e[1], o.e[2]],
});

const flag = hold([-4.2, 1.6, 1.4], [-0.2, 0.97, 0.1], [-0.97, -0.2, 0]);
const furled = hold([-1.7, -2, 4.2], [0.7, -0.62, 0.36], [0, -0.5, -0.86]);

const FLAGS_WIND: Part = armL([-0.5, 1.3, -0.2]);

const FLAGS: Record<
  "whirl" | "shear" | "spread" | "raise" | "drop",
  Pick<Strike, "arc" | "arcL">
> = {
  whirl: {
    arc: { tilt: 0.12, hand: [0.7, -2.1], edge: [2.1, -2.2], cross: 0.5 },
    arcL: { tilt: -0.05, hand: [-2.0, 1.2], edge: [-2.3, 1.9] },
  },
  shear: {
    arc: { tilt: 0.7, hand: [-1.5, 1.3], edge: [-2.3, 1.7], cross: -0.2 },
    arcL: { tilt: 0.7, hand: [-1.5, 1.3], edge: [-2.3, 1.7] },
  },
  spread: {
    arc: { tilt: -0.4, hand: [0.6, -1.9], edge: [1.7, -2.2], cross: 0.45 },
    arcL: { tilt: -0.4, hand: [0.6, -1.9], edge: [1.7, -2.2] },
  },
  raise: {
    arc: { tilt: 1.36, hand: [0.7, -2.0], edge: [2.0, -2.3], cross: 0.5 },
    arcL: { tilt: 1.36, hand: [0.7, -2.0], edge: [2.0, -2.3] },
  },
  drop: {
    arc: { tilt: 1.3, hand: [-2.0, 1.1], edge: [-2.7, 1.3], cross: -0.3 },
    arcL: { tilt: 1.3, hand: [-2.0, 1.1], edge: [-2.7, 1.3] },
  },
};
const SIGNAL: Strike = on(BASE.kabuto, {
  ...FLAGS.drop,
  swing: 5,
  apart: true,
  wind: { ...twist(0, -0.95), pitch: -0.14 },
  hit: { ...twist(0, 1.05), pitch: 0.34, py: -3.2 },
  after: { ...twist(0, 0.55), pitch: 0.2, headX: -0.5, ...lunge("L", 2.8, 2.8, 2.6, 0.8) },
});

export const semaphore: MachineMotion = {
  style: {
    leg: 7.1,
    arm: 4.75,
    stride: 12,
    gait: { bob: 0.9, sway: 0.3, twist: 0.6, arms: 1.7, high: 1.5 },
    heavy: 1.12,
    hover: false,
    gunBody: false,
    aimWrist: -1.35,
    wield: {
      reach: 6.1,
      always: true,
      keel: {
        rest: { h: [-4.9, -1.2, 1.2], d: [-0.42, 0.88, 0.2], e: [0.9, 0.42, 0] },
        trail: { h: [-5.2, -0.4, -0.6], d: [-0.86, -0.1, -0.5], e: [0, -1, 0] },
        lift: { h: [-5.2, 0.6, 0.2], d: [-0.84, 0.5, -0.2], e: [0, -1, -0.4] },
        side: { h: [-5.0, 0.6, 1.2], d: [-0.8, 0.5, 0.3], e: [0, -1, -0.4] },
      },
    },
    carry: {
      ...armR([0.1, 0.4, -0.5]),
      ...armL([0.15, 0.42, -0.45, 0, -0.7, 3]),
      blade: 1,
      rg: 1,
      lg: 1,
    },
    poses: scenes(SAIL, {
      stand: {
        yaw: 0.1,
        waistY: -0.05,
        chestY: -0.05,
        chestX: -0.1,
        waistX: -0.04,
        py: -0.3,
        ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25),
        ...armL([0.1, 0.42, -0.3, 0, 0.9]),
      },
      walk: {
        pitch: 0.02,
        chestX: -0.08,
        ...feet(0.25, 0, 0.25, 0, 0.12, 0.12),
        ...armL([0.1, 0.36, -0.4, 0, 0.7]),
      },
      dash: { chestX: -0.22, ...armL([0.75, 1.05, -0.1, 0, -0.3, 3]) },
      cruise: { chestX: -0.18, ...armL([0.55, 1.15, -0.1, 0, -0.3, 3]) },
      push: { ...armL([0.4, 0.5, -0.1, 0, -0.5, 3]) },
      rise: { ...armL([0.2, 1.1, -0.1, 0, -0.5, 3]) },
      float: { ...armL([0, 1.35, -0.1, 0, -0.4, 3]) },
      reach: { ...armL([-0.1, 1.45, -0.1, 0, -0.4, 3]) },
      land: { py: -2.6, ...armL([0.3, 1.2, -0.2, 0, -0.4, 3]) },
      kneel: { ...armL([0.2, 1.0, -0.3, 0, -0.4, 3]) },
      guard: { ...armL([-1.15, 0.1, -1.0, -0.35, 1.2]) },
    }),
  },
  acts: {
    main: {
      ready: { ...armL([0.5, 0.75, -0.3, 0, -0.4, 3]) },
      aim: "R",
      lead: -0.6,
      kick: 0.9,
      legs: "none",
      point: true,
    },
    shot: {
      ready: {
        ...lean(-0.45),
        headX: -0.45,
        ...arms([-2.95, 0.3, -0.05, 0, 1.45], [-2.95, 0.3, -0.05, 0, 1.45]),
        py: 0.4,
      },
      fire: {
        ...lean(0.85),
        pitch: 0.2,
        headX: -0.55,
        ...arms([-1.0, 0.35, -0.05, 0, 1.2], [-1.0, 0.35, -0.05, 0, 1.2]),
        py: -1.0,
      },
      legs: "charge",
      loose: true,
      pump: 1,
      late: 2,
    },
    sub: {
      ready: {
        ...lean(-0.3),
        headX: -0.15,
        ...arms([-2.95, 0.1, -0.08, 0, 1.45], [0.15, 1.25, -0.05, 0, 1.45]),
      },
      fire: {
        ...lean(0.35, 0.3),
        ...arms([-1.5, 0.06, -0.04, 0, 1.3], [0.3, 1.35, -0.05, 0, 1.45]),
      },
      legs: "stand",
      loose: true,
    },
    "sub.side": {
      ready: {
        ...lean(-0.25, -0.7),
        headX: -0.05,
        ...arms([0.75, 1.05, -0.08, 0, 1.45], [0.35, 1.3, -0.05, 0, 1.45]),
      },
      fire: {
        ...lean(0.6, 0.75),
        pitch: 0.16,
        headX: -0.35,
        ...arms([-1.6, 0.02, -0.04, 0, 1.35], [0.8, 0.95, -0.05, 0, 1.4]),
      },
      legs: "charge",
      loose: true,
      late: 5,
    },
    "sub.back": {
      ready: {
        ...lean(-0.2),
        headX: 0,
        ...arms([-0.1, 1.5, -0.04, 0, 1.45], [-0.1, 1.5, -0.04, 0, 1.45]),
      },
      fire: {
        ...lean(0.1),
        headX: -0.1,
        ...arms([-1.45, -0.12, -0.35, 0.35, 0.35], [-1.45, -0.12, -0.35, -0.35, 0.35]),
      },
      legs: "wide",
      loose: true,
      late: 5,
    },
    again: {
      ready: {
        ...lean(-0.3),
        headX: -0.1,
        ...arms([-0.2, 1.5, -0.04, 0, 1.45], [-0.2, 1.5, -0.04, 0, 1.45]),
      },
      fire: {
        ...lean(0.45),
        pitch: 0.1,
        headX: -0.3,
        ...arms([-1.55, 0.28, -0.04, 0, 1.4], [-1.55, 0.28, -0.04, 0, 1.4]),
      },
      legs: "charge",
      loose: true,
      late: 5,
    },
    spshot: {
      ready: {
        ...lean(0.35, 0.5),
        headX: 0.1,
        ...arms([-0.9, 0.2, -0.9, 0, 0.9], [0.55, 0.7, -0.6, 0, 1.2]),
      },
      fire: {
        ...lean(-0.35, -0.35),
        headX: -0.25,
        ...arms([-2.55, 0.85, -0.06, 0, 1.2], [0.35, 1.2, -0.1, 0, 1.45]),
      },
      legs: "stand",
      loose: true,
    },
    "spshot.back": {
      ready: {
        ...lean(-0.2),
        headX: -0.2,
        ...arms([-2.8, 0.5, -0.05, 0, 1.45], [-2.8, 0.5, -0.05, 0, 1.45]),
      },
      fire: { ...lean(-0.1), ...arms([0, 1.5, -0.04, 0, 1.45], [-2.85, 0.35, -0.05, 0, 1.45]) },
      legs: "stand",
      loose: true,
    },
    spmelee: {
      ready: {
        ...lean(0.22),
        pitch: 0.24,
        headX: -0.3,
        ...arms([-1.35, 1.2, -0.05, 0, 1.4], [-1.35, 1.2, -0.05, 0, 1.4]),
      },
      legs: "leap",
      loose: true,
      spin: 1,
    },
    "spmelee.fore": {
      ready: {
        ...lean(-0.3, -0.5),
        headX: -0.2,
        ...arms([-2.9, 0.25, -0.06, 0, 1.45], [0.5, 1.0, -0.1, 0, 1.4]),
      },
      fire: {
        ...lean(0.35, 0.35),
        pitch: 0.55,
        headX: -0.75,
        ...arms([-1.75, 0.04, -0.04, 0, 1.35], [0.95, 0.75, -0.06, 0, 1.35]),
      },
      legs: "charge",
      loose: true,
      slip: 1,
      late: -6,
    },
    cs: {
      ready: {
        ...lean(-0.4),
        headX: -0.2,
        ...arms([-2.9, 0.3, -0.05, 0, 1.45], [-2.9, 0.3, -0.05, 0, 1.45]),
      },
      fire: { ...lean(0.45), ...arms([-1.25, 0.75, -0.04, 0, 1.3], [-1.25, 0.75, -0.04, 0, 1.3]) },
      legs: "brace",
      loose: true,
    },
    super: {
      ready: {
        ...lean(-0.35),
        headX: -0.3,
        ...arms([-2.95, 0.22, -0.04, 0, 1.45], [-2.95, 0.22, -0.04, 0, 1.45]),
      },
      fire: { ...lean(0.1), ...arms([-1.55, 1.0, -0.04, 0, 1.45], [-1.55, 1.0, -0.04, 0, 1.45]) },
      legs: "stand",
      loose: true,
    },
  },
  strikes: {
    n: [
      on(BASE.kesa, { both: FLAGS_WIND, arc: { tilt: 0.55 } }),
      on(BASE.gyaku, { ...FLAGS.whirl, swing: 4, hit: { roll: 0.2 } }),
      on(BASE.kesa, { ...FLAGS.shear, swing: 4, hit: { ...twist(0.2, 0.95), pitch: 0.4 } }),
      on(BASE.kaeshi, {
        ...FLAGS.spread,
        swing: 4,
        wind: { ...twist(0, 0.8), pitch: 0.2 },
        hit: { ...twist(0, -0.5), pitch: -0.1, headX: 0 },
      }),
      SIGNAL,
    ],
    f: [
      on(BASE.tsuki, { arcL: { tilt: 0.2, hand: [-0.4, -1.8], edge: [-0.7, -2.4] } }),
      on(BASE.kabuto, {
        ...FLAGS.drop,
        flip: 1,
        swing: 4.5,
        trick: "none",
        wind: {
          ...twist(0, -0.95),
          pitch: -0.1,
          ...legs([1.5, 1.9, 0.6, 0.12], [1.3, 1.9, 0.7, 0.14]),
        },
        hit: { ...twist(0, 1.05), pitch: 0.4, py: -3.4 },
        ...linger(1),
      }),
    ],
    s: [
      on(BASE.dou, {
        arc: { tilt: 0.3 },
        arcL: { tilt: -0.1, hand: [-1.0, -1.5], edge: [-1.3, -1.9] },
        wind: FLAGS_WIND,
      }),
      on(BASE.gyaku, { ...FLAGS.whirl, swing: 4, trick: "spin", hit: { roll: 0.24 } }),
      on(BASE.age, {
        ...FLAGS.raise,
        swing: 4,
        trick: "spin",
        wind: { ...twist(0, 0.95), pitch: 0.24 },
        hit: { ...twist(0, -0.6), pitch: -0.1 },
      }),
      on(cut({ tilt: 0.05, from: 2.05, to: -2.1, lead: "L", lean: 0.2 }), {
        swing: 4,
        trick: "spin",
        arcL: { tilt: 0.05, hand: [-0.6, -1.2], edge: [-0.8, -1.5] },
        hit: { roll: 0.3 },
      }),
      on(BASE.kabuto, {
        ...FLAGS.drop,
        flip: 1,
        swing: 4.5,
        wind: { ...twist(0, -0.95), pitch: -0.14 },
        hit: { ...twist(0, 1.1), pitch: 0.36, py: -4.0 },
      }),
    ],
    lift: [
      on(BASE.age, {
        turns: 1,
        arcL: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] },
        wind: { py: -4.0 },
        hit: { py: 1.0 },
      }),
    ],
    b: [
      on(BASE.age, {
        arcL: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] },
        hit: { py: 0.6 },
      }),
    ],
    d: [
      on(flash(1), { arcL: { tilt: 0.1, hand: [-1.1, -1.6], edge: [-1.4, -2.0] } }),
      on(BASE.dou, { ...FLAGS.shear, swing: 4.5, turns: 1, ...linger(1) }),
    ],
    rush: [
      on(BASE.gyaku, { ...FLAGS.whirl, swing: 4, trick: "none", hit: { roll: 0.2 } }),
      on(BASE.kesa, {
        ...FLAGS.shear,
        swing: 4,
        trick: "none",
        hit: { ...twist(0.2, 0.95), pitch: 0.4 },
      }),
      on(BASE.kaeshi, {
        ...FLAGS.spread,
        swing: 4,
        trick: "none",
        wind: { ...twist(0, 0.8), pitch: 0.2 },
        hit: { ...twist(0, -0.5), pitch: -0.1, headX: 0 },
      }),
      on(BASE.gyaku, { ...FLAGS.whirl, swing: 4, trick: "spin" }),
      on(BASE.age, {
        ...FLAGS.raise,
        swing: 4,
        trick: "corkscrew",
        wind: { ...twist(-0.2, 0.95) },
        hit: { ...twist(0.2, -0.6), py: 0.8 },
      }),
      SIGNAL,
    ],
    pass: [
      on(flash(1), {
        arcL: { tilt: 0.1, hand: [-1.1, -1.6], edge: [-1.4, -2.0] },
        after: linger(1).after,
        poise: true,
      }),
    ],
  },
  shows: (p) => {
    const cross = hold([-1.7, -2, 4.2], [0.7, -0.62, 0.36], [0, -0.5, -0.86]);
    const wide = hold([-5.9, 1.7, 0.4], [-1, 0.06, 0.06], [0, -1, 0]);
    const high = hold([-3.8, 5.2, 0.8], [-0.5, 0.86, 0.06], [-0.86, -0.5, 0]);
    const down = hold([-4.4, -2, 1.4], [-0.62, -0.76, 0.18], [0.76, -0.62, 0]);
    const over2 = hold([-1.7, 5.4, 1.2], [0.56, 0.82, 0.12], [0.82, -0.56, 0]);
    const over3 = hold([-1.9, 5.4, 0.5], [0.56, 0.82, -0.02], [0.82, -0.56, 0]);
    const low = hold([-2.2, -1.6, 3.8], [0.42, -0.86, 0.3], [0, -0.33, -0.94]);
    return {
      enter: {
        R: [
          [0, down],
          [14, cross],
          [20, cross],
          [27, wide],
          [35, wide],
          [42, high],
        ],
        L: [
          [0, mirror(down)],
          [14, mirror(cross)],
          [20, mirror(cross)],
          [27, mirror(wide)],
          [35, mirror(wide)],
          [42, mirror(down)],
        ],
        keys: [
          at(0, p.land),
          at(14, {
            py: -0.7,
            chestX: 0.06,
            headX: 0,
            ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25),
          }),
          at(27, {
            py: -0.1,
            chestX: -0.2,
            headX: -0.1,
            ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25),
          }),
          at(42, {
            py: -0.2,
            chestX: -0.14,
            chestZ: 0.06,
            headX: -0.1,
            headY: -0.3,
            ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25),
          }),
        ],
      },
      win: {
        R: [
          [0, cross],
          [12, cross],
          [22, over2],
          [38, over2],
          [46, high],
        ],
        L: [
          [0, mirror(cross)],
          [12, mirror(cross)],
          [22, mirror(over3)],
          [38, mirror(over3)],
          [46, mirror(high)],
        ],
        keys: [
          at(0, { py: -0.8, chestX: 0.12, headX: 0.1 }),
          at(12, { py: -1, chestX: 0.14, headX: 0.1 }),
          at(22, {
            py: 0,
            chestX: -0.18,
            headX: -0.16,
            ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25),
          }),
          at(38, { py: -0.1, chestX: -0.14, headX: -0.12 }),
          at(48, { py: -0.4, chestX: -0.24, headX: -0.24, ...feet(1, 0.9, 1, -0.7, 0.3, 0.4) }),
          at(62, { py: -0.4, chestX: -0.18, headX: -0.18, ...feet(1, 0.9, 1, -0.7, 0.3, 0.4) }),
        ],
      },
      lose: {
        R: [
          [0, down],
          [24, low],
        ],
        L: [
          [0, mirror(down)],
          [24, mirror(hold([-2.2, -1.6, 3.4], [0.42, -0.88, 0.14], [0, -0.33, -0.94]))],
        ],
        keys: [
          at(0, { py: -0.8, chestX: 0.16 }),
          at(24, p.kneel, { py: -4.2, chestX: 0.36, headX: 0.1 }),
          at(44, p.kneel, { py: -4, chestX: 0.34, headX: 0.5 }),
        ],
      },
    };
  },
  rouse: { R: [furled, flag], L: [mirror(furled), mirror(flag)] },
  click: 42,
};

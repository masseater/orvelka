import { arms, lean } from "#/motion/action-kit.ts";
import { ease } from "#/motion/keyframes.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { FIST, GLOVE, lunge, mirrored, on, twist, wide, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs, type Part } from "#/motion/pose.ts";
import { BALL, scenes } from "#/motion/scenes.ts";
import { FISTS, FLEX, at, both } from "#/motion/show-kit.ts";

const GUARD: Part = { ...armR([-1.2, 0.2, -1.75, 0.3]), ...armL([-1.25, 0.2, -1.7, -0.3]) };

const CLINCH: Strike = on(FIST.shove, {
  both: wide,
  wind: {
    ...twist(0, -0.5),
    pitch: -0.08,
    headX: 0.1,
    py: -2.8,
    pz: -1.6,
    ...armR([-0.75, 1.35, -0.55, 0.3]),
    ...armL([-0.75, 1.35, -0.55, -0.3]),
    rg: -0.3,
    lg: -0.3,
  },
  hit: {
    ...armR([-1.5, 0.16, -0.25, 0.2]),
    ...armL([-1.5, 0.16, -0.25, -0.2]),
    rg: 0.5,
    lg: 0.5,
    py: -2.6,
    pz: 1.8,
  },
});
const HOIST: Strike = on(FIST.shove, {
  sweep: true,
  apart: true,
  both: wide,
  trick: "none",
  wind: {
    ...twist(0, 0.8),
    pitch: 0.24,
    headX: -0.5,
    py: -4.2,
    pz: 0.4,
    ...armR([-1.05, 0.12, -0.55]),
    ...armL([-1.05, 0.12, -0.55]),
    rg: 0.8,
    lg: 0.8,
  },
  hit: {
    ...twist(0, -0.45),
    pitch: -0.1,
    headX: 0.45,
    ...legs([0.6, 1.1, 0.7, 0.16], [-0.12, 0.7, 0.95, 0.16]),
    ...armR([-2.95, 0.14, -0.2]),
    ...armL([-2.95, 0.14, -0.2]),
    rg: 1.2,
    lg: 1.2,
  },
  after: {
    ...twist(0, -0.35),
    pitch: -0.06,
    headX: 0.4,
    ...legs([0.8, 1.5, 0.6, 0.18], [0.1, 1.0, 0.9, 0.16]),
    ...armR([-2.95, 0.14, -0.3]),
    ...armL([-2.95, 0.14, -0.3]),
    rg: 1.2,
    lg: 1.2,
  },
});
const HURL: Strike = on(FIST.shove, {
  sweep: true,
  both: wide,
  wind: {
    ...twist(0, -1.0),
    pitch: -0.22,
    headX: 0.3,
    ...legs([0.4, 1.5, 0.9, 0.2], [0.1, 1.6, 0.9, 0.2]),
    ...armR([-3.0, 0.2, -0.7]),
    ...armL([-3.0, 0.2, -0.7]),
    rg: 1.2,
    lg: 1.2,
  },
  hit: {
    ...twist(0, 1.1),
    pitch: 0.42,
    headX: -0.8,
    ...legs([1.0, 1.3, 0.4, 0.22], [0.6, 1.2, 0.7, 0.2]),
    ...armR([-0.9, 0.14, -0.1]),
    ...armL([-0.9, 0.14, -0.1]),
    rg: 0,
    lg: 0,
  },
  after: {
    ...twist(-0.2, 1.0),
    pitch: 0.36,
    headX: -0.7,
    ...legs([0.7, 1.0, 0.7, 0.2], [0.2, 0.9, 0.9, 0.2]),
    ...armR([-0.6, 0.35, -0.2]),
    ...armL([-0.6, 0.35, -0.2]),
    rg: 0,
    lg: 0,
  },
});

const BOUND: Strike = on(FIST.straight, {
  swing: 4,
  both: GLOVE,
  wind: {
    ...twist(-1.3, 0),
    pitch: 0.7,
    headX: -0.6,
    ...armR([1.15, 0.5, -1.7, 0.1]),
    ...armL([-2.0, 0.1, -0.5, -0.1]),
  },
  hit: {
    ...twist(1.1, 0.1),
    pitch: 1.05,
    headX: -0.85,
    ...legs([1.25, 1.7, 0.6, 0.12], [-0.4, 0.12, 1.05, 0.12]),
    ...armR([-2.5, 0.05, -0.05, -0.2]),
    ...armL([0.9, 0.7, -0.9]),
  },
});
const POUND: Strike = on(FIST.hammer, {
  swing: 4,
  both: GLOVE,
  wind: {
    ...twist(-0.5, -0.7),
    pitch: 0.1,
    headX: -0.1,
    ...legs([1.3, 1.8, 0.5, 0.16], [-0.3, 1.3, 0.95, 0.16]),
    ...armR([-2.95, 0.3, -0.75]),
    ...armL([-1.5, 0.4, -0.5]),
  },
  hit: {
    ...twist(0.55, 0.85),
    pitch: 0.46,
    headX: -0.75,
    py: -3,
    ...armR([-1.2, 0.05, -0.12, 0.15]),
    ...armL([0.9, 0.8, -0.6]),
  },
});
const RAMMING: Strike = on(FIST.tackle, {
  swing: 4,
  both: GLOVE,
  wind: {
    ...twist(0.5, 0.7),
    pitch: 0.4,
    headX: -0.9,
    py: -4.4,
    ...armL([-0.6, 0.4, -1.9, -0.2]),
    ...armR([0.8, 0.6, -1.4]),
  },
  hit: {
    ...twist(-0.85, 0.1),
    pitch: 1.12,
    headX: -0.85,
    headY: 0.5,
    ...legs([-0.2, 0.3, 1.05, 0.1], [-0.42, 0.12, 1.05, 0.12]),
    ...armL([-1.35, 0.7, -2.0, 0.3]),
    ...armR([0.85, 0.7, -0.9]),
  },
  after: {
    ...twist(-0.8, 0.1),
    headY: 0.5,
    ...armL([-1.5, 0.75, -1.9, 0.3]),
    ...armR([1.0, 0.7, -1.1]),
  },
});

const HOMER: Strike = on(FIST.straight, {
  swing: 4,
  both: GLOVE,
  wind: {
    ...twist(-1.4, 0),
    pitch: 0.7,
    headX: -0.6,
    pz: -2.6,
    ...legs([1.0, 1.6, 0.5, 0.12], [-0.3, 0.6, 1.0, 0.12]),
    ...armR([1.3, 0.5, -1.7, 0.1]),
    ...armL([-2.2, 0.05, -0.1, -0.1]),
  },
  hit: {
    ...twist(0.55, 0.2),
    pitch: 0.42,
    headX: -0.5,
    ...legs([0.9, 1.3, 0.5, 0.12], [-0.5, 0.15, 1.05, 0.12]),
    ...lunge("R", 4.4, 3.8, 3.0, -3.2),
    ...armR([-1.85, 0.03, -0.03, -0.3]),
    ...armL([1.0, 0.6, -1.3]),
  },
  after: {
    ...twist(0.5, -0.3),
    pitch: 0.12,
    headX: -0.1,
    ...legs([1.2, 1.3, 0.3, 0.3], [-0.1, 1.0, 0.8, 0.34]),
    ...armR([-1.75, 0.08, -0.1, -0.2]),
    ...armL([0.7, 1.0, -0.8]),
  },
});
const SLUG: Strike = on(FIST.swat, {
  swing: 4,
  both: GLOVE,
  wind: {
    ...twist(-1.35, 0.1, 0.2),
    pitch: 0.45,
    roll: 0.35,
    headX: -0.4,
    ...legs([0.9, 1.7, 0.6, 0.2], [0.1, 1.3, 0.9, 0.2]),
    ...armR([-0.5, 1.4, -0.35, -0.6]),
    ...armL([-1.4, 0.3, -0.7]),
  },
  hit: {
    ...twist(1.25, 0.2, -0.3),
    pitch: 0.6,
    roll: -0.5,
    headX: -0.5,
    ...legs([1.2, 1.6, 0.5, 0.2], [-0.45, 0.4, 1.0, 0.2]),
    ...armR([-1.45, 0.12, -0.08, 0.7]),
    ...armL([0.7, 1.1, -0.6]),
  },
});
const TREAD: Strike = on(FIST.stomp, {
  flip: 2,
  wind: {
    ...twist(0, 0.5),
    pitch: 0.1,
    headX: 0.35,
    py: 0.4,
    pz: 0,
    ...legs([1.8, 2.1, 0.5, 0.12], [1.75, 2.1, 0.5, 0.12]),
    ...armR([-0.75, 0.15, -1.75, 0.3]),
    ...armL([-0.75, 0.15, -1.75, -0.3]),
  },
  hit: {
    ...twist(0, 0.15),
    pitch: -0.24,
    headX: -0.55,
    py: 0.6,
    pz: 0.8,
    ...legs([0.95, 0.12, -0.3, 0.14, 0.1], [0.95, 0.12, -0.3, 0.14, 0.1]),
    ...armR([-0.35, 1.45, -0.35]),
    ...armL([-0.35, 1.45, -0.35]),
  },
  after: {
    ...twist(0, 0.4),
    pitch: 0,
    headX: -0.4,
    py: 0.2,
    ...legs([1.4, 1.7, 0, 0.2], [1.4, 1.7, 0, 0.2]),
    ...armR([-0.2, 1.3, -0.6]),
    ...armL([-0.2, 1.3, -0.6]),
  },
});

export const fender: MachineMotion = {
  style: {
    leg: 5.66,
    arm: 4.8,
    stride: 11,
    gait: { bob: 1.6, sway: 1.2, twist: 0.9, arms: 0.5, high: 1.1 },
    heavy: 0.84,
    hover: false,
    gunBody: false,
    aimWrist: 0,
    fold: 1.9,
    bounce: 1,
    carry: { ...armR([-0.5, 0.4, -1.3]), ...armL([-0.6, 0.4, -1.25]), gun: 1, rg: 1.1, lg: 1.1 },
    poses: scenes(BALL, {
      stand: { ...armR([-0.5, 0.42, -1.3]), ...armL([-0.75, 0.42, -1.25]) },
      walk: { ...armR([-0.45, 0.42, -1.3]), ...armL([-0.55, 0.42, -1.3]) },
      dash: { ...armR([-1.0, 0.34, -1.6]), ...armL([-0.9, 0.34, -1.6]) },
      cruise: { ...armR([-0.85, 0.38, -1.5]), ...armL([-0.75, 0.38, -1.5]) },
      guard: {
        py: -1.9,
        waistY: 0,
        chestY: 0,
        chestX: 0.32,
        headX: -0.3,
        headY: 0,
        ...feet(1.3, 1.6, 1.3, -1.5, 0.2, 0.4, 0.2),
        ...armR([-1.25, 0.3, -1.5, 1.05]),
        ...armL([-1.25, 0.3, -1.5, -1.05]),
      },
    }),
  },
  acts: {
    main: {
      ready: { rx: -0.4, rz: 0.45, re: -1.4 },
      aim: "L",
      lead: -0.5,
      kick: 1.7,
      legs: "none",
    },
    sub: {
      ready: { ...lean(0.55), ...arms([-1.0, 0.02, -1.6, 0.55], [-1.0, 0.02, -1.6, -0.55]) },
      fire: {
        ...lean(-0.35),
        ...arms([-1.15, 1.3, -0.12], [-1.15, 1.3, -0.12]),
        lg: -0.2,
        rg: -0.2,
      },
      legs: "wide",
    },
    spshot: {
      ready: { ...lean(-0.55), headX: 0.2, ...arms([-2.75, 0.4, -0.7], [-2.75, 0.4, -0.7]) },
      fire: {
        ...lean(0.7),
        pitch: 0.12,
        headX: -0.4,
        ...arms([-1.25, 0.25, -0.08], [-1.25, 0.25, -0.08]),
      },
      legs: "brace",
    },
    spmelee: {
      ready: {
        ...lean(0.42),
        headX: -0.3,
        ...arms([-1.25, 0.3, -1.5, 1.05], [-1.25, 0.3, -1.5, -1.05]),
        rg: 1.2,
        lg: 1.2,
      },
      legs: "wide",
    },
    "spmelee.side": {
      ready: {
        ...lean(0.38, -0.3),
        headX: -0.3,
        headY: 0.3,
        ...arms([-1.3, 0.24, -1.6, 1.05], [-1.3, 0.24, -1.6, -1.05]),
        rg: 1.2,
        lg: 1.2,
      },
      legs: "leap",
      slip: 1.1,
    },
    "spmelee.back": {
      ready: {
        ...lean(0.2),
        headX: -0.45,
        ...arms([-1.4, 0.6, -0.95, 0.35], [-1.4, 0.6, -0.95, -0.35]),
        rg: -0.1,
        lg: -0.1,
      },
      legs: "charge",
      slip: 0.9,
    },
    cs: {
      ready: {
        ...lean(-0.45),
        headX: 0.05,
        py: 0.4,
        ...arms([-2.7, 0.5, -0.55], [-2.7, 0.5, -0.55]),
        rg: 1.1,
        lg: 1.1,
      },
      fire: {
        ...lean(0.9),
        pitch: 0.1,
        headX: -0.6,
        py: -3.4,
        ...arms([-1.05, 0.75, -0.12], [-1.05, 0.75, -0.12]),
        rg: 1.1,
        lg: 1.1,
      },
      legs: "wide",
    },
    super: { ready: { ...lean(0.2) }, aim: "both", kick: 0.8, legs: "wide" },
  },
  strikes: {
    n: [on(FIST.hook, { swing: 4 }), BOUND, mirrored(BOUND), POUND, HOMER],
    f: [
      on(FIST.straight, { swing: 4, both: wide }),
      RAMMING,
      on(FIST.shove, {
        swing: 4,
        both: { ...wide, ...GLOVE },
        wind: { pitch: 0.3, ...armR([-0.7, 0.35, -2.0]), ...armL([-0.7, 0.35, -2.0]) },
        hit: { ...twist(0, 0.7), pitch: 0.6, headX: -0.7, ...lunge("L", 4.6, 4.2, 3.6, 2.2) },
      }),
    ],
    s: [
      on(FIST.hook, {
        swing: 4,
        both: wide,
        hit: { ...twist(-1.15, 0.3, 0.25), ...armL([-1.4, 0.2, -0.5, -0.7]) },
      }),
      SLUG,
      mirrored(SLUG),
      on(SLUG, {
        wind: { ...twist(-1.0, -0.4, 0.2), roll: 0.2, ...armR([-2.4, 0.9, -0.6, -0.4]) },
        hit: { ...twist(1.0, 0.75, -0.3), pitch: 0.7, roll: -0.35 },
      }),
      FIST.whirl,
    ],
    b: [on(FIST.stomp, {})],
    d: [on(FIST.tackle, { both: wide }), on(TREAD, { flip: 1 })],
    rush: [
      on(FIST.hook, {
        swing: 4,
        both: GLOVE,
        hit: {
          ...twist(-1.15, 0.24, 0.2),
          pitch: 0.36,
          headX: -0.4,
          ...armL([-1.7, 0.05, -0.75, -0.7]),
        },
        after: { ...GUARD, ...twist(0.2, 0.2) },
      }),
      BOUND,
      POUND,
      on(FIST.upper, {
        swing: 4,
        both: GLOVE,
        wind: {
          ...twist(-0.9, 1.0, 0.15),
          pitch: 0.24,
          py: -4.2,
          ...armR([0.75, 0.3, -1.4]),
          ...armL([-1.0, 0.3, -1.5]),
        },
        hit: {
          ...twist(0.85, -0.6),
          pitch: -0.12,
          headX: 0.1,
          ...legs([1.5, 1.7, 0.7, 0.1], [-0.35, 0.1, 1.05, 0.08]),
          ...armR([-2.9, 0.08, -0.25]),
          ...armL([0.6, 0.5, -1.2]),
        },
        after: {
          ...twist(0.5, -0.3),
          ...armR([-2.6, 0.7, -0.2]),
          ...armL([0.5, 0.4, -0.9]),
          headX: -0.2,
        },
      }),
      on(FIST.hammer, {
        swing: 4.5,
        both: GLOVE,
        wind: {
          ...twist(0, -1.1),
          pitch: -0.2,
          headX: 0.5,
          ...legs([-0.5, 1.7, 1.0, 0.16], [-0.6, 1.8, 1.0, 0.18]),
          ...armR([-2.5, 0.5, -1.1]),
          ...armL([-2.5, 0.5, -1.1]),
        },
        hit: {
          ...twist(0, 1.2),
          pitch: 0.7,
          headX: -0.5,
          ...legs([1.2, 1.2, 0.4, 0.14], [1.0, 1.3, 0.5, 0.16]),
          ...armR([-0.9, 0.05, -0.06]),
          ...armL([-0.9, 0.05, -0.06]),
        },
      }),
      RAMMING,
      HOMER,
    ],
    slam: [
      on(FIST.hammer, {
        wind: {
          ...twist(0, -1.0),
          pitch: -0.2,
          py: 0.6,
          ...armR([-2.95, 0.12, -0.6]),
          ...armL([-2.95, 0.12, -0.6]),
          rg: 1.2,
          lg: 1.2,
        },
        hit: {
          ...twist(0, 1.25),
          pitch: 0.42,
          py: -4.2,
          ...armR([-0.75, 0.05, -0.06]),
          ...armL([-0.75, 0.05, -0.06]),
          rg: 1.2,
          lg: 1.2,
        },
      }),
    ],
    throw: [
      on(CLINCH, {
        wind: {
          ...twist(0, -0.35),
          pitch: -0.06,
          headX: 0,
          py: -2.4,
          pz: -1.2,
          ...armR([0.45, 0.3, -2.1]),
          ...armL([0.45, 0.3, -2.1]),
          rg: -0.1,
          lg: -0.1,
        },
      }),
      HOIST,
      HURL,
    ],
  },
  might: {
    "spmelee.fore": { strike: on(FIST.tackle, { both: wide, hit: { pitch: 0.6, py: -2.4 } }) },
    bound: { strike: TREAD },
    back: { strike: on(FIST.straight, { hit: { pz: 1.9, pitch: 0.34 } }) },
  },
  shows: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel),
        at(8, p.kneel, { py: -3.9 }),
        at(18, { py: -0.3, chestX: 0, headX: -0.1, ...both(-0.7, 0.6, -1.2), ...FISTS }),
        at(25, { py: -1.2, chestX: 0.08, headX: -0.2, ...both(-1.15, 0.72, -1.15), ...FISTS }),
        at(29, { py: -0.8, chestX: 0.2, headX: -0.24, ...both(-1.2, 0.16, -1.42, 0.5), ...FISTS }),
        at(34, { py: -1.1, chestX: 0.06, headX: -0.2, ...both(-1.15, 0.7, -1.15), ...FISTS }),
        at(38, { py: -1.4, chestX: 0.26, headX: -0.3, ...both(-1.2, 0.16, -1.42, 0.5), ...FISTS }),
        at(52, {
          py: -0.9,
          yaw: -0.3,
          chestX: 0.12,
          headX: -0.14,
          ...feet(1.1, 1.7, 1.1, -1.2, 0.1, 0.6),
          ...armR([-0.85, 0.42, -1.75]),
          ...armL([-1.2, 0.3, -1.4]),
          ...FISTS,
        }),
      ],
      live: (q, t) => {
        q.py += 0.34 * Math.abs(Math.sin(t * 0.17)) * ease((t - 48) / 12);
      },
    },
    win: {
      keys: [
        at(0, { py: -2, chestX: 0.24, ...both(-0.5, 0.5, -1.3), ...FISTS }),
        at(9, { py: -2.6, chestX: 0.3, headX: -0.3, ...both(-0.4, 0.5, -1.6), ...FISTS }),
        at(18, { py: 0.1, chestX: -0.24, headX: -0.36, ...both(-3, 0.42, -0.2), ...FISTS }),
        at(40, { py: -0.4, chestX: -0.18, headX: -0.3, ...both(-3, 0.46, -0.3), ...FISTS }),
        at(54, {
          py: -1.5,
          chestX: 0,
          headX: -0.2,
          ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4),
          ...FLEX,
          ...FISTS,
        }),
        at(68, {
          py: -1.1,
          chestX: -0.08,
          headX: -0.16,
          ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4),
          ...FLEX,
          ...FISTS,
        }),
      ],
      live: (q, t) => {
        const k = ease((t - 16) / 6) * (1 - ease((t - 40) / 8));
        q.py += 0.5 * Math.abs(Math.sin((t - 16) * 0.26)) * k;
        q.rx += 0.16 * Math.sin((t - 16) * 0.52) * k;
        q.lx += 0.16 * Math.sin((t - 16) * 0.52) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.3, ...both(-0.3, 0.4, -0.7) }),
        at(22, p.kneel, { py: -4, chestX: 0.56, headX: 0 }),
        at(40, p.kneel, {
          py: -3.8,
          chestX: 0.5,
          headX: 0.4,
          ...both(-0.7, 0.24, -0.14),
          rg: 1,
          lg: 1,
        }),
      ],
    },
  }),
  rouse: {
    curl: { ...both(-1.2, 0.05, -1.75, 0.6) },
    fling: { waistX: 0, chestX: -0.04, headX: 0, ...both(-0.9, 0.85, -1.85) },
  },
  click: 38,
};

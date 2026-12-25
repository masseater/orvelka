import { arms, jab, lean } from "#/motion/action-kit.ts";
import type { MachineMotion } from "#/motion/machine-motion.ts";
import { BASE, DRIVE, HEFTY, TWO, cut, flash, linger, lunge, on, twist, wide, type Strike } from "#/motion/melee-kit.ts";
import { armL, armR, feet, legs } from "#/motion/pose.ts";
import { KNIGHT, scenes } from "#/motion/scenes.ts";
import { FOREVER, HIP, at, hold } from "#/motion/show-kit.ts";

const FULL_SWING = cut({ tilt: -0.42, from: -2.45, to: 2.35, lead: "R", lean: 0.35, side: 0 });

const SPOUT: Strike = on(BASE.age, { ...HEFTY, wind: { py: -4.6, ...twist(-0.45, 1.15), pitch: 0.3 }, hit: { py: 0.9, ...twist(0.45, -0.72), pitch: -0.15 }, arc: { tilt: 1.52, reach: 5.9 } });
const KEELFALL: Strike = on(BASE.kabuto, {
  ...HEFTY, turns: -1, trail: "side", reap: true, wake: 12,
  rise: { ...twist(0.7, 0.25), pitch: 0.12, headX: -0.3, ...legs([1.3, 1.9, 0.6, 0.18], [0.1, 1.2, 1.0, 0.2]), ...armL([-0.5, 1.2, -0.7]) },
  wind: { ...twist(-0.2, -0.85), pitch: -0.1, headX: -0.3, ...legs([0.55, 1.45, 0.9, 0.16], [-0.35, 1.5, 0.95, 0.18]) },
  hit: { ...twist(0.08, 0.98), pitch: 0.46, headX: -0.75, ...legs([1.0, 1.3, 0.2, 0.22], [0.2, 1.2, 0.7, 0.18]), py: -4.8, pz: 1.8 },
  after: { ...lunge("L", 3.0, 3.0, 4.6, 1.4), ...twist(0.05, 0.84), pitch: 0.34, headX: -0.8, Lx: 1.7, Rx: 1.5 },
  arc: { tilt: 1.5, reach: 5.9, hand: [-1.9, 0.9], edge: [-2.5, 1.2] },
});
const cleave = (way: 1 | -1, tilt = 0.12): Strike => on(flash(way, tilt), { ...HEFTY, arc: { hand: way > 0 ? [-1.75, 1.15] : [0.8, -2.0], reach: 5.8 } });

export const cutwater: MachineMotion = {
  style: {
    leg: 7.21, arm: 5.05, stride: 13, gait: { bob: 1.2, sway: 1.5, twist: 1.35, arms: 0.8, high: 1 }, heavy: 0.92, hover: false, gunBody: false, aimWrist: -1.35, stoop: 0.8, grasp: -1.5,
    wield: { reach: 6.6, always: true },
    carry: { ...armR([0.24, 0.42, -0.66, 0, -0.62, -3]), ...armL([-0.12, 0.42, -0.95]), blade: 1, rg: 1, lg: 0.6 },
    poses: scenes(KNIGHT, {
      stand: { yaw: -0.5, waistY: 0.05, chestY: 0.12, waistX: 0.14, chestX: 0.2, py: -1.85, ...feet(1.25, 2.35, 1.35, -2.0, 0.1, 0.8), ...armL([-0.35, 0.5, -1.05]) },
      walk: { pitch: 0.16, waistX: 0.12, chestX: 0.18, py: -1.05, ...feet(0.75, 0, 0.75, 0, 0.12, 0.18), ...armL([-0.2, 0.46, -0.95]) },
      dash: { pitch: 0.98, yaw: -0.42, chestY: -0.26, chestX: -0.06, headX: -0.72, headY: 0.62, ...legs([0.35, 1.5, 0.65, 0.16], [-0.32, 0.28, 0.95, 0.2]), ...armL([-0.55, 0.4, -1.45]) },
      cruise: { pitch: 0.74, yaw: -0.4, chestY: -0.22, chestX: 0, headX: -0.6, headY: 0.58, ...legs([0.75, 1.3, 0.5, 0.16], [-0.25, 0.6, 0.9, 0.2]), ...armL([-0.5, 0.42, -1.35]) },
      push: { chestX: -0.04, ...armL([-0.2, 0.4, -1.0]) },
      rise: { chestX: 0.02, ...armL([-0.3, 0.5, -1.1]) },
      float: { chestX: 0.2, ...armL([-0.4, 0.75, -0.9]) },
      reach: { chestX: 0.28, ...armL([-0.45, 0.8, -0.8]) },
      brake: { ...armL([-0.8, 0.6, -0.9]) },
      land: { py: -3.6, waistX: 0.3, chestX: 0.4, ...feet(1.5, 2.2, 1.6, -2.1, 0.2, 0.6, 0.3), ...armL([-0.5, 0.6, -0.8]) },
      kneel: { py: -4.2, ...feet(1.4, 2.6, 1.3, -2.8, 0.2, 0.5, 1.0), ...armL([-0.85, 0.4, -0.4]) },
      guard: { py: -2.4, yaw: -0.55, waistY: -0.2, chestY: -0.35, chestX: 0.34, headY: 0.95, headX: -0.25, ...armL([-0.7, 0.25, -1.75]), ...feet(1.2, 2.2, 1.2, -2.2, 0.05, 0.9, 0.3) },
    }),
  },
  acts: {
    main: { ready: { ...lean(0.1), rx: 0.35, rz: 0.4, re: -0.6 }, aim: "L", lead: -0.55, kick: 1.4, legs: "none" },
    shot: jab("palm", "L", { kick: 1.9, ready: { ...lean(0.38), rx: 0.75, rz: 0.55, re: -0.7 }, fire: { rx: 0.9, rz: 0.75, re: -0.4, ...lean(-0.12, 0.4) } }),
    sub: {
    ready: { ...lean(-0.2, 0.75), ...armL([-1.5, 0.35, -1.7, 0.3]), rx: 0.45, rz: 0.45, re: -0.8 },
    fire: { ...lean(0.4, -0.7), pitch: 0.16, ...armL([-1.6, 0.05, -0.05, -0.2]), rx: 0.7, rz: 0.5, re: -0.6 }, legs: "brace",
  },
    "spshot.back": {
    ready: { ...lean(-0.2, -1.5), pitch: -0.05, ...arms([-1.35, 0.35, -0.95, -1.35, 0.9, -1.5], [-1.2, 0.25, -0.5, -0.1]) },
    fire: { ...lean(0.65, 1.5), pitch: 0.2, ...arms([-1.45, 0.05, -0.05, 0.75, 0.2, -1.5], [0.9, 0.7, -0.5]), rg: -0.1 }, legs: "charge", loose: true,
  },
    "spshot.side": {
    ready: { ...lean(-0.25, 0.3), headX: -0.3, ...armL([-2.95, 0.1, -0.35]), lg: 1.2 },
    fire: { ...lean(0.25, -0.15), headX: -0.1, ...armL([-1.75, 0.35, -1.95, -0.2]), lg: 1.2 }, legs: "wide", late: 5,
  },
    spmelee: { ready: { ...lean(0.45, -1.25), pitch: 0.5, headX: -0.3, headY: 0.8, ...arms([0.75, 0.45, -0.5, 0, 0.9], [-0.9, 0.35, -1.6, 0.15]) }, legs: "charge", shake: 0.7 },
    cs: { ready: { ...lean(0.2) }, aim: "both", kick: 2.4, legs: "brace" },
  },
  strikes: {
    n: [
    on(BASE.kesa, { ...HEFTY, arc: { tilt: 0.75, reach: 5.6 } }),
    on(BASE.dou, { ...HEFTY, turns: 1, arc: { tilt: 0.3, reach: 5.8 }, hit: { roll: -0.2, py: -3.4 } }),
    on(BASE.gyaku, { ...HEFTY, arc: { tilt: 0.12, reach: 5.8 }, hit: { roll: 0.2, py: -3.4 } }),
    SPOUT,
    on(KEELFALL, { turns: 0, flip: 1 }),
  ],
    f: [
    on(BASE.tsuki, { ...HEFTY, lance: { wind: [-2.6, 0.9, -1.8], hit: [-0.6, 1.0, 5.4] } }),
    on(BASE.tsuki, { ...HEFTY, drill: "bore", lead: "L", wind: { ...DRIVE("L"), ...twist(0.3, 0.4), pitch: 0.3 }, hit: { ...DRIVE("L"), ...twist(0.55, 0.55), pitch: 0.48, pz: 1.8, py: -3.4 }, lance: { wind: [-1.1, 0.7, 3.6], hit: [-0.5, 0.8, 5.8] } }),
    on(FULL_SWING, { ...HEFTY, wind: { ...twist(-1.35, 0.35, 0.2), py: -3.4, pz: -1.3 }, hit: { ...twist(1.15, 0.1, -0.3), pitch: 0.02, ...lunge("R", 4.0, 3.6, 3.0, 1.0) }, arc: { reach: 6 } }),
  ],
    s: [
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.1, reach: 6.2 }, hit: { py: -3.4 } }),
    on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.5, reach: 6.2 } }),
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.35, reach: 5.8 }, hit: { roll: 0.24 } }),
    on(BASE.dou, { ...TWO, both: wide, arc: { tilt: 0.2, reach: 6 }, hit: { roll: -0.24 } }),
    on(BASE.gyaku, { ...TWO, both: wide, turns: -1, arc: { tilt: 0.24, reach: 6 }, hit: { ...twist(-1.15, 0.4, 0.2), ...lunge("L", 4.6, 4.2, 4.2, 1.6), pitch: 0.3 } }),
  ],
    d: [cleave(1), on(cleave(-1, 0.18), linger(-1))],
    rush: [
    on(BASE.dou, { ...HEFTY, drill: "bore", trick: "none", arc: { tilt: 0.3, hand: [-1.6, 0.4], edge: [-2.3, 0.3], reach: 6, cross: 0 }, hit: { ...twist(0.3, 0.55, -0.1), pitch: 0.44, headX: -0.5, py: -3.6, pz: 1.6 } }),
    SPOUT,
    on(BASE.dou, { ...HEFTY, turns: 1, arc: { tilt: 0.42, reach: 5.9 }, hit: { ...twist(1.0, 0.5, -0.2), pitch: 0.36, headX: -0.5 } }),
    KEELFALL,
  ],
    super: [
    on(BASE.kesa, { ...HEFTY, turns: 1, arc: { tilt: 0.62, reach: 6 } }),
    on(BASE.gyaku, { ...HEFTY, turns: -1, arc: { tilt: 0.45, reach: 6 }, hit: { ...twist(-1.1, 0.3, 0.2), pitch: 0.26 } }),
    on(BASE.dou, { ...HEFTY, turns: 1, arc: { tilt: -0.4, reach: 6 }, hit: { ...twist(1.1, 0.2, -0.2), pitch: 0.2 } }),
    SPOUT,
    on(BASE.kesa, {
      ...HEFTY, poise: true, turns: 1, swing: 5, wake: 18,
      wind: { ...twist(-1.3, -0.35, 0.3), pitch: 0.16, headX: -0.3, py: -3.2, pz: -1.6 },
      hit: { ...twist(1.1, 0.75, -0.35), pitch: 0.34, headX: -0.6, ...lunge("R", 4.8, 4.4, 4.6, 1.8) },
      after: { ...twist(1.25, 0.6, -0.3), pitch: 0.2, headX: -0.4, headY: -0.5, ...lunge("R", 4.8, 4.4, 4.7, 1.2) },
      arc: { tilt: 0.95, hand: [-2.35, 1.35], edge: [-2.95, 1.7], reach: 6.3 },
    }),
  ],
    lift: [SPOUT],
    pass: [on(BASE.nuki, { ...TWO, both: wide, arc: { tilt: 0.22, hand: [-1.75, 1.15], reach: 5.8, cross: 0 }, wind: { pitch: 0.5, py: -3.0 }, hit: { pitch: 0.42 }, after: { ...twist(1.15, 0.2, -0.1), pitch: 0.12, headY: -0.5, ...lunge("R", 4.2, 4.0, 3.9, 0.6) } })],
    reel: [
    on(cut({ tilt: 0.55, from: -2.2, to: 2.0, lead: "R", lean: 0.65 }), { ...TWO, both: wide, arc: { reach: 5.6 } }),
    on(cut({ tilt: 0.3, from: 2.05, to: -2.25, lead: "L", lean: 0.25 }), { ...TWO, both: wide, turns: -1, arc: { reach: 5.9 }, hit: { py: -3.6 } }),
  ],
  },
  might: {
    b: { strike: KEELFALL },
    spshot: {
    strike: on(BASE.age, {
      ...TWO, both: wide,
      wind: { ...twist(-0.1, 1.25), py: -4.6, pz: -0.6, pitch: 0.3 },
      hit: { ...twist(0.1, -0.85), py: -0.8, pz: 1.8, pitch: -0.1 },
      arc: { tilt: 1.15, reach: 6 },
    }),
  },
    cm: { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.9, -0.5), pitch: 0.24 }, hit: { py: -4.8, pz: 1.9, ...twist(0.3, 1.3) }, arc: { tilt: 1.2, hand: [-2.1, 1.0], edge: [-2.8, 1.5], reach: 6 } }) },
  },
  shows: (p) => ({
    enter: {
      R: [[0, hold([-5.1, -1.6, 0.6], [-0.86, -0.2, -0.46], [-0.2, -0.94, 0.2])], [14, hold([-4.8, -1.6, 3.4], [-0.45, -0.3, 0.84])], [27, hold([-3.8, 3, 4.2], [-0.1, 0.94, 0.32], [0, -0.32, 0.94])], [36, hold([-3.7, 0.7, 3.7], [-0.2, 0.46, -0.86], [0, 0.86, 0.46])]],
      keys: [
        at(0, p.kneel), at(12, p.kneel, { py: -4.4, chestX: 0.56, chestY: -0.2 }),
        at(27, { py: -1.4, yaw: -0.3, waistX: 0, chestX: -0.1, chestY: 0.1, headX: -0.3, ...feet(1.5, 2.2, 1.6, -1.9, 0.1, 0.8), ...armL([-0.3, 0.8, -0.9]) }),
        at(37, { py: -2.9, yaw: -0.4, waistX: 0.14, chestX: 0.26, chestY: 0.16, headX: -0.34, headY: 0.2, ...feet(1.6, 2.3, 1.7, -1.9, 0.1, 0.8), ...HIP }),
        at(52, { py: -2, yaw: -0.4, waistX: 0.08, chestX: 0.12, chestY: 0.14, headX: -0.22, headY: 0.24, ...feet(1.6, 2.3, 1.7, -1.9, 0.1, 0.8), ...HIP }),
      ],
    },
    win: {
      sunk: 4, two: [10, FOREVER],
      R: [[0, hold([-4.6, 0.6, 3.2], [-0.62, -0.3, 0.72])], [14, hold([-1.6, 3.6, 4.3], [-0.2, -0.62, 0.76], [0, -0.7, -0.6])], [22, hold([-0.8, -0.2, 4.9], [0.02, -1, 0.05], [0, 0, -1])]],
      keys: [
        at(0, { py: -1.6, chestX: 0.1, ...armL([-0.6, 0.6, -1]) }), at(14, { py: -0.5, yaw: 0, chestX: -0.24, chestY: 0, headX: -0.1, ...feet(1.5, 1.2, 1.5, 0.2, 0.3, 0.3) }),
        at(24, { py: -2.6, yaw: 0, waistX: 0.1, chestX: 0.3, chestY: 0, headX: -0.3, ...feet(1.9, 0.5, 1.9, 0.1, 0.4, 0.4) }),
        at(42, { py: -1.2, yaw: 0, waistX: 0, waistY: 0, chestX: 0.02, chestY: 0, headX: -0.16, headY: 0.12, ...feet(1.9, 0.5, 1.9, 0.1, 0.4, 0.4) }),
      ],
    },
    lose: {
      sunk: 4,
      R: [[0, hold([-4.4, 0.4, 3.4], [-0.3, -0.8, 0.5])], [20, hold([-2.6, 0.9, 4.6], [-0.04, -1, 0.06], [0, 0, -1])], [40, hold([-2.6, 1.2, 4.6], [-0.04, -1, 0.1], [0, 0, -1])]],
      keys: [
        at(0, { py: -2, chestX: 0.3, ...armL([-0.2, 0.3, -0.5]) }), at(24, p.kneel, { py: -4.6, chestX: 0.62, chestY: -0.1, headX: 0.2, ...armL([-0.35, 0.3, -0.3]) }),
        at(44, p.kneel, { py: -4.4, chestX: 0.5, chestY: -0.14, headX: 0.5, headZ: 0.12, ...armL([-0.3, 0.26, -0.24]), lg: 0.2 }),
      ],
    },
  }),
  rouse: { fling: { waistX: 0, chestX: -0.12, headX: 0, ...armL([-0.3, 1.0, -0.7, 0.2]) }, R: [hold([-1.6, -0.6, 4.6], [0.5, -0.8, 0.3], [0, -0.3, -0.9]), hold([-4.3, 0.2, 2.6], [-0.06, 0.98, 0.2], [0, -0.2, 0.98])] },
  click: 36,
};

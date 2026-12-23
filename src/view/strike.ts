import type { Side } from "./limb.ts";
import { type Leg, type Part, armL, armR, feet, legs } from "./pose.ts";

export type Tool = "blade" | "pole" | "fistR" | "fistL" | "legR" | "legL" | "head" | "body";

export interface Arc {
  tilt: number;
  hand: readonly [number, number];
  edge: readonly [number, number];
  reach?: number;
  lift?: number;
}
export interface Lance {
  wind: readonly [number, number, number];
  hit: readonly [number, number, number];
  dir?: readonly [number, number, number];
}
export interface Strike {
  tool: Tool;
  wind: Part;
  hit: Part;
  after?: Part;
  arc?: Arc;
  arcL?: Arc;
  lance?: Lance;
  lead: Side;
  turns?: number;
  flip?: number;
  two?: boolean;
  swing?: number;
  drill?: boolean;
}

const twist = (y: number, lean = 0, side = 0): Part => ({ yaw: y * 0.42, waistY: y * 0.48, chestY: y * 0.62, waistX: lean * 0.42, chestX: lean * 0.58, chestZ: side, waistZ: side * 0.4 });

const lunge = (lead: Side, ahead: number, behind: number, low: number, shift = 0, heel = 1): Part =>
  lead === "L" ? { ...feet(0.75, ahead, 0.85, -behind, 0.05, 0.55, heel), py: -low, pz: shift } : { ...feet(0.85, -behind, 0.75, ahead, 0.55, 0.05, 0, heel), py: -low, pz: shift };

const air = (lead: Side, front: Leg, rear: Leg): Part => (lead === "L" ? legs(front, rear) : legs(rear, front));

const COIL = (lead: Side): Part => ({ ...lunge(lead, 1.0, 2.0, 1.7, -0.7, 0.2), ...air(lead, [1.15, 1.6, 0.4, 0.1], [-0.2, 0.75, 0.85, 0.14]) });
const DRIVE = (lead: Side): Part => ({ ...lunge(lead, 3.4, 3.2, 2.8, 1.0), ...air(lead, [0.86, 0.95, 0.15, 0.12], [-0.52, 0.5, 1.0, 0.16]) });

const cut = (o: { tilt: number; from: number; to: number; lead: Side; lean?: number; side?: number; left?: [Part, Part]; reach?: number; lift?: number }): Strike => {
  const way = Math.sign(o.to - o.from);
  return {
    tool: "blade",
    lead: o.lead,
    wind: { ...twist(-way * 0.95, (o.lean ?? 0.5) * 0.1, way * 0.12), pitch: -0.05, ...COIL(o.lead), ...(o.left?.[0] ?? (way > 0 ? armL([-1.2, 0.2, -0.55, -0.15]) : armL([0.55, 0.6, -0.85]))) },
    hit: { ...twist(way * 0.92, o.lean ?? 0.5, -way * 0.3), pitch: 0.2, roll: -way * 0.1, ...DRIVE(o.lead), ...(o.left?.[1] ?? (way > 0 ? armL([0.95, 0.75, -0.5]) : armL([0.45, 1.1, -0.45]))) },
    arc: { tilt: o.tilt, hand: [o.from * 0.8, Math.max(-1.75, Math.min(1.3, o.to * 0.72))], edge: [o.from, o.to], ...(o.reach ? { reach: o.reach } : {}), ...(o.lift ? { lift: o.lift } : {}) },
  };
};

const BASE = {
  kesa: cut({ tilt: 0.92, from: -2.15, to: 2.0, lead: "R", lean: 0.75 }),
  gyaku: cut({ tilt: 0.14, from: 2.05, to: -2.1, lead: "L", lean: 0.3 }),
  dou: cut({ tilt: 0.1, from: -2.2, to: 2.1, lead: "R", lean: 0.35 }),
  kaeshi: cut({ tilt: -0.55, from: 2.0, to: -2.1, lead: "L", lean: -0.1 }),
  kabuto: {
    tool: "blade", lead: "L",
    wind: { ...twist(-0.25, -0.85), pitch: -0.14, headX: 0.4, ...COIL("L"), py: 0.15, pz: -0.5, ...armL([-2.2, 0.25, -0.9]) },
    hit: { ...twist(0.18, 1.15), pitch: 0.28, headX: -0.7, ...DRIVE("L"), py: -3.6, pz: 1.2, ...armL([0.95, 0.7, -0.4]) },
    arc: { tilt: 1.5, hand: [-2.05, 0.95], edge: [-2.5, 1.35] },
  },
  age: {
    tool: "blade", lead: "R",
    wind: { ...twist(-0.55, 0.85), pitch: 0.2, headX: -0.5, ...COIL("R"), py: -3.7, ...legs([0.5, 1.8, 0.5], [1.2, 2.0, 0.3]), ...armL([-0.7, 0.35, -0.8]) },
    hit: { ...twist(0.6, -0.85), pitch: -0.16, headX: 0.1, ...lunge("R", 1.2, 1.4, -0.3, 0.3, 0.9), ...legs([-0.35, 0.3, 1.05], [0.5, 0.9, 0.9]), ...armL([0.7, 0.75, -0.3]) },
    arc: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] },
  },
  nuki: {
    tool: "blade", lead: "R",
    wind: { ...twist(-0.95, 0.35), pitch: 0.42, headX: -0.4, ...COIL("R"), py: -2.4, ...armL([-0.9, 0.3, -0.9]) },
    hit: { ...twist(1.0, 0.45, -0.24), pitch: 0.46, headX: -0.3, ...DRIVE("R"), ...lunge("R", 3.8, 3.8, 3.3, 1.1), ...armL([1.0, 0.85, -0.25]) },
    arc: { tilt: 0.3, hand: [-1.75, 1.15], edge: [-2.4, 2.2] },
  },
  tsuki: {
    tool: "blade", lead: "R",
    wind: { ...twist(-1.05, 0.12), pitch: 0.04, ...COIL("R"), py: -2.1, pz: -1.1, ...armL([-1.35, 0.1, -0.35, -0.2]) },
    hit: { ...twist(0.72, 0.25), pitch: 0.3, headX: -0.3, ...DRIVE("R"), ...lunge("R", 4.0, 3.8, 3.1, 1.5), ...armL([1.05, 0.5, -0.2]) },
    lance: { wind: [-3.9, 0.7, -2.8], hit: [-1.2, 1.5, 6.4] },
  },
} satisfies Record<string, Strike>;

const on = (base: Strike, o: { wind?: Part; hit?: Part; after?: Part; arc?: Partial<Arc>; both?: Part } & Partial<Omit<Strike, "wind" | "hit" | "after" | "arc">>): Strike => {
  const { wind, hit, arc, both, after, ...rest } = o;
  return { ...base, ...rest, wind: { ...base.wind, ...both, ...wind }, hit: { ...base.hit, ...both, ...hit }, ...(after ? { after } : {}), ...(base.arc ? { arc: { ...base.arc, ...arc } } : {}) };
};

const LOOSE = (lead: Side): Part => ({ ...lunge(lead, 1.6, 1.8, 1.8, 0.2, 0.4), ...air(lead, [0.9, 1.3, 0.3, 0.16], [-0.1, 0.9, 0.7, 0.2]) });

const FIST = {
  straight: {
    tool: "fistR", lead: "R",
    wind: { ...twist(-1.0, 0.12), ...COIL("R"), pz: -0.9, ...armR([0.85, 0.35, -1.95, 0.1]), ...armL([-1.2, 0.15, -1.2, -0.2]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0.95, 0.35), pitch: 0.24, headX: -0.3, ...DRIVE("R"), pz: 1.4, ...armR([-1.58, 0.02, -0.03, -0.35]), ...armL([0.35, 0.5, -1.7]), rg: 1.2, lg: 1.2 },
  },
  hook: {
    tool: "fistL", lead: "L",
    wind: { ...twist(1.0, 0.2, -0.1), ...COIL("L"), ...armL([0.45, 0.85, -1.35, 0.5]), ...armR([-0.75, 0.25, -1.6]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(-1.0, 0.3, 0.2), pitch: 0.18, ...DRIVE("L"), ...armL([-1.45, 0.05, -0.85, -0.75]), ...armR([0.45, 0.45, -1.6]), rg: 1.2, lg: 1.2 },
  },
  upper: {
    tool: "fistR", lead: "R",
    wind: { ...twist(-0.7, 0.85, 0.15), ...COIL("R"), py: -3.4, ...armR([0.55, 0.3, -1.3]), ...armL([-0.9, 0.3, -1.5]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0.75, -0.6), pitch: -0.1, headX: 0.1, ...lunge("R", 1.8, 1.8, -0.2, 0.6, 0.9), ...legs([-0.4, 0.25, 1.05], [0.6, 1.0, 0.7]), ...armR([-2.55, 0.1, -0.7]), ...armL([0.4, 0.5, -1.2]), rg: 1.2, lg: 1.2 },
  },
  swat: {
    tool: "fistR", lead: "R",
    wind: { ...twist(-1.05, 0.1, 0.1), ...COIL("R"), ...armR([-1.35, 0.1, -0.7, -1.05]), ...armL([-1.0, 0.25, -0.8]) },
    hit: { ...twist(1.0, 0.45, -0.25), pitch: 0.18, ...DRIVE("R"), ...armR([-1.35, 0.05, -0.12, 0.65]), ...armL([0.7, 0.75, -0.6]) },
  },
  jabgun: {
    tool: "fistR", lead: "R",
    wind: { ...twist(-0.95, 0.1), ...COIL("R"), pz: -1.0, ...armR([0.7, 0.25, -1.85]), ...armL([-1.2, 0.2, -0.6]) },
    hit: { ...twist(0.85, 0.3), pitch: 0.26, headX: -0.3, ...DRIVE("R"), pz: 1.4, ...armR([-1.56, 0.02, -0.03, -0.3]), ...armL([0.8, 0.6, -0.5]) },
  },
  hammer: {
    tool: "fistR", lead: "L",
    wind: { ...twist(-0.5, -0.8), pitch: -0.12, headX: 0.35, ...COIL("L"), py: 0, ...armR([-2.9, 0.25, -0.7]), ...armL([-1.0, 0.4, -0.7]), rg: 1.2 },
    hit: { ...twist(0.5, 1.1), pitch: 0.26, headX: -0.7, ...DRIVE("L"), py: -3.2, ...armR([-0.9, 0.05, -0.1, 0.2]), ...armL([0.7, 0.7, -0.6]), rg: 1.2 },
  },
  shove: {
    tool: "fistR", lead: "L",
    wind: { ...twist(0, -0.35), pitch: -0.06, ...COIL("L"), py: -2.4, pz: -1.2, ...armR([0.45, 0.3, -2.1]), ...armL([0.45, 0.3, -2.1]), rg: -0.1, lg: -0.1 },
    hit: { ...twist(0, 0.6), pitch: 0.36, headX: -0.55, ...DRIVE("L"), pz: 1.6, ...armR([-1.72, 0.06, -0.08]), ...armL([-1.72, 0.06, -0.08]), rg: -0.2, lg: -0.2 },
  },
  tackle: {
    tool: "body", lead: "L",
    wind: { ...twist(0.2, 0.3), pitch: 0.1, ...COIL("L"), py: -2.8, pz: -0.9, ...armL([-0.4, 0.3, -1.6]), ...armR([0.3, 0.4, -1.2]) },
    hit: { ...twist(-1.05, 0.35, 0.1), pitch: 0.5, roll: 0.14, headX: -0.35, headY: 0.7, ...DRIVE("L"), ...lunge("L", 3.0, 3.6, 2.6, 1.4), ...armL([-0.6, 0.45, -1.95, 0.2]), ...armR([0.85, 0.5, -0.7]) },
  },
  butt: {
    tool: "head", lead: "L",
    wind: { ...twist(0, -0.6), pitch: -0.14, headX: 0.2, ...COIL("L"), py: -2.0, ...armR([0.3, 0.6, -1.1]), ...armL([0.3, 0.6, -1.1]) },
    hit: { ...twist(0, 0.9), pitch: 0.56, headX: -0.3, ...DRIVE("L"), ...lunge("L", 2.4, 3.4, 2.4, 1.6), ...armR([1.0, 0.7, -0.45]), ...armL([1.0, 0.7, -0.45]) },
  },
  whirl: {
    tool: "fistR", lead: "L", turns: 1,
    wind: { ...twist(-0.75, 0.2), ...COIL("L"), py: -2.6, ...armR([-0.5, 0.75, -1.2, -0.6]), ...armL([-0.9, 0.35, -1.4]) },
    hit: { ...twist(0.35, 0.2), pitch: 0.05, ...LOOSE("L"), py: -2.0, ...armR([-0.25, 1.5, -0.08]), ...armL([-0.25, 1.5, -0.08]), rg: 1.2, lg: 1.2 },
  },
  stomp: {
    tool: "legR", lead: "R",
    wind: { ...twist(0.1, -0.35), pitch: -0.12, py: 0.2, headX: 0.35, ...legs([-0.05, 0.25, 0.75, 0.12], [1.95, 2.0, -0.2, 0.14]), Lx: 0.5, Lz: -0.4, ...armR([-0.4, 0.95, -0.7]), ...armL([-0.4, 0.95, -0.7]) },
    hit: { ...twist(0, 0.75), pitch: 0.2, headX: -0.6, ...legs([-0.25, 0.9, 0.7, 0.14], [0.55, 0.35, -0.1, 0.12]), ...lunge("R", 1.7, 1.9, 2.8, 0.7, 0.8), ...armR([0.65, 0.9, -0.5]), ...armL([0.65, 0.9, -0.5]) },
  },
  push: {
    tool: "legR", lead: "L",
    wind: { ...twist(-0.35, 0.35), pitch: 0, py: -1.6, pz: -0.6, ...legs([0.15, 0.5, 0.2, 0.1], [1.9, 2.05, -0.2, 0.1]), Lx: 0.4, Lz: -0.4, ...armR([0.2, 0.55, -1.0]), ...armL([-0.6, 0.55, -0.9]) },
    hit: { ...twist(0.3, -0.55), pitch: -0.42, headX: 0.4, py: -0.9, pz: 1.0, ...legs([-0.35, 0.3, 0.6, 0.1], [1.95, 0.12, -0.25, 0.02]), Lx: 0.35, Lz: -0.9, ...armR([0.8, 0.75, -0.6]), ...armL([0.35, 0.95, -0.6]) },
  },
  round: {
    tool: "legR", lead: "L",
    wind: { ...twist(-0.8, 0.15), pitch: 0.06, py: -1.8, ...legs([0.2, 0.7, 0.3, 0.1], [0.5, 1.9, 0.7, 0.6]), Lx: 0.4, Lz: 0.2, ...armR([0.5, 0.7, -0.9]), ...armL([-0.8, 0.5, -0.9]) },
    hit: { yaw: 1.15, waistY: -0.45, chestY: -0.5, waistX: 0.1, chestX: 0.12, chestZ: 0.25, pitch: -0.2, roll: 0.62, py: -0.5, pz: 0.6, headX: 0.1, ...legs([-0.1, 0.3, 0.7, 0.05], [1.35, 0.08, 0.85, 0.75]), Lx: 0.3, Lz: 0, ...armR([0.9, 0.9, -0.5]), ...armL([-0.3, 1.0, -0.7]) },
  },
  high: {
    tool: "legR", lead: "L", flip: -1,
    wind: { ...twist(-0.2, 0.65), pitch: 0.2, py: -3.2, ...legs([0.9, 1.7, 0.3, 0.1], [0.3, 1.5, 0.8, 0.12]), Lx: 0.5, Lz: 0.6, ...armR([0.8, 0.5, -0.5]), ...armL([0.8, 0.5, -0.5]) },
    hit: { ...twist(0.1, -0.55), pitch: -0.55, headX: 0.2, py: 0.2, pz: 0.6, ...legs([-0.3, 0.35, 0.9, 0.1], [2.25, 0.1, 0.9, 0.06]), Lx: 0.4, Lz: -0.6, ...armR([0.6, 1.0, -0.5]), ...armL([0.6, 1.0, -0.5]) },
  },
  flying: {
    tool: "legR", lead: "R",
    wind: { ...twist(-0.3, 0.45), pitch: 0.2, py: -0.8, ...legs([1.1, 1.9, 0.6, 0.1], [1.7, 2.0, 0.2, 0.1]), Lx: 0.5, Lz: -0.6, ...armR([0.3, 0.6, -1.1]), ...armL([-0.5, 0.6, -1.1]) },
    hit: { ...twist(0.35, -0.3), pitch: -0.75, headX: 0.6, py: 0.4, pz: 1.0, ...legs([0.55, 1.9, 0.8, 0.12], [1.5, 0.06, 0.1, 0.02]), Lx: 0.5, Lz: -0.6, ...armR([0.9, 0.8, -0.4]), ...armL([0.5, 1.1, -0.5]) },
  },
} satisfies Record<string, Strike>;

const TWO = { two: true } as const;
const wide: Part = { Lx: 1.3, Rx: 1.3 };
const BACK: Part = armL([0.55, 0.1, -1.95, -0.35]);

const FLAGS_WIND: Part = armL([-0.5, 1.3, -0.2]);

export const STRIKES: Record<string, readonly Strike[]> = {
  "halyard.n": [BASE.kesa, BASE.gyaku, on(BASE.kabuto, { hit: { sail: 0.5, sailUp: 0.4 } })],
  "halyard.f": [BASE.tsuki, on(BASE.tsuki, { lead: "L", wind: { ...COIL("L"), pz: 0.2, ...armL([0.75, 0.7, -0.75]) }, hit: { ...DRIVE("L"), pz: 2.0, pitch: 0.4, ...armL([1.15, 0.6, -0.2]) } })],
  "halyard.s": [on(BASE.gyaku, { arc: { tilt: 0.05 }, hit: { roll: 0.2 } }), on(BASE.age, { turns: 1 })],
  "halyard.d": [BASE.nuki],
  "cutwater.n": [
    on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.75, reach: 5.6 } }),
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.3, reach: 5.6 } }),
    on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.16, reach: 5.8 } }),
    on(BASE.kabuto, { ...TWO, both: wide, hit: { ...twist(0.1, 1.05), py: -4.4, pz: 1.6 }, arc: { reach: 5.9 } }),
  ],
  "cutwater.f": [
    on(BASE.tsuki, { ...TWO, both: wide, lance: { wind: [-2.6, 0.9, -1.8], hit: [-0.6, 1.0, 5.4] } }),
    on(BASE.tsuki, { ...TWO, both: wide, drill: true, lead: "L", wind: { ...DRIVE("L"), ...twist(0.3, 0.4), pitch: 0.3 }, hit: { ...DRIVE("L"), ...twist(0.55, 0.55), pitch: 0.48, pz: 1.8, py: -3.4 }, lance: { wind: [-1.1, 0.7, 3.6], hit: [-0.5, 0.8, 5.8] } }),
    on(BASE.age, { ...TWO, both: wide, wind: { ...twist(-0.1, 0.9), py: -3.8 }, hit: { ...twist(0.2, -1.1), pitch: -0.24 }, arc: { tilt: 1.5, reach: 5.6 } }),
  ],
  "cutwater.s": [
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.1, hand: [1.64, -1.2], reach: 5.8 }, hit: { py: -3.4 } }),
    on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.5, reach: 5.9 } }),
    on(BASE.age, { ...TWO, both: wide, arc: { reach: 5.6 } }),
  ],
  "cutwater.d": [on(BASE.nuki, { ...TWO, both: wide, arc: { tilt: 0.12, reach: 5.8 } })],
  "bollard.n": [on(FIST.hook, { both: wide }), on(FIST.shove, { both: wide })],
  "bollard.f": [on(FIST.tackle, { both: wide })],
  "bollard.s": [on(FIST.whirl, { both: wide })],
  "bollard.b": [on(FIST.stomp, {})],
  "bollard.d": [on(FIST.butt, { both: wide, wind: { ...twist(0, 0.2) }, hit: { ...twist(0, 0.5), pitch: 0.5, ...armR([-0.9, 0.3, -1.1]), ...armL([-0.9, 0.3, -1.1]) } })],
  "kedge.n": [FIST.swat, on(FIST.push, {})],
  "kedge.f": [FIST.jabgun],
  "kedge.s": [on(FIST.whirl, { turns: 3 })],
  "kedge.b": [FIST.high],
  "kedge.d": [FIST.flying],
  "fresnel.n": [FIST.swat, FIST.round],
  "fresnel.f": [FIST.push],
  "fresnel.s": [on(FIST.whirl, { wind: { ...armL([-0.5, 0.5, -1.0]) }, hit: { ...armR([-0.55, 1.35, -0.05]), ...armL([0.3, 0.7, -0.9]) } })],
  "fresnel.b": [FIST.high],
  "fresnel.d": [FIST.flying],
  "fid.n": [
    on(BASE.kesa, { arc: { tilt: 0.6 }, swing: 4, wind: { ...armL([-0.9, 0.6, -0.8]) } }),
    on(BASE.gyaku, { arc: { tilt: -0.3 }, swing: 4 }),
    on(BASE.dou, { turns: 2, swing: 4, arc: { tilt: 0.08 }, hit: { ...LOOSE("R"), ...armL([0.2, 1.3, -0.3]) } }),
    on(BASE.kabuto, { flip: 1, hit: { py: -4.0 } }),
  ],
  "fid.f": [on(BASE.tsuki, { swing: 4 }), on(BASE.tsuki, { swing: 4, lead: "L", wind: { ...COIL("L"), pz: 0.3 }, hit: { ...DRIVE("L"), pitch: 0.62, pz: 2.0 } })],
  "fid.s": [on(BASE.gyaku, { arc: { tilt: 0.45 }, hit: { py: -4.0 } }), on(BASE.age, { flip: -1 })],
  "fid.b": [on(BASE.age, { flip: -1, hit: { py: 0.8 } })],
  "fid.d": [on(BASE.nuki, { swing: 4, arc: { tilt: -0.1 } })],
  "sextant.n": [on(BASE.kesa, { both: BACK, arc: { tilt: 0.7 } }), on(BASE.gyaku, { both: BACK, arc: { tilt: -0.15 } }), on(BASE.kabuto, { both: BACK, lead: "R", wind: { ...COIL("R"), py: 0 }, hit: { ...DRIVE("R"), py: -3.2 } })],
  "sextant.f": [on(BASE.tsuki, { hit: { ...lunge("R", 4.8, 4.2, 3.9, 1.8), ...armL([1.15, 0.35, -0.1]) } })],
  "sextant.s": [on(BASE.gyaku, { both: BACK }), on(BASE.age, { both: BACK })],
  "sextant.b": [on(BASE.age, { both: BACK })],
  "sextant.d": [on(BASE.nuki, { both: BACK })],
  "harpoon.n": [
    on(BASE.tsuki, { ...TWO, lead: "L", wind: { ...COIL("L"), pz: -1.0 }, hit: { ...DRIVE("L"), pz: 1.4 }, lance: { wind: [-3.6, 0.3, -1.6], hit: [-1.9, 0.8, 4.6] } }),
    on(BASE.kesa, { ...TWO, arc: { tilt: 0.35, reach: 4.6 }, both: wide }),
    on(BASE.kabuto, { ...TWO, both: wide, arc: { reach: 5.0 }, hit: { py: -4.2 } }),
  ],
  "harpoon.f": [on(BASE.tsuki, { hit: { ...lunge("R", 4.6, 4.2, 3.8, 1.9), pitch: 0.38 }, lance: { wind: [-3.8, 0.8, -3.0], hit: [-1.4, 1.4, 6.8] } })],
  "harpoon.s": [on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.05, reach: 4.6 }, hit: { py: -3.6 } }), on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { reach: 4.8 } })],
  "harpoon.d": [on(BASE.tsuki, { ...TWO, hit: { pitch: 0.55, pz: 1.8 }, lance: { wind: [-3.6, 0.3, -1.6], hit: [-1.9, 0.8, 4.4] } })],
  "fender.n": [on(FIST.hook, { swing: 4 }), on(FIST.straight, { swing: 4, both: wide, arc: {} }), on(FIST.upper, {})],
  "fender.f": [on(FIST.shove, { both: wide })],
  "fender.s": [on(FIST.whirl, { turns: 3 })],
  "fender.b": [on(FIST.stomp, {})],
  "fender.d": [on(FIST.tackle, { both: wide })],
  "foghorn.n": [on(FIST.hook, { hit: { ...armL([-1.3, 0.25, -0.4, -0.6]) } }), on(FIST.hammer, {})],
  "foghorn.f": [on(FIST.push, {})],
  "foghorn.s": [on(FIST.whirl, {})],
  "foghorn.b": [on(FIST.stomp, {})],
  "foghorn.d": [on(FIST.butt, { both: wide, wind: { ...twist(0, -0.3) }, hit: { ...twist(0, -0.3), pitch: 0.4, headX: -0.2 } })],
  "limpet.n": [on(FIST.swat, { hit: { ...armR([-1.2, 0.2, -0.2, 0.5]) } }), on(FIST.hook, { hit: { ...armL([-1.4, 0.15, -0.25, -0.5]) } })],
  "limpet.f": [on(FIST.butt, {})],
  "limpet.s": [on(FIST.whirl, { both: { pack: 0.6 } })],
  "limpet.b": [on(FIST.stomp, {})],
  "limpet.d": [on(FIST.butt, { both: { pack: 0.8 }, hit: { ...twist(0, 1.1), pitch: 0.7 } })],
  "semaphore.n": [
    on(BASE.kesa, { both: FLAGS_WIND, arc: { tilt: 0.55 } }),
    on(BASE.dou, { tool: "pole", lead: "L", wind: { ...twist(0.95, 0.1), ...COIL("L") }, hit: { ...twist(-0.95, 0.35, 0.25), ...DRIVE("L") }, arc: { tilt: -0.2, hand: [-1.1, -1.5], edge: [-1.4, -1.9] }, arcL: { tilt: 0.45, hand: [-1.7, 1.2], edge: [-2.15, 1.9] } }),
    on(BASE.kabuto, { arc: { tilt: 1.25 }, arcL: { tilt: 1.25, hand: [-2.05, 0.95], edge: [-2.5, 1.35] } }),
  ],
  "semaphore.f": [on(BASE.tsuki, { arcL: { tilt: 0.2, hand: [-0.4, -1.8], edge: [-0.7, -2.4] } })],
  "semaphore.s": [on(BASE.dou, { turns: 1, arc: { tilt: 0.05 }, arcL: { tilt: 0.05, hand: [-0.6, -1.2], edge: [-0.8, -1.5] } })],
  "semaphore.b": [on(BASE.age, { arcL: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] }, hit: { py: 0.6 } })],
  "semaphore.d": [on(BASE.nuki, { arcL: { tilt: 0.1, hand: [-1.1, -1.6], edge: [-1.4, -2.0] } })],
};

export const MIGHT: Record<string, { strike?: Strike; flurry?: readonly Strike[]; every?: number; last?: Strike }> = {
  "halyard.b": { strike: on(BASE.kabuto, { ...TWO, wind: { sail: 0.9, sailUp: 0.7 }, hit: { py: -4.6, pz: 1.6, sail: 0.3, sailUp: -0.2 } }) },
  "cutwater.b": { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.2, -0.7), pitch: -0.1 }, hit: { py: -4.8, pz: 1.8 }, arc: { tilt: 1.45, reach: 5.9 } }) },
  "cutwater.cm": { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.9, -0.5), pitch: 0.24 }, hit: { py: -4.8, pz: 1.9, ...twist(0.3, 1.3) }, arc: { tilt: 1.2, hand: [-2.1, 1.0], edge: [-2.8, 1.5], reach: 6 } }) },
  "cutwater.super": {
    flurry: [on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.8, reach: 5.7 } }), on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.25, reach: 5.7 } }), on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { reach: 5.8 } }), on(BASE.kaeshi, { ...TWO, both: wide, arc: { reach: 5.7 } }), on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 1.2, reach: 5.7 } }), on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.05, reach: 5.7 }, turns: -1 })],
    every: 10,
    last: on(BASE.kabuto, { ...TWO, both: wide, hit: { py: -4.8, pz: 1.8 }, arc: { reach: 6 } }),
  },
  "fid.super": {
    flurry: [on(BASE.dou, { turns: 1, arc: { tilt: 0.15 } }), on(BASE.kaeshi, {}), on(BASE.kesa, { turns: 1, arc: { tilt: 0.5 } }), on(BASE.gyaku, { arc: { tilt: 0.5 } }), on(BASE.dou, { turns: 1, arc: { tilt: -0.3 } }), on(BASE.kaeshi, { arc: { tilt: -0.9 } })],
    every: 10,
    last: on(BASE.tsuki, { hit: { ...lunge("R", 4.6, 4.2, 4.0, 1.8), pitch: 0.4 } }),
  },
  "harpoon.b": { strike: on(BASE.tsuki, { ...TWO, wind: { ...twist(-0.3, -0.4), ...legs([1.2, 1.8, 0.5], [0.7, 1.9, 0.8]) }, hit: { pitch: 0.5, py: -4.4, pz: 1.0 }, lance: { wind: [-1.9, 3.4, 0.6], hit: [-1.5, -0.6, 3.6], dir: [0.02, -1, 0.55] } }) },
  "harpoon.super": { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.3, -1.0), ...legs([1.1, 1.7, 0.5], [0.6, 1.8, 0.8]) }, hit: { py: -4.6, pz: 1.4 }, arc: { tilt: 1.5, hand: [-2.0, 0.7], edge: [-2.7, 1.2], reach: 5.2 } }) },
  "harpoon.sub.a": { strike: on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.12, reach: 4.8 }, hit: { py: -3.6 } }) },
  "fender.cs": { strike: on(FIST.tackle, { both: wide, hit: { pitch: 0.6, py: -2.4 } }) },
  "fender.bound": { strike: FIST.stomp },
  "fender.back": { strike: on(FIST.straight, { hit: { pz: 1.9, pitch: 0.34 } }) },
};

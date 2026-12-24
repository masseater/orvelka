import type { Trick } from "./flight.ts";
import type { Heft } from "./lead.ts";
import type { Side } from "./limb.ts";
import { type HoldName, type LegKey, type Part, armL, armR, feet, flipped, legs } from "./pose.ts";
import type { Reeling } from "./winch.ts";

export type Tool = "blade" | "pole" | "fistR" | "fistL" | "legR" | "legL" | "head" | "body" | "barL" | "barR";

export interface Arc {
  tilt: number;
  hand: readonly [number, number];
  edge: readonly [number, number];
  reach?: number;
  lift?: number;
  staff?: boolean;
  cross?: number;
}
export interface Lance {
  wind: readonly [number, number, number];
  hit: readonly [number, number, number];
  dir?: readonly [number, number, number];
  from?: readonly [number, number, number];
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
  drill?: "bore" | "stab";
  twirl?: number;
  slow?: boolean;
  about?: boolean;
  at?: readonly [number, number];
  apart?: boolean;
  press?: number;
  leap?: boolean;
  over?: number;
  wheel?: number;
  rise?: Part;
  trail?: HoldName;
  dart?: boolean;
  sweep?: boolean;
  heft?: Heft;
  heat?: number;
  trick?: Trick | "none";
  poise?: boolean;
  reap?: boolean;
  wake?: number;
  reel?: Reeling;
}

const twist = (y: number, lean = 0, side = 0): Part => ({ yaw: y * 0.42, waistY: y * 0.48, chestY: y * 0.62, waistX: lean * 0.42, chestX: lean * 0.58, chestZ: side, waistZ: side * 0.4 });

const lunge = (lead: Side, ahead: number, behind: number, low: number, shift = 0, heel = 1): Part =>
  lead === "L" ? { ...feet(0.75, ahead, 0.85, -behind, 0.05, 0.55, heel), py: -low, pz: shift } : { ...feet(0.85, -behind, 0.75, ahead, 0.55, 0.05, 0, heel), py: -low, pz: shift };

const air = (lead: Side, front: LegKey, rear: LegKey): Part => (lead === "L" ? legs(front, rear) : legs(rear, front));

const COIL = (lead: Side): Part => ({ ...lunge(lead, 1.0, 2.0, 1.7, -0.7, 0.2), ...air(lead, [1.15, 1.6, 0.4, 0.1], [-0.2, 0.75, 0.85, 0.14]) });
const DRIVE = (lead: Side): Part => ({ ...lunge(lead, 3.4, 3.2, 2.8, 1.0), ...air(lead, [0.86, 0.95, 0.15, 0.12], [-0.52, 0.5, 1.0, 0.16]) });

const UPRIGHT = 1.15;
const HANDS = { fore: { hand: [-1.2, 1.5], cross: -0.15 }, back: { hand: [0.7, -2.1], cross: 0.5 } } as const;
const OFFHAND = { fore: [armL([-1.2, 0.2, -0.55, -0.15]), armL([0.95, 0.75, -0.5])], back: [armL([0.55, 0.6, -0.85]), armL([0.45, 1.1, -0.45])] } as const;
const handOf = (way: number): "fore" | "back" => (way > 0 ? "fore" : "back");

const cut = (o: { tilt: number; from: number; to: number; lead: Side; lean?: number; side?: number; reach?: number; lift?: number }): Strike => {
  const way = Math.sign(o.to - o.from);
  const [back, front] = OFFHAND[handOf(way)];
  return {
    tool: "blade",
    lead: o.lead,
    wind: { ...twist(-way * 0.95, (o.lean ?? 0.5) * 0.1, way * 0.12), pitch: -0.05, ...COIL(o.lead), ...back },
    hit: { ...twist(way * 0.92, o.lean ?? 0.5, -way * 0.3), pitch: 0.2, roll: -way * 0.1, ...DRIVE(o.lead), ...front },
    arc: { tilt: o.tilt, edge: [o.from, o.to], ...HANDS[handOf(way)], ...(o.reach ? { reach: o.reach } : {}), ...(o.lift ? { lift: o.lift } : {}) },
  };
};

const flash = (way: 1 | -1, tilt = 0.12): Strike => {
  const lead: Side = way > 0 ? "R" : "L";
  const [back, front] = OFFHAND[handOf(way)];
  return {
    tool: "blade", lead, apart: true, swing: 4.5,
    wind: { ...twist(-way * 1.15, 0.1), pitch: 0.95, roll: way * 0.3, headX: -0.55, headY: way * 0.4, ...COIL(lead), py: -1.6, ...back },
    hit: { ...twist(way * 1.12, 0.3, -way * 0.16), pitch: 0.9, roll: -way * 0.5, headX: -0.5, headY: -way * 0.3, ...DRIVE(lead), py: -2.2, ...front },
    arc: { tilt, edge: [-way * 2.45, way * 2.05], ...(way > 0 ? { hand: [-1.3, 1.5], cross: 0.45 } : { hand: [0.9, -2.1], cross: -0.2 }) },
  };
};

const linger = (way: 1 | -1): Partial<Strike> & { after: Part } => {
  const lead: Side = way > 0 ? "R" : "L";
  return {
    poise: true,
    after: { ...twist(way * 1.25, 0.32, -way * 0.12), pitch: 0.24, headX: -0.12, headY: -way * 0.6, ...lunge(lead, 4.6, 4.4, 4.4, 0.4), ...air(lead, [1.3, 1.55, 0.3, 0.16], [-0.62, 0.5, 1.0, 0.2]), ...(way > 0 ? armL([1.05, 0.95, -0.2]) : armL([-0.7, 0.95, -0.35])) },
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
    arc: { tilt: 1.5, hand: [-1.4, 1.3], edge: [-2.5, 1.35], cross: -0.3 },
  },
  age: {
    tool: "blade", lead: "R",
    wind: { ...twist(-0.55, 0.85), pitch: 0.2, headX: -0.5, ...COIL("R"), py: -3.7, ...legs([0.5, 1.8, 0.5], [1.2, 2.0, 0.3]), ...armL([-0.7, 0.35, -0.8]) },
    hit: { ...twist(0.6, -0.55), pitch: -0.1, headX: -0.1, ...lunge("R", 1.2, 1.4, -0.3, 0.3, 0.9), ...legs([-0.35, 0.3, 1.05], [0.5, 0.9, 0.9]), ...armL([0.7, 0.75, -0.3]) },
    arc: { tilt: 1.36, hand: [0.7, -2.0], edge: [2.0, -2.15], cross: 0.5 },
  },
  nuki: {
    tool: "blade", lead: "R", apart: true,
    wind: { ...twist(-0.95, 0.35), pitch: 0.42, headX: -0.4, ...COIL("R"), py: -2.4, ...armL([-0.9, 0.3, -0.9]) },
    hit: { ...twist(1.0, 0.45, -0.24), pitch: 0.46, headX: -0.3, ...DRIVE("R"), ...lunge("R", 3.8, 3.8, 3.3, 1.1), ...armL([1.0, 0.85, -0.25]) },
    arc: { tilt: 0.3, hand: [-0.9, 1.6], edge: [-2.4, 2.2], cross: 0.6 },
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
  jab: {
    tool: "fistL", lead: "L",
    wind: { ...twist(0.6, 0.12), ...COIL("L"), pz: -0.5, ...armL([0.7, 0.35, -1.95, -0.1]), ...armR([-1.15, 0.15, -1.45, 0.2]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(-0.7, 0.32), pitch: 0.22, headX: -0.28, ...DRIVE("L"), pz: 1.3, ...armL([-1.58, 0.02, -0.03, 0.35]), ...armR([-0.6, 0.35, -1.95]), rg: 1.2, lg: 1.2 },
  },
  body: {
    tool: "fistR", lead: "R",
    wind: { ...twist(-0.95, 0.5, 0.2), pitch: 0.1, ...COIL("R"), py: -3.2, ...armR([0.6, 0.7, -1.25]), ...armL([-1.1, 0.2, -1.7]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0.95, 0.5, -0.12), pitch: 0.24, headX: -0.5, ...DRIVE("R"), py: -3.5, ...armR([-1.05, 0.12, -0.85, 0.55]), ...armL([0.15, 0.5, -1.95]), rg: 1.2, lg: 1.2 },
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
    tool: "legR", lead: "R", leap: true, press: 3, at: [0, 0.4],
    wind: { ...twist(0.12, -0.3), pitch: -0.16, headX: 0.45, py: 3.8, pz: -0.4, ...legs([1.0, 1.75, 0.5, 0.14], [2.0, 2.05, -0.25, 0.14]), Lx: 0.5, Lz: 0.6, Rx: 0.5, Rz: 1.2, ...armR([-0.7, 1.25, -0.6]), ...armL([-0.7, 1.25, -0.6]) },
    hit: { ...twist(-0.1, 0.3), pitch: -0.1, headX: -0.55, py: 2.4, pz: 1.4, ...legs([0.5, 1.8, 0.6, 0.18], [1.3, 0.14, -0.25, 0.04]), Lx: 0.6, Lz: 0.4, Rx: 0.4, Rz: 3.0, ...armR([0.75, 1.15, -0.45]), ...armL([0.75, 1.15, -0.45]) },
    after: { ...twist(0, 0.7), pitch: 0.3, headX: -0.6, ...lunge("R", 3.0, 1.8, 3.4, 1.6, 0.4), ...legs([0.2, 1.5, 0.8, 0.14], [1.1, 1.5, 0.2, 0.12]), ...armR([0.7, 0.95, -0.5]), ...armL([0.7, 0.95, -0.5]) },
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
    tool: "legR", lead: "L", flip: -1, at: [0, 1.6],
    wind: { ...twist(-0.2, 0.65), pitch: 0.2, py: -3.2, ...legs([0.9, 1.7, 0.3, 0.1], [0.3, 1.5, 0.8, 0.12]), Lx: 0.5, Lz: 0.6, ...armR([0.8, 0.5, -0.5]), ...armL([0.8, 0.5, -0.5]) },
    hit: { ...twist(0.1, -0.3), pitch: -0.32, headX: -0.1, py: 0.6, pz: 0.6, ...legs([-0.3, 0.3, 0.9, 0.1], [1.4, 0.1, 0.5, 0.06]), Lx: 0.4, Lz: -0.6, ...armR([0.6, 1.0, -0.5]), ...armL([0.6, 1.0, -0.5]) },
    after: { ...twist(0, -0.2), pitch: -0.2, headX: -0.1, py: 0.2, ...legs([0.7, 1.5, 0.8, 0.12], [1.1, 0.5, 0.9, 0.08]), Lx: 0.4, Lz: -0.4, ...armR([0.3, 1.1, -0.7]), ...armL([0.3, 1.1, -0.7]) },
  },
  flying: {
    tool: "legR", lead: "R",
    wind: { ...twist(-0.3, 0.45), pitch: 0.2, py: -0.8, ...legs([1.1, 1.9, 0.6, 0.1], [1.7, 2.0, 0.2, 0.1]), Lx: 0.5, Lz: -0.6, ...armR([0.3, 0.6, -1.1]), ...armL([-0.5, 0.6, -1.1]) },
    hit: { ...twist(0.35, -0.3), pitch: -0.75, headX: 0.6, py: 0.4, pz: 1.0, ...legs([0.55, 1.9, 0.8, 0.12], [1.5, 0.06, 0.1, 0.02]), Lx: 0.5, Lz: -0.6, ...armR([0.9, 0.8, -0.4]), ...armL([0.5, 1.1, -0.5]) },
  },
} satisfies Record<string, Strike>;

const TWO = { two: true } as const;
const GLOVE: Part = { rg: 1.2, lg: 1.2 };
const GUARD: Part = { ...armR([-1.2, 0.2, -1.75, 0.3]), ...armL([-1.25, 0.2, -1.7, -0.3]) };
const FISTS: Heft = { R: "fist", L: "fist" };
const MAULS: Heft = { R: "maulZ", L: "maulZ" };
const wide: Part = { Lx: 1.3, Rx: 1.3 };
const clasp = (up: number): Part => ({ ...wide, ...armR([up, 0.02, -0.12, 0.3]), ...armL([up, 0.02, -0.12, -0.3]), rg: 1.2, lg: 1.2 });
const HEAVE: Part = { ...clasp(-1), ...twist(0, -0.3), pitch: -0.34, headX: 0.3, py: -1.2, pz: 0, ...legs([1.05, 0.9, 0.2, 0.36], [0.5, 1.0, 0.3, 0.42]) };
const BACK: Part = armL([0.55, 0.1, -1.95, -0.35]);

const FLAGS_WIND: Part = armL([-0.5, 1.3, -0.2]);

const BOW: Heft = { R: "bow" };
const BEAM: Heft = { R: "beam" };
const BEAMS: Heft = { R: "beam", L: "beam" };
const RIGID: Part = { rf: 1, lf: 1 };
const OTHER: Partial<Record<Tool, Tool>> = { fistR: "fistL", fistL: "fistR", legR: "legL", legL: "legR", barR: "barL", barL: "barR", blade: "pole", pole: "blade" };
const mirrored = (S: Strike): Strike => ({
  ...S, tool: OTHER[S.tool] ?? S.tool, lead: S.lead === "R" ? "L" : "R", wind: flipped(S.wind), hit: flipped(S.hit),
  ...(S.after ? { after: flipped(S.after) } : {}), ...(S.heft ? { heft: { ...(S.heft.R ? { L: S.heft.R } : {}), ...(S.heft.L ? { R: S.heft.L } : {}) } } : {}), ...(S.at ? { at: [-S.at[0], S.at[1]] } : {}),
});
const ARM = /^[rl](x|y|z|e|t|w|wy|g|f)$/;
const trunkOf = (o: Part): Part => Object.fromEntries(Object.entries(flipped(o)).filter(([c]) => !ARM.test(c)));
const crossed = (S: Strike): Strike => {
  const { arc, arcL, after } = S;
  if (arc && arcL) return { ...mirrored(S), arc: arcL, arcL: arc };
  if (S.lance || (arc && Math.abs(arc.tilt) > UPRIGHT)) return S;
  if (!arc) return mirrored(S);
  const hand = handOf(arc.edge[0] - arc.edge[1]);
  const [back, front] = OFFHAND[hand];
  return {
    ...S, lead: S.lead === "R" ? "L" : "R", wind: { ...trunkOf(S.wind), ...back }, hit: { ...trunkOf(S.hit), ...front }, ...(after ? { after: { ...trunkOf(after), ...front } } : {}),
    arc: { ...arc, edge: [-arc.edge[0], -arc.edge[1]], ...(arc.staff ? {} : HANDS[hand]) },
  };
};
const CROSSED = new WeakMap<Strike, Strike>();
export function sided(S: Strike, side: number): Strike {
  if (side >= 0) return S;
  let had = CROSSED.get(S);
  if (!had) CROSSED.set(S, (had = crossed(S)));
  return had;
}

const RAM: Strike = on(FIST.straight, {
  heft: BOW, both: wide,
  wind: { ...twist(-0.8, 0.12, 0.06), py: -2.2, pz: -1.0, ...armR([0.95, 0.3, -2.05]), ...armL([-0.75, 0.42, -0.85]) },
  hit: { ...twist(0.42, 0.26), pitch: 0.2, headX: -0.3, ...lunge("R", 3.8, 3.8, 3.0, 1.0), ...armR([-0.9, 0.12, -0.6]), rf: 1, ...armL([0.4, 0.6, -1.45]) },
});
const SWAY: Strike = on(FIST.swat, {
  heft: BEAM, both: wide, sweep: true, at: [-1.2, 0.4],
  wind: { ...twist(-1.05, 0.12, 0.1), py: -2.6, ...armR([-0.3, 1.3, -0.3, -0.5]), rf: 0.7, ...armL([-0.85, 0.45, -0.95]) },
  hit: { ...twist(0.85, 0.3, -0.16), pitch: 0.14, py: -2.9, ...armR([-0.25, 1.35, -0.08, 0.8]), rf: 1, ...armL([0.55, 0.95, -0.7]) },
});

const HEFTY = { two: true, both: wide } as const;
const SPINDLE: Strike = {
  tool: "barL", lead: "L",
  wind: { ...twist(0.7, 0.05, 0.12), ...COIL("L"), py: -2.6, ...armR([-0.2, 1.25, -0.6]), ...armL([0.2, 1.3, -0.5]) },
  hit: { ...twist(-0.7, 0.18, -0.14), pitch: 0.1, ...DRIVE("L"), py: -2.8, ...armR([0.3, 1.3, -0.45]), ...armL([-0.4, 1.3, -0.4]) },
};
const FULL_SWING = cut({ tilt: -0.42, from: -2.45, to: 2.35, lead: "R", lean: 0.35, side: 0 });
const STAFF = { staff: true, hand: [0, 0], edge: [-1.55, 1.35] } as const;
const CHOP = { staff: true, hand: [0, 0], edge: [-1.75, 0.4], tilt: 1.5, cross: -0.28 } as const;
const LEVER = { staff: true, hand: [0, 0], edge: [0.55, -1.7], tilt: 1.42 } as const;
const SPEAR = { ...TWO, both: wide, swing: 4 } as const;
const spear = (lead: Side, y: number, dir: readonly [number, number, number], low = 0, lean = 0): Strike =>
  on(BASE.tsuki, {
    ...SPEAR, lead,
    wind: { ...COIL(lead), ...twist(-0.86, 0.1 + lean), pitch: -0.02, pz: -1.1, py: -2.0 - low * 0.4 },
    hit: { ...DRIVE(lead), ...twist(-0.5, 0.26 + lean), pitch: 0.2 + lean * 0.3, headX: -0.2, pz: 1.6, py: -3.1 - low },
    lance: { wind: [-3.3, 0.2 + y * 0.35, -2.4], hit: [-2.7, 0.5 + y, 2.9], dir },
  });
const THRUST: Strike = on(BASE.tsuki, {
  swing: 4, apart: true,
  wind: { ...twist(-1.1, 0.05), pitch: 1.0, headX: -0.6, py: -1.6, ...armL([-1.9, 0.1, -0.5, -0.2]) },
  hit: { ...twist(0.75, 0.05), pitch: 1.12, headX: -0.75, py: -1.8, ...armL([1.2, 0.5, -0.15]) },
  lance: { wind: [-3.5, 0.6, -2.6], hit: [-1.1, 0.9, 6.4] },
});
const SHEATHE: Strike = {
  tool: "blade", lead: "L", apart: true, about: true, swing: 7,
  wind: { ...twist(0.55, 0.3), pitch: 0.12, headX: -0.5, ...lunge("L", 2.4, 3.0, 3.6, 0), ...air("L", [1.2, 1.5, 0.3, 0.2], [-0.4, 0.9, 0.9, 0.24]), ...armL([-1.5, 0.35, -0.5, -0.2]), lg: -0.2 },
  hit: { ...twist(-0.75, 0.55), pitch: 0.18, headX: 0.3, ...lunge("L", 2.8, 3.4, 4.6, 0.4), ...air("L", [1.4, 1.8, 0.3, 0.2], [-0.4, 1.1, 0.9, 0.24]), ...armL([0.5, 0.5, -1.9, 0.3]), lg: 1.2 },
  after: { ...twist(-0.6, 0.45), pitch: 0.16, headX: 0.34, ...lunge("L", 2.8, 3.4, 4.4, 0.4), ...air("L", [1.3, 1.6, 0.3, 0.2], [-0.4, 1.0, 0.9, 0.24]), ...armL([0.45, 0.5, -1.85, 0.3]), lg: 1.2 },
  arc: { tilt: 0.5, hand: [0.9, -1.5], edge: [1.7, -2.3], cross: -1.2 },
  poise: true,
};

export const STRIKES: Record<string, readonly Strike[]> = {
  "halyard.n": [BASE.kesa, BASE.gyaku, on(BASE.kabuto, { hit: { sail: 0.5, sailUp: 0.4 } })],
  "halyard.f": [BASE.tsuki, on(BASE.tsuki, { lead: "L", wind: { ...COIL("L"), pz: 0.2, ...armL([0.75, 0.7, -0.75]) }, hit: { ...DRIVE("L"), pz: 2.0, pitch: 0.4, ...armL([1.15, 0.6, -0.2]) } })],
  "halyard.s": [on(BASE.gyaku, { arc: { tilt: 0.05 }, hit: { roll: 0.2 } }), on(BASE.age, { turns: 1 })],
  "halyard.d": [BASE.nuki],
  "halyard.rush": [
    cut({ tilt: 0.95, from: -2.1, to: 1.95, lead: "R", lean: 0.7 }),
    cut({ tilt: 0.12, from: 2.0, to: -2.0, lead: "R", lean: 0.2 }),
    cut({ tilt: -0.85, from: -2.0, to: 1.95, lead: "L", lean: -0.15 }),
    cut({ tilt: -0.5, from: 2.0, to: -2.05, lead: "L", lean: 0.45 }),
    cut({ tilt: 0.45, from: -2.1, to: 2.0, lead: "R", lean: 0.55 }),
    cut({ tilt: 0.85, from: 2.0, to: -2.0, lead: "L", lean: -0.1 }),
    on(BASE.dou, { turns: 1, arc: { tilt: 0.28 }, wind: { sail: 0.9, sailUp: 0.5 }, hit: { ...lunge("R", 4.4, 4.0, 3.5, 1.5), pitch: 0.3, sail: 1.1, sailUp: 0.3, sailBack: -0.3 }, after: { ...twist(0.7, 0.3, -0.2), ...lunge("R", 4.2, 3.8, 3.2, 1.2), pitch: 0.2, ...armL([0.6, 1.0, -0.4]), sail: 1.0, sailUp: 0.2 } }),
  ],
  "halyard.lift": [on(BASE.age, { wind: { sail: -0.1, sailBack: 0.6 }, hit: { sail: 1.25, sailUp: 0.95, sailBack: -0.2, py: 0.7 } })],
  "cutwater.n": [
    on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.75, reach: 5.6 } }),
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.3, reach: 5.6 } }),
    on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.16, reach: 5.8 } }),
    on(BASE.kabuto, { ...TWO, both: wide, hit: { ...twist(0.1, 1.05), py: -4.4, pz: 1.6 }, arc: { reach: 5.9 } }),
  ],
  "cutwater.f": [
    on(BASE.tsuki, { ...TWO, both: wide, lance: { wind: [-2.6, 0.9, -1.8], hit: [-0.6, 1.0, 5.4] } }),
    on(BASE.tsuki, { ...TWO, both: wide, drill: "bore", lead: "L", wind: { ...DRIVE("L"), ...twist(0.3, 0.4), pitch: 0.3 }, hit: { ...DRIVE("L"), ...twist(0.55, 0.55), pitch: 0.48, pz: 1.8, py: -3.4 }, lance: { wind: [-1.1, 0.7, 3.6], hit: [-0.5, 0.8, 5.8] } }),
    on(BASE.age, { ...TWO, both: wide, wind: { ...twist(-0.1, 0.9), py: -3.8 }, hit: { ...twist(0.2, -0.7), pitch: -0.14 }, arc: { tilt: 1.5, reach: 5.6 } }),
  ],
  "cutwater.s": [
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.1, reach: 6.2 }, hit: { py: -3.4 } }),
    on(BASE.kesa, { ...TWO, both: wide, arc: { tilt: 0.5, reach: 6.2 } }),
    on(BASE.gyaku, { ...TWO, both: wide, arc: { tilt: 0.35, reach: 5.8 }, hit: { roll: 0.24 } }),
    on(BASE.dou, { ...TWO, both: wide, arc: { tilt: 0.2, reach: 6 }, hit: { roll: -0.24 } }),
    on(BASE.gyaku, { ...TWO, both: wide, turns: -1, arc: { tilt: 0.24, reach: 6 }, hit: { ...twist(-1.15, 0.4, 0.2), ...lunge("L", 4.6, 4.2, 4.2, 1.6), pitch: 0.3 } }),
  ],
  "cutwater.d": [on(BASE.nuki, { ...TWO, both: wide, arc: { tilt: 0.12, hand: [-1.75, 1.15], reach: 5.8 } })],
  "cutwater.rush": [
    on(cut({ tilt: 0.95, from: -2.2, to: 2.0, lead: "R", lean: 0.75 }), { ...TWO, both: wide, arc: { reach: 5.6 } }),
    on(cut({ tilt: 0.35, from: 2.05, to: -2.1, lead: "L", lean: 0.2 }), { ...TWO, both: wide, arc: { reach: 5.6 } }),
    on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.05, reach: 5.8 } }),
    on(cut({ tilt: -0.5, from: 2.1, to: -2.1, lead: "L", lean: 0.45 }), { ...TWO, both: wide, arc: { hand: [0.3, -2.2], reach: 5.6, cross: 0.6 } }),
    on(cut({ tilt: -0.3, from: -2.2, to: 2.1, lead: "R", lean: 0.1 }), { ...TWO, both: wide, turns: 1, arc: { reach: 5.8 } }),
    on(FULL_SWING, { ...TWO, both: wide, wind: { ...twist(-1.35, 0.35, 0.2), py: -3.4, pz: -1.3 }, hit: { ...twist(1.15, 0.1, -0.3), pitch: 0.02, ...lunge("R", 4.0, 3.6, 3.0, 1.0) }, arc: { reach: 6 } }),
  ],
  "cutwater.super": [
    on(BASE.kesa, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.45, reach: 6 } }),
    on(BASE.gyaku, { ...TWO, both: wide, turns: -1, arc: { tilt: 0.2, reach: 6 } }),
    on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.12, reach: 6 } }),
    on(BASE.age, { ...TWO, both: wide, wind: { py: -4.6, ...twist(-0.45, 1.1), pitch: 0.3 }, hit: { py: 0.4, ...twist(0.45, -0.7), pitch: -0.15 }, arc: { tilt: 1.3, reach: 6 } }),
    on(FULL_SWING, {
      ...TWO, both: wide, poise: true,
      wind: { ...twist(-1.35, 0.35, 0.2), pitch: 0.2, py: -3.4, pz: -1.3 },
      hit: { ...twist(1.15, 0.2, -0.3), pitch: 0.06, ...lunge("R", 4.6, 4.2, 4.2, 1.4) },
      after: { ...twist(1.2, 0.3, -0.2), pitch: 0.1, headY: -0.5, ...lunge("R", 4.6, 4.2, 4.2, 1.0) },
      arc: { tilt: -0.2, reach: 6.2 },
    }),
  ],
  "cutwater.lift": [on(BASE.age, { ...TWO, both: wide, wind: { py: -4.6, ...twist(-0.45, 1.15), pitch: 0.3 }, hit: { py: 0.9, ...twist(0.45, -0.72), pitch: -0.15 }, arc: { tilt: 1.52, reach: 5.9 } })],
  "cutwater.pass": [on(BASE.nuki, { ...TWO, both: wide, arc: { tilt: 0.22, hand: [-1.75, 1.15], reach: 5.8, cross: 0 }, wind: { pitch: 0.5, py: -3.0 }, hit: { pitch: 0.42 }, after: { ...twist(1.15, 0.2, -0.1), pitch: 0.12, headY: -0.5, ...lunge("R", 4.2, 4.0, 3.9, 0.6) } })],
  "cutwater.reel": [
    on(cut({ tilt: 0.55, from: -2.2, to: 2.0, lead: "R", lean: 0.65 }), { ...TWO, both: wide, arc: { reach: 5.6 } }),
    on(cut({ tilt: 0.3, from: 2.05, to: -2.25, lead: "L", lean: 0.25 }), { ...TWO, both: wide, turns: -1, arc: { reach: 5.9 }, hit: { py: -3.6 } }),
  ],
  "bollard.n": [on(FIST.hook, { both: wide }), on(FIST.shove, { both: wide })],
  "bollard.f": [on(FIST.tackle, { both: wide })],
  "bollard.s": [on(FIST.swat, { both: wide, wind: { ...twist(-1.2, 0.15, 0.1) }, hit: { ...twist(1.1, 0.35, -0.2), ...armR([-1.3, 0.12, -0.1, 0.55]), py: -2.4 } }), on(FIST.whirl, { both: wide })],
  "bollard.b": [on(FIST.stomp, {})],
  "bollard.d": [on(FIST.butt, { both: wide, wind: { ...twist(0, 0.2) }, hit: { ...twist(0, 0.5), pitch: 0.5, ...armR([-0.9, 0.3, -1.1]), ...armL([-0.9, 0.3, -1.1]) } })],
  "kedge.n": [FIST.swat, on(FIST.push, {})],
  "kedge.f": [FIST.jabgun],
  "kedge.s": [on(FIST.round, { both: { Lx: 0.7 } }), FIST.whirl],
  "kedge.b": [FIST.high],
  "kedge.d": [FIST.flying],
  "fresnel.n": [FIST.swat, FIST.round],
  "fresnel.f": [FIST.push],
  "fresnel.s": [on(FIST.swat, { hit: { ...twist(1.1, 0.25, -0.2), ...armR([-1.35, 0.1, -0.05, 0.7]) } }), on(FIST.whirl, { wind: { ...armL([-0.5, 0.5, -1.0]) }, hit: { ...armR([-0.55, 1.35, -0.05]), ...armL([0.3, 0.7, -0.9]) } })],
  "fresnel.b": [FIST.high],
  "fresnel.d": [FIST.flying],
  "fresnel.lift": [on(FIST.push, { wind: { ...twist(-0.2, 0.5), py: -2.6, ...legs([0.3, 0.9, 0.35, 0.1], [0.9, 1.9, 0.5, 0.1]) }, hit: { ...twist(0.15, -0.65), pitch: -0.5, py: 0.1, ...legs([-0.4, 0.2, 1.0, 0.1], [2.45, 0.06, 0.8, 0.04]) } })],
  "fid.n": [
    on(BASE.kesa, { arc: { tilt: 0.6 }, swing: 4, wind: { ...armL([-0.9, 0.6, -0.8]) } }),
    on(BASE.gyaku, { arc: { tilt: -0.2 }, swing: 4 }),
    on(BASE.dou, { arc: { tilt: 0.24 }, swing: 4, trick: "spin" }),
    on(flash(1, 0.3), {}),
    on(flash(-1, -0.25), { trick: "barrel" }),
    on(flash(1), linger(1)),
  ],
  "fid.f": [
    on(BASE.tsuki, { swing: 4 }),
    on(THRUST, { trick: "barrel" }),
    on(THRUST, { ...linger(-1), hit: { ...DRIVE("L"), pitch: 1.2 } }),
  ],
  "fid.s": [
    on(BASE.dou, { arc: { tilt: 0.3 }, swing: 4, hit: { py: -4.0 } }),
    on(BASE.gyaku, { arc: { tilt: -0.1 }, swing: 4, trick: "spin" }),
    on(BASE.gyaku, { arc: { tilt: 0.42 }, swing: 4, trick: "spin" }),
    on(BASE.kaeshi, { arc: { tilt: -0.7 }, swing: 4 }),
    on(flash(1, 0.2), linger(1)),
  ],
  "fid.b": [on(BASE.age, { flip: -1, trick: "none", arc: { hand: [0.3, -2.2], cross: 0.2 }, hit: { py: 0.8 } })],
  "fid.d": [flash(1, -0.1), on(flash(-1, 0.2), linger(-1))],
  "fid.rush": [flash(1, 0.24), flash(-1, -0.2), flash(1, -0.36), flash(-1, 0.32), flash(1, 0.05), SHEATHE],
  "fid.super": [
    flash(1, -0.75),
    on(flash(-1, -0.7), { trick: "barrel" }),
    flash(1, -0.5),
    on(flash(-1, -0.85), { trick: "barrel" }),
    flash(1, -0.3),
    on(BASE.kabuto, {
      flip: 1, swing: 4, poise: true,
      wind: { ...twist(-0.2, -0.7), pitch: 0.5, headX: -0.5, ...legs([0.9, 1.7, 0.6, 0.14], [0.1, 1.5, 0.9, 0.14]) },
      hit: { ...twist(0.1, 0.7), pitch: 1.0, headX: -0.7, py: -2.4, ...legs([0.1, 0.5, 1.0, 0.1], [-0.3, 0.9, 1.0, 0.12]), ...armL([1.2, 0.8, -0.2]) },
      after: { ...lunge("L", 3.4, 3.4, 4.8, 1.0), ...air("L", [1.4, 1.7, 0.3, 0.2], [-0.4, 1.1, 0.9, 0.24]), ...twist(0.1, 0.6), pitch: 0.3, headX: -0.4, ...armL([1.05, 0.9, -0.3]) },
      arc: { tilt: 1.45, hand: [-1.5, 1.4] },
    }),
  ],
  "fid.lift": [on(FIST.high, { trick: "none", lead: "L", wind: { py: -4.0, ...twist(-0.35, 0.9) }, hit: { py: 1.2, pz: 2.6, ...legs([-0.2, 0.9, 0.9, 0.1], [1.6, 0.05, 0.7, 0.05]) } })],
  "fid.pass": [on(flash(1), linger(1))],
  "sextant.n": [on(BASE.kesa, { both: BACK, arc: { tilt: 0.7 } }), on(BASE.gyaku, { both: BACK, arc: { tilt: -0.15 } }), on(BASE.kabuto, { both: BACK, lead: "R", wind: { ...COIL("R"), py: 0 }, hit: { ...DRIVE("R"), py: -3.2 } })],
  "sextant.f": [on(BASE.tsuki, { hit: { ...lunge("R", 4.8, 4.2, 3.9, 1.8), ...armL([1.15, 0.35, -0.1]) } })],
  "sextant.s": [on(BASE.gyaku, { both: BACK }), on(BASE.age, { both: BACK })],
  "sextant.b": [on(BASE.age, { both: BACK })],
  "sextant.d": [on(BASE.nuki, { both: BACK })],
  "sextant.lift": [on(BASE.tsuki, { both: BACK, wind: { ...twist(-0.5, 0.7), py: -4.2, pitch: 0.16, headX: -0.5 }, hit: { ...twist(0.3, -0.75), pitch: -0.14, headX: -0.3, ...lunge("R", 2.2, 1.9, -0.5, 0.8, 0.95), ...legs([-0.3, 0.2, 1.05, 0.1], [0.5, 0.8, 0.9, 0.1]) }, lance: { wind: [-3.0, -1.6, -0.4], hit: [-1.5, 5.6, 2.6], from: [0.1, -0.2, 1], dir: [0.02, 1, 0.42] } })],
  "harpoon.n": [
    on(spear("L", 0.2, [0.02, 0, 1]), { swing: 6 }),
    on(BASE.kesa, { ...TWO, arc: { tilt: 0.35, ...STAFF }, both: wide }),
    on(BASE.kabuto, { ...TWO, both: wide, arc: CHOP, hit: { py: -4.2 } }),
  ],
  "harpoon.f": [on(BASE.tsuki, { hit: { ...lunge("R", 4.6, 4.2, 3.8, 1.9), pitch: 0.38 }, lance: { wind: [-3.8, 0.8, -3.0], hit: [-1.4, 1.4, 6.8] } })],
  "harpoon.s": [on(BASE.dou, { ...TWO, both: wide, arc: { tilt: 0.1, ...STAFF }, hit: { py: -3.4 } }), on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: -0.1, ...STAFF } })],
  "harpoon.rush": [
    spear("R", 0, [0.05, 0, 1]),
    spear("L", 1.6, [0.02, 0.2, 1], -0.4, -0.2),
    spear("R", -1.4, [0.08, -0.2, 1], 1.0, 0.25),
    on(cut({ tilt: 0.3, from: -1.9, to: 1.8, lead: "L", lean: 0.3 }), { ...TWO, both: wide, arc: STAFF }),
    on(BASE.kabuto, { ...TWO, both: wide, arc: { ...CHOP, tilt: 1.2 }, hit: { py: -3.0 } }),
    spear("L", 0.8, [0, 0.1, 1], 0, 0),
    spear("R", -0.6, [0.06, -0.08, 1], 0.8, 0.2),
    on(BASE.tsuki, { twirl: 1, wind: { ...twist(-1.25, -0.1), pitch: -0.08, py: -2.6, pz: -1.8, ...armL([-1.5, 0.12, -0.1, -0.1]), lg: -0.3 }, hit: { ...lunge("R", 5.0, 4.4, 4.0, 2.2), ...twist(0.9, 0.4), pitch: 0.42, ...armL([1.2, 0.6, -0.15]) }, lance: { wind: [-3.9, 1.0, -3.2], hit: [-1.2, 1.3, 7.0] } }),
  ],
  "harpoon.lift": [on(BASE.age, { ...TWO, both: wide, wind: { py: -4.4, ...twist(-0.75, 0.9) }, hit: { py: 0.5, ...twist(-0.3, -0.68), pitch: -0.14 }, arc: { ...LEVER, edge: [0.6, -1.95] } })],
  "harpoon.deep": [
    on(spear("L", -0.4, [0, -0.05, 1]), { swing: 6, wind: { ...COIL("L"), ...twist(-0.95, 0.2), py: -2.8, pz: -1.8 }, hit: { ...lunge("L", 4.4, 4.2, 4.2, 2.2), ...twist(-0.45, 0.45), pitch: 0.32 } }),
    on(BASE.tsuki, {
      ...TWO, both: wide, lead: "L", drill: "bore", trick: "none", swing: 6,
      wind: { ...lunge("L", 4.4, 4.2, 5.4, 2.2), ...twist(-0.45, 0.62), pitch: 0.36 },
      hit: { ...lunge("L", 2.2, 2.0, 0.2, 0), ...twist(-0.2, -0.6), pitch: -0.12, headX: -0.55, ...legs([0.9, 1.4, 0.6, 0.14], [-0.3, 0.7, 0.95, 0.14]) },
      lance: { wind: [-2.7, -0.4, 2.8], hit: [-1.6, 4.4, 2.4], from: [0, -0.06, 1], dir: [0, 3, 1] },
    }),
    on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.2, -0.95), pitch: -0.12, headX: -0.4, ...feet(1.3, 1.2, 1.3, -1.8, 0.2, 0.4, 0.1), py: -0.6 }, hit: { ...lunge("L", 4.2, 4.0, 4.2, 1.8), pitch: 0.34 }, arc: { ...CHOP, edge: [-1.5, 0.12] } }),
  ],
  "harpoon.d": [on(spear("L", 0, [0, 0, 1]), { swing: 6, hit: { pitch: 0.5, pz: 2.0 } })],
  "davit.n": [
    on(FIST.straight, { swing: 4, both: wide }), on(FIST.hook, { swing: 4, both: wide }), on(mirrored(FIST.hook), { swing: 4, both: wide }),
    on(FIST.upper, { swing: 4 }), on(FIST.hammer, { swing: 4, both: GLOVE, wind: { ...armL([-2.9, 0.25, -0.7]) }, hit: { ...twist(0, 1.15), ...armL([-0.9, 0.05, -0.1, -0.2]) } }),
  ],
  "davit.f": [on(FIST.straight, { swing: 4, both: wide }), on(FIST.shove, { swing: 4, both: GLOVE }), on(FIST.shove, { both: wide, hit: { pz: 2.4, pitch: 0.44 } })],
  "davit.s": [on(FIST.whirl, { swing: 4 }), on(mirrored(FIST.straight), { swing: 4 }), on(FIST.swat, { swing: 4, both: GLOVE }), on(FIST.hammer, { swing: 4 }), on(FIST.tackle, { both: wide })],
  "davit.d": [on(FIST.shove, { both: wide, hit: { pitch: 0.7, py: -2.2 } })],
  "davit.rush": [
    on(FIST.hook, { swing: 4, both: GLOVE }), on(FIST.straight, { swing: 4, both: GLOVE, hit: { ...twist(1.2, 0.2), pitch: 0.7 } }), on(FIST.upper, { swing: 4, both: GLOVE }), on(FIST.whirl, { swing: 4 }),
    on(mirrored(FIST.straight), { swing: 4, both: GLOVE }), on(FIST.hammer, { swing: 4, both: GLOVE }), on(FIST.shove, { both: wide, hit: { ...lunge("L", 4.2, 4.0, 3.4, 1.8), pitch: 0.5 } }),
  ],
  "davit.lift": [on(FIST.upper, { hit: { ...armL([-2.55, 0.1, -0.7]), py: 0.6 } })],
  "davit.drag": [on(FIST.tackle, { both: wide })],
  "davit.slam": [
    on(FIST.shove, { both: wide }),
    on(FIST.shove, { apart: true, wind: { ...clasp(-1.6), ...twist(0, 0.12), pitch: -0.05, headX: 0, py: -2.6, pz: 0, ...legs([0.8, 1.35, 0.5, 0.32], [0.35, 1.2, 0.6, 0.36]) }, hit: HEAVE }),
    on(FIST.shove, {
      apart: true, swing: 1, poise: true, wind: HEAVE,
      hit: { ...twist(1.2, -0.1), pitch: -0.1, roll: 0.16, headX: -0.1, headY: -0.5, pz: 0, ...legs([0.9, 1.1, 0.3, 0.4], [-0.1, 0.9, 0.7, 0.4]), ...armR([-1.4, 0.05, -0.15, 0.85]), ...armL([-1.25, 1.1, -0.1]) },
      after: { ...twist(0.7, 0.1), roll: 0.08, headX: -0.2, headY: -0.3, ...feet(1.9, 1.4, 1.9, -1.6, 0.3, 0.4), py: -2.6, ...legs([0.8, 1.2, 0.4, 0.4], [0.1, 1.0, 0.6, 0.42]), ...armR([-0.5, 1.2, -0.3]), ...armL([-0.6, 1.35, -0.25]) },
    }),
  ],
  "fender.n": [on(FIST.hook, { swing: 4 }), on(FIST.straight, { swing: 4, both: wide, arc: {} }), on(FIST.upper, {})],
  "fender.f": [on(FIST.shove, { both: wide })],
  "fender.s": [on(FIST.hook, { swing: 4, both: wide, hit: { ...twist(-1.15, 0.3, 0.25), ...armL([-1.4, 0.2, -0.5, -0.7]) } }), FIST.whirl],
  "fender.b": [on(FIST.stomp, {})],
  "fender.d": [on(FIST.tackle, { both: wide })],
  "fender.rush": [
    on(FIST.hook, { swing: 4, both: GLOVE, hit: { ...twist(-1.15, 0.24, 0.2), pitch: 0.36, headX: -0.4, ...armL([-1.7, 0.05, -0.75, -0.7]) }, after: { ...GUARD, ...twist(0.2, 0.2) } }),
    on(FIST.straight, {
      swing: 4, both: GLOVE,
      wind: { ...twist(-1.3, 0), pitch: 0.7, headX: -0.6, ...armR([1.15, 0.5, -1.7, 0.1]), ...armL([-2.0, 0.1, -0.5, -0.1]) },
      hit: { ...twist(1.1, 0.1), pitch: 1.05, headX: -0.85, ...legs([1.25, 1.7, 0.6, 0.12], [-0.4, 0.12, 1.05, 0.12]), ...armR([-2.5, 0.05, -0.05, -0.2]), ...armL([0.9, 0.7, -0.9]) },
    }),
    on(FIST.hammer, {
      swing: 4, both: GLOVE,
      wind: { ...twist(-0.5, -0.7), pitch: 0.1, headX: -0.1, ...legs([1.3, 1.8, 0.5, 0.16], [-0.3, 1.3, 0.95, 0.16]), ...armR([-2.95, 0.3, -0.75]), ...armL([-1.5, 0.4, -0.5]) },
      hit: { ...twist(0.55, 0.85), pitch: 0.46, headX: -0.75, py: -3, ...armR([-1.2, 0.05, -0.12, 0.15]), ...armL([0.9, 0.8, -0.6]) },
    }),
    on(FIST.upper, {
      swing: 4, both: GLOVE,
      wind: { ...twist(-0.9, 1.0, 0.15), pitch: 0.24, py: -4.2, ...armR([0.75, 0.3, -1.4]), ...armL([-1.0, 0.3, -1.5]) },
      hit: { ...twist(0.85, -0.6), pitch: -0.12, headX: 0.1, ...legs([1.5, 1.7, 0.7, 0.1], [-0.35, 0.1, 1.05, 0.08]), ...armR([-2.9, 0.08, -0.25]), ...armL([0.6, 0.5, -1.2]) },
      after: { ...twist(0.5, -0.3), ...armR([-2.6, 0.7, -0.2]), ...armL([0.5, 0.4, -0.9]), headX: -0.2 },
    }),
    on(FIST.hammer, {
      swing: 4.5, both: GLOVE,
      wind: { ...twist(0, -1.1), pitch: -0.2, headX: 0.5, ...legs([-0.5, 1.7, 1.0, 0.16], [-0.6, 1.8, 1.0, 0.18]), ...armR([-2.5, 0.5, -1.1]), ...armL([-2.5, 0.5, -1.1]) },
      hit: { ...twist(0, 1.2), pitch: 0.7, headX: -0.5, ...legs([1.2, 1.2, 0.4, 0.14], [1.0, 1.3, 0.5, 0.16]), ...armR([-0.9, 0.05, -0.06]), ...armL([-0.9, 0.05, -0.06]) },
    }),
    on(FIST.tackle, {
      swing: 4, both: GLOVE,
      wind: { ...twist(0.5, 0.7), pitch: 0.4, headX: -0.9, py: -4.4, ...armL([-0.6, 0.4, -1.9, -0.2]), ...armR([0.8, 0.6, -1.4]) },
      hit: { ...twist(-0.85, 0.1), pitch: 1.12, headX: -0.85, headY: 0.5, ...legs([-0.2, 0.3, 1.05, 0.1], [-0.42, 0.12, 1.05, 0.12]), ...armL([-1.35, 0.7, -2.0, 0.3]), ...armR([0.85, 0.7, -0.9]) },
      after: { ...twist(-0.8, 0.1), headY: 0.5, ...armL([-1.5, 0.75, -1.9, 0.3]), ...armR([1.0, 0.7, -1.1]) },
    }),
    on(FIST.straight, {
      swing: 4, both: GLOVE,
      wind: { ...twist(-1.4, 0), pitch: 0.8, headX: -0.7, ...legs([1.0, 1.6, 0.5, 0.12], [-0.3, 0.6, 1.0, 0.12]), ...armR([1.3, 0.5, -1.7, 0.1]), ...armL([-2.2, 0.05, -0.1, -0.1]) },
      hit: { ...twist(1.25, 0.3), pitch: 0.9, headX: -0.8, ...legs([0.9, 1.3, 0.5, 0.12], [-0.5, 0.15, 1.05, 0.12]), ...lunge("R", 4.4, 3.8, 3.4, 2.2), ...armR([-2.4, 0.03, -0.03, -0.2]), ...armL([1.0, 0.6, -1.3]) },
      after: { ...twist(0.7, -0.3), pitch: 0.12, headX: -0.1, ...legs([1.2, 1.3, 0.3, 0.3], [-0.1, 1.0, 0.8, 0.34]), ...armR([-1.75, 0.08, -0.1, -0.2]), ...armL([0.7, 1.0, -0.8]) },
    }),
  ],
  "fender.slam": [on(FIST.hammer, { wind: { ...twist(0, -1.0), pitch: -0.2, py: 0.6, ...armR([-2.95, 0.12, -0.6]), ...armL([-2.95, 0.12, -0.6]), rg: 1.2, lg: 1.2 }, hit: { ...twist(0, 1.25), pitch: 0.42, py: -4.2, ...armR([-0.75, 0.05, -0.06]), ...armL([-0.75, 0.05, -0.06]), rg: 1.2, lg: 1.2 } })],
  "fender.throw": [
    on(FIST.shove, { both: wide, hit: { ...armR([-1.5, 0.16, -0.25, 0.2]), ...armL([-1.5, 0.16, -0.25, -0.2]), rg: 0.5, lg: 0.5, py: -2.6, pz: 1.8 } }),
    on(FIST.shove, {
      sweep: true, both: wide, trick: "none",
      wind: { ...twist(0, 0.8), pitch: 0.24, headX: -0.5, py: -4.2, pz: 0.4, ...armR([-1.05, 0.12, -0.55]), ...armL([-1.05, 0.12, -0.55]), rg: 0.8, lg: 0.8 },
      hit: { ...twist(0, -0.45), pitch: -0.1, headX: 0.45, ...legs([0.6, 1.1, 0.7, 0.16], [-0.12, 0.7, 0.95, 0.16]), ...armR([-2.95, 0.14, -0.2]), ...armL([-2.95, 0.14, -0.2]), rg: 1.2, lg: 1.2 },
      after: { ...twist(0, -0.35), pitch: -0.06, headX: 0.4, ...legs([0.8, 1.5, 0.6, 0.18], [0.1, 1.0, 0.9, 0.16]), ...armR([-2.95, 0.14, -0.3]), ...armL([-2.95, 0.14, -0.3]), rg: 1.2, lg: 1.2 },
    }),
    on(FIST.shove, {
      sweep: true, both: wide,
      wind: { ...twist(0, -1.0), pitch: -0.22, headX: 0.3, ...legs([0.4, 1.5, 0.9, 0.2], [0.1, 1.6, 0.9, 0.2]), ...armR([-3.0, 0.2, -0.7]), ...armL([-3.0, 0.2, -0.7]), rg: 1.2, lg: 1.2 },
      hit: { ...twist(0, 1.1), pitch: 0.42, headX: -0.8, ...legs([1.0, 1.3, 0.4, 0.22], [0.6, 1.2, 0.7, 0.2]), ...armR([-0.9, 0.14, -0.1]), ...armL([-0.9, 0.14, -0.1]), rg: 0, lg: 0 },
      after: { ...twist(-0.2, 1.0), pitch: 0.36, headX: -0.7, ...legs([0.7, 1.0, 0.7, 0.2], [0.2, 0.9, 0.9, 0.2]), ...armR([-0.6, 0.35, -0.2]), ...armL([-0.6, 0.35, -0.2]), rg: 0, lg: 0 },
    }),
  ],
  "foghorn.n": [on(FIST.hook, { hit: { ...armL([-1.3, 0.25, -0.4, -0.6]) } }), on(FIST.hammer, {})],
  "foghorn.f": [on(FIST.push, {})],
  "foghorn.s": [on(FIST.swat, { hit: { ...twist(1.05, 0.3, -0.2), ...armR([-1.3, 0.1, -0.08, 0.55]) } }), on(FIST.whirl, {})],
  "foghorn.b": [on(FIST.stomp, {})],
  "foghorn.d": [on(FIST.butt, { both: wide, wind: { ...twist(0, -0.3) }, hit: { ...twist(0, -0.3), pitch: 0.4, headX: -0.2 } })],
  "ballast.n": [on(FIST.hook, { heft: FISTS, both: wide }), on(FIST.straight, { heft: FISTS, both: wide })],
  "ballast.f": [on(FIST.straight, { heft: FISTS, both: wide, wind: { ...twist(-1.3, -0.05, 0.1), py: -2.8, pz: -1.7, pitch: -0.1, ...armR([1.05, 0.4, -1.7, 0.1]) }, hit: { ...twist(1.1, 0.45), pitch: 0.36, ...lunge("R", 4.2, 3.8, 3.2, 2.0) } })],
  "ballast.s": [
    on(FIST.swat, { heft: { R: "maulX" }, both: wide, wind: { ...twist(-1.25, 0.15, 0.1), py: -2.4 }, hit: { ...twist(1.0, 0.35, -0.2), py: -2.8 } }),
    on(FIST.whirl, { heft: MAULS, both: wide }),
  ],
  "ballast.d": [on(FIST.swat, { apart: true, heft: { R: "maulX" }, wind: { ...twist(-1.3, 0.35), pitch: 0.36, headX: -0.4, py: -2.6, ...armR([-0.2, 1.2, -0.35]) }, hit: { ...twist(1.05, 0.45, -0.22), pitch: 0.42, headX: -0.3, ...lunge("R", 3.6, 3.6, 3.2, 1.0) } })],
  "ballast.rush": [
    on(FIST.hook, { heft: FISTS, swing: 4, both: wide }),
    on(FIST.body, { heft: FISTS, swing: 4, both: wide }),
    on(FIST.jab, { heft: FISTS, swing: 4, both: wide }),
    on(FIST.hammer, { heft: FISTS, swing: 4, both: wide }),
    on(FIST.hook, { heft: FISTS, swing: 4, both: wide, hit: { ...twist(-1.15, 0.45, 0.25), py: -3.4 } }),
    on(FIST.straight, { heft: FISTS, both: wide, wind: { ...twist(-1.4, -0.1, 0.1), py: -3.4, pz: -1.9, pitch: -0.12, ...armR([1.1, 0.5, -1.7, 0.1]), ...armL([-1.5, 0.1, -0.5, -0.1]) }, hit: { ...twist(1.15, 0.5), pitch: 0.4, ...lunge("R", 4.4, 3.8, 3.4, 2.2) } }),
  ],
  "ballast.lift": [on(FIST.upper, {
    heft: MAULS, sweep: true, swing: 6,
    wind: { ...twist(0, 1.0), pitch: 0.3, headX: -0.6, py: -3.8, ...armR([0.75, 0.25, -0.3]), ...armL([0.75, 0.25, -0.3]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, -0.7), pitch: -0.14, headX: 0.15, ...armR([-2.6, 0.16, -0.12]), ...armL([-2.6, 0.16, -0.12]), rg: 1.2, lg: 1.2 },
  })],
  "outrigger.n": [RAM, on(mirrored(SWAY), { hit: { ...lunge("L", 3.8, 3.6, 3.0, 1.0) } })],
  "outrigger.f": [on(FIST.shove, {
    tool: "body", both: { ...wide, ...RIGID }, heft: { R: "wall", L: "wall" }, at: [0, 0.6],
    wind: { ...twist(0, 0.3), pitch: 0.08, headX: -0.3, py: -3.5, pz: -1.5, ...armR([-0.3, 0.9, -1.9, 0.7]), ...armL([-0.4, 0.6, -1.9, -0.6]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, 0.12), pitch: 0.2, headX: -0.34, ...lunge("L", 4.2, 4.0, 2.9, 1.8), ...armR([-0.3, 1.55, -1.38, 1.7]), rt: 0.64, ...armL([-1.17, -0.2, -1.46, -1.53]), lt: -0.07, rg: 1.2, lg: 1.2 },
  })],
  "outrigger.s": [SWAY, on(FIST.whirl, { heft: BEAMS, both: { ...wide, ...RIGID }, hit: { ...armR([-0.2, 1.42, -0.06]), ...armL([-0.2, 1.42, -0.06]) } })],
  "outrigger.b": [on(FIST.hammer, {
    heft: BEAMS, both: wide, sweep: true, swing: 6, at: [0, 4.2],
    wind: { ...twist(0, -0.85), pitch: -0.12, headX: 0.3, py: -0.2, ...armR([-2.95, 0.2, -0.4]), ...armL([-2.95, 0.2, -0.4]), rf: 0.4, lf: 0.4, rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, 1.05), pitch: 0.24, headX: -0.7, py: -3.8, ...armR([-0.95, 0.08, -0.06]), ...armL([-0.95, 0.08, -0.06]), ...RIGID, rg: 1.2, lg: 1.2 },
  })],
  "outrigger.d": [on(SWAY, {
    apart: true,
    wind: { ...twist(-1.2, 0.3), pitch: 0.32, headX: -0.4, py: -2.8, ...armR([-0.2, 1.35, -0.2, -0.45]), rf: 1 },
    hit: { ...twist(1.0, 0.4, -0.2), pitch: 0.36, headX: -0.3, ...lunge("R", 3.6, 3.6, 3.2, 1.0) },
  })],
  "outrigger.fly": [on(SWAY, {
    apart: true, heft: BEAMS,
    wind: { ...twist(-1.0, 0.3), pitch: 0.7, headX: -0.5, py: -2.4, ...armR([-0.2, 1.4, -0.12, -0.4]), ...armL([-0.2, 1.4, -0.12, -0.2]), ...RIGID },
    hit: { ...twist(1.0, 0.3, -0.2), pitch: 0.46, headX: -0.3, ...lunge("R", 3.8, 3.8, 3.2, 0.8), ...armR([-0.2, 1.4, -0.08, 0.6]), ...armL([-0.15, 1.4, -0.08, 0.4]), ...RIGID },
  })],
  "outrigger.lift": [on(FIST.upper, {
    heft: BEAMS, both: wide, sweep: true, swing: 6, at: [0, -3.4],
    wind: { ...twist(0, 0.85), pitch: 0.24, headX: -0.55, py: -4.6, pz: -0.6, ...armR([0.35, 0.4, -0.3]), ...armL([0.35, 0.4, -0.3]), rg: 1.2, lg: 1.2 },
    hit: { ...twist(0, -0.55), pitch: -0.12, headX: 0.1, ...armR([-2.05, 0.16, -0.15]), ...armL([-2.05, 0.16, -0.15]), ...RIGID, rg: 1.2, lg: 1.2 },
  })],
  "skipjack.n": [
    on(BASE.kesa, { arc: { tilt: 0.7 }, hit: { sail: 0.7, sailUp: 0.2 } }),
    on(BASE.gyaku, { arc: { tilt: -0.3 }, hit: { roll: 0.16, py: -2.0 } }),
    on(BASE.dou, { turns: 1, arc: { tilt: 0.34 }, wind: { py: -3.2, sail: 1.0, sailUp: 0.5 }, hit: { ...lunge("R", 4.0, 3.8, 3.4, 1.3), pitch: 0.3, sail: 1.1, sailUp: 0.4 } }),
  ],
  "skipjack.f": [on(BASE.tsuki, { swing: 5, wind: { ...twist(-1.15, 0.3), pitch: 0.16, py: -3.2, pz: -1.4, sail: 1.1, sailUp: 0.4, ...armL([-1.45, 0.05, -0.2, -0.1]) }, hit: { ...lunge("R", 4.8, 4.4, 4.0, 1.9), ...twist(0.8, 0.3), pitch: 0.46, headX: -0.5, sail: 0.1, sailUp: -0.1, ...armL([1.15, 0.4, -0.1]) } })],
  "skipjack.s": [
    on(BASE.gyaku, { arc: { tilt: 0.24 }, wind: { roll: -0.14 }, hit: { roll: 0.22, py: -3.6, ...armL([0.3, 1.2, -0.3]) } }),
    on(BASE.kaeshi, { turns: -1, arc: { tilt: -0.62 }, wind: { py: -3.6 }, hit: { py: -0.8, sail: 1.15, sailUp: 0.6 } }),
  ],
  "skipjack.d": [on(BASE.nuki, { arc: { tilt: 0.2 }, wind: { roll: -0.18, py: -3.0, pitch: 0.5 }, hit: { roll: -0.26, pitch: 0.52, py: -3.9 }, after: { ...twist(1.15, 0.3, -0.1), pitch: 0.2, headY: -0.5, ...lunge("R", 4.2, 4.0, 4.2, 0.6), ...armL([1.0, 0.9, -0.3]) } })],
  "skipjack.rush": [
    on(BASE.kesa, { swing: 4, arc: { tilt: 1.0, cross: -0.4 }, hit: { py: -3.4 } }),
    on(BASE.kaeshi, { swing: 4, arc: { tilt: -0.8 }, hit: { py: 0.6, ...twist(-0.9, -0.3) } }),
    on(BASE.kesa, { swing: 4, arc: { tilt: 0.3 }, hit: { roll: -0.2, py: -2.2 } }),
    on(BASE.gyaku, { swing: 4, arc: { tilt: 0.55 }, hit: { roll: 0.24, py: -3.8 } }),
    on(BASE.dou, { swing: 4, arc: { tilt: -0.35 }, hit: { py: 0.4 } }),
    on(BASE.kaeshi, { swing: 4, arc: { tilt: 0.3, cross: 0.35 }, hit: { py: -2.8 } }),
    on(BASE.tsuki, { turns: 1, wind: { ...twist(-1.2, 0.4), py: -4.0, pz: -1.6, sail: 1.2, sailUp: 0.7 }, hit: { ...lunge("R", 5.0, 4.4, 4.2, 2.1), ...twist(0.85, 0.35), pitch: 0.5, headX: -0.5, sail: 0.1, sailUp: -0.2, ...armL([1.25, 0.45, -0.1]) }, lance: { wind: [-3.9, 0.4, -3.0], hit: [-1.1, 1.3, 6.8] } }),
  ],
  "skipjack.lift": [on(BASE.age, { wind: { py: -4.6, ...twist(-0.5, 1.15), pitch: 0.32, headX: -0.6 }, hit: { py: 0.8, ...twist(0.45, -0.68), pitch: -0.14, sail: 1.3, sailUp: 0.9 }, arc: { tilt: 1.46, edge: [2.1, -2.3], hand: [0.4, -2.1], cross: 0.3 } })],
  "skipjack.pass": [on(BASE.nuki, { arc: { tilt: -0.12 }, wind: { pitch: 0.56, py: -3.2, sail: 0.2 }, hit: { pitch: 0.5, py: -3.6, sail: 1.1, sailUp: 0.3 }, after: { ...twist(1.2, 0.3, -0.1), pitch: 0.16, headY: -0.55, ...lunge("R", 4.4, 4.0, 4.0, 0.5), ...armL([1.0, 1.0, -0.2]), sail: 0.9, sailUp: 0.3 } })],
  "skipjack.fly": [on(BASE.nuki, { arc: { tilt: 0.1 }, wind: { pitch: 0.7, py: -2.6 }, hit: { pitch: 0.56, py: -3.4, sail: 0.8 }, after: { ...twist(1.15, 0.3), pitch: 0.2, headY: -0.5, ...lunge("R", 4.4, 4.2, 4.2, 0.4), ...armL([1.05, 0.9, -0.2]) } })],
  "limpet.n": [on(FIST.swat, { hit: { ...armR([-1.2, 0.2, -0.2, 0.5]) } }), on(FIST.hook, { hit: { ...armL([-1.4, 0.15, -0.25, -0.5]) } })],
  "limpet.f": [on(FIST.butt, {})],
  "limpet.s": [on(FIST.hook, { hit: { ...armL([-1.35, 0.15, -0.2, -0.6]) } }), on(FIST.whirl, { both: { pack: 0.6 } })],
  "limpet.b": [on(FIST.stomp, {})],
  "limpet.d": [on(FIST.butt, { both: { pack: 0.8 }, hit: { ...twist(0, 1.1), pitch: 0.7 } })],
  "capstan.n": [on(BASE.tsuki, { ...HEFTY, swing: 5, wind: { ...twist(-0.95, 0.2), py: -3.0, pz: -1.4 }, hit: { ...twist(0.55, 0.4), pitch: 0.36, py: -3.4, pz: 1.8 }, lance: { wind: [-3.0, 0.4, -2.4], hit: [-0.8, 0.8, 5.0] } })],
  "capstan.f": [
    on(BASE.kesa, { ...HEFTY, arc: { tilt: 0.85, reach: 5.4 }, reel: [[0, 0, 0], [6, 0.12, 0.4], [14, -0.3, 0.7], [24, -0.9, 0.3], [32, -1, 0]] }),
    on(BASE.gyaku, { ...HEFTY, arc: { tilt: 0.22, reach: 5.5 }, reel: [[0, 0, 0.3], [5, -0.12, 0.6], [12, 0.4, 0.8], [22, 1, 0.3], [30, 1, 0]] }),
  ],
  "capstan.s": [
    on(BASE.dou, { ...HEFTY, turns: 1, arc: { tilt: 0.08, reach: 5.8 }, reel: [[0, 0, 0], [4, 0.1, 0.7], [15, -1.2, 1], [26, -2, 0.4], [32, -2, 0]] }),
    { ...SPINDLE, reel: [[0, 0, 0.5], [5, 0.15, 1], [20, -1.5, 1], [34, -2, 0.4], [40, -2, 0]] },
  ],
  "capstan.b": [on(BASE.kabuto, { ...HEFTY, wind: { ...twist(-0.2, -1.0), py: 0.3 }, hit: { ...twist(0.14, 1.2), py: -4.8, pz: 1.7 }, arc: { tilt: 1.46, edge: [-2.7, 1.45], reach: 5.8 } })],
  "capstan.d": [on(BASE.nuki, { ...HEFTY, arc: { tilt: 0.16, hand: [-1.6, 1.2], reach: 5.7 }, reel: [[0, 0, 0], [8, 0.2, 0.8], [18, -1.2, 1], [30, -2, 0.4], [38, -2, 0]] })],
  "capstan.fly": [{
    tool: "barL", lead: "R", apart: true,
    wind: { ...twist(0, -0.1), pitch: 1.05, headX: -0.8, ...legs([-0.1, 0.5, 1.0, 0.1], [-0.2, 0.7, 1.0, 0.1]), ...armR([-1.9, 0.12, -0.7]), hold: 1 },
    hit: { ...twist(0, -0.1), pitch: 1.4, headX: -1.0, ...legs([-0.2, 0.15, 1.05, 0.06], [-0.25, 0.3, 1.05, 0.06]), ...armR([-2.75, 0.08, -0.12]), hold: 1 },
    after: { ...twist(0.2, 0.2), pitch: 0.5, headX: -0.5, ...legs([0.6, 1.1, 0.4, 0.14], [0, 0.9, 0.7, 0.16]), ...armR([0.3, 0.8, -0.7]), ...armL([0.3, 0.9, -0.6]) },
    reel: [[0, 0, 0.4], [4, -0.2, 1], [22, -3.4, 1], [34, -4, 0.4], [38, -4, 0]],
  }],
  "capstan.rush": [
    ...[1, -1, 1, -1, 1].map((side): Strike => ({
      ...SPINDLE, swing: 4, lead: side > 0 ? "R" : "L",
      wind: { ...SPINDLE.wind, ...twist(side * 0.5, 0.1, side * 0.16) },
      hit: { ...SPINDLE.hit, ...twist(-side * 0.55, 0.2, -side * 0.2), ...lunge(side > 0 ? "R" : "L", 2.0, 2.0, 2.4, 0.8) },
      reel: [[0, 0, 1], [30, -3, 1], [31, -3, 1]],
    })),
    on(BASE.tsuki, { ...HEFTY, swing: 5, wind: { ...twist(-1.1, 0.25), py: -3.6, pz: -1.8 }, hit: { ...twist(0.6, 0.45), ...lunge("R", 4.4, 4.2, 3.7, 1.9), pitch: 0.42 }, lance: { wind: [-3.0, 0.2, -2.8], hit: [-0.7, 0.8, 5.3] } }),
  ],
  "capstan.lift": [on(BASE.age, { ...HEFTY, wind: { py: -4.4, ...twist(-0.4, 1.1), pitch: 0.28 }, hit: { py: 0.6, ...twist(0.4, -0.7), pitch: -0.14 }, arc: { tilt: 1.5, reach: 5.7 }, reel: [[0, 0, 0], [8, 0.2, 0.8], [16, -0.6, 1], [28, -1, 0.3], [34, -1, 0]] })],
  "semaphore.n": [
    on(BASE.kesa, { both: FLAGS_WIND, arc: { tilt: 0.55 } }),
    on(BASE.dou, { tool: "pole", lead: "L", wind: { ...twist(0.95, 0.1), ...COIL("L") }, hit: { ...twist(-0.95, 0.35, 0.25), ...DRIVE("L") }, arc: { tilt: -0.2, hand: [-1.1, -1.5], edge: [-1.4, -1.9] }, arcL: { tilt: 0.45, hand: [-1.7, 1.2], edge: [-2.15, 1.9] } }),
    on(BASE.kabuto, { arc: { tilt: 1.25 }, arcL: { tilt: 1.25, hand: [-2.05, 0.95], edge: [-2.5, 1.35] } }),
  ],
  "semaphore.f": [on(BASE.tsuki, { arcL: { tilt: 0.2, hand: [-0.4, -1.8], edge: [-0.7, -2.4] } })],
  "semaphore.s": [
    on(BASE.dou, { arc: { tilt: 0.3 }, arcL: { tilt: -0.1, hand: [-1.0, -1.5], edge: [-1.3, -1.9] }, wind: FLAGS_WIND }),
    on(cut({ tilt: 0.05, from: 2.05, to: -2.1, lead: "L", lean: 0.2 }), { turns: -1, arcL: { tilt: 0.05, hand: [-0.6, -1.2], edge: [-0.8, -1.5] } }),
  ],
  "semaphore.lift": [on(BASE.age, { turns: 1, arcL: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] }, wind: { py: -4.0 }, hit: { py: 1.0 } })],
  "semaphore.b": [on(BASE.age, { arcL: { tilt: 1.36, hand: [1.35, -1.75], edge: [2.0, -2.35] }, hit: { py: 0.6 } })],
  "semaphore.d": [on(BASE.nuki, { arcL: { tilt: 0.1, hand: [-1.1, -1.6], edge: [-1.4, -2.0] } })],
};

const DROP: Strike = on(FIST.stomp, {
  apart: true, heat: 0.3,
  wind: { ...twist(0, 0.45), pitch: 0.08, headX: 0.3, py: 0.4, pz: 0, ...legs([1.7, 2.0, 0.5, 0.02], [1.65, 2.0, 0.5, 0.02]), ...armR([-0.6, 0.9, -1.2]), ...armL([-0.6, 0.9, -1.2]) },
  hit: { ...twist(0, 0.1), pitch: -0.1, headX: -0.5, py: 0.5, pz: 0.4, ...legs([0.34, 0.14, -0.2, -0.02, 0], [0.34, 0.14, -0.2, -0.02, 0]), ...armR([-2.2, 0.75, -0.7]), ...armL([-2.2, 0.75, -0.7]) },
  after: { ...feet(1.7, 1.0, 1.7, -1.0, 0.35, 0.4, 0.2), ...twist(0, 0.75), py: -4.4, pz: 0.2, pitch: 0.24, headX: -0.7, ...armR([-0.35, 1.15, -0.5]), ...armL([-0.35, 1.15, -0.5]) },
});

export const MIGHT: Record<string, { strike: Strike }> = {
  "halyard.b": {
    strike: on(BASE.kabuto, {
      ...TWO, trail: "hang", flip: 1, dart: true, wake: 18,
      rise: { ...twist(-0.1, 0.4), pitch: 0.3, headX: -0.2, ...legs([1.5, 1.7, 0.6, 0.12], [0.2, 0.9, 1.0, 0.1]), ...armL([-1.7, 0.35, -1.0]), sail: -0.1, sailUp: -0.45, sailBack: 0.95 },
      wind: { ...twist(-0.3, 0.5), pitch: 0.2, headX: -0.3, ...legs([1.7, 2.0, 0.7, 0.16], [1.35, 1.95, 0.8, 0.18]), sail: 1.35, sailUp: 2, sailBack: -0.2 },
      hit: { ...twist(0.3, 0.95), pitch: 0.36, headX: -0.8, ...legs([0.7, 1.5, 0.6, 0.14], [-0.45, 0.6, 1.05, 0.12]), py: -4.4, pz: 1.6, sail: 0.12, sailUp: -0.35, sailBack: 0.7 },
      after: { ...lunge("L", 3.2, 2.8, 4.6, 1.2), ...twist(0.4, 0.9), pitch: 0.26, headX: -0.8, sail: 0.25, sailUp: -0.4, sailBack: 0.45, ...armL([0.4, 0.6, -0.8]) },
      arc: { tilt: 1.46, hand: [-2.35, 1.0], edge: [-3.05, 1.35] },
    }),
  },
  "cutwater.b": {
    strike: on(BASE.kabuto, {
      ...TWO, both: wide, turns: -1, trail: "side", reap: true, wake: 12,
      rise: { ...twist(0.7, 0.25), pitch: 0.12, headX: -0.3, ...legs([1.3, 1.9, 0.6, 0.18], [0.1, 1.2, 1.0, 0.2]), ...armL([-0.5, 1.2, -0.7]) },
      wind: { ...twist(-0.2, -0.85), pitch: -0.1, headX: -0.3, ...legs([0.55, 1.45, 0.9, 0.16], [-0.35, 1.5, 0.95, 0.18]) },
      hit: { ...twist(0.08, 0.98), pitch: 0.46, headX: -0.75, ...legs([1.0, 1.3, 0.2, 0.22], [0.2, 1.2, 0.7, 0.18]), py: -4.8, pz: 1.8 },
      after: { ...lunge("L", 3.0, 3.0, 4.6, 1.4), ...twist(0.05, 0.84), pitch: 0.34, headX: -0.8, Lx: 1.7, Rx: 1.5 },
      arc: { tilt: 1.5, reach: 5.9, hand: [-1.9, 0.9], edge: [-2.5, 1.2] },
    }),
  },
  "cutwater.spshot": {
    strike: on(BASE.age, {
      ...TWO, both: wide,
      wind: { ...twist(-0.1, 1.25), py: -4.6, pz: -0.6, pitch: 0.3 },
      hit: { ...twist(0.1, -0.85), py: -0.8, pz: 1.8, pitch: -0.1 },
      arc: { tilt: 1.15, reach: 6 },
    }),
  },
  "cutwater.cm": { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.9, -0.5), pitch: 0.24 }, hit: { py: -4.8, pz: 1.9, ...twist(0.3, 1.3) }, arc: { tilt: 1.2, hand: [-2.1, 1.0], edge: [-2.8, 1.5], reach: 6 } }) },
  "harpoon.b": {
    strike: on(BASE.tsuki, {
      ...TWO, flip: -1, dart: true, trail: "lift",
      rise: { ...twist(0, -0.2), pitch: -0.3, headX: -0.2, ...legs([1.65, 2.0, 0.5, 0.16], [1.45, 2.0, 0.6, 0.18]), ...armL([-0.8, 0.5, -1.2]) },
      wind: { ...twist(-0.75, 0.05), pitch: 0.35, headX: -0.3, ...legs([1.3, 1.9, 0.6, 0.16], [0.2, 1.7, 0.95, 0.18]) },
      hit: { ...twist(-0.35, 0.2), pitch: 0.95, headX: -0.8, ...legs([-0.1, 0.25, 1.05, 0.08], [-0.25, 0.6, 1.05, 0.1]), py: 0, pz: 0.8 },
      after: { ...feet(1.5, 1.2, 1.5, -2.2, 0.3, 0.45, 0.6), ...twist(-0.1, 0.8), py: -5.0, pz: 0.6, pitch: 0.24, headX: -0.7 },
      lance: { wind: [-3.6, 1.4, -1.6], hit: [-1.9, 0.3, 4.4], dir: [0.03, -0.12, 1] },
    }),
  },
  "harpoon.super": { strike: on(BASE.kabuto, { ...TWO, both: wide, wind: { ...twist(-0.3, -1.0), ...legs([1.1, 1.7, 0.5], [0.6, 1.8, 0.8]) }, hit: { py: -4.6, pz: 1.4 }, arc: { ...CHOP, edge: [-2.0, 0.4] } }) },
  "harpoon.sub.a": { strike: on(BASE.dou, { ...TWO, both: wide, turns: 1, arc: { tilt: 0.12, ...STAFF }, hit: { py: -3.6 } }) },
  "fid.drop": { strike: on(BASE.kabuto, { flip: 1, swing: 4, wind: { py: 0.4 }, hit: { py: -4.4, pz: 1.6, ...armL([1.2, 0.8, -0.2]) } }) },
  "davit.spmelee": { strike: on(FIST.shove, { both: wide, hit: { pitch: 0.55, py: -2.6 } }) },
  "davit.spmelee.side": { strike: on(FIST.whirl, { both: wide, turns: 3 }) },
  "davit.b": { strike: on(FIST.hammer, { leap: true, flip: 1, rise: { ...twist(0, -0.5), pitch: -0.12, headX: 0.2, ...legs([1.7, 1.95, 0.5, 0.14], [0.5, 1.7, 0.9, 0.16]), ...armR([-2.5, 0.4, -0.6]), ...armL([-2.5, 0.4, -0.6]) }, wind: { ...armL([-2.9, 0.25, -0.7]) }, hit: { ...twist(0, 1.2), py: -4.4, ...armL([-0.9, 0.05, -0.1, -0.2]) } }) },
  "fender.spmelee.fore": { strike: on(FIST.tackle, { both: wide, hit: { pitch: 0.6, py: -2.4 } }) },
  "fender.bound": {
    strike: on(FIST.stomp, {
      flip: 2,
      wind: { ...twist(0, 0.5), pitch: 0.1, headX: 0.35, py: 0.4, pz: 0, ...legs([1.8, 2.1, 0.5, 0.12], [1.75, 2.1, 0.5, 0.12]), ...armR([-0.75, 0.15, -1.75, 0.3]), ...armL([-0.75, 0.15, -1.75, -0.3]) },
      hit: { ...twist(0, 0.15), pitch: -0.24, headX: -0.55, py: 0.6, pz: 0.8, ...legs([0.95, 0.12, -0.3, 0.14, 0.1], [0.95, 0.12, -0.3, 0.14, 0.1]), ...armR([-0.35, 1.45, -0.35]), ...armL([-0.35, 1.45, -0.35]) },
      after: { ...twist(0, 0.4), pitch: 0, headX: -0.4, py: 0.2, ...legs([1.4, 1.7, 0, 0.2], [1.4, 1.7, 0, 0.2]), ...armR([-0.2, 1.3, -0.6]), ...armL([-0.2, 1.3, -0.6]) },
    }),
  },
  "fender.back": { strike: on(FIST.straight, { hit: { pz: 1.9, pitch: 0.34 } }) },
  "skipjack.b": {
    strike: on(BASE.dou, {
      turns: 1, arc: { tilt: 0.06 },
      wind: { py: -3.0, sail: 0.9, sailUp: 0.4 },
      hit: { ...lunge("R", 2.6, 2.6, 3.0, 0.4), pitch: 0.12, sail: 1.15, sailUp: 0.5 },
      after: { ...twist(0.3, 0.45), pitch: -0.42, headX: 0.05, py: -0.4, ...legs([1.35, 1.6, 0.3, 0.16], [0.85, 1.75, 0.5, 0.2]), ...feet(0.9, 1.6, 0.9, -1.2), ...armL([0.2, 1.1, -0.4]), sail: 1.2, sailUp: 0.8 },
    }),
  },
  "outrigger.spmelee": { strike: on(FIST.whirl, { heft: BEAMS, both: { ...wide, ...RIGID }, wind: { py: -3.4 }, hit: { py: -1.6, ...armR([-0.2, 1.45, -0.05]), ...armL([-0.2, 1.45, -0.05]) } }) },
  "ballast.b": {
    strike: on(FIST.hammer, {
      heft: MAULS, sweep: true, heat: 0.3, wheel: 1,
      rise: { ...twist(0, -0.2), pitch: -0.05, headX: 0.1, ...legs([0.15, 0.35, 0.9, 0.5], [0.15, 0.35, 0.9, 0.5]), ...armR([-0.2, 1.75, -0.12]), ...armL([-0.2, 1.75, -0.12]), rg: 1.2, lg: 1.2 },
      wind: { ...twist(0, -0.75), pitch: -0.3, headX: 0.1, ...legs([0.7, 1.9, 0.7, 0.2], [0.5, 1.9, 0.7, 0.2]), ...armR([-3.0, 0.25, -0.85]), ...armL([-3.0, 0.25, -0.85]), rg: 1.2, lg: 1.2 },
      hit: { ...twist(0, 0.75), pitch: 0.6, headX: -0.85, ...legs([1.1, 1.5, 0.3, 0.26], [0.7, 1.4, 0.6, 0.22]), py: -3.6, pz: 1.4, ...armR([-1.0, 0.12, -0.12]), ...armL([-1.0, 0.12, -0.12]), rg: 1.2, lg: 1.2 },
      after: { ...feet(1.9, 1.4, 1.9, -1.2, 0.3, 0.45, 0.2), ...twist(0, 0.7), py: -4.4, pitch: 0.42, headX: -0.85, ...armR([-0.75, 0.35, -0.2]), ...armL([-0.75, 0.35, -0.2]), rg: 1, lg: 1 },
    }),
  },
  "ballast.fly.melee": { strike: DROP },
};

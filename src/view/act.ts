import type { Heft } from "./lead.ts";
import type { Key } from "./keys.ts";
import { type Part, armL, armR, feet, legs } from "./pose.ts";
import { over } from "./parts.ts";
import type { Tool } from "./strike.ts";
import type { Reeling } from "./winch.ts";

export type Brace = "none" | "brace" | "wide" | "kneel" | "charge" | "leap" | "stand";
export type Aim = "R" | "L" | "both" | "body";

export interface Act {
  ready: Part;
  fire?: Part;
  aim?: Aim;
  lead?: number;
  two?: boolean;
  kick?: number;
  legs: Brace;
  loose?: boolean;
  wind?: Part;
  point?: boolean;
  shake?: number;
  spin?: number;
  flip?: number;
  roll?: number;
  cant?: number;
  slip?: number;
  jab?: string;
  pump?: number;
  hand?: boolean;
  late?: number;
  bend?: number;
  fan?: readonly [open: number, from: number, to: number];
  whirl?: readonly [turns: number, from: number, to: number];
  heft?: Heft;
  cuff?: number;
  score?: readonly Key[];
  reel?: Reeling;
  trail?: readonly [tool: Tool, pair: Tool];
}

const lean = (x: number, y = 0, z = 0): Part => ({ waistX: x * 0.42, chestX: x * 0.58, waistY: y * 0.45, chestY: y * 0.55, chestZ: z });
const arms = (r: Parameters<typeof armR>[0], l: Parameters<typeof armL>[0]): Part => ({ ...armR(r), ...armL(l) });

export const BRACES: Record<Brace, { ground: Part; air: Part }> = {
  none: { ground: {}, air: {} },
  stand: { ground: { ...feet(0.8, 1.2, 0.9, -1.3, 0.12, 0.4, 0.1), py: -1.1 }, air: legs([0.45, 0.8, 0.5, 0.14], [0.05, 0.6, 0.7, 0.16]) },
  brace: { ground: { ...feet(1.0, 2.3, 1.1, -2.5, 0.1, 0.55, 0.3), py: -2.3 }, air: legs([0.62, 0.7, 0.2, 0.18], [-0.36, 0.62, 0.8, 0.2]) },
  wide: { ground: { ...feet(1.8, 1.5, 1.8, -1.7, 0.4, 0.5, 0.15), py: -2.2 }, air: legs([0.7, 1.0, 0.25, 0.34, 0.2], [0.35, 1.0, 0.35, 0.34, 0.2]) },
  kneel: { ground: { ...feet(1.0, 2.5, 0.9, -2.3, 0.1, 0.25, 1.05), py: -4.0 }, air: legs([1.0, 1.35, 0.25, 0.16], [-0.02, 1.35, 0.8, 0.18]) },
  charge: { ground: { ...feet(0.9, 2.6, 0.9, -3.2, 0.1, 0.4, 0.9), py: -2.4 }, air: legs([0.8, 1.2, 0.6, 0.14], [-0.46, 0.45, 1.0, 0.16]) },
  leap: { ground: { ...feet(0.9, 1.4, 0.9, -1.8, 0.1, 0.4, 0.5), py: -1.8 }, air: legs([1.1, 1.75, 0.5, 0.14], [0.5, 1.7, 0.8, 0.16]) },
};

const SUPPORT: Part = armL([-0.95, 0, -1.05, -0.5]);
const FREE: Part = armL([0.2, 0.4, -0.75]);
const SPREAD = arms([0.3, 1.0, -0.4], [0.3, 1.0, -0.4]);
const jab = (muzzle: string, side: "R" | "L" | "both", o: Partial<Act> = {}): Act => ({
  aim: side, kick: 1.7, legs: "charge", ...o, jab: muzzle,
  ready: { ...lean(0.32), pitch: 0.2, headX: -0.3, ...(side === "R" ? armL([-0.75, 0.3, -1.5, -0.2]) : side === "L" ? armR([0.55, 0.5, -0.9]) : {}), ...o.ready },
  fire: { ...lean(-0.05), pitch: 0.04, headX: -0.08, pz: -0.3, ...(side === "R" ? armL([0.35, 0.9, -0.6]) : side === "L" ? armR([0.8, 0.6, -0.6]) : {}), ...o.fire },
});
const MORTAR: Act = { ready: { ...lean(0.6), headX: -0.3, ...arms([-0.75, 0.35, -0.6], [-0.75, 0.35, -0.6]), pack: 1 }, kick: 2, legs: "kneel" };

const GONG: Part = { ...lean(-0.34), headX: -0.12, py: -1.9, ...arms([0.3, 0.95, -1.5], [0.3, 0.95, -1.5]), rg: 1.1, lg: 1.1 };
const beat = (at: number, side: number): readonly Key[] => [
  [at - 4, { ...lean(-0.08, side * 0.12), headX: -0.16, headY: -side * 0.1, py: -1.7, ...arms([-1.5, 0.95, -0.75], [-1.5, 0.95, -0.75]), rg: -0.2, lg: -0.2 }],
  [at + 1.5, { ...lean(0.2, -side * 0.08), headX: -0.28, headY: side * 0.06, py: -2.5, ...arms([-0.72, 1.05, -0.16], [-0.72, 1.05, -0.16]), rg: -0.3, lg: -0.3 }],
];

const SOW: Part = { ...lean(0.42, -0.95, 0.24), pitch: 0.12, headX: -0.32, headY: 0.4, py: -2.5, ...arms([0.75, 1.15, -0.55], [-0.95, 0.35, -1.0]), rg: 0.4, sail: 1.0, sailUp: 0.35 };
const REAP: Part = { ...lean(0.5, 0.95, 0.12), pitch: 0.2, headX: -0.42, headY: -0.4, py: -3.1, ...arms([-1.05, 0.5, -0.12, 0.5], [0.6, 1.0, -0.6]), rg: -0.3, sail: 0.55, sailUp: 0.1 };

const HIPSHOT: Part = { ...lean(0.06), headX: -0.06, ...armL([-0.35, 0.75, -0.95]) };
const WINDING: Part = { ...lean(0.16, 0.85), headX: -0.12, headY: -0.45, py: -2.6, ...arms([-0.75, 1.3, -0.35], [0.55, 1.3, -0.5]) };
const BRANDISH: Part = { ...lean(-0.18, -0.7), headX: -0.1, headY: 0.4, py: -3.4, ...arms([-1.55, 1.35, -0.12], [-1.55, 1.35, -0.12]) };

export const REFILL = 48;
export const REFILLS: Record<string, readonly Key[]> = {
  "bollard.main": [
    [0, {}],
    [8, { ...lean(-0.3), py: 0.3, ...arms([-2.55, 0.5, -1.35], [-2.55, 0.5, -1.35]), aimP: 0.85 }],
    [14, { ...lean(-0.42), ...arms([-2.3, 0.75, -1.8], [-2.3, 0.75, -1.8]), aimP: 0.95 }],
    [28, { ...lean(-0.38), ...arms([-2.35, 0.72, -1.75], [-2.35, 0.72, -1.75]), aimP: 0.92 }],
    [33, { ...lean(0.42), py: -1.4, ...arms([-1.35, 0.42, -0.5], [-1.35, 0.42, -0.5]), aimP: -0.1 }],
    [39, { ...lean(0.3), py: -0.9, ...arms([-1.0, 0.45, -0.7], [-1.0, 0.45, -0.7]), aimP: 0 }],
    [REFILL, {}],
  ],
  "kedge.main.b": [
    [0, {}],
    [7, { ...lean(-0.1, 0.42), ...arms([-0.62, 0.28, -1.95, 0.3], [-1.15, -0.05, -1.5, -0.45]) }],
    [12, { ...lean(-0.22, 0.3), ...arms([-0.62, 0.28, -2.0, 0.3], [-0.55, 0.12, -2.0, -0.35]) }],
    [21, { ...lean(-0.05, 0.6), ...arms([-0.66, 0.26, -1.95, 0.3], [0.7, 0.42, -0.85]) }],
    [31, { ...lean(-0.12, 0.36), ...arms([-0.62, 0.28, -1.95, 0.3], [-1.12, -0.05, -1.5, -0.45]) }],
    [35, { ...lean(0.14, 0.2), ...arms([-0.85, 0.25, -1.6, 0.25], [-1.35, 0, -1.1, -0.4]) }],
    [REFILL, {}],
  ],
};

export const ACTS: Record<string, Act> = {
  "halyard.main": { ready: { ...armL([0.1, 0.35, -0.95, 0.1]) }, aim: "R", lead: -0.2, kick: 1, legs: "none" },
  "halyard.main.sail": { ready: { ...lean(-0.08), ...SUPPORT, sail: 0.55, sailUp: 0.35 }, aim: "R", two: true, lead: 0.15, kick: 1.9, legs: "none" },
  "halyard.shot": jab("gun", "R", { ready: { sail: 0.95, sailBack: 0.3, sailUp: 1.25 }, fire: { sail: 0.55, sailUp: 0.1, sailBack: 0.6 } }),
  "halyard.sub": {
    ready: { ...lean(-0.4), headX: 0.1, ...arms([0.55, 0.85, -0.7], [0.55, 0.85, -0.7]), sail: 1.15, sailUp: 0.6, sailBack: 0.5 },
    fire: { ...lean(0.55), ...arms([-0.5, 0.8, -0.3], [-0.5, 0.8, -0.3]), sail: 0.15, sailUp: -0.1, sailBack: -0.35 }, legs: "brace",
  },
  "halyard.sub.sail": {
    ready: { ...lean(-0.12, -1.0), headX: 0.05, ...arms([0.35, 1.15, -0.7], [-1.35, -0.1, -1.55, 0.2]), sail: 1.2, sailUp: 0.75, sailBack: 0.45 },
    fire: { ...lean(0.42, 0.75), headX: -0.2, ...arms([-1.25, 0.6, -0.15], [0.35, 1.2, -0.25]), sail: 0.75, sailUp: -0.1, sailBack: -0.4 }, legs: "brace",
  },
  "halyard.sub.side": {
    ready: { ...lean(-0.1, -0.7), headX: 0.05, ...arms([0.65, 0.95, -0.9], [-0.5, 0.3, -1.2]), sail: 0.95, sailUp: 0.6, sailBack: 0.4, sailL: -0.7 },
    fire: { ...lean(0.3, 0.55), headX: -0.2, ...arms([-1.35, 0.45, -0.12], [0.5, 0.9, -0.5]), sail: 0.35, sailUp: -0.05, sailBack: -0.35, sailL: -0.2 }, legs: "charge", hand: true,
  },
  "halyard.spshot": { ready: { ...SUPPORT, sail: 0.8, sailBack: 0.3, sailUp: 0.2 }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1 },
  "halyard.spshot.side": {
    ready: { ...lean(-0.2, 0.35), headX: -0.1, ...arms([0.25, 0.35, -0.7], [-2.85, 0.25, -0.2]), lg: -0.2, sail: 0.6, sailUp: 0.5 },
    fire: { ...lean(0.2, -0.45), ...arms([0.35, 0.4, -0.7], [-1.55, 0.1, -0.04]), lg: 0.4, sail: 0.3, sailUp: 0.1 }, legs: "stand", late: 6,
  },
  "halyard.spmelee": {
    ready: { ...lean(0.55, -0.75), headX: -0.2, headY: 0.3, py: -3.2, ...arms([0.55, 0.55, -0.9], [0.35, 0.3, -0.5]), lg: 0.6, sail: 0.35, sailUp: -0.2, sailBack: 0.5 },
    fire: { ...lean(0.5, 0.75), pitch: 0.18, headX: -0.55, headY: -0.3, py: -2.9, ...arms([0.75, 0.7, -0.6], [-1.15, 0.1, -0.06]), lg: -0.35, sail: 1.15, sailUp: 0.55, sailBack: -0.3 }, legs: "kneel",
  },
  "halyard.spmelee.sail": { ready: { ...lean(0.1), headX: -0.15, ...arms([0.6, 0.3, -2.05, 0.2], [-0.55, 0.95, -1.0]), sail: 0.75, sailUp: 0.25, sailBack: 0.55, sailL: 0.55 }, legs: "charge", slip: 1.35, hand: true },
  "halyard.cs": { ready: { ...SUPPORT, sail: 0.35 }, aim: "R", two: true, kick: 2.4, legs: "brace" },
  "halyard.cm": {
    ready: { ...lean(0.75), headX: 0.2, ...arms([-0.75, 0.05, -1.95, 0.35], [-0.75, 0.05, -1.95, -0.35]), sail: -0.1, sailBack: 0.7 },
    fire: { ...lean(-0.55), headX: -0.2, ...SPREAD, sail: 1.2, sailUp: 0.75, sailBack: -0.1 }, legs: "brace",
  },
  "halyard.super": { ready: { ...SUPPORT, ...lean(0.12), sail: 1.25, sailUp: 0.65 }, aim: "R", two: true, kick: 0.6, legs: "kneel", shake: 1.6 },

  "cutwater.main": { ready: { ...lean(0.1), rx: 0.35, rz: 0.4, re: -0.6 }, aim: "L", lead: -0.55, kick: 1.4, legs: "none" },
  "cutwater.shot": jab("palm", "L", { kick: 1.9, ready: { ...lean(0.38), rx: 0.75, rz: 0.55, re: -0.7 }, fire: { rx: 0.9, rz: 0.75, re: -0.4, ...lean(-0.12, 0.4) } }),
  "cutwater.sub": {
    ready: { ...lean(-0.2, 0.75), ...armL([-1.5, 0.35, -1.7, 0.3]), rx: 0.45, rz: 0.45, re: -0.8 },
    fire: { ...lean(0.4, -0.7), pitch: 0.16, ...armL([-1.6, 0.05, -0.05, -0.2]), rx: 0.7, rz: 0.5, re: -0.6 }, legs: "brace",
  },
  "cutwater.spshot.back": {
    ready: { ...lean(-0.2, -1.5), pitch: -0.05, ...arms([-1.35, 0.35, -0.95, -1.35, 0.9, -1.5], [-1.2, 0.25, -0.5, -0.1]) },
    fire: { ...lean(0.65, 1.5), pitch: 0.2, ...arms([-1.45, 0.05, -0.05, 0.75, 0.2, -1.5], [0.9, 0.7, -0.5]), rg: -0.1 }, legs: "charge", loose: true,
  },
  "cutwater.spshot.side": {
    ready: { ...lean(-0.25, 0.3), headX: -0.3, ...armL([-2.95, 0.1, -0.35]), lg: 1.2 },
    fire: { ...lean(0.25, -0.15), headX: -0.1, ...armL([-1.75, 0.35, -1.95, -0.2]), lg: 1.2 }, legs: "wide", late: 5,
  },
  "cutwater.spmelee": { ready: { ...lean(0.45, -1.25), pitch: 0.5, headX: -0.3, headY: 0.8, ...arms([0.75, 0.45, -0.5, 0, 0.9], [-0.9, 0.35, -1.6, 0.15]) }, legs: "charge", shake: 0.7 },
  "cutwater.cs": { ready: { ...lean(0.2) }, aim: "both", kick: 2.4, legs: "brace" },

  "bollard.main": { ready: { ...lean(0.2), ...arms([-0.35, 0.5, -1.0], [-0.35, 0.5, -1.0]) }, aim: "body", kick: 2.6, legs: "wide" },
  "bollard.shot": { ready: { ...lean(0.35), pitch: 0.3, headX: -0.4, ...arms([-1.35, 0.3, -0.35, 0.1], [-1.35, 0.3, -0.35, -0.1]), rg: 1.1, lg: 1.1 }, fire: { ...lean(0.02), pitch: 0.02, headX: -0.1, pz: -0.4, ...arms([-0.5, 0.9, -0.6], [-0.5, 0.9, -0.6]) }, aim: "body", kick: 2.4, legs: "charge", jab: "cannonL" },
  "bollard.sub": {
    ready: { ...lean(-0.35, 0.6), ...arms([0.5, 0.7, -1.0], [-1.45, 0.9, -0.5]), pack: 1 },
    fire: { ...lean(0.2, -0.3), ...arms([-0.2, 0.8, -0.7], [0.4, 0.8, -0.7]), pack: 1 }, kick: 1.2, legs: "wide",
  },
  "bollard.spshot": { ready: { ...lean(0.34), headX: -0.12, ...arms([-0.95, 0.2, -1.15], [-0.95, 0.2, -1.15]), pack: 1 }, aim: "body", kick: 0.8, legs: "kneel", shake: 1.8 },
  "bollard.spshot.side": MORTAR,
  "bollard.spshot.back": MORTAR,
  "bollard.brace": { ready: { ...lean(0.4), headX: -0.15, ...arms([-0.6, 0.5, -0.9], [-0.6, 0.5, -0.9]) }, aim: "body", kick: 2.2, legs: "kneel" },
  "bollard.spmelee": {
    ready: { ...lean(-0.45), ...arms([-2.5, 0.35, -0.7], [-2.5, 0.35, -0.7]), rg: 1.2, lg: 1.2 },
    fire: { ...lean(0.85), headX: -0.5, ...arms([-0.95, 0.2, -0.1], [-0.95, 0.2, -0.1]), rg: 1.2, lg: 1.2 }, legs: "brace",
  },
  "bollard.spmelee.back": {
    ready: { ...lean(0.75), headX: -0.45, ...arms([-0.45, 0.45, -0.35], [-0.45, 0.45, -0.35]), rg: -0.1, lg: -0.1, py: -0.9 },
    fire: { ...lean(-0.3), headX: -0.1, ...arms([-2.45, 0.45, -0.25], [-2.45, 0.45, -0.25]), rg: -0.1, lg: -0.1, py: 0.6 }, legs: "wide",
  },
  "bollard.cs": { ready: { ...lean(0.3), headX: -0.1, ...arms([-0.6, 0.42, -0.85], [-0.6, 0.42, -0.85]) }, aim: "body", kick: 3, legs: "brace", shake: 0.6 },
  "bollard.super": { ready: { ...lean(0.1), ...arms([-0.3, 0.95, -0.7], [-0.3, 0.95, -0.7]), pack: 1 }, aim: "body", kick: 0.9, legs: "kneel", shake: 0.6 },

  "kedge.main.a": { ready: { ...FREE }, aim: "R", lead: 0.1, kick: 0.45, legs: "none" },
  "kedge.main.b": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.4, legs: "kneel" },
  "kedge.volley": jab("gun", "R", { kick: 0.7, pump: 0.16, shake: 0.9, ready: { ...armL([-1.1, -0.02, -1.0, -0.5]) } }),
  "kedge.slug": jab("gunLong", "R", { kick: 2.2, ready: { ...armL([-0.95, 0, -1.05, -0.5]) } }),
  "kedge.second": { ready: { ...lean(-0.15), ...SUPPORT, pitch: -0.05 }, fire: { ...lean(0.12), pitch: 0.04 }, aim: "R", two: true, kick: 3.6, legs: "kneel" },
  "kedge.sub.a": {
    ready: { ...lean(0.4, 0.4), ...arms([0.3, 0.35, -1.0], [0.4, 0.3, -1.5]) },
    fire: { ...lean(-0.1, -0.6), ...arms([0.35, 0.45, -0.9], [-1.25, 0.9, -0.15, 0.2]), lg: -0.3 }, legs: "stand",
  },
  "kedge.sub.b": { ready: { ...lean(0.2), ...SUPPORT }, aim: "R", two: true, kick: 2.8, legs: "brace" },
  "kedge.spshot": {
    ready: { ...lean(-0.3), headX: 0.1, py: -1.2, ...arms([-1.4, 0.08, -0.12], [-1.4, 0.08, -0.12]), rg: 1.1, lg: 1.1 },
    fire: { ...lean(-0.5), headX: -0.35, py: 0.4, ...arms([-2.75, 0.35, -0.08], [-2.75, 0.35, -0.08]), rg: -0.2, lg: -0.2 }, legs: "wide", whirl: [1, 3, 23],
  },
  "kedge.spshot.back": {
    ready: { ...lean(0.1, 0.7), ...arms([0.2, 0.35, -1.0], [0.35, 0.45, -1.6, 0.2]) },
    fire: { ...lean(0.2, -0.45), ...arms([0.45, 0.4, -0.9], [-1.65, 0.08, -0.04]) }, legs: "charge",
  },
  "kedge.spmelee": { ready: { ...lean(0.35), headX: 0.25, ...arms([-0.75, 0.05, -1.75, 0.3], [-0.85, 0.02, -1.65, -0.35]), pack: 1 }, legs: "stand" },
  "kedge.cs": { ready: { ...lean(0.15), ...armL([-0.6, 0.2, -1.7]), rx: 0.2 }, fire: { ...lean(-0.3, 0.15), headX: -0.2, ...armL([-2.75, 0.3, -0.12]), lg: 1.2, rx: 0.35 }, legs: "stand" },
  "kedge.super": { ready: { ...lean(0.55), headX: 0.2, ...arms([-0.6, 0.1, -1.7], [-0.6, 0.1, -1.7]) }, fire: { ...lean(-0.5), headX: -0.3, ...arms([-0.2, 1.05, -0.3], [-2.75, 0.4, -0.08]), lg: 1.2 }, legs: "brace" },

  "fresnel.main": { ready: { ...armL([0.35, 0.4, -0.55]) }, aim: "R", lead: -0.15, kick: 1, legs: "none" },
  "fresnel.shot": jab("gun", "R", { ready: { ...armL([-0.95, 0.02, -1.05, -0.5]) }, fire: { ...armL([-0.2, 1.25, -0.2]), lg: -0.3 } }),
  "fresnel.sub": {
    ready: { ...lean(0.3, -0.4), headX: 0.15, ...arms([0.35, 0.35, -0.95], [-0.8, -0.05, -1.95, -0.4]) },
    fire: { ...lean(-0.3, 0.35), headX: -0.1, ...arms([0.55, 0.8, -0.7], [-1.3, 1.25, -0.06]), lg: -0.3 }, legs: "stand",
  },
  "fresnel.sub.fore": {
    ready: { ...lean(-0.15, 0.6), headX: 0.05, ...arms([0.3, 0.35, -0.95], [-0.55, 0.15, -2.05, -0.3]) },
    fire: { ...lean(0.35, -0.7), pitch: 0.1, headX: -0.25, ...arms([0.6, 0.6, -0.7], [-1.6, 0.05, -0.05]), lg: -0.35 }, legs: "charge",
  },
  "fresnel.spshot": { ready: { ...SUPPORT, ...lean(-0.05) }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1.1 },
  "fresnel.spmelee": {
    ready: { ...lean(0.7, 0.35), headX: 0.2, py: -2.6, ...arms([-0.45, 0.02, -1.7, 0.35], [-0.8, -0.02, -2.1, -0.4]) },
    fire: { ...lean(-0.4, -0.1), headX: -0.35, py: -0.6, ...arms([0.45, 1.15, -0.25], [-2.95, 0.12, -0.05]), lg: -0.4 }, legs: "wide",
  },
  "fresnel.spmelee.side": {
    ready: { ...lean(0.1, 0.55), headX: -0.1, ...arms([0.35, 0.4, -0.95], [-0.7, -0.1, -1.95, -0.3]) },
    fire: { ...lean(-0.08, -0.6), headX: -0.1, ...arms([0.5, 0.75, -0.6], [-0.75, 1.4, -0.06]), lg: -0.35 }, legs: "stand", hand: true,
  },
  "fresnel.cs": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.3, legs: "brace" },
  "fresnel.super": { ready: { ...SUPPORT, ...lean(0.1) }, aim: "R", two: true, kick: 0.6, legs: "kneel", shake: 1.7 },

  "fid.main": { ready: { ...lean(0.1, 0.8), ...armL([-1.0, 0.6, -2.0, 0.2]) }, fire: { ...lean(0.2, -0.6), ...armL([-1.55, 0.25, -0.05, 0.1]) }, legs: "none" },
  "fid.shot": jab("palm", "L", { kick: 1.6, pump: 1.15, ready: { ...lean(0.4), rx: 0.65, rz: 0.5, re: -0.8 }, fire: { ...lean(-0.1, 0.8), rx: 0.6, rz: 0.8, re: -0.5 } }),
  "fid.sub": { ready: { ...lean(0.2, 1.1), ...armL([-1.7, 0.4, -1.8, 0.3]) }, fire: { ...lean(0.45, -0.9), pitch: 0.15, ...armL([-1.3, 0.15, -0.05, -0.15]) }, legs: "charge" },
  "fid.spshot": { ready: { ...lean(0.5, 0.9), headX: -0.2, ...armL([-0.5, -0.05, -1.95, -0.6]) }, fire: { ...lean(-0.15, -0.9), ...armL([-1.35, 1.2, -0.04, 0.3]), lg: -0.2 }, legs: "charge" },
  "fid.spshot.back": { ready: { ...lean(0.25, -0.7), pitch: 0.08, ...armL([-1.5, 0.55, -0.1, 0.35]), lg: 1.2 }, fire: { ...lean(-0.3, 1.05), pitch: -0.1, ...armL([0.85, 0.75, -1.15]), lg: 1.2 }, legs: "charge", whirl: [1, 2, 20] },
  "fid.spmelee": { ready: { ...lean(0.34), pitch: 0.92, headX: -1, ...feet(0.7, 3.5, 0.8, -5, 0.05, 0.2, 0.92), py: -4.5, ...armL([1.05, 0.45, -0.2]) }, legs: "charge", slip: 0.4 },
  "fid.spmelee.back": { ready: { ...lean(0.5), headX: 0.1, ...armL([-0.6, 0.35, -1.6]) }, legs: "leap", slip: 0.3, flip: -1 },
  "fid.cs": { ready: { ...lean(0.05, -0.8), ...armL([-1.3, 0.3, -0.4]) }, aim: "R", lead: -0.5, kick: 1.8, legs: "brace", point: true },

  "sextant.main": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2, legs: "brace" },
  "sextant.shot": jab("gun", "R", { lead: 0.3, ready: { ...armL([0.55, 0.1, -1.95, -0.3]) }, fire: { ...armL([0.5, 0.35, -1.6, -0.2]), pack: 0.5 } }),
  "sextant.sub": { ready: { ...lean(0.1, 0.3), ...armL([-1.2, 0.35, -1.7, -0.2]), pack: 0.5 }, fire: { ...lean(-0.25, -0.1), ...armL([-2.75, 0.3, -0.08]), pack: 1 }, legs: "none" },
  "sextant.sub.back": { ready: { ...lean(-0.15, 0.15), ...armL([-2.6, 0.4, -0.35]), pack: 1 }, fire: { ...lean(0.12, -0.1), headX: -0.05, ...armL([-0.95, 0, -1.85, -0.25]), pack: 0.55 }, legs: "none" },
  "sextant.spshot": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 1.8, legs: "brace" },
  "sextant.spmelee": {
    ready: { ...lean(-0.35, -0.25), headX: -0.3, ...arms([0.45, 0.65, -0.7], [-2.95, 0.2, -0.15]), lg: -0.2, pack: 1 },
    fire: { ...lean(0.45, 0.35), headX: -0.2, ...arms([0.6, 0.75, -0.6], [-1.05, 0.12, -0.06]), lg: 0.6, pack: 0.6 }, legs: "stand",
  },
  "sextant.spmelee.fore": {
    ready: { ...lean(0.3, 0.4), headX: 0.1, ...arms([0.35, 0.5, -0.9], [-0.95, 0, -1.95, -0.25]), pack: 0.5 },
    fire: { ...lean(-0.45, -0.2), headX: -0.4, ...arms([0.5, 0.9, -0.45], [-3.0, 0.08, -0.04]), lg: -0.35, pack: 1.2 }, legs: "stand",
  },
  "sextant.spmelee.back": {
    ready: { ...lean(0.35, -0.3), headX: 0.25, ...arms([0.5, 0.7, -0.6], [-2.2, 0.35, -0.5]), lg: 0.4, pack: 0.6 },
    fire: { ...lean(-0.4, 0.2), headX: 0.45, ...arms([0.7, 1.05, -0.4], [-0.55, 0.3, -0.05]), lg: 0.8, pack: 1.3 }, legs: "leap", slip: 0.4,
  },
  "sextant.cs": { ready: { ...SUPPORT, ...lean(0.1) }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1.1 },
  "sextant.super": { ready: { ...lean(0.5), headX: 0.2, ...arms([-0.6, 0.05, -1.9, 0.3], [-0.6, 0.05, -1.9, -0.3]) }, fire: { ...lean(-0.5), headX: -0.2, ...arms([-1.9, 1.0, -0.12], [-1.9, 1.0, -0.12]), pack: 1.3 }, legs: "stand" },

  "harpoon.main.a": { ready: { ...lean(0.1), rx: 0.3, rz: 0.4, re: -0.6 }, aim: "L", lead: -0.5, kick: 1.4, legs: "none" },
  "harpoon.shot": {
    ready: { ...lean(-0.05, -0.95), pitch: 0.05, headX: 0, ...arms([0.55, 0.45, -1.75, 0.1], [-1.35, 0.1, -0.35]), rg: 1.1 },
    fire: { ...lean(0.55, 0.95), pitch: 0.26, headX: -0.35, ...arms([-1.5, 0.04, -0.04, 0.15], [0.6, 0.6, -0.7]), rg: -0.1 }, legs: "charge", loose: true,
  },
  "harpoon.main.b": {
    ready: { ...lean(-0.25, -1.0), ...arms([-2.9, 0.15, -1.6, 0.15], [-1.35, 0.15, -0.4]) },
    fire: { ...lean(0.55, 0.9), ...arms([-1.25, 0.05, -0.06, 0.1], [0.45, 0.5, -0.9]) }, legs: "none", loose: true,
  },
  "harpoon.sub.b": { ready: { ...lean(0.45), pitch: 0.75, headX: -0.8, ...arms([0.75, 0.55, -0.9], [-2.4, 0.1, -0.08]), lg: 1.2 }, legs: "charge", loose: true },
  "harpoon.spshot": {
    ready: { ...lean(-0.6, -1.3), pitch: -0.12, headX: 0.2, ...arms([-2.6, 0.35, -1.35, 0.3, 0.3], [-1.6, 0.05, -0.05]) },
    fire: { ...lean(1.0, 1.3), pitch: 0.34, headX: -0.6, ...arms([-1.1, 0.05, -0.05, 0.3], [0.95, 0.55, -0.6]), rg: -0.1 }, legs: "charge", loose: true,
  },
  "harpoon.spshot.back": {
    ready: { ...lean(-0.8, -1.1), pitch: -0.22, headX: -0.1, ...arms([-2.2, 0.4, -1.75, 0.3, 0.3], [-2.2, 0.1, -0.1]) },
    fire: { ...lean(0.35, 1.1), pitch: 0.08, headX: -0.6, ...arms([-2.35, 0.1, -0.06, 0.25], [0.75, 0.75, -0.5]), rg: -0.1 }, legs: "brace", loose: true,
  },
  "harpoon.spmelee.a": {
    ready: { ...lean(0.1, 1.05), headX: -0.1, ...arms([0.65, 0.6, -0.8], [-0.75, -0.25, -1.75, 0.2]), lg: 1 },
    fire: { ...lean(0.3, -0.8), pitch: 0.1, headX: -0.35, ...arms([0.45, 0.85, -0.6], [-1.4, 0.75, -0.06]), lg: -0.35 }, legs: "charge",
  },
  "harpoon.spmelee.b": { ready: { ...lean(-0.2, 0.2), ...arms([-1.35, 0.1, -0.35], [-1.5, 0.1, -0.15]), rg: 1.2, lg: 1.2 }, fire: { ...lean(-0.45, -0.4), pitch: -0.14, ...arms([0.5, 0.3, -1.6], [0.3, 0.45, -1.7]), rg: 1.2, lg: 1.2 }, legs: "charge", loose: true },
  "harpoon.cs": { ready: { ...lean(0.75), headX: -0.55, ...arms([0.4, 0.45, -0.95], [0.4, 0.5, -0.95]) }, kick: 1.1, legs: "kneel", shake: 0.9 },

  "davit.main": { ready: { ...lean(-0.1, -0.55), pitch: -0.04, ...arms([0.35, 0.5, -1.4], [-0.9, 0.3, -1.2]) }, fire: { ...lean(0.42, 0.4), pitch: 0.16, headX: -0.4, ...arms([-1.35, 0.25, -0.2], [0.5, 0.6, -1.1]) }, kick: 1.7, legs: "charge" },
  "davit.shot": { ready: { ...lean(0.3), headX: -0.2, ...arms([-1.2, 0.2, -1.4, 0.2], [-1.2, 0.2, -1.4, -0.2]) }, fire: { ...lean(-0.05), ...arms([-1.5, 0.12, -0.15], [-1.5, 0.12, -0.15]), rg: -0.3, lg: -0.3 }, kick: 1.9, legs: "charge" },
  "davit.sub": { ready: { ...lean(0.5), ...arms([-0.9, 0.05, -1.6, 0.5], [-0.9, 0.05, -1.6, -0.5]) }, fire: { ...lean(-0.3), headX: -0.1, ...arms([-0.9, 1.3, -0.2], [-0.9, 1.3, -0.2]), rg: -0.2, lg: -0.2 }, legs: "wide" },
  "davit.spshot": { ready: { ...lean(0.4), ...arms([0.3, 0.4, -1.5], [0.3, 0.4, -1.5]) }, fire: { ...lean(-0.4), headX: -0.3, ...arms([-2.2, 0.9, -0.3], [-2.2, 0.9, -0.3]), rg: -0.2, lg: -0.2 }, legs: "brace" },
  "davit.spshot.back": { ready: { ...lean(0.1, -0.8), ...arms([0.6, 0.6, -1.2], [-0.8, 0.3, -1.4]) }, fire: { ...lean(0.35, 0.6), headX: -0.3, ...arms([-1.4, 0.2, -0.1], [0.6, 0.6, -0.9]), rg: -0.3 }, kick: 1.2, legs: "charge" },
  "davit.cs": { ready: { ...lean(0.35), headX: -0.3, ...arms([0.2, 0.35, -1.9], [0.2, 0.35, -1.9]) }, fire: { ...lean(-0.05), headX: -0.1, ...arms([-1.55, 0.1, -0.08], [-1.55, 0.1, -0.08]), rg: -0.35, lg: -0.35 }, kick: 2.4, legs: "wide" },
  "davit.super": { ready: { ...lean(-0.3), headX: -0.15, ...arms([-1.3, 1.25, -1.1], [-1.3, 1.25, -1.1]), rg: 1.1, lg: 1.1 }, fire: { ...lean(0.35), headX: -0.4, ...arms([-1.5, 0.6, -0.3], [-1.5, 0.6, -0.3]), rg: 1.1, lg: 1.1 }, kick: 1.2, legs: "wide" },

  "fender.main": { ready: { rx: -0.4, rz: 0.45, re: -1.4 }, aim: "L", lead: -0.5, kick: 1.7, legs: "none" },
  "fender.sub": {
    ready: { ...lean(0.55), ...arms([-1.0, 0.02, -1.6, 0.55], [-1.0, 0.02, -1.6, -0.55]) },
    fire: { ...lean(-0.35), ...arms([-1.15, 1.3, -0.12], [-1.15, 1.3, -0.12]), lg: -0.2, rg: -0.2 }, legs: "wide",
  },
  "fender.spshot": {
    ready: { ...lean(-0.55), headX: 0.2, ...arms([-2.75, 0.4, -0.7], [-2.75, 0.4, -0.7]) },
    fire: { ...lean(0.7), pitch: 0.12, headX: -0.4, ...arms([-1.25, 0.25, -0.08], [-1.25, 0.25, -0.08]) }, legs: "brace",
  },
  "fender.spmelee": { ready: { ...lean(0.42), headX: -0.3, ...arms([-1.25, 0.3, -1.5, 1.05], [-1.25, 0.3, -1.5, -1.05]), rg: 1.2, lg: 1.2 }, legs: "wide" },
  "fender.spmelee.back": { ready: { ...lean(0.2), headX: -0.45, ...arms([-1.4, 0.6, -0.95, 0.35], [-1.4, 0.6, -0.95, -0.35]), rg: -0.1, lg: -0.1 }, legs: "charge", slip: 0.9 },
  "fender.cs": {
    ready: { ...lean(-0.45), headX: 0.05, py: 0.4, ...arms([-2.7, 0.5, -0.55], [-2.7, 0.5, -0.55]), rg: 1.1, lg: 1.1 },
    fire: { ...lean(0.9), pitch: 0.1, headX: -0.6, py: -3.4, ...arms([-1.05, 0.75, -0.12], [-1.05, 0.75, -0.12]), rg: 1.1, lg: 1.1 }, legs: "wide",
  },
  "fender.super": { ready: { ...lean(0.2) }, aim: "both", kick: 0.8, legs: "wide" },

  "foghorn.main": { ready: { ...armL([0.1, 0.5, -1.2]) }, aim: "R", lead: -0.1, kick: 1.5, legs: "none" },
  "foghorn.shot": jab("gun", "R", { kick: 2, ready: { ...lean(0.45), ...armL([-1.35, 0.35, -0.7, -0.1]), lg: 1 } }),
  "foghorn.sub": { ready: { ...lean(0.75), headX: 0.05, ...arms([0.3, 0.4, -1.3], [0.3, 0.4, -1.3]) }, fire: { ...lean(-0.35), headX: -0.2, ...SPREAD }, legs: "wide" },
  "foghorn.sub.fore": {
    ready: { ...lean(-0.45), headX: 0.1, ...arms([0.55, 0.45, -1.2], [0.55, 0.45, -1.2]) },
    fire: { ...lean(0.6), pitch: 0.14, headX: -0.4, ...arms([-1.45, 0.4, -0.2], [-1.45, 0.4, -0.2]), rg: -0.2, lg: -0.2 }, kick: 1.6, legs: "charge",
  },
  "foghorn.sub.back": {
    ready: { ...lean(0.35, 0.6), headX: 0.05, ...arms([0.3, 0.4, -1.0], [-0.85, -0.05, -1.85, 0.2]) },
    fire: { ...lean(-0.15, -0.75), headX: -0.15, ...arms([0.35, 0.5, -0.9], [-0.75, 1.3, -0.1]), lg: -0.3 }, legs: "wide",
  },
  "foghorn.spshot": { ready: { ...lean(-0.55, -0.2), headX: 0.1, ...arms([0.35, 0.5, -1.0], [-0.7, 0.45, -1.5]) }, fire: { ...lean(0.45, 0.2), headX: -0.35, ...arms([0.6, 0.65, -0.7], [0.55, 0.75, -0.6]) }, kick: 3, legs: "brace" },
  "foghorn.spshot.side": {
    ready: { ...lean(0.4), headX: 0.15, ...arms([0.15, 0.4, -0.9], [-1.0, 0.15, -2.1, -0.2]) },
    fire: { ...lean(-0.4, -0.25), headX: -0.35, ...arms([-1.5, 0.25, -0.1], [-1.55, 0.35, -2.1, -0.3]), lg: -0.2 }, kick: 0.9, legs: "wide", late: 5,
  },
  "foghorn.spmelee": { ready: { ...lean(0.85), headX: 0.2, ...arms([-0.75, 0.05, -1.9, 0.3], [-0.75, 0.05, -1.9, -0.3]) }, fire: { ...lean(-0.55), headX: -0.3, ...arms([0.1, 1.25, -0.12], [0.1, 1.25, -0.12]) }, legs: "wide" },
  "foghorn.cs": { ready: { ...lean(0.2), ...arms([0.4, 0.5, -0.8], [0.4, 0.6, -0.8]) }, kick: 2.2, legs: "brace" },
  "foghorn.super": { ready: { ...lean(0.25), headX: -0.3, ...arms([0.3, 0.95, -0.7], [0.3, 1.0, -0.7]) }, kick: 1.6, legs: "wide" },

  "limpet.main": { ready: { ...lean(-0.25), headX: 0.1, py: 0.5 }, aim: "both", kick: 1.6, legs: "none" },
  "limpet.shot": jab("gunL", "L", { kick: 1.7, ready: { ...lean(0.5), headX: -0.5, rx: 0.4, rz: 0.6, re: -0.7 }, fire: { ...lean(-0.12), rx: 0.5, rz: 0.9, re: -0.5 } }),
  "limpet.sub": {
    ready: { ...lean(0.1, -0.9), ...arms([0.45, 0.6, -0.9], [-2.4, 0.4, -1.1]) },
    fire: { ...lean(0.55, 0.9), headX: -0.3, ...arms([0.7, 0.8, -0.4], [-1.0, 0.75, -0.05]), lg: -0.2 }, legs: "wide",
  },
  "limpet.sub.back": {
    ready: { ...lean(-0.35), headX: 0.1, ...arms([-2.5, 0.7, -0.8], [-2.5, 0.7, -0.8]), rg: 1.1, lg: 1.1, py: 0.9 },
    fire: { ...lean(0.75), headX: -0.6, ...arms([-0.45, 0.85, -0.05], [-0.45, 0.85, -0.05]), rg: -0.2, lg: -0.2, py: -1.2, pack: 0.4 }, legs: "wide",
  },
  "limpet.spshot": { ready: { ...lean(1.15), headX: -0.8, ...arms([-1.05, 0.65, -0.1], [-1.05, 0.65, -0.1]), pack: 0.6 }, kick: 2.4, legs: "wide" },
  "limpet.spmelee": { ready: { ...lean(0.8), headX: 0, py: -2.2, ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]), pack: 0.9 }, legs: "wide" },
  "limpet.mouth": { ready: { ...lean(0.8), headX: 0, py: -2.2, ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]), pack: 0.9 }, kick: 1.8, legs: "wide" },
  "limpet.cs": { ready: { ...lean(-0.2), ...arms([-1.9, 0.3, -1.3], [-1.9, 0.3, -1.3]) }, fire: { ...lean(0.95), headX: -0.3, ...arms([-0.85, 0.2, -0.1], [-0.85, 0.2, -0.1]) }, legs: "kneel" },
  "limpet.super": { ready: { ...lean(0.8), headX: -0.6, ...arms([0.35, 1.05, -0.4], [0.35, 1.05, -0.4]), pack: 0.7 }, kick: 1, legs: "wide" },

  "semaphore.main": { ready: { ...armL([0.5, 0.75, -0.3, 0, -0.4, 3]) }, aim: "R", lead: -0.6, kick: 0.9, legs: "none", point: true },
  "semaphore.shot": {
    ready: { ...lean(-0.45), headX: -0.45, ...arms([-2.95, 0.3, -0.05, 0, 1.45], [-2.95, 0.3, -0.05, 0, 1.45]), py: 0.4 },
    fire: { ...lean(0.85), pitch: 0.2, headX: -0.55, ...arms([-1.0, 0.35, -0.05, 0, 1.2], [-1.0, 0.35, -0.05, 0, 1.2]), py: -1.0 }, legs: "charge", loose: true, pump: 1, late: 2,
  },
  "semaphore.sub": {
    ready: { ...lean(-0.3), headX: -0.15, ...arms([-2.95, 0.1, -0.08, 0, 1.45], [0.15, 1.25, -0.05, 0, 1.45]) },
    fire: { ...lean(0.35, 0.3), ...arms([-1.5, 0.06, -0.04, 0, 1.3], [0.3, 1.35, -0.05, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.sub.side": {
    ready: { ...lean(-0.25, -0.7), headX: -0.05, ...arms([0.75, 1.05, -0.08, 0, 1.45], [0.35, 1.3, -0.05, 0, 1.45]) },
    fire: { ...lean(0.6, 0.75), pitch: 0.16, headX: -0.35, ...arms([-1.6, 0.02, -0.04, 0, 1.35], [0.8, 0.95, -0.05, 0, 1.4]) }, legs: "charge", loose: true, late: 5,
  },
  "semaphore.sub.back": {
    ready: { ...lean(-0.2), headX: 0, ...arms([-0.1, 1.5, -0.04, 0, 1.45], [-0.1, 1.5, -0.04, 0, 1.45]) },
    fire: { ...lean(0.1), headX: -0.1, ...arms([-1.45, -0.12, -0.35, 0.35, 0.35], [-1.45, -0.12, -0.35, -0.35, 0.35]) }, legs: "wide", loose: true, late: 5,
  },
  "semaphore.again": {
    ready: { ...lean(-0.3), headX: -0.1, ...arms([-0.2, 1.5, -0.04, 0, 1.45], [-0.2, 1.5, -0.04, 0, 1.45]) },
    fire: { ...lean(0.45), pitch: 0.1, headX: -0.3, ...arms([-1.55, 0.28, -0.04, 0, 1.4], [-1.55, 0.28, -0.04, 0, 1.4]) }, legs: "charge", loose: true, late: 5,
  },
  "semaphore.spshot": {
    ready: { ...lean(0.35, 0.5), headX: 0.1, ...arms([-0.9, 0.2, -0.9, 0, 0.9], [0.55, 0.7, -0.6, 0, 1.2]) },
    fire: { ...lean(-0.35, -0.35), headX: -0.25, ...arms([-2.55, 0.85, -0.06, 0, 1.2], [0.35, 1.2, -0.1, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.spshot.back": {
    ready: { ...lean(-0.2), headX: -0.2, ...arms([-2.8, 0.5, -0.05, 0, 1.45], [-2.8, 0.5, -0.05, 0, 1.45]) },
    fire: { ...lean(-0.1), ...arms([0, 1.5, -0.04, 0, 1.45], [-2.85, 0.35, -0.05, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.spmelee": {
    ready: { ...lean(-0.3, -0.5), headX: -0.2, ...arms([-2.9, 0.25, -0.06, 0, 1.45], [0.5, 1.0, -0.1, 0, 1.4]) },
    fire: { ...lean(0.35, 0.35), pitch: 0.55, headX: -0.75, ...arms([-1.75, 0.04, -0.04, 0, 1.35], [0.95, 0.75, -0.06, 0, 1.35]) }, legs: "charge", loose: true, slip: 1, late: -6,
  },
  "semaphore.cs": {
    ready: { ...lean(-0.4), headX: -0.2, ...arms([-2.9, 0.3, -0.05, 0, 1.45], [-2.9, 0.3, -0.05, 0, 1.45]) },
    fire: { ...lean(0.45), ...arms([-1.25, 0.75, -0.04, 0, 1.3], [-1.25, 0.75, -0.04, 0, 1.3]) }, legs: "brace", loose: true,
  },
  "semaphore.super": {
    ready: { ...lean(-0.35), headX: -0.3, ...arms([-2.95, 0.22, -0.04, 0, 1.45], [-2.95, 0.22, -0.04, 0, 1.45]) },
    fire: { ...lean(0.1), ...arms([-1.55, 1.0, -0.04, 0, 1.45], [-1.55, 1.0, -0.04, 0, 1.45]) }, legs: "stand", loose: true,
  },

  "ballast.main": { ready: { ...lean(0.14), headX: -0.1 }, aim: "both", bend: 0.55, kick: 1, legs: "none" },
  "ballast.main.aft": { ready: { ...lean(0.28), headX: -0.2 }, aim: "both", bend: 0.72, kick: 0.5, legs: "none" },
  "ballast.main.light": { ready: { ...lean(-0.08), headX: 0.05 }, aim: "both", bend: 0.36, kick: 1.9, legs: "none" },
  "ballast.fly.main": { ready: {}, kick: 1.1, legs: "none" },
  "ballast.sub": { ready: { ...lean(0.24), headX: -0.2 }, aim: "both", bend: 0.4, fan: [0.52, 12, 30], kick: 1.3, legs: "wide" },
  "ballast.shot": jab("gunR", "R", { kick: 2.2, heft: { R: "plug" }, ready: { ...armL([0.35, 0.55, -1.2]) } }),
  "ballast.spshot": {
    ready: { ...lean(-0.1, 0.1, 0.1), px: 0.75, roll: 0.13, headX: 0.05, ...arms([-0.75, 1.0, -0.95], [-0.75, 1.0, -0.95]) },
    fire: { ...lean(0.12, -0.1, -0.12), px: -0.75, roll: -0.13, headX: -0.1, ...arms([-0.55, 1.2, -0.8], [-0.55, 1.2, -0.8]) }, legs: "wide",
  },
  "ballast.spshot.back": {
    ready: { ...lean(0.12, -0.55), headX: 0, ...arms([-0.25, 1.35, -0.3], [-0.25, 1.35, -0.3]) },
    fire: { ...lean(0.34, 0.3), headX: -0.3, ...arms([-1.25, 0.75, -0.3], [-1.25, 0.75, -0.3]) }, legs: "wide", whirl: [1, 1, 14],
  },
  "ballast.spmelee": {
    ready: { ...lean(-0.3), pitch: -0.1, headX: -0.05, ...arms([0.75, 0.3, -1.35], [0.75, 0.3, -1.35]), rg: 1.1, lg: 1.1 },
    fire: { ...lean(0.08), pitch: 0.72, headX: -0.7, ...arms([-2.36, 0.08, -0.08], [-2.36, 0.08, -0.08]), rg: 1.1, lg: 1.1 }, legs: "charge", slip: 0.7, late: -5, heft: { R: "fist", L: "fist" },
  },
  "ballast.cs": {
    ready: { ...lean(-0.4, -0.6), headX: 0.15, ...arms([-2.75, 0.35, -1.15], [-1.3, 0.2, -0.35]) },
    fire: { ...lean(0.6, 0.5), pitch: 0.16, headX: -0.4, ...arms([-1.0, 0.02, -0.12], [0.5, 0.7, -0.8]) }, legs: "brace", heft: { R: "plug" },
  },
  "outrigger.main": { ready: { ...lean(0.1), headX: -0.08 }, aim: "both", bend: 1.05, kick: 1.1, legs: "none" },
  "outrigger.main.away": { ready: { ...lean(0.06), headX: -0.06, ...arms([-1.5, 0.1, -0.1], [-0.34, 0.86, -1.05]), rg: -0.2, lg: 0.4 }, aim: "R", bend: 0.28, hand: true, legs: "none" },
  "outrigger.fly.main": { ready: {}, legs: "none" },
  "outrigger.shot": jab("gunR+gunL", "both", { kick: 2, heft: { R: "bow", L: "bow" }, ready: { ...lean(0.3), rf: 1, lf: 1 }, fire: { ...lean(-0.12), rf: 1, lf: 1 } }),
  "outrigger.sub": {
    ready: { ...lean(-0.16), headX: 0.02, ...arms([-0.1, 0.72, -1.35], [-0.1, 0.72, -1.35]) },
    fire: { ...lean(0.46), headX: -0.36, ...arms([0.2, 0.95, -1.1], [0.2, 0.95, -1.1]) }, pump: 0.5, legs: "wide",
  },
  "outrigger.spshot": {
    ready: { ...lean(0.42), headX: -0.2, ...arms([-0.75, 0.05, -1.45, 0.25], [-0.75, 0.05, -1.45, -0.25]) },
    fire: { ...lean(-0.2), headX: -0.1, ...arms([-0.45, 1.35, -0.12], [-0.45, 1.35, -0.12]), rg: -0.3, lg: -0.3 }, legs: "wide",
  },
  "outrigger.spshot.fore": { ready: { ...lean(0.16), headX: -0.12 }, aim: "both", bend: 0.85, fan: [0.157, 22, 45], kick: 0.6, legs: "wide", shake: 0.7 },
  "outrigger.cs": {
    ready: { ...lean(0.02), headX: 0 }, fire: { ...lean(-0.1), headX: -0.05, pz: -0.5 }, aim: "both", bend: 0.75, kick: 2.6, legs: "brace",
  },
  "outrigger.super": {
    ready: GONG, legs: "wide",
    score: [
      [0, {}], [9, { ...lean(0.42), headX: -0.02, py: -3.3, ...arms([-1.15, -0.12, -1.5, 0.75], [-1.15, -0.12, -1.5, -0.75]), rg: 1, lg: 1, sailBack: 0.8 }],
      [17, { ...lean(-0.3), headX: -0.12, py: -1.2, ...arms([-0.35, 1.5, -0.08], [-0.35, 1.5, -0.08]), rg: -0.3, lg: -0.3, sailBack: 0.8 }],
      ...Array.from({ length: 7 }, (_, i) => beat(28 + i * 9, i % 2 ? -1 : 1)).flat(),
      [87, GONG], [91, over(GONG, 1.08)], [94, { ...lean(-0.5), headX: 0.1, py: -2.6, pz: -1.1, ...arms([-1.0, 1.25, -0.3], [-1.0, 1.25, -0.3]), rg: -0.2, lg: -0.2 }],
      [102, { ...lean(-0.1), headX: -0.1, py: -2.2, pz: -0.5, ...arms([-0.5, 1.1, -0.6], [-0.5, 1.1, -0.6]) }], [123, {}],
    ],
  },
  "skipjack.main": { ready: { ...lean(0.08), rx: 0.5, rz: 0.4, re: -0.7 }, aim: "L", lead: -0.5, cuff: 0.2, kick: 0.8, legs: "none" },
  "skipjack.shot": jab("lamp", "L", { cuff: 0.2, kick: 1.5, ready: { ...lean(0.4), rx: 0.75, rz: 0.5, re: -0.7, sail: 0.9, sailUp: 0.4 }, fire: { ...lean(-0.12, 0.35), rx: 0.8, rz: 0.8, re: -0.4, sail: 0.35, sailBack: 0.4 } }),
  "skipjack.sub": {
    ready: { ...lean(0.3, -1.15, 0.3), pitch: 0.06, headX: -0.2, ...arms([0.85, 1.05, -0.7], [-1.15, 0.3, -0.7]), rg: 0.5, sail: 0.9, sailUp: 0.3 },
    fire: { ...lean(0.52, 1.05, 0.2), pitch: 0.24, headX: -0.42, ...arms([-1.05, 0.42, -0.08, 0.42], [0.75, 0.9, -0.5]), rg: -0.3, sail: 0.4, sailUp: 0.1 }, legs: "charge",
  },
  "skipjack.spshot": {
    ready: { ...lean(0.25, -1.25, 0.2), headX: -0.15, headY: 0.4, py: -2.7, ...arms([0.95, 0.95, -0.25], [-1.2, 0.55, -0.5]), rg: 0.9, sail: 0.8, sailUp: 0.4 },
    fire: { ...lean(0.6, 1.3, 0.1), pitch: 0.24, headX: -0.5, headY: -0.45, py: -2.9, ...arms([-1.2, 0.18, -0.06, 0.3], [0.9, 0.95, -0.4]), rg: -0.3, sail: 1.1, sailUp: 0.2 }, legs: "charge", whirl: [1, 2, 18],
  },
  "skipjack.spshot.side": {
    ready: { ...lean(-0.12, 0, 0.1), headX: -0.1, rx: 0.35, rz: 1.15, re: -0.35, rg: -0.2, sail: 1.25, sailUp: 0.35, sailBack: 0.5 },
    aim: "L", lead: -0.5, cuff: 0.2, kick: 0.5, legs: "leap", slip: 0.35, cant: 1.35, shake: 0.8,
  },
  "skipjack.spshot.back": {
    ready: { ...lean(-0.22), headX: 0, ...arms([-1.35, 0.75, -1.0], [-1.35, 0.75, -1.0]), rg: -0.1, lg: 0.2, py: 0.3, sail: 1.15, sailUp: 0.8 },
    fire: { ...lean(0.62), pitch: 0.1, headX: -0.4, ...arms([-0.2, 0.75, -0.12], [-0.2, 0.75, -0.12]), rg: -0.3, lg: 0, py: -2.6, sail: 0.25, sailUp: -0.1 }, legs: "wide",
  },
  "skipjack.spmelee": { ready: { ...lean(0.16), headX: -0.2, ...arms([0.1, 1.2, -0.3], [0.1, 1.1, -0.5]), sail: 1.05, sailUp: 0.5 }, legs: "leap", slip: 0.9, spin: 1 },
  "skipjack.cs": {
    ready: { ...lean(0.2), py: -1.6, rx: 0.55, rz: 0.4, re: -0.7, sail: 0.2 },
    fire: { ...lean(-0.1), headX: -0.1, py: -0.6, rx: 0.4, rz: 0.55, re: -0.5, sail: 0.6, sailUp: 0.3 }, aim: "L", lead: -0.5, cuff: 0.2, kick: 0.4, legs: "none",
  },
  "skipjack.super": {
    ready: SOW, legs: "charge",
    score: [
      [0, {}], [8, { ...lean(0.6), headX: 0.1, py: -3.4, ...arms([-0.5, 0.2, -1.7], [-0.5, 0.2, -1.7]), sail: 0.1 }], [17, { ...lean(-0.3), headX: -0.15, py: -0.6, ...arms([-0.2, 1.4, -0.3], [-0.2, 1.4, -0.3]), sail: 1.3, sailUp: 0.9 }], [23, SOW],
      ...Array.from({ length: 8 }, (_, i): Key => [27 + i * 5, i % 2 ? SOW : REAP]),
      [67, { ...lean(-0.4, -0.5, 0.1), pitch: -0.12, headX: -0.1, py: -1.2, ...arms([-2.5, 0.55, -0.9], [-2.3, 0.5, -0.9]), rg: 0.3, lg: 0.3, sail: 1.35, sailUp: 0.9 }],
      [74, { ...lean(0.95, 0.3), pitch: 0.34, headX: -0.7, py: -4.2, ...arms([-1.0, 0.3, -0.1], [-0.95, 0.3, -0.1]), rg: -0.3, lg: -0.3, sail: 0.3 }],
      [86, { ...lean(0.8, 0.2), pitch: 0.28, headX: -0.65, py: -3.8, ...arms([-0.8, 0.4, -0.2], [-0.75, 0.4, -0.2]), sail: 0.5 }], [99, {}],
    ],
  },
  "ballast.super": {
    wind: { ...lean(0.05), headX: 0, ...arms([-0.1, 1.5, -0.12], [-0.1, 1.5, -0.12]) },
    ready: { ...lean(-0.35), headX: -0.25, ...arms([-2.75, 0.55, -0.1], [-2.75, 0.55, -0.1]) },
    fire: { ...lean(0.6), headX: -0.45, ...arms([-1.0, 0.35, -0.15], [-1.0, 0.35, -0.15]) }, legs: "wide", whirl: [2, 1, 21], late: 18,
  },
  "capstan.main": { ready: HIPSHOT, aim: "R", lead: -0.1, bend: 1.25, kick: 1.5, legs: "none" },
  "capstan.main.one": { ready: HIPSHOT, aim: "R", lead: 0.1, bend: 1.2, kick: 2, legs: "none" },
  "capstan.main.two": { ready: { ...HIPSHOT, ...lean(0.14) }, aim: "R", two: true, lead: 0.35, bend: 1.1, kick: 2.6, legs: "none" },
  "capstan.main.three": { ready: { ...HIPSHOT, ...lean(0.22) }, aim: "R", two: true, lead: 0.35, bend: 1.05, kick: 3.4, legs: "none" },
  "capstan.main.reverse": { ready: HIPSHOT, aim: "R", lead: -0.2, bend: 1.3, kick: 0.4, legs: "none" },
  "capstan.shot": jab("gun", "R", { kick: 2.4 }),
  "capstan.sub": {
    ready: WINDING, legs: "wide", reel: [[0, 0, 0], [3, 0.05, 0.8], [10, -0.35, 1], [17, -0.85, 1], [24, -1, 0.4], [30, -1, 0]], trail: ["barL", "barR"],
    score: [
      [0, {}], [6, WINDING], [8, over(WINDING, 1.06)],
      [17, { ...lean(0.06, -0.95), headX: -0.1, headY: 0.5, py: -3.0, ...arms([0.1, 1.5, -0.12], [-0.6, 1.25, -0.6]) }],
      [23, { ...lean(-0.08, -0.45), headX: -0.1, headY: 0.25, py: -1.7, ...arms([-0.05, 1.4, -0.3], [-0.4, 1.1, -0.8]) }], [35, {}],
    ],
  },
  "capstan.sub.back": {
    ready: BRANDISH, legs: "wide", trail: ["barL", "barR"],
    reel: [[0, 0, 0], [3, 0.12, 0.9], [9, -0.2, 1], [16, -1.1, 1], [24, -2, 1], [34, -2.9, 0.4], [41, -3, 0], [42, -3, 0]],
    score: [
      [0, {}], [5, over(WINDING, 1.1)], [10, BRANDISH], [15, over(BRANDISH, 1.06)],
      [25, { ...lean(-0.12, -0.2), headX: -0.12, headY: 0.1, py: -2.2, ...arms([-1.5, 1.25, -0.25], [-1.5, 1.25, -0.4]) }], [43, {}],
    ],
  },
  "capstan.spshot.side": {
    ready: { ...lean(-0.4, 0.55, -0.12), headX: 0.2, headY: -0.3, py: -0.5, ...arms([0.3, 0.7, -1.15], [-2.9, 0.4, -0.8]) },
    fire: { ...lean(0.62, -0.5, 0.1), pitch: 0.2, headX: -0.45, headY: 0.25, py: -3.2, ...arms([0.5, 0.85, -1.05], [-1.05, 0.08, -0.08]) }, legs: "charge", late: -1,
  },
  "capstan.spshot": {
    ready: { ...lean(-0.12, 0.95), headX: 0.02, headY: -0.5, ...arms([-0.6, 0.45, -1.15], [0.75, 0.85, -1.15]) },
    fire: { ...lean(0.34, -0.75), headX: -0.22, headY: 0.4, ...arms([-0.35, 0.85, -1.25], [-1.5, 0.06, -0.08]) }, legs: "charge", late: -1,
  },
  "capstan.spmelee": {
    ready: { ...lean(-0.28), headX: -0.1, py: 0.2, ...arms([0.05, 1.45, -0.2], [0.05, 1.4, -0.45]) }, legs: "wide",
    reel: [[0, 0, 0], [3, 0.2, 1], [14, 1.75, 1], [20, 2, 0.5], [21, 2, 0]],
  },
  "capstan.cs": { ready: { ...lean(0.16) }, aim: "R", two: true, bend: 0.95, kick: 3.2, legs: "brace" },
  "capstan.super": {
    ready: { ...lean(0.12) }, aim: "R", two: true, bend: 1, kick: 2.2, legs: "wide",
    reel: [[0, 0, 0], [6, -0.2, 1], [24, -2, 1], [30, -2, 0.7], ...Array.from({ length: 8 }, (_, i) => [33 + i * 9, -1.75 + i * 0.25, 1] as const), [112, 0, 0.2], [113, 0, 0]],
  },
  "capstan.fly.main": { ready: {}, legs: "none" },
  "capstan.fly.sub": { ready: {}, legs: "none", reel: [[0, 0, 0], [3, 0.02, 0], [12, -0.09, 0], [17, -0.09, 0], [26, 0, 0], [27, 0, 0]] },
};

const KIND: Record<string, Act> = {
  shot: { ready: { ...FREE }, aim: "R", kick: 1.2, legs: "brace" },
  melee: { ready: { ...lean(0.35), pitch: 0.4, headX: -0.3 }, legs: "charge" },
};

export function actOf(id: string, weapon: string): Act {
  for (let n = id; n.includes("."); n = n.slice(0, n.lastIndexOf("."))) if (ACTS[n]) return ACTS[n]!;
  return KIND[weapon === "melee" ? "melee" : "shot"]!;
}

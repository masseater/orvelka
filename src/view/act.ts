import { type Leg, type Part, armL, armR, feet, legs } from "./pose.ts";

export type Brace = "none" | "brace" | "wide" | "kneel" | "charge" | "leap" | "stand";
export type Aim = "R" | "L" | "both" | "body";

export interface Act {
  ready: Part;
  fire?: Part;
  settle?: number;
  aim?: Aim;
  lead?: number;
  two?: boolean;
  kick?: number;
  legs: Brace;
  loose?: boolean;
  point?: boolean;
  shake?: number;
  spin?: number;
  flip?: number;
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
const MORTAR: Act = { ready: { ...lean(0.6), headX: -0.3, ...arms([-0.75, 0.35, -0.6], [-0.75, 0.35, -0.6]), pack: 1 }, kick: 2, legs: "kneel" };

export const ACTS: Record<string, Act> = {
  "halyard.main": { ready: { ...armL([0.1, 0.35, -0.95, 0.1]) }, aim: "R", lead: -0.2, kick: 1, legs: "none" },
  "halyard.sub": {
    ready: { ...lean(-0.4), headX: 0.1, ...arms([0.55, 0.85, -0.7], [0.55, 0.85, -0.7]), sail: 1.15, sailUp: 0.6, sailBack: 0.5 },
    fire: { ...lean(0.55), ...arms([-0.5, 0.8, -0.3], [-0.5, 0.8, -0.3]), sail: 0.15, sailUp: -0.1, sailBack: -0.35 }, legs: "brace",
  },
  "halyard.sub.sail": {
    ready: { ...lean(-0.3), headX: 0.1, ...arms([0.55, 0.85, -0.7], [0.55, 0.85, -0.7]), sail: 1.05, sailUp: 0.5, sailBack: 0.3 },
    fire: { ...lean(0.5), ...arms([-0.5, 0.8, -0.3], [-0.5, 0.8, -0.3]), sail: 0.3, sailUp: 0, sailBack: -0.3 }, legs: "brace",
  },
  "halyard.spshot": { ready: { ...SUPPORT, sail: 0.8, sailBack: 0.3, sailUp: 0.2 }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1 },
  "halyard.spmelee": { ready: { ...lean(0.3, -0.35), pitch: 0.3, headX: -0.25, headY: 0.2, ...arms([0.5, 0.55, -0.8], [0.35, 0.7, -0.7]), sail: 1.05, sailUp: 0.35, sailBack: 0.25 }, legs: "charge" },
  "halyard.spmelee.back": { ready: { ...lean(-0.3), headX: 0.05, ...arms([0.4, 0.7, -0.6], [0.4, 0.7, -0.6]), sail: 1.2, sailUp: 0.5, sailBack: -0.35 }, legs: "leap" },
  "halyard.cs": { ready: { ...SUPPORT, sail: 0.35 }, aim: "R", two: true, kick: 2.4, legs: "brace" },
  "halyard.cm": {
    ready: { ...lean(0.75), headX: 0.2, ...arms([-0.75, 0.05, -1.95, 0.35], [-0.75, 0.05, -1.95, -0.35]), sail: -0.1, sailBack: 0.7 },
    fire: { ...lean(-0.55), headX: -0.2, ...SPREAD, sail: 1.2, sailUp: 0.75, sailBack: -0.1 }, legs: "brace",
  },
  "halyard.super": { ready: { ...SUPPORT, ...lean(0.12), sail: 1.25, sailUp: 0.65 }, aim: "R", two: true, kick: 0.6, legs: "kneel", shake: 1.6 },

  "cutwater.main": { ready: { ...lean(0.1), rx: 0.35, rz: 0.4, re: -0.6 }, aim: "L", lead: -0.55, kick: 1.4, legs: "none" },
  "cutwater.sub": {
    ready: { ...lean(-0.2, 0.75), ...armL([-1.5, 0.35, -1.7, 0.3]), rx: 0.45, rz: 0.45, re: -0.8 },
    fire: { ...lean(0.4, -0.7), pitch: 0.16, ...armL([-1.6, 0.05, -0.05, -0.2]), rx: 0.7, rz: 0.5, re: -0.6 }, legs: "brace",
  },
  "cutwater.spshot": {
    ready: { ...lean(-0.2, -1.5), pitch: -0.05, ...arms([-1.35, 0.35, -0.95, -1.35, 0.9, -1.5], [-1.2, 0.25, -0.5, -0.1]) },
    fire: { ...lean(0.65, 1.5), pitch: 0.2, ...arms([-1.45, 0.05, -0.05, 0.75, 0.2, -1.5], [0.9, 0.7, -0.5]), rg: -0.1 }, legs: "charge", loose: true,
  },
  "cutwater.spmelee": { ready: { ...lean(0.45, -1.25), pitch: 0.5, headX: -0.3, headY: 0.8, ...arms([0.75, 0.45, -0.5, 0, 0.9], [-0.9, 0.35, -1.6, 0.15]) }, legs: "charge", shake: 0.7 },
  "cutwater.cs": { ready: { ...lean(0.2) }, aim: "both", kick: 2.4, legs: "brace" },

  "bollard.main": { ready: { ...lean(0.2), ...arms([-0.35, 0.5, -1.0], [-0.35, 0.5, -1.0]) }, aim: "body", kick: 2.6, legs: "wide" },
  "bollard.sub": {
    ready: { ...lean(-0.35, 0.6), ...arms([0.5, 0.7, -1.0], [-1.45, 0.9, -0.5]), pack: 1 },
    fire: { ...lean(0.2, -0.3), ...arms([-0.2, 0.8, -0.7], [0.4, 0.8, -0.7]), pack: 1 }, kick: 1.2, legs: "wide",
  },
  "bollard.spshot": { ready: { ...lean(0.3), headX: -0.1, ...arms([-0.6, 0.42, -0.85], [-0.6, 0.42, -0.85]) }, aim: "body", kick: 3, legs: "brace", shake: 0.6 },
  "bollard.spshot.side": MORTAR,
  "bollard.spshot.back": MORTAR,
  "bollard.brace": { ready: { ...lean(0.4), headX: -0.15, ...arms([-0.6, 0.5, -0.9], [-0.6, 0.5, -0.9]) }, aim: "body", kick: 2.2, legs: "kneel" },
  "bollard.spmelee": {
    ready: { ...lean(-0.45), ...arms([-2.5, 0.35, -0.7], [-2.5, 0.35, -0.7]), rg: 1.2, lg: 1.2 },
    fire: { ...lean(0.85), headX: -0.5, ...arms([-0.95, 0.2, -0.1], [-0.95, 0.2, -0.1]), rg: 1.2, lg: 1.2 }, legs: "brace",
  },
  "bollard.cs": { ready: { ...lean(0.15), ...arms([-0.7, 0.5, -0.9], [-0.7, 0.5, -0.9]) }, aim: "body", kick: 0.8, legs: "kneel", shake: 1.4 },
  "bollard.super": { ready: { ...lean(0.1), ...arms([-0.3, 0.95, -0.7], [-0.3, 0.95, -0.7]), pack: 1 }, aim: "body", kick: 0.9, legs: "kneel", shake: 0.6 },

  "kedge.main.a": { ready: { ...FREE }, aim: "R", lead: 0.1, kick: 0.45, legs: "none" },
  "kedge.main.b": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.4, legs: "kneel" },
  "kedge.sub.a": {
    ready: { ...lean(0.4, 0.4), ...arms([0.3, 0.35, -1.0], [0.4, 0.3, -1.5]) },
    fire: { ...lean(-0.1, -0.6), ...arms([0.35, 0.45, -0.9], [-1.25, 0.9, -0.15, 0.2]), lg: -0.3 }, legs: "stand",
  },
  "kedge.sub.b": { ready: { ...lean(0.2), ...SUPPORT }, aim: "R", two: true, kick: 2.8, legs: "brace" },
  "kedge.spshot": {
    ready: { ...lean(0.1, 0.7), ...arms([0.2, 0.35, -1.0], [0.35, 0.45, -1.6, 0.2]) },
    fire: { ...lean(0.2, -0.45), ...arms([0.45, 0.4, -0.9], [-1.65, 0.08, -0.04]) }, legs: "charge",
  },
  "kedge.spmelee": { ready: { ...lean(0.35), headX: 0.25, ...arms([-0.75, 0.05, -1.75, 0.3], [-0.85, 0.02, -1.65, -0.35]), pack: 1 }, legs: "stand" },
  "kedge.cs": { ready: { ...lean(0.15), ...armL([-0.6, 0.2, -1.7]), rx: 0.2 }, fire: { ...lean(-0.3, 0.15), headX: -0.2, ...armL([-2.75, 0.3, -0.12]), lg: 1.2, rx: 0.35 }, legs: "stand" },
  "kedge.super": { ready: { ...lean(0.55), headX: 0.2, ...arms([-0.6, 0.1, -1.7], [-0.6, 0.1, -1.7]) }, fire: { ...lean(-0.5), headX: -0.3, ...arms([-0.2, 1.05, -0.3], [-2.75, 0.4, -0.08]), lg: 1.2 }, legs: "brace" },

  "fresnel.main": { ready: { ...armL([0.35, 0.4, -0.55]) }, aim: "R", lead: -0.15, kick: 1, legs: "none" },
  "fresnel.sub": {
    ready: { ...lean(0.35, 0.2), headX: 0.15, ...arms([-0.45, 0.2, -1.5], [-0.8, 0.05, -1.75, -0.4]) },
    fire: { ...lean(-0.35), headX: -0.1, ...arms([-0.6, 1.2, -0.45], [-1.1, 1.35, -0.06]), lg: -0.3 }, legs: "stand",
  },
  "fresnel.spshot": { ready: { ...SUPPORT, ...lean(-0.05) }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1.1 },
  "fresnel.spmelee": {
    ready: { ...lean(0.65), headX: 0.1, ...arms([0.3, 0.3, -1.3], [-0.65, 0.05, -2.0, -0.2]) },
    fire: { ...lean(-0.45), ...arms([0.55, 0.8, -0.6], [-1.6, 0.06, -0.04]), lg: -0.4 }, legs: "brace",
  },
  "fresnel.spmelee.side": { ready: { ...lean(-0.3, 0.4), headX: -0.1, ...arms([0.55, 0.8, -0.5], [-2.6, 0.3, -0.1]) }, legs: "charge" },
  "fresnel.cs": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 2.3, legs: "brace" },
  "fresnel.super": { ready: { ...SUPPORT, ...lean(0.1) }, aim: "R", two: true, kick: 0.6, legs: "kneel", shake: 1.7 },

  "fid.main": { ready: { ...lean(0.1, 0.8), ...armL([-1.0, 0.6, -2.0, 0.2]) }, fire: { ...lean(0.2, -0.6), ...armL([-1.55, 0.25, -0.05, 0.1]) }, legs: "none" },
  "fid.sub": { ready: { ...lean(0.2, 1.1), ...armL([-1.7, 0.4, -1.8, 0.3]) }, fire: { ...lean(0.45, -0.9), pitch: 0.15, ...armL([-1.3, 0.15, -0.05, -0.15]) }, legs: "charge" },
  "fid.spshot": { ready: { ...lean(0.5, 0.9), headX: -0.2, ...armL([-0.5, -0.05, -1.95, -0.6]) }, fire: { ...lean(-0.15, -0.9), ...armL([-1.35, 1.2, -0.04, 0.3]), lg: -0.2 }, legs: "charge" },
  "fid.spmelee": { ready: { ...lean(0.3), pitch: 1.05, headX: -0.9, ...armL([0.95, 0.4, -0.25]) }, legs: "charge" },
  "fid.cs": { ready: { ...lean(0.05, -0.8), ...armL([-1.3, 0.3, -0.4]) }, aim: "R", lead: -0.5, kick: 1.8, legs: "brace", point: true },

  "sextant.main": { ready: { ...armL([0.55, 0.1, -1.9, -0.3]) }, aim: "R", lead: -0.7, kick: 1, legs: "none" },
  "sextant.sub": { ready: { ...lean(0.1, 0.3), ...armL([-1.2, 0.35, -1.7, -0.2]), pack: 0.5 }, fire: { ...lean(-0.25, -0.1), ...armL([-2.75, 0.3, -0.08]), pack: 1 }, legs: "none" },
  "sextant.spshot": { ready: { ...SUPPORT }, aim: "R", two: true, kick: 1.8, legs: "brace" },
  "sextant.spmelee": { ready: { ...lean(-0.25), ...arms([0.55, 0.8, -0.5], [0.6, 0.95, -0.35]), pack: 0.9 }, legs: "leap" },
  "sextant.cs": { ready: { ...SUPPORT, ...lean(0.1) }, aim: "R", two: true, kick: 0.5, legs: "kneel", shake: 1.1 },
  "sextant.super": { ready: { ...lean(0.5), headX: 0.2, ...arms([-0.6, 0.05, -1.9, 0.3], [-0.6, 0.05, -1.9, -0.3]) }, fire: { ...lean(-0.5), headX: -0.2, ...arms([-1.9, 1.0, -0.12], [-1.9, 1.0, -0.12]), pack: 1.3 }, legs: "stand" },

  "harpoon.main.a": { ready: { ...lean(0.1), rx: 0.3, rz: 0.4, re: -0.6 }, aim: "L", lead: -0.5, kick: 1.4, legs: "none" },
  "harpoon.main.b": {
    ready: { ...lean(-0.25, -1.0), ...arms([-2.9, 0.15, -1.6, 0.15], [-1.35, 0.15, -0.4]) },
    fire: { ...lean(0.55, 0.9), ...arms([-1.25, 0.05, -0.06, 0.1], [0.45, 0.5, -0.9]) }, legs: "none", loose: true,
  },
  "harpoon.sub.b": { ready: { ...lean(0.45), pitch: 0.75, headX: -0.8, ...arms([0.75, 0.55, -0.9], [-2.4, 0.1, -0.08]), lg: 1.2 }, legs: "charge", loose: true },
  "harpoon.spshot": {
    ready: { ...lean(-0.6, -1.3), pitch: -0.12, headX: 0.2, ...arms([-2.6, 0.35, -1.35, 0.3, 0.3], [-1.6, 0.05, -0.05]) },
    fire: { ...lean(1.0, 1.3), pitch: 0.34, headX: -0.6, ...arms([-1.1, 0.05, -0.05, 0.3], [0.95, 0.55, -0.6]), rg: -0.1 }, legs: "charge", loose: true,
  },
  "harpoon.spmelee": { ready: { ...lean(-0.2, 0.2), ...arms([-1.35, 0.1, -0.35], [-1.5, 0.1, -0.15]), rg: 1.2, lg: 1.2 }, fire: { ...lean(-0.45, -0.4), pitch: -0.14, ...arms([0.5, 0.3, -1.6], [0.3, 0.45, -1.7]), rg: 1.2, lg: 1.2 }, legs: "charge", loose: true },
  "harpoon.cs": { ready: { ...lean(0.75), headX: -0.55, ...arms([0.4, 0.45, -0.95], [0.4, 0.5, -0.95]) }, kick: 1.1, legs: "kneel", shake: 0.9 },

  "fender.main": { ready: { rx: -0.4, rz: 0.45, re: -1.4 }, aim: "L", lead: -0.5, kick: 1.7, legs: "none" },
  "fender.sub": {
    ready: { ...lean(0.55), ...arms([-1.0, 0.02, -1.6, 0.55], [-1.0, 0.02, -1.6, -0.55]) },
    fire: { ...lean(-0.35), ...arms([-1.15, 1.3, -0.12], [-1.15, 1.3, -0.12]), lg: -0.2, rg: -0.2 }, legs: "wide",
  },
  "fender.spshot": {
    ready: { ...lean(-0.55), headX: 0.2, ...arms([-2.75, 0.4, -0.7], [-2.75, 0.4, -0.7]) },
    fire: { ...lean(0.7), pitch: 0.12, headX: -0.4, ...arms([-1.25, 0.25, -0.08], [-1.25, 0.25, -0.08]) }, legs: "brace",
  },
  "fender.spmelee": { ready: { ...lean(0.42), headX: -0.3, ...arms([-1.25, 0.12, -1.65, 0.35], [-1.25, 0.12, -1.65, -0.35]), rg: 1.2, lg: 1.2 }, legs: "wide" },
  "fender.super": { ready: { ...lean(0.2) }, aim: "both", kick: 0.8, legs: "wide" },

  "foghorn.main": { ready: { ...armL([0.1, 0.5, -1.2]) }, aim: "R", lead: -0.1, kick: 1.5, legs: "none" },
  "foghorn.sub": { ready: { ...lean(0.75), headX: 0.05, ...arms([0.3, 0.4, -1.3], [0.3, 0.4, -1.3]) }, fire: { ...lean(-0.35), headX: -0.2, ...SPREAD }, legs: "wide" },
  "foghorn.spshot": { ready: { ...lean(-0.55, -0.2), headX: 0.1, ...arms([0.35, 0.5, -1.0], [-0.7, 0.45, -1.5]) }, fire: { ...lean(0.45, 0.2), headX: -0.35, ...arms([0.6, 0.65, -0.7], [0.55, 0.75, -0.6]) }, kick: 3, legs: "brace" },
  "foghorn.spmelee": { ready: { ...lean(0.85), headX: 0.2, ...arms([-0.75, 0.05, -1.9, 0.3], [-0.75, 0.05, -1.9, -0.3]) }, fire: { ...lean(-0.55), headX: -0.3, ...arms([0.1, 1.25, -0.12], [0.1, 1.25, -0.12]) }, legs: "wide" },
  "foghorn.cs": { ready: { ...lean(0.2), ...arms([0.4, 0.5, -0.8], [0.4, 0.6, -0.8]) }, kick: 2.2, legs: "brace" },
  "foghorn.super": { ready: { ...lean(0.25), headX: -0.3, ...arms([0.3, 0.95, -0.7], [0.3, 1.0, -0.7]) }, kick: 1.6, legs: "wide" },

  "limpet.main": { ready: { ...lean(-0.25), headX: 0.1, py: 0.5 }, aim: "both", kick: 1.6, legs: "none" },
  "limpet.sub": {
    ready: { ...lean(0.1, -0.9), ...arms([0.45, 0.6, -0.9], [-2.4, 0.4, -1.1]) },
    fire: { ...lean(0.55, 0.9), headX: -0.3, ...arms([0.7, 0.8, -0.4], [-1.0, 0.75, -0.05]), lg: -0.2 }, legs: "wide",
  },
  "limpet.spshot": { ready: { ...lean(1.15), headX: -0.8, ...arms([-1.05, 0.65, -0.1], [-1.05, 0.65, -0.1]), pack: 0.6 }, kick: 2.4, legs: "wide" },
  "limpet.spmelee": { ready: { ...lean(0.8), headX: 0, py: -2.2, ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]), pack: 0.9 }, legs: "wide" },
  "limpet.mouth": { ready: { ...lean(0.8), headX: 0, py: -2.2, ...arms([-0.3, 0.14, -1.6], [-0.3, 0.14, -1.6]), pack: 0.9 }, kick: 1.8, legs: "wide" },
  "limpet.cs": { ready: { ...lean(-0.2), ...arms([-1.9, 0.3, -1.3], [-1.9, 0.3, -1.3]) }, fire: { ...lean(0.95), headX: -0.3, ...arms([-0.85, 0.2, -0.1], [-0.85, 0.2, -0.1]) }, legs: "kneel" },
  "limpet.super": { ready: { ...lean(0.8), headX: -0.6, ...arms([0.35, 1.05, -0.4], [0.35, 1.05, -0.4]), pack: 0.7 }, kick: 1, legs: "wide" },

  "semaphore.main": { ready: { ...armL([0.5, 0.75, -0.3, 0, -0.4, 3]) }, aim: "R", lead: -0.6, kick: 0.9, legs: "none", point: true },
  "semaphore.sub": {
    ready: { ...lean(-0.3), headX: -0.15, ...arms([-2.95, 0.1, -0.08, 0, 1.45], [0.15, 1.25, -0.05, 0, 1.45]) },
    fire: { ...lean(0.35, 0.3), ...arms([-1.5, 0.06, -0.04, 0, 1.3], [0.3, 1.35, -0.05, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.spshot": {
    ready: { ...lean(0.35, 0.5), headX: 0.1, ...arms([-0.9, 0.2, -0.9, 0, 0.9], [0.55, 0.7, -0.6, 0, 1.2]) },
    fire: { ...lean(-0.35, -0.35), headX: -0.25, ...arms([-2.7, 0.55, -0.06, 0, 1.2], [0.35, 1.2, -0.1, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.spshot.back": {
    ready: { ...lean(-0.2), headX: -0.2, ...arms([-2.8, 0.5, -0.05, 0, 1.45], [-2.8, 0.5, -0.05, 0, 1.45]) },
    fire: { ...lean(-0.1), ...arms([0, 1.5, -0.04, 0, 1.45], [-2.85, 0.35, -0.05, 0, 1.45]) }, legs: "stand", loose: true,
  },
  "semaphore.spmelee": { ready: { ...lean(0.2), pitch: 0.42, headX: -0.4, ...arms([-0.35, 1.35, -0.08, 0, 1.3], [-0.35, 1.35, -0.08, 0, 1.3]) }, legs: "charge", loose: true, spin: 2 },
  "semaphore.cs": {
    ready: { ...lean(-0.4), headX: -0.2, ...arms([-2.9, 0.3, -0.05, 0, 1.45], [-2.9, 0.3, -0.05, 0, 1.45]) },
    fire: { ...lean(0.45), ...arms([-1.25, 0.75, -0.04, 0, 1.3], [-1.25, 0.75, -0.04, 0, 1.3]) }, legs: "brace", loose: true,
  },
  "semaphore.super": {
    ready: { ...lean(-0.35), headX: -0.3, ...arms([-2.95, 0.22, -0.04, 0, 1.45], [-2.95, 0.22, -0.04, 0, 1.45]) },
    fire: { ...lean(0.1), ...arms([-1.55, 1.0, -0.04, 0, 1.45], [-1.55, 1.0, -0.04, 0, 1.45]) }, legs: "stand", loose: true,
  },
};

const KIND: Record<string, Act> = {
  shot: { ready: { ...FREE }, aim: "R", kick: 1.2, legs: "brace" },
  melee: { ready: { ...lean(0.35), pitch: 0.4, headX: -0.3 }, legs: "charge" },
};

export function actOf(id: string, weapon: string): Act {
  for (let n = id; n.includes("."); n = n.slice(0, n.lastIndexOf("."))) if (ACTS[n]) return ACTS[n];
  return KIND[weapon === "melee" ? "melee" : "shot"]!;
}

export const airborne = (b: Brace): readonly [Leg, Leg] | null => (b === "none" ? null : [[BRACES[b].air.Lh!, BRACES[b].air.Lb!], [BRACES[b].air.Rh!, BRACES[b].air.Rb!]]);

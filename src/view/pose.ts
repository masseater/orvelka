import { CARDS } from "../tuning.ts";

export const CHANNELS = [
  "py", "pz", "px", "pitch", "roll", "yaw", "bank", "tumble",
  "waistX", "waistY", "waistZ", "chestX", "chestY", "chestZ", "headX", "headY",
  "rx", "ry", "rz", "re", "rt", "rw", "rwy", "rg",
  "lx", "ly", "lz", "le", "lt", "lw", "lwy", "lg",
  "Lx", "Ly", "Lz", "Lp", "Lk", "Rx", "Ry", "Rz", "Rp", "Rk",
  "sail", "sailL", "sailUp", "sailBack", "skirt", "heat", "blade", "gun", "aimP", "pack", "hold",
] as const;
export type Channel = (typeof CHANNELS)[number];
export type Pose = Record<Channel, number>;
export type Part = Partial<Pose>;

export const zero = (): Pose => Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Pose;

export interface Swing {
  wind: Part;
  hit: Part;
  twoHand?: boolean;
  leg?: boolean;
  spin?: number;
}

const L = { Lx: 0.5, Lz: 1.9, Rx: 0.7, Rz: -2.1, Ly: 0, Ry: 0, Lp: 0, Rp: 0.35, py: -1.5 };

export const SWINGS: Record<string, Swing> = {
  slashRL: {
    wind: { waistY: -0.6, chestY: -0.75, chestX: -0.04, waistX: 0.08, yaw: -0.4, pitch: -0.1, rx: -2.3, ry: -0.85, re: -0.9, rw: 0.9, rwy: -1.5, lx: -0.5, lz: 0.4, le: -0.9, ...L, Lz: 2.6, Rz: -2.6, py: -1.9, Rp: 0.2 },
    hit: { waistY: 0.6, chestY: 0.72, chestX: 0.4, waistX: 0.2, yaw: 0.6, pitch: 0.3, roll: -0.12, chestZ: -0.34, rx: -0.8, ry: 0.95, re: -0.1, rw: 1.45, rwy: -1.5, lx: 1.0, lz: 0.85, le: -0.4, ...L, Lz: -3.7, Rz: 3.4, Lp: 1.1, Rp: 0, py: -3.1 },
  },
  slashLR: {
    wind: { waistY: 0.6, chestY: 0.7, chestX: 0.5, waistX: 0.3, yaw: 0.4, pitch: 0.12, rx: -0.75, ry: 0.95, re: -1.5, rw: 0.7, rwy: 1.5, lx: 0.5, lz: 0.5, le: -0.7, ...L, Lz: -1.9, Rz: 2.4, Lp: 0.6, Rp: 0, py: -3.4 },
    hit: { waistY: -0.6, chestY: -0.75, chestX: 0.06, waistX: -0.04, yaw: -0.7, pitch: 0.14, roll: 0.1, chestZ: 0.3, rx: -2.2, ry: -0.85, re: -0.1, rw: 1.45, rwy: 1.5, lx: -0.9, lz: 0.75, le: -0.8, ...L, Lz: 3.5, Rz: -3.6, Rp: 1.1, py: -2.6 },
  },
  overhead: {
    wind: { waistX: -0.3, chestX: -0.52, chestY: -0.25, headX: 0.45, pitch: -0.16, rx: -2.95, ry: 0.1, re: -0.8, rw: 0.4, rwy: 0, lx: -1.9, lz: 0.2, le: -1.0, ...L, py: -0.5, Lz: 1.6, Rz: -1.6, Lp: -0.2, Rp: 0.9 },
    hit: { waistX: 0.45, chestX: 0.6, chestY: 0.15, headX: -0.7, rx: -0.75, ry: 0.15, re: -0.08, rw: 1.35, rwy: 0, lx: 1.0, lz: 0.7, le: -0.4, ...L, py: -3.6, Lz: 3.7, Rz: -3.6, Rp: 1.1, pitch: 0.24 },
  },
  thrust: {
    wind: { waistY: -0.6, chestY: -0.6, chestX: 0.1, rx: 0.55, ry: -0.25, re: -2.0, rw: 1.45, rwy: 0, lx: -1.3, lz: 0.1, le: -0.5, ...L, Lz: 1.2, Rz: -1.6 },
    hit: { waistY: 0.55, chestY: 0.55, chestX: 0.15, pitch: 0.22, rx: -1.62, ry: -0.35, re: -0.02, rw: 1.55, rwy: 0, lx: 0.9, lz: 0.4, le: -0.6, ...L, Lz: 3.1, Rz: -2.9, Rp: 0.7, py: -2 },
  },
  upper: {
    wind: { waistY: -0.4, chestY: -0.5, chestX: 0.5, waistX: 0.3, rx: 0.5, ry: -0.3, re: -0.3, rw: 1.3, rwy: -3.1, lx: 0.2, lz: 0.6, le: -1.0, ...L, py: -3.1, Lz: 2.0, Rz: -1.7 },
    hit: { waistY: 0.4, chestY: 0.45, chestX: -0.42, waistX: -0.2, headX: 0.1, rx: -2.8, ry: 0.2, re: -0.05, rw: 1.4, rwy: -3.1, lx: 0.9, lz: 0.6, le: -0.3, ...L, py: 0.2, Lz: 1.0, Rz: -1.4, Rp: 0.7 },
  },
  passing: {
    wind: { waistY: -0.5, chestY: -0.6, chestX: 0.3, pitch: 0.24, rx: -2.5, ry: -0.8, re: -0.7, rw: 1.2, rwy: -1.5, lx: 0.6, lz: 0.6, le: -0.6, ...L, py: -1.9 },
    hit: { waistY: 0.6, chestY: 0.7, chestX: 0.3, pitch: 0.4, yaw: 0.3, chestZ: -0.2, rx: -0.6, ry: 0.8, re: -0.05, rw: 1.5, rwy: -1.5, lx: 0.9, lz: 0.9, le: -0.2, ...L, py: -2.4, Lz: 3.2, Rz: -3.4, Rp: 0.8 },
  },
  punch: {
    wind: { waistY: -0.5, chestY: -0.6, rx: 0.7, ry: -0.2, re: -1.9, rw: 0, lx: -0.9, lz: 0.3, le: -1.2, ...L },
    hit: { waistY: 0.5, chestY: 0.6, chestX: 0.2, rx: -1.5, ry: -0.3, re: -0.05, rw: 0, lx: 0.6, lz: 0.4, le: -1.3, ...L, Lz: 2.8, Rz: -2.5 },
  },
  hook: {
    wind: { waistY: 0.5, chestY: 0.6, lx: 0.4, ly: 0.4, lz: 0.6, le: -1.5, rx: -0.5, re: -1.2, rz: 0.4, ...L },
    hit: { waistY: -0.5, chestY: -0.7, chestX: 0.2, lx: -1.4, ly: -0.7, lz: 0, le: -0.3, rx: 0.5, re: -1.2, rz: 0.5, ...L, Rz: 2.4, Lz: -2 },
  },
  tackle: {
    wind: { waistY: -0.3, chestY: -0.3, chestX: 0.3, pitch: 0.2, lx: -0.6, lz: 0.2, le: -1.8, rx: 0.3, rz: 0.3, re: -1.2, ...L, py: -2.4 },
    hit: { waistY: -0.7, chestY: -0.7, chestX: 0.3, pitch: 0.42, roll: 0.1, lx: -0.7, lz: 0.4, le: -1.9, rx: 0.8, rz: 0.4, re: -0.8, ...L, py: -2.2, Lz: 3, Rz: -3.2, Rp: 0.7 },
  },
  shove: {
    wind: { waistX: -0.15, chestX: -0.25, pitch: -0.1, rx: 0.3, rz: 0.2, re: -2.1, lx: 0.3, lz: 0.2, le: -2.1, ...L, Lz: 1.4, Rz: -2.4, py: -2.6 },
    hit: { waistX: 0.3, chestX: 0.4, pitch: 0.34, headX: -0.5, rx: -1.7, rz: 0.12, re: -0.12, lx: -1.7, lz: 0.12, le: -0.12, ...L, Lz: 3.6, Rz: -3.6, Rp: 1, py: -2.6 },
  },
  butt: {
    wind: { waistX: -0.2, chestX: -0.3, headX: 0.2, rx: 0.4, rz: 0.5, re: -1.1, lx: 0.4, lz: 0.5, le: -1.1, ...L, Lz: 1.4, Rz: -1.8, py: -2.2 },
    hit: { waistX: 0.4, chestX: 0.5, pitch: 0.5, headX: -0.6, rx: 0.9, rz: 0.6, re: -0.5, lx: 0.9, lz: 0.6, le: -0.5, ...L, Lz: 2.6, Rz: -3.6, Rp: 1, py: -2.4 },
  },
  lariat: {
    wind: { waistY: 0.6, chestY: 0.7, lx: -1.4, ly: 1.2, lz: 0.2, le: -0.1, rx: -1.4, ry: -1.2, re: -0.1, ...L },
    hit: { waistY: -0.6, chestY: -0.6, lx: -1.5, ly: 0.9, le: 0, rx: -1.5, ry: -0.9, re: 0, ...L },
    spin: 1,
  },
  stomp: {
    wind: { chestX: -0.2, lx: 0.3, lz: 0.7, le: -0.9, rx: 0.3, rz: 0.7, re: -0.9, Lx: 0.4, Lz: -0.5, Rx: 0.2, Rz: 2.4, Ry: 4.2, Rp: -0.4, py: -0.6 },
    hit: { chestX: 0.4, waistX: 0.2, pitch: 0.15, lx: 0.6, lz: 0.9, le: -0.5, rx: 0.6, rz: 0.9, re: -0.5, Lx: 0.5, Lz: -1.6, Rx: 0.2, Rz: 3.2, Ry: 0, Rp: 0, py: -2.2 },
  },
  kick: {
    wind: { chestX: 0.2, yaw: -0.3, lx: 0.4, lz: 0.6, le: -1, rx: 0.3, rz: 0.6, re: -1.2, Lx: 0.4, Lz: 0.4, Rx: 0.2, Rz: -2.2, Ry: 2.2, Rp: 0.9, py: -0.8 },
    hit: { chestX: -0.35, yaw: 0.3, pitch: -0.25, lx: 0.9, lz: 0.6, le: -0.4, rx: 0.9, rz: 0.7, re: -0.6, Lx: 0.4, Lz: -0.6, Rx: 0.1, Rz: 6.0, Ry: 6.6, Rp: -0.6, py: -0.2 },
  },
};

export const MOVES: Record<string, string[]> = {
  "halyard.n": ["slashRL", "slashLR", "overhead"], "halyard.f": ["thrust", "thrust"], "halyard.s": ["slashLR", "upper"], "halyard.b": ["upper"], "halyard.d": ["passing"],
  "cutwater.n": ["slashRL", "slashLR", "slashRL", "overhead"], "cutwater.f": ["thrust", "thrust", "upper"], "cutwater.s": ["slashLR", "slashRL", "upper"], "cutwater.b": ["upper"], "cutwater.d": ["passing"],
  "bollard.n": ["hook", "shove"], "bollard.f": ["tackle"], "bollard.s": ["lariat"], "bollard.b": ["stomp"], "bollard.d": ["tackle"],
  "fresnel.n": ["punch", "kick"], "fresnel.f": ["kick"], "fresnel.s": ["lariat"], "fresnel.b": ["kick"], "fresnel.d": ["kick"],
  "fid.n": ["slashRL", "slashLR", "thrust", "overhead"], "fid.f": ["thrust", "thrust"], "fid.s": ["slashLR", "upper"], "fid.b": ["upper"], "fid.d": ["passing"],
  "sextant.n": ["slashRL", "slashLR", "overhead"], "sextant.f": ["thrust"], "sextant.s": ["slashLR", "upper"], "sextant.b": ["upper"], "sextant.d": ["passing"],
  "harpoon.n": ["thrust", "slashRL", "overhead"], "harpoon.f": ["thrust"], "harpoon.s": ["slashLR", "slashRL"], "harpoon.b": ["upper"], "harpoon.d": ["thrust"],
  "fender.n": ["punch", "hook", "punch"], "fender.f": ["shove"], "fender.s": ["lariat"], "fender.b": ["stomp"], "fender.d": ["tackle"],
  "foghorn.n": ["hook", "stomp"], "foghorn.f": ["kick"], "foghorn.s": ["lariat"], "foghorn.b": ["stomp"], "foghorn.d": ["tackle"],
  "limpet.n": ["hook", "punch"], "limpet.f": ["butt"], "limpet.s": ["lariat"], "limpet.b": ["stomp"], "limpet.d": ["butt"],
  "semaphore.n": ["slashRL", "slashLR", "overhead"], "semaphore.f": ["thrust"], "semaphore.s": ["slashLR"], "semaphore.b": ["upper"], "semaphore.d": ["passing"],
  "kedge.n": ["punch", "kick"], "kedge.f": ["punch"], "kedge.s": ["lariat"], "kedge.b": ["kick"], "kedge.d": ["kick"],
};

export interface ActPose {
  ready: Part;
  fire?: Part;
  aim?: "R" | "L" | "both" | "body";
  swing?: string;
  kick?: number;
  legs?: "brace" | "wide" | "kneel" | "charge" | "leap" | "none";
  loose?: boolean;
  point?: boolean;
}

const holdL: Part = { lx: -0.9, ly: -0.55, lz: 0, le: -1.05 };

export const ACTS: Record<string, ActPose> = {
  "halyard.main": { ready: { lx: 0.25, lz: 0.4, le: -0.7 }, aim: "R", kick: 1, legs: "none" },
  "halyard.sub": { ready: { sail: 1, sailUp: 0.5, chestX: -0.18, rx: 0.4, rz: 0.7, re: -0.5, lx: 0.4, lz: 0.7, le: -0.5 }, fire: { sail: 0.2, sailUp: 0, chestX: 0.3 }, legs: "brace" },
  "halyard.spshot": { ready: { ...holdL, sail: 0.7, sailBack: 0.3 }, aim: "R", kick: 0.25, legs: "kneel" },
  "halyard.cs": { ready: { ...holdL, sail: 0.35 }, aim: "R", kick: 2.4, legs: "brace" },
  "halyard.cm": { ready: { chestX: 0.35, waistX: 0.2, headX: -0.2, rx: -0.4, re: -1.6, lx: -0.4, le: -1.6, sail: -0.1 }, fire: { chestX: -0.3, rx: 0.4, rz: 1.0, re: -0.3, lx: 0.4, lz: 1.0, le: -0.3, sail: 1.15, sailUp: 0.7 }, legs: "brace" },
  "halyard.spmelee": { ready: {}, swing: "overhead", legs: "leap" },
  "halyard.super": { ready: { ...holdL, sail: 1.25, sailUp: 0.6, chestX: 0.1 }, aim: "R", kick: 0.35, legs: "kneel" },
  "cutwater.main": { ready: { rx: 0.35, rz: 0.4, re: -0.6 }, aim: "L", kick: 1.4, legs: "none" },
  "cutwater.sub": { ready: { rx: 0.4, rz: 0.4, re: -0.8 }, aim: "L", kick: 1.2, legs: "brace" },
  "cutwater.spshot": { ready: { waistY: -0.6, chestY: -0.7, rx: -1.0, ry: -1.3, re: -0.8, rw: 0.8, rwy: -1.5, lx: -0.6, lz: 0.4, le: -0.8 }, fire: { waistY: 0.6, chestY: 0.7, rx: -1.4, ry: 0.4, re: 0, rw: 0.2, rwy: -1.5, lx: 0.7, lz: 0.6 }, legs: "brace", loose: true },
  "cutwater.spmelee": { ready: { waistY: -0.65, chestY: -0.6, chestX: 0.32, pitch: 0.35, lx: -0.95, ly: 0.15, lz: 0.3, le: -1.5, rx: 0.8, rz: 0.4, re: -0.4, rw: 0.9 }, legs: "charge" },
  "cutwater.cs": { ready: { waistX: 0.1, chestX: 0.15 }, aim: "both", kick: 2.2, legs: "brace" },
  "cutwater.cm": { ready: {}, swing: "overhead", legs: "charge" },
  "cutwater.super": { ready: {}, swing: "slashRL", legs: "charge" },
  "bollard.main": { ready: { chestX: 0.16, waistX: 0.1, lx: -0.5, le: -0.9, rx: -0.5, re: -0.9 }, aim: "body", kick: 2.6, legs: "wide" },
  "bollard.sub": { ready: { waistX: -0.12, chestX: -0.28, waistY: 0.35, chestY: 0.4, headY: -0.6, lx: -1.5, lz: 1.0, le: -0.3, rx: 0.5, rz: 0.7, re: -1.0, pack: 1, py: 0.8 }, fire: { waistX: 0.1, chestX: 0.1, waistY: -0.3, chestY: -0.3, headY: 0.5, lx: 0.6, lz: 0.8, le: -0.6, rx: -1.2, rz: 1.0, re: -0.3, pack: 1, py: 0.4 }, kick: 1.6, legs: "none" },
  "bollard.spshot": { ready: { chestX: 0.34, waistX: 0.2, headX: -0.25, lx: -0.6, lz: 0.4, le: -0.8, rx: -0.6, rz: 0.4, re: -0.8, pack: 1 }, legs: "kneel" },
  "bollard.spmelee": { ready: { chestX: -0.2, rx: -2.2, re: -0.4, lx: -2.2, le: -0.4 }, fire: { chestX: 0.5, waistX: 0.2, rx: -0.9, re: -0.1, lx: -0.9, le: -0.1 }, legs: "brace" },
  "bollard.cs": { ready: { lx: -0.8, lz: 0.5, le: -1.0, rx: -0.8, rz: 0.5, re: -1.0 }, aim: "body", kick: 0.7, legs: "kneel" },
  "bollard.super": { ready: { lx: -0.4, lz: 0.9, le: -0.8, rx: -0.4, rz: 0.9, re: -0.8, pack: 1 }, aim: "body", kick: 0.5, legs: "kneel" },
  "kedge.main.a": { ready: { lx: 0.2, lz: 0.4, le: -0.8 }, aim: "R", kick: 0.4, legs: "none" },
  "kedge.main.b": { ready: { ...holdL }, aim: "R", kick: 2, legs: "brace" },
  "kedge.sub.a": { ready: { chestX: 0.2, lx: -0.3, le: -1.4, rx: 0.3 }, fire: { chestX: -0.15, lx: -1.5, lz: 0.6, le: -0.2 }, legs: "brace" },
  "kedge.sub.b": { ready: { chestX: 0.15 }, aim: "both", kick: 2, legs: "brace" },
  "kedge.spshot": { ready: { waistY: 0.4, chestY: 0.4, lx: 0.4, le: -1.4 }, fire: { waistY: -0.3, chestY: -0.4, lx: -1.6, ly: 0.2, lz: 0.2, le: 0 }, legs: "brace" },
  "kedge.spmelee": { ready: { chestX: 0.25, rx: -0.6, re: -1.6, lx: -0.6, le: -1.6, pack: 1 }, legs: "brace" },
  "kedge.cs": { ready: { chestX: 0.1, lx: -0.5, le: -1.5 }, fire: { chestX: -0.2, lx: -2.6, lz: 0.3, le: -0.2 }, legs: "none" },
  "kedge.super": { ready: { chestX: 0.2, lx: -0.5, le: -1.5, rx: -0.5, re: -1.5 }, fire: { chestX: -0.3, lx: -2.6, lz: 0.5, le: -0.1, rx: -0.3, rz: 0.9 }, legs: "brace" },
  "fresnel.main": { ready: { lx: 0.2, lz: 0.42, le: -0.8 }, aim: "R", kick: 1, legs: "none" },
  "fresnel.sub": { ready: { waistY: 0.2, chestX: 0.2, lx: -0.7, lz: 0.1, le: -1.6, rx: -0.4, re: -1.4 }, fire: { waistY: -0.1, chestX: -0.22, lx: -1.0, lz: 1.35, le: -0.1, rx: -0.5, rz: 1.2, re: -0.5 }, legs: "brace" },
  "fresnel.spshot": { ready: { ...holdL, chestX: -0.14 }, aim: "R", kick: 1.2, legs: "kneel" },
  "fresnel.spmelee": { ready: { chestX: 0.4, waistX: 0.25, headX: -0.2, lx: -0.6, le: -1.9, rx: 0.3, re: -1.2 }, fire: { chestX: -0.35, waistX: -0.1, lx: -1.6, lz: 0.1, le: -0.05, rx: 0.5, rz: 0.7 }, legs: "brace" },
  "fresnel.cs": { ready: { ...holdL }, aim: "R", kick: 2.2, legs: "brace" },
  "fresnel.super": { ready: { ...holdL, chestX: 0.08 }, aim: "R", kick: 0.35, legs: "kneel" },
  "fid.main": { ready: { rx: 0.35, rz: 0.4, re: -0.6 }, aim: "L", kick: 0.8, legs: "none" },
  "fid.sub": { ready: { rx: 0.4, rz: 0.5, re: -0.8 }, aim: "L", kick: 1.2, legs: "brace" },
  "fid.spshot": { ready: { chestX: 0.45, waistX: 0.3, chestY: 0.3, lx: 0.5, lz: 0.2, le: -1.7, headX: -0.3 }, fire: { chestX: -0.25, waistX: -0.1, chestY: -0.4, lx: -2.4, lz: 0.9, le: -0.1 }, legs: "charge" },
  "fid.spmelee": { ready: { chestX: 0.3, waistX: 0.2, pitch: 0.3, headX: -0.4, lx: 0.9, lz: 0.5, le: -0.4 }, legs: "charge" },
  "fid.cs": { ready: { lx: 0.6, lz: 0.6, le: -0.8 }, aim: "R", kick: 1.4, legs: "brace", point: true },
  "fid.super": { ready: {}, swing: "slashRL", legs: "charge" },
  "sextant.main": { ready: { lx: 0.25, lz: 0.4, le: -0.7 }, aim: "R", kick: 1, legs: "none" },
  "sextant.sub": { ready: { lx: -1.4, lz: 0.5, le: -1.4, pack: 0.5 }, fire: { lx: -2.75, lz: 0.35, le: -0.1, chestX: -0.12, pack: 1 }, legs: "none" },
  "sextant.spshot": { ready: { ...holdL }, aim: "R", kick: 1.8, legs: "brace" },
  "sextant.spmelee": { ready: { chestX: -0.12, lx: 0.6, lz: 0.9, le: -0.4, rx: 0.5, rz: 0.8, re: -0.5, pack: 0.8 }, legs: "leap" },
  "sextant.cs": { ready: { ...holdL }, aim: "R", kick: 2.2, legs: "kneel" },
  "sextant.super": { ready: { chestX: 0.3, lx: -0.5, le: -1.8, rx: -0.5, re: -1.8 }, fire: { chestX: -0.3, lx: -1.9, lz: 1.0, le: -0.15, rx: -1.9, rz: 1.0, re: -0.15, pack: 1.3 }, legs: "brace" },
  "harpoon.main.a": { ready: { rx: 0.3, rz: 0.4, re: -0.6 }, aim: "L", kick: 1.3, legs: "none" },
  "harpoon.main.b": { ready: { waistY: -0.4, chestY: -0.5, chestX: -0.15, rx: -2.9, ry: 0.2, re: -1.5, lx: -1.0, le: -0.5 }, fire: { waistY: 0.3, chestY: 0.45, chestX: 0.3, rx: -1.3, re: -0.1, lx: 0.4, le: -0.9 }, legs: "none", loose: true },
  "harpoon.sub.a": { ready: {}, swing: "slashRL", legs: "charge" },
  "harpoon.sub.b": { ready: { chestX: 0.3, pitch: 0.35, headX: -0.5, lx: -1.7, le: -0.1, rx: 0.6, rz: 0.5, re: -1.0 }, legs: "charge", loose: true },
  "harpoon.spshot": { ready: { waistY: -0.5, chestY: -0.6, chestX: -0.3, waistX: -0.15, rx: -2.8, ry: -0.2, rz: 0.4, re: -1.3, rw: 0.2, lx: -1.5, lz: 0.1, le: -0.1 }, fire: { waistY: 0.5, chestY: 0.6, chestX: 0.5, waistX: 0.3, headX: -0.5, rx: -0.9, re: -0.05, lx: 0.9, lz: 0.5, le: -0.7 }, legs: "charge", loose: true },
  "harpoon.spmelee": { ready: { chestX: -0.15, lx: -1.3, lz: 0.2, le: -0.5, rx: -1.2, re: -0.6 }, fire: { chestX: 0.1, lx: 0.2, lz: 0.5, le: -1.5, rx: 0.5, re: -1.4 }, legs: "charge", loose: true },
  "harpoon.cs": { ready: { rx: 0.3, rz: 0.4, re: -0.6 }, aim: "L", kick: 2.4, legs: "brace" },
  "harpoon.super": { ready: {}, swing: "overhead", legs: "leap" },
  "fender.main": { ready: { rx: 0.35, rz: 0.4, re: -1.0 }, aim: "L", kick: 1.6, legs: "none" },
  "fender.sub": { ready: { chestX: 0.3, lx: -1.0, lz: 0.05, ly: -0.5, le: -1.5, rx: -1.0, rz: 0.05, ry: 0.5, re: -1.5 }, fire: { chestX: -0.2, lx: -1.2, lz: 1.3, le: -0.2, rx: -1.2, rz: 1.3, re: -0.2 }, legs: "brace" },
  "fender.spshot": { ready: { chestX: -0.3, waistX: -0.15, lx: -2.7, lz: 0.4, le: -0.6, rx: -2.7, rz: 0.4, re: -0.6 }, fire: { chestX: 0.4, waistX: 0.2, headX: -0.4, lx: -1.2, lz: 0.3, le: -0.1, rx: -1.2, rz: 0.3, re: -0.1 }, legs: "brace" },
  "fender.spmelee": { ready: { waistX: 0.12, chestX: 0.2, headX: -0.25, lx: -1.15, ly: -0.25, lz: 0.2, le: -1.35, rx: -1.15, ry: 0.25, rz: 0.2, re: -1.35 }, legs: "kneel" },
  "fender.cs": { ready: {}, swing: "tackle", legs: "charge" },
  "fender.back": { ready: {}, swing: "punch", legs: "charge" },
  "fender.super": { ready: { chestX: 0.2, lx: -1.2, lz: 0.5, le: -1.0, rx: -1.2, rz: 0.5, re: -1.0 }, aim: "both", kick: 0.6, legs: "kneel" },
  "foghorn.main": { ready: { lx: 0.15, lz: 0.4, le: -0.8 }, aim: "R", kick: 1.5, legs: "none" },
  "foghorn.sub": { ready: { chestX: 0.45, waistX: 0.25, headX: -0.3, rx: 0.2, rz: 0.5, re: -1, lx: 0.2, lz: 0.5, le: -1 }, fire: { chestX: -0.2, waistX: -0.1, rx: 0.5, rz: 0.9, re: -0.3, lx: 0.5, lz: 0.9, le: -0.3 }, legs: "brace" },
  "foghorn.spshot": { ready: { waistX: -0.2, chestX: -0.35, headX: 0.2, lx: -0.4, lz: 0.6, le: -1.2, rx: 0.3, rz: 0.5, re: -1.0 }, fire: { waistX: 0.18, chestX: 0.2, headX: -0.3, lx: 0.5, lz: 0.7, le: -0.6, rx: 0.5, rz: 0.6, re: -0.7 }, kick: 2.6, legs: "brace" },
  "foghorn.spmelee": { ready: { chestX: 0.5, waistX: 0.3, headX: -0.1, rx: -0.6, re: -1.7, lx: -0.6, le: -1.7 }, fire: { chestX: -0.35, waistX: -0.15, rx: 0.2, rz: 1.2, re: -0.2, lx: 0.2, lz: 1.2, le: -0.2 }, legs: "kneel" },
  "foghorn.cs": { ready: { waistX: 0.1, chestX: 0.12, lx: 0.4, lz: 0.6, le: -0.7, rx: 0.4, rz: 0.5, re: -0.8 }, kick: 1.8, legs: "brace" },
  "foghorn.super": { ready: { waistX: 0.14, chestX: 0.16, headX: -0.3, lx: 0.3, lz: 0.9, le: -0.8, rx: 0.3, rz: 0.8, re: -0.8 }, kick: 1.3, legs: "kneel" },
  "limpet.main": { ready: { chestX: -0.22, waistX: -0.12, headX: 0.2, py: 0.7 }, aim: "both", kick: 1.6, legs: "none" },
  "limpet.sub": { ready: { chestX: -0.1, waistY: -0.5, chestY: -0.5, headY: 0.7, lx: -2.4, lz: 0.6, le: -0.8, rx: 0.4, rz: 0.6, re: -0.9 }, fire: { chestX: 0.45, waistX: 0.25, waistY: 0.5, chestY: 0.55, headX: -0.4, headY: -0.7, lx: -1.1, lz: 0.9, le: -0.05, rx: 0.7, rz: 0.8, re: -0.4 }, legs: "charge" },
  "limpet.spshot": { ready: { chestX: 0.75, waistX: 0.45, headX: -0.9, lx: -1.0, lz: 0.7, le: -0.1, rx: -1.0, rz: 0.7, re: -0.1, pack: 0.6 }, kick: 2.2, legs: "wide" },
  "limpet.spmelee": { ready: { chestX: 0.45, waistX: 0.4, headX: -0.2, lx: -0.5, lz: 0.1, le: -1.5, rx: -0.5, rz: 0.1, re: -1.5, pack: 1 }, legs: "kneel" },
  "limpet.cs": { ready: { chestX: 0.1, lx: -1.6, le: -1.1, rx: -1.6, re: -1.1 }, fire: { chestX: 0.5, waistX: 0.35, headX: -0.4, lx: -0.8, le: -0.1, rx: -0.8, re: -0.1 }, legs: "kneel" },
  "limpet.super": { ready: { chestX: 0.4, waistX: 0.3, headX: -0.6, lx: 0.4, lz: 1.0, le: -0.4, rx: 0.4, rz: 1.0, re: -0.4 }, kick: 0.8, legs: "kneel" },
  "semaphore.main": { ready: { lx: 0.5, lz: 0.6, le: -0.5 }, aim: "R", kick: 0.9, legs: "none", point: true },
  "semaphore.sub": { ready: { chestX: -0.2, rx: -2.9, rz: 0.15, re: -0.1, rw: 1.4, lx: 0.2, lz: 0.9, le: -0.1 }, fire: { chestX: 0.25, waistY: 0.2, rx: -1.3, rz: 0.1, re: -0.05, rw: 1.2, lx: 0.5, lz: 0.9 }, legs: "brace", loose: true },
  "semaphore.spshot": { ready: { chestX: -0.1, rx: -2.7, rz: 0.55, re: -0.1, rw: 1.4, lx: -2.7, lz: 0.55, le: -0.1, lw: 1.4, lwy: 0 }, fire: { chestX: -0.15, rx: -0.2, rz: 1.45, re: -0.05, rw: 1.4, lx: -2.7, lz: 0.3, le: -0.1, lw: 1.4, lwy: 0 }, legs: "none", loose: true },
  "semaphore.spmelee": { ready: { chestX: 0.2, pitch: 0.2, headX: -0.3, rx: -0.5, rz: 1.1, re: -0.2, rw: 1.2, lx: -0.5, lz: 1.1, le: -0.2, lw: 1.2, lwy: 0 }, legs: "charge", loose: true },
  "semaphore.cs": { ready: { chestX: -0.25, rx: -2.8, rz: 0.4, re: -0.1, rw: 1.4, lx: -2.8, lz: 0.4, le: -0.1, lw: 1.4, lwy: 0 }, fire: { chestX: 0.3, waistX: 0.1, rx: -1.0, rz: 0.9, re: 0, rw: 1.3, lx: -1.0, lz: 0.9, le: 0, lw: 1.3, lwy: 0 }, legs: "brace", loose: true },
  "semaphore.super": { ready: { chestX: -0.2, rx: -2.9, rz: 0.3, re: 0, rw: 1.4, lx: -2.9, lz: 0.3, le: 0, lw: 1.4, lwy: 0 }, fire: { chestX: 0.1, rx: -1.5, rz: 0.9, re: 0, rw: 1.4, lx: -1.5, lz: 0.9, le: 0, lw: 1.4, lwy: 0 }, legs: "kneel", loose: true },
};

export type Form = "dash" | "rise" | "fall" | "step" | "land" | "guard";
export interface Wield {
  reach: number;
  always: boolean;
  keel?: Partial<Record<"rest" | "trail" | "side" | "guard", Hold>>;
}

export interface Style {
  swap?: boolean;
  fold?: number;
  glide?: "ski" | "ball" | "dart" | "sail";
  knee?: number;
  wield?: Wield;
  forms?: Partial<Record<Form, Part>>;
  carry: Part;
  rest: Part;
  stance: number;
  lean: number;
  heavy: number;
  stride: number;
  dive: number;
  hover: boolean;
  aimWrist: number;
  gunBody: boolean;
}

export const STYLES: Record<string, Style> = {
  halyard: { forms: { land: { rx: -0.55, re: -0.35 } }, carry: { rx: -0.1, rz: 0.24, re: -1.25, rw: 0.1, lx: 0.12, lz: 0.24, le: -0.55, gun: 1, blade: 0, rg: 1, lg: 0.35 }, rest: { yaw: -0.42, waistY: 0.1, chestY: 0.22, Lx: 0.75, Lz: 1.75, Rx: 0.85, Rz: -1.55, Rk: 0.75, Lk: 0.05, py: -0.75, sail: 0.12, sailL: 0.42, sailUp: 0.12, chestX: -0.04 }, stance: 0.55, lean: 0.05, heavy: 1, dive: 1, stride: 13, hover: false, aimWrist: 0, gunBody: false, swap: true, wield: { reach: 6.1, always: false } },
  cutwater: { carry: { rx: 0.24, rz: 0.42, re: -0.66, rw: -0.62, rwy: -3.0, lx: -0.12, lz: 0.42, le: -0.95, gun: 1, blade: 1, rg: 1, lg: 0.6, chestX: 0.14, waistX: 0.1 }, rest: { yaw: -0.5, waistY: 0.05, chestY: 0.12, waistX: 0.14, chestX: 0.2, Lx: 1.25, Lz: 2.35, Rx: 1.35, Rz: -2.0, Lk: 0.1, Rk: 0.8, py: -1.85, lx: -0.35, lz: 0.5, le: -1.05 }, stance: 0.95, lean: 0.12, heavy: 0.92, dive: 0.94, stride: 13, hover: false, aimWrist: -1.35, gunBody: false, wield: { reach: 6.6, always: true } },
  bollard: { glide: "ski", carry: { rx: -0.2, rz: 0.42, re: -0.75, lx: -0.2, lz: 0.42, le: -0.75, gun: 1, blade: 1, rg: 0.8, lg: 0.8 }, rest: { Lx: 1.35, Rx: 1.35, Lz: 0.75, Rz: -0.55, Lk: 0.32, Rk: 0.32, py: -1.05, chestX: 0.06, rx: 0.12, lx: 0.12, rz: 0.55, lz: 0.55, re: -0.95, le: -0.95, aimP: 0.12 }, knee: 1.7, stance: 0.9, lean: 0.08, heavy: 0.72, dive: 0.62, stride: 11, hover: true, aimWrist: 0, gunBody: true },
  kedge: { glide: "dart", forms: { land: { rx: -0.5, re: -0.5 } }, carry: { rx: -0.42, rz: 0.2, re: -1.15, rw: 0.2, lx: 0.05, lz: 0.3, le: -0.75, gun: 1, blade: 0, rg: 1, lg: 0.5 }, rest: { yaw: 0.3, waistX: 0.16, chestX: 0.26, waistY: -0.08, chestY: -0.16, Lx: 0.85, Lz: -0.9, Rx: 0.7, Rz: 1.0, Lk: 0.5, Rk: 0.1, py: -1.1, rx: -0.42, rz: 0.12, re: -1.05, rw: 0.35, hold: 1 }, stance: 0.8, lean: 0.06, heavy: 1.12, dive: 0.74, stride: 11, hover: false, aimWrist: 0, gunBody: false },
  fresnel: { glide: "sail",
    carry: { rx: -0.05, rz: 0.26, re: -1.2, rw: 0.1, lx: 0.1, lz: 0.26, le: -0.6, gun: 1, rg: 1, lg: 0.4 },
    rest: { yaw: -0.3, waistY: 0.05, chestY: 0.14, chestX: -0.08, Lx: 0.6, Lz: 1.2, Rx: 0.7, Rz: -1.1, Rk: 0.6, Lk: 0.05, py: -0.5, rx: -0.3, re: -1.5, lx: 0.2, lz: 0.32, le: -0.3 },
    forms: { dash: { chestX: -0.1, lx: 0.5, lz: 0.25 }, rise: { chestX: -0.14, lz: 0.3 }, land: { lx: -0.4, lz: 0.4, rx: -0.75, re: -0.35, chestX: -0.2 }, step: { chestX: -0.1 } },
    stance: 0.5, lean: 0.02, heavy: 0.94, dive: 0.8, stride: 13, hover: false, aimWrist: 0, gunBody: false,
  },
  fid: { glide: "dart",
    carry: { rx: 0.1, rz: 0.34, re: -0.8, lx: -0.1, lz: 0.32, le: -0.95, gun: 1, blade: 1, rg: 1, lg: 0.5, chestX: 0.08 },
    rest: { yaw: -0.62, waistY: 0.12, chestY: 0.24, waistX: 0.08, chestX: 0.12, Lx: 0.95, Lz: 2.6, Rx: 0.95, Rz: -2.0, Lk: 0.05, Rk: 0.95, py: -1.5, lx: -0.75, lz: 0.2, le: -0.95 },
    forms: { dash: { pitch: 0.1, lx: 0.9, lz: 0.3, le: 0.3 }, rise: { roll: 0.08, Ry: 1.6 }, fall: { Ly: 1.2, Rz: -0.9 }, land: { chestY: 0.5, lx: 1.1, lz: 0.5, Rz: -1.2 }, step: { chestY: 0.3 } },
    stance: 0.5, lean: 0.12, heavy: 1.1, dive: 1.05, stride: 13.5, hover: false, aimWrist: -1.35, gunBody: false,
    wield: { reach: 6.1, always: true, keel: { rest: { h: [-3.9, -0.4, -0.6], d: [-0.22, -0.32, -0.92], e: [0, -1, 0.3] }, trail: { h: [-4.4, -0.2, -1.6], d: [-0.3, 0.12, -0.94], e: [0, -1, 0] }, side: { h: [-4.6, 0.6, 0.4], d: [-0.55, 0.5, -0.66], e: [0, -1, -0.4] } } },
  },
  sextant: { glide: "sail",
    carry: { rx: -0.1, rz: 0.24, re: -1.2, rw: 0.1, lx: 0.1, lz: 0.24, le: -0.6, gun: 1, blade: 0, rg: 1, lg: 0.35 },
    rest: { yaw: 0.36, waistY: -0.08, chestY: -0.16, chestX: -0.05, headX: 0.05, Lx: 0.7, Lz: -1.2, Rx: 0.8, Rz: 1.5, Lk: 0.7, Rk: 0.05, py: -0.6, lx: -0.55, ly: -0.3, lz: 0.1, le: -1.85 },
    forms: { dash: { chestY: 0.12, lx: 0.3 }, rise: { chestX: -0.12, pack: 0.5 }, fall: { pack: 0.35 }, land: { lx: -0.5, le: -0.6, chestZ: 0.12, rx: -0.75, re: -0.3, chestX: -0.15 }, step: { pack: 0.4 } },
    stance: 0.5, lean: 0.04, heavy: 1, dive: 0.86, stride: 13, hover: false, aimWrist: 0, gunBody: false, swap: true, wield: { reach: 6.1, always: false },
  },
  harpoon: {
    carry: { rx: 0.1, rz: 0.38, re: -0.8, lx: 0, lz: 0.4, le: -0.8, gun: 1, blade: 1, rg: 1, lg: 0.6, chestX: 0.08 },
    rest: { yaw: -0.36, waistY: 0.08, chestY: 0.16, chestX: 0.02, Lx: 1.2, Lz: 1.5, Rx: 1.2, Rz: -1.3, Lk: 0.2, Rk: 0.7, py: -0.95, lx: 0.32, lz: 0.62, le: -1.35 },
    forms: { dash: { chestY: 0.14, lx: 0.4 }, rise: { chestX: 0.1, Ly: 0.8 }, fall: { chestX: 0.12, Lz: 0.8 }, land: { chestX: 0.12, lx: -0.6, Lx: 0.4, Rx: 0.4 }, step: { chestX: 0.1 } },
    stance: 0.85, lean: 0.09, heavy: 0.94, dive: 0.96, stride: 13, hover: false, aimWrist: -1.35, gunBody: false,
    wield: { reach: 5.6, always: true, keel: { rest: { h: [-4.6, -0.2, 3.7], d: [-0.08, 0.97, 0.2], e: [0, 0.2, -0.97] }, trail: { h: [-4.4, -1.1, 1.6], d: [0.12, 0.05, 0.99], e: [0, -1, 0] }, side: { h: [-4.7, -0.6, 2.4], d: [0.3, 0.42, 0.86], e: [0, -1, 0.4] }, guard: { h: [-3.0, -0.8, 4.6], d: [0.18, 0.4, 0.9], e: [0, -0.9, 0.4] } } },
  },
  fender: { glide: "ball",
    carry: { rx: 0.0, rz: 0.36, re: -0.7, lx: 0.0, lz: 0.36, le: -0.7, gun: 1, rg: 1.1, lg: 1.1, chestX: 0.06 },
    rest: { yaw: -0.2, Lx: 1.1, Rx: 1.1, Lz: 1.3, Rz: -0.8, Lk: 0.25, Rk: 0.45, py: -0.85, chestX: 0.1, waistX: 0.08, rx: -0.5, rz: 0.42, re: -1.3, lx: -0.75, lz: 0.42, le: -1.25 },
    forms: { dash: { chestX: 0.16, rx: 0.4, lx: 0.4, rz: 0.2, lz: 0.2 }, rise: { rz: 0.4, lz: 0.4 }, fall: { rz: 0.5, lz: 0.5 }, land: { rx: -0.7, lx: -0.7, rz: 0.3, lz: 0.3 }, step: { rz: 0.2, lz: 0.2 } },
    fold: 1.9, stance: 0.7, lean: 0.08, heavy: 0.84, dive: 0.78, stride: 11, hover: false, aimWrist: 0, gunBody: false,
  },
  foghorn: { glide: "ski",
    carry: { rx: -0.05, rz: 0.36, re: -0.95, rw: 0.1, lx: 0.05, lz: 0.4, le: -0.8, gun: 1, rg: 1, lg: 0.6 },
    rest: { yaw: 0.12, chestX: 0.04, waistX: 0.06, chestZ: -0.05, Lx: 1.0, Rx: 1.0, Lz: 0.9, Rz: -0.7, Lk: 0.3, Rk: 0.3, py: -0.7, lx: -0.35, lz: 0.5, le: -1.5, rx: 0.1, rz: 0.42, re: -0.8 },
    forms: { dash: { chestX: -0.12, lx: 0.4 }, rise: { chestX: 0.14, lz: 0.3 }, fall: { lz: 0.4, rz: 0.3 }, land: { chestX: 0.1, lx: -0.6, lz: 0.4, rx: -0.75, re: -0.6 }, step: { chestX: 0.1 } },
    stance: 0.75, lean: 0.03, heavy: 0.76, dive: 0.62, stride: 11.5, hover: false, aimWrist: 0, gunBody: false,
  },
  limpet: { glide: "ball",
    carry: { rx: -0.3, rz: 0.34, re: -0.8, lx: -0.3, lz: 0.34, le: -0.8, gun: 1, rg: 0.8, lg: 0.8 },
    rest: { Lx: 0.9, Rx: 0.9, Lz: 0.6, Rz: -0.5, Lk: 0.45, Rk: 0.45, py: -1.0, chestX: 0.2, waistX: 0.16, headX: -0.3, rx: -0.45, lx: -0.45, rz: 0.4, lz: 0.4, re: -0.85, le: -0.85 },
    forms: { dash: { chestX: 0.2, rx: 0.4, lx: 0.4 }, rise: { rz: 0.4, lz: 0.4, chestX: 0.15 }, fall: { rz: 0.6, lz: 0.6, Ly: 0.6, Ry: 0.6 }, land: { chestX: 0.2, rz: 0.4, lz: 0.4 }, guard: { pack: 0.7 } },
    stance: 0.7, lean: 0.06, heavy: 0.86, dive: 0.6, stride: 9, hover: true, aimWrist: 0, gunBody: false,
  },
  semaphore: { glide: "sail",
    carry: { rx: 0.1, rz: 0.4, re: -0.5, lx: 0.15, lz: 0.42, le: -0.45, lw: -0.7, lwy: 3.0, gun: 1, blade: 1, rg: 1, lg: 1 },
    rest: { yaw: 0.1, waistY: -0.05, chestY: -0.05, chestX: -0.1, waistX: -0.04, Lx: 0.35, Lz: 0.2, Rx: 0.35, Rz: -0.2, Lk: 0.2, Rk: 0.2, py: -0.15, lx: 0.1, lz: 0.42, le: -0.3, lw: 0.9, lwy: 0 },
    forms: { dash: { lz: 1.0, lx: 0.3, chestX: -0.08 }, rise: { lz: 0.7, chestX: -0.1, Ry: 1.2 }, fall: { lz: 0.9, Ly: 1.0 }, land: { lz: 0.8, lx: 0.4 }, step: { lz: 0.6 } },
    stance: 0.4, lean: 0.02, heavy: 1.12, dive: 0.9, stride: 12, hover: false, aimWrist: -1.35, gunBody: false,
    wield: { reach: 6.1, always: true, keel: { rest: { h: [-4.9, -1.2, 1.2], d: [-0.42, 0.88, 0.2], e: [0.9, 0.42, 0] }, trail: { h: [-5.2, -0.4, -0.6], d: [-0.86, -0.1, -0.5], e: [0, -1, 0] }, side: { h: [-5.0, 0.6, 1.2], d: [-0.8, 0.5, 0.3], e: [0, -1, -0.4] } } },
  },
};

export interface Arc {
  tilt: number;
  from: number;
  to: number;
}

export const ARCS: Record<string, Arc> = {
  slashRL: { tilt: 0.98, from: -2.0, to: 1.5 },
  slashLR: { tilt: 0.16, from: 1.8, to: -1.7 },
  overhead: { tilt: 1.45, from: -2.2, to: 1.1 },
  upper: { tilt: 1.35, from: 1.2, to: -2.0 },
  passing: { tilt: 0.8, from: -2.0, to: 1.9 },
};

export interface Hold {
  h: [number, number, number];
  d: [number, number, number];
  e: [number, number, number];
}

export const THRUST: { wind: Hold; hit: Hold } = {
  wind: { h: [-3.9, 0.9, -2.6], d: [0.18, -0.03, 1], e: [0, -1, 0] },
  hit: { h: [-0.7, 1.5, 6.4], d: [0.06, -0.02, 1], e: [0, -1, 0] },
};

export const KEEL: Record<"rest" | "trail" | "side" | "guard", Hold> = {
  guard: { h: [-2.6, -0.6, 5.2], d: [0.2, 0.5, 0.84], e: [0, -0.86, 0.5] },
  rest: { h: [-4.9, -2.3, 1.7], d: [-0.42, -0.36, 0.83], e: [-0.5, -0.8, -0.6] },
  trail: { h: [-5.5, -1.3, -1.5], d: [-0.52, 0.04, -0.86], e: [-0.5, -0.86, 0.1] },
  side: { h: [-5.1, -1.6, 0.6], d: [-0.86, -0.2, -0.46], e: [-0.2, -0.94, 0.2] },
};

for (const { id, base } of CARDS.values()) if (ACTS[base]) ACTS[id] ??= ACTS[base]!;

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
  "bollard.n": ["punch", "hook"], "bollard.f": ["tackle"], "bollard.s": ["lariat"], "bollard.b": ["stomp"], "bollard.d": ["tackle"],
  "kedge.n": ["punch", "kick"], "kedge.f": ["punch"], "kedge.s": ["lariat"], "kedge.b": ["kick"], "kedge.d": ["kick"],
};

export interface ActPose {
  ready: Part;
  fire?: Part;
  aim?: "R" | "L" | "both" | "body";
  swing?: string;
  kick?: number;
  legs?: "brace" | "kneel" | "charge" | "leap" | "none";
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
  "cutwater.spshot": { ready: { waistY: -0.6, chestY: -0.7, rx: -1.0, ry: -1.3, re: -0.8, rw: 0.8, rwy: -1.5, lx: -0.6, lz: 0.4, le: -0.8 }, fire: { waistY: 0.6, chestY: 0.7, rx: -1.4, ry: 0.4, re: 0, rw: 0.2, rwy: -1.5, lx: 0.7, lz: 0.6 }, legs: "brace" },
  "cutwater.spmelee": { ready: { waistY: -0.65, chestY: -0.6, chestX: 0.32, pitch: 0.35, lx: -0.95, ly: 0.15, lz: 0.3, le: -1.5, rx: 0.8, rz: 0.4, re: -0.4, rw: 0.9 }, legs: "charge" },
  "cutwater.cs": { ready: { waistX: 0.1, chestX: 0.15 }, aim: "both", kick: 2.2, legs: "brace" },
  "cutwater.cm": { ready: {}, swing: "overhead", legs: "charge" },
  "cutwater.super": { ready: {}, swing: "slashRL", legs: "charge" },
  "bollard.main": { ready: { chestX: 0.05 }, aim: "body", kick: 0.8, legs: "none" },
  "bollard.sub": { ready: { chestX: 0.45, waistX: 0.2, headX: -0.3, lx: -0.3, lz: 0.6, le: -1.2, rx: -0.3, rz: 0.6, re: -1.2, pack: 1 }, legs: "brace" },
  "bollard.spshot": { ready: { chestX: 0.34, waistX: 0.2, headX: -0.25, lx: -0.6, lz: 0.4, le: -0.8, rx: -0.6, rz: 0.4, re: -0.8, pack: 1 }, legs: "kneel" },
  "bollard.spmelee": { ready: { chestX: -0.2, rx: -2.2, re: -0.4, lx: -2.2, le: -0.4 }, fire: { chestX: 0.5, waistX: 0.2, rx: -0.9, re: -0.1, lx: -0.9, le: -0.1 }, legs: "brace" },
  "bollard.cs": { ready: { lx: -0.8, lz: 0.5, le: -1.0, rx: -0.8, rz: 0.5, re: -1.0 }, aim: "body", kick: 0.3, legs: "kneel" },
  "bollard.super": { ready: { lx: -0.4, lz: 0.9, le: -0.8, rx: -0.4, rz: 0.9, re: -0.8, pack: 1 }, aim: "body", kick: 0.5, legs: "kneel" },
  "kedge.main.a": { ready: { lx: 0.2, lz: 0.4, le: -0.8 }, aim: "R", kick: 0.4, legs: "none" },
  "kedge.main.b": { ready: { ...holdL }, aim: "R", kick: 2, legs: "brace" },
  "kedge.sub.a": { ready: { chestX: 0.2, lx: -0.3, le: -1.4, rx: 0.3 }, fire: { chestX: -0.15, lx: -1.5, lz: 0.6, le: -0.2 }, legs: "none" },
  "kedge.sub.b": { ready: { chestX: 0.15 }, aim: "both", kick: 2, legs: "brace" },
  "kedge.spshot": { ready: { waistY: 0.4, chestY: 0.4, lx: 0.4, le: -1.4 }, fire: { waistY: -0.2, chestY: -0.3, lx: -1.6, ly: 0.2, lz: 0.2, le: 0 }, legs: "none" },
  "kedge.spmelee": { ready: { chestX: 0.25, rx: -0.6, re: -1.6, lx: -0.6, le: -1.6, pack: 1 }, legs: "none" },
  "kedge.cs": { ready: { chestX: 0.1, lx: -0.5, le: -1.5 }, fire: { chestX: -0.2, lx: -2.6, lz: 0.3, le: -0.2 }, legs: "none" },
  "kedge.super": { ready: { chestX: 0.2, lx: -0.5, le: -1.5, rx: -0.5, re: -1.5 }, fire: { chestX: -0.3, lx: -2.6, lz: 0.5, le: -0.1, rx: -0.3, rz: 0.9 }, legs: "brace" },
};

export interface Style {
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
  halyard: { carry: { rx: -0.1, rz: 0.24, re: -1.25, rw: 0.1, lx: 0.12, lz: 0.24, le: -0.55, gun: 1, blade: 0, rg: 1, lg: 0.35 }, rest: { yaw: -0.42, waistY: 0.1, chestY: 0.22, Lx: 0.75, Lz: 1.75, Rx: 0.85, Rz: -1.55, Rk: 0.75, Lk: 0.05, py: -0.75, sail: 0.12, sailL: 0.42, sailUp: 0.12, chestX: -0.04 }, stance: 0.55, lean: 0.05, heavy: 1, dive: 1, stride: 13, hover: false, aimWrist: 0, gunBody: false },
  cutwater: { carry: { rx: 0.24, rz: 0.42, re: -0.66, rw: -0.62, rwy: -3.0, lx: -0.12, lz: 0.42, le: -0.95, gun: 1, blade: 1, rg: 1, lg: 0.6, chestX: 0.14, waistX: 0.1 }, rest: { yaw: -0.5, waistY: 0.05, chestY: 0.12, waistX: 0.14, chestX: 0.2, Lx: 1.25, Lz: 2.35, Rx: 1.35, Rz: -2.0, Lk: 0.1, Rk: 0.8, py: -1.85, lx: -0.35, lz: 0.5, le: -1.05 }, stance: 0.95, lean: 0.12, heavy: 0.92, dive: 0.94, stride: 13, hover: false, aimWrist: -1.35, gunBody: false },
  bollard: { carry: { rx: -0.2, rz: 0.42, re: -0.75, lx: -0.2, lz: 0.42, le: -0.75, gun: 1, blade: 1, rg: 0.8, lg: 0.8 }, rest: { Lx: 1.35, Rx: 1.35, Lz: 0.75, Rz: -0.55, Lk: 0.32, Rk: 0.32, py: -1.05, chestX: 0.06, rx: 0.12, lx: 0.12, rz: 0.55, lz: 0.55, re: -0.95, le: -0.95, aimP: 0.12 }, stance: 0.9, lean: 0.08, heavy: 0.72, dive: 0.62, stride: 11, hover: true, aimWrist: 0, gunBody: true },
  kedge: { carry: { rx: -0.42, rz: 0.2, re: -1.15, rw: 0.2, lx: 0.05, lz: 0.3, le: -0.75, gun: 1, blade: 0, rg: 1, lg: 0.5 }, rest: { yaw: 0.3, waistX: 0.16, chestX: 0.26, waistY: -0.08, chestY: -0.16, Lx: 0.85, Lz: -0.9, Rx: 0.7, Rz: 1.0, Lk: 0.5, Rk: 0.1, py: -1.1, rx: -0.42, rz: 0.12, re: -1.05, rw: 0.35, hold: 1 }, stance: 0.45, lean: 0.06, heavy: 1.12, dive: 0.74, stride: 11, hover: false, aimWrist: 0, gunBody: false },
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
  rest: { h: [-3.5, 0.6, 2.9], d: [-0.12, 0.62, -0.78], e: [0.1, 0.78, 0.62] },
  trail: { h: [-4.9, -1.2, -1.9], d: [-0.42, -0.1, -0.9], e: [0.1, -1, 0.1] },
  side: { h: [-4.8, -0.9, 1.6], d: [-0.9, -0.4, 0.16], e: [0, -1, -0.4] },
};

export const CHANNELS = [
  "py", "pz", "px", "pitch", "roll", "yaw", "tumble", "cart", "spin", "screw", "sink",
  "waistX", "waistY", "waistZ", "chestX", "chestY", "chestZ", "headX", "headY", "headZ",
  "rx", "ry", "rz", "re", "rt", "rw", "rwy", "rg", "rf",
  "lx", "ly", "lz", "le", "lt", "lw", "lwy", "lg", "lf",
  "Lx", "Lz", "Lp", "Lk", "Rx", "Rz", "Rp", "Rk",
  "Lh", "Lb", "La", "Ls", "Lt", "Rh", "Rb", "Ra", "Rs", "Rt",
  "sail", "sailL", "sailUp", "sailBack", "skirt", "heat", "blade", "gun", "aimP", "pack", "hold", "grip", "twirl",
] as const;
export type Channel = (typeof CHANNELS)[number];
export type Pose = Record<Channel, number>;
export type Part = Partial<Pose>;

const REST = Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Pose;
export const zero = (): Pose => ({ ...REST });

export type Arm = readonly [x: number, z: number, e: number, y?: number, w?: number, wy?: number];
export type LegKey = readonly [flex: number, bend: number, ankle?: number, spread?: number, out?: number];

export const armR = ([x, z, e, y = 0, w = 0, wy = 0]: Arm): Part => ({ rx: x, rz: z, re: e, ry: y, rw: w, rwy: wy });
export const armL = ([x, z, e, y = 0, w = 0, wy = 0]: Arm): Part => ({ lx: x, lz: z, le: e, ly: y, lw: w, lwy: wy });
export const legs = ([a, b, c = 0.3, d = 0.1, e = 0.1]: LegKey, [f, g, h = 0.3, i = 0.1, j = 0.1]: LegKey): Part => ({ Lh: a, Lb: b, La: c, Ls: d, Lt: e, Rh: f, Rb: g, Ra: h, Rs: i, Rt: j });
export const feet = (lx: number, lz: number, rx: number, rz: number, lk = 0.15, rk = 0.35, rp = 0, lp = 0): Part => ({ Lx: lx, Lz: lz, Rx: rx, Rz: rz, Lk: lk, Rk: rk, Rp: rp, Lp: lp });

const PAIR = { r: "l", l: "r", R: "L", L: "R" } as const;
const ODD: ReadonlySet<Channel> = new Set(["yaw", "roll", "px", "waistY", "waistZ", "chestY", "chestZ", "headY", "headZ", "ry", "ly", "rwy", "lwy", "sailL"]);
export const flipped = (o: Part): Part => {
  const out: Part = {};
  for (const k in o) {
    const c = k as Channel;
    const side = PAIR[c[0] as keyof typeof PAIR];
    const to = (side && c.length <= 3 ? side + c.slice(1) : c) as Channel;
    out[to] = o[c]! * (ODD.has(c) ? -1 : 1);
  }
  if (o.sailL !== undefined) out.sail = (o.sail ?? 0) + o.sailL;
  return out;
};

export interface Hold {
  h: readonly [number, number, number];
  d: readonly [number, number, number];
  e: readonly [number, number, number];
}
export type HoldName = "rest" | "trail" | "lift" | "side" | "guard" | "plant" | "hang";
export interface Wield {
  reach: number;
  always: boolean;
  keel?: Partial<Record<HoldName, Hold>>;
}

export type Scene = "stand" | "walk" | "dash" | "cruise" | "push" | "rise" | "float" | "reach" | "brake" | "land" | "kneel" | "guard";

export interface Gait {
  bob: number;
  sway: number;
  twist: number;
  arms: number;
  high: number;
}

export interface Style {
  leg: number;
  arm: number;
  stride: number;
  heavy: number;
  hover: boolean;
  gunBody: boolean;
  aimWrist: number;
  gait: Gait;
  knee?: number;
  fold?: number;
  swap?: boolean;
  twin?: boolean;
  curl?: number;
  heel?: number;
  dome?: boolean;
  prop?: number;
  stoop?: number;
  bounce?: number;
  cant?: number;
  grasp?: number;
  sling?: { at: readonly [number, number, number]; turn: readonly [number, number, number] };
  fore?: readonly [number, number, number];
  wield?: Wield;
  carry: Part;
  poses: Record<Scene, Part>;
}

type Scenes = Record<Scene, Part>;

const KNIGHT: Scenes = {
  stand: { yaw: -0.42, waistY: 0.1, chestY: 0.22, chestX: -0.02, py: -0.75, ...feet(0.75, 1.75, 0.85, -1.55, 0.05, 0.75) },
  walk: { pitch: 0.1, chestX: 0.02, py: -0.55, ...feet(0.4, 0, 0.4, 0, 0.08, 0.12) },
  dash: { pitch: 1.0, waistX: -0.1, chestX: -0.22, chestY: -0.08, headX: -0.62, ...legs([0.22, 1.5, 0.7, 0.12], [-0.3, 0.22, 0.95, 0.14]), ...armR([-0.3, 0.3, -1.7]), ...armL([0.75, 0.3, -0.35]) },
  cruise: { pitch: 0.76, waistX: -0.06, chestX: -0.16, chestY: -0.14, headX: -0.5, ...legs([0.62, 1.3, 0.55, 0.12], [-0.2, 0.5, 0.9, 0.14]), ...armR([-0.35, 0.3, -1.7]), ...armL([0.55, 0.32, -0.5]) },
  push: { chestX: -0.24, headX: -0.1, ...legs([0.05, 0.14, 0.95, 0.1], [-0.12, 0.2, 1.05, 0.12]), ...armR([0.4, 0.24, -0.5]), ...armL([0.45, 0.28, -0.25]) },
  rise: { pitch: 0.06, chestX: -0.14, headX: 0.02, ...legs([0.92, 1.35, 0.5, 0.12], [0.02, 0.5, 0.75, 0.14]), ...armR([0.2, 0.36, -0.95]), ...armL([0.3, 0.44, -0.5]) },
  float: { pitch: 0.1, chestX: 0.1, headX: 0.06, ...legs([0.55, 1.0, 0.4, 0.16], [-0.12, 0.85, 0.6, 0.18]), ...armR([-0.35, 0.66, -0.95]), ...armL([-0.25, 0.8, -0.6]) },
  reach: { pitch: -0.05, chestX: 0.2, headX: 0.1, ...legs([0.62, 0.62, -0.2, 0.18], [0.05, 0.5, 0.1, 0.2]), ...armR([-0.1, 0.85, -0.9]), ...armL([-0.2, 0.95, -0.55]) },
  brake: { pitch: -0.4, chestX: 0.3, waistX: 0.1, headX: 0.12, ...legs([1.2, 0.8, -0.2, 0.16], [0.55, 1.0, 0.05, 0.18]), ...armR([-0.5, 0.55, -1.0]), ...armL([-0.9, 0.7, -0.5]) },
  land: { py: -3.4, pitch: 0.12, waistX: 0.28, chestX: 0.36, headX: -0.62, ...feet(0.95, 1.9, 1.0, -2.0, 0.2, 0.45, 0.35), ...armR([0.3, 0.7, -0.9]), ...armL([0.4, 0.75, -0.45]) },
  kneel: { py: -4.4, pitch: 0.2, waistX: 0.32, chestX: 0.42, chestY: 0.2, headX: -0.75, ...feet(1.0, 2.5, 0.9, -2.7, 0.2, 0.4, 1.05), ...armR([0.6, 0.7, -0.6]), ...armL([-0.75, 0.3, -0.2]), lg: -0.2 },
  guard: { py: -1.6, waistY: -0.35, chestY: -0.5, chestX: 0.22, headY: 0.7, ...feet(0.8, 1.8, 0.9, -1.9, 0.1, 0.6, 0.3), ...armR([0.4, 0.35, -1.1]), ...armL([-1.25, 0.05, -1.35, 0.35]), lt: 0.5 },
};

const SAIL: Scenes = {
  ...KNIGHT,
  stand: { yaw: -0.3, waistY: 0.05, chestY: 0.14, chestX: -0.08, py: -0.5, ...feet(0.6, 1.2, 0.7, -1.1, 0.05, 0.6) },
  walk: { pitch: 0.05, chestX: -0.04, py: -0.5, ...feet(0.35, 0, 0.35, 0, 0.1, 0.12) },
  dash: { pitch: 0.72, waistX: -0.1, chestX: -0.18, yaw: -0.2, chestY: 0.12, headX: -0.36, ...legs([0.5, 0.42, 0.85, 0.12], [-0.05, 1.5, 0.8, 0.14]), ...armR([-0.35, 0.28, -1.45]), ...armL([0.6, 0.45, -0.4]) },
  cruise: { pitch: 0.46, waistX: -0.1, chestX: -0.14, yaw: -0.26, chestY: 0.16, headX: -0.2, ...legs([0.62, 0.55, 0.75, 0.12], [0.1, 1.4, 0.75, 0.14]), ...armR([-0.35, 0.28, -1.45]), ...armL([0.35, 0.5, -0.45]) },
  rise: { pitch: 0.02, chestX: -0.18, headX: 0.06, ...legs([0.12, 0.3, 0.95, 0.08], [0.5, 1.35, 0.7, 0.12]), ...armR([0.15, 0.34, -0.9]), ...armL([0.2, 0.6, -0.4]) },
  float: { pitch: 0.06, chestX: 0.04, headX: 0.08, ...legs([0.3, 0.5, 0.7, 0.12], [0.25, 1.15, 0.6, 0.16]), ...armR([-0.3, 0.55, -0.95]), ...armL([-0.1, 0.95, -0.4]) },
  land: { py: -2.9, pitch: 0.08, waistX: 0.2, chestX: 0.24, headX: -0.44, ...feet(0.8, 1.7, 0.8, -2.0, 0.1, 0.5, 0.6), ...armR([0.1, 0.6, -1.1]), ...armL([0.1, 0.9, -0.5]) },
  kneel: { py: -4.2, pitch: 0.12, waistX: 0.26, chestX: 0.34, chestY: -0.12, headX: -0.62, ...feet(0.9, 2.4, 0.8, -2.8, 0.1, 0.35, 1.1), ...armR([-0.35, 0.4, -0.7]), ...armL([0.15, 0.6, -0.9]) },
};

const DART: Scenes = {
  ...KNIGHT,
  stand: { yaw: -0.5, waistY: 0.1, chestY: 0.2, waistX: 0.1, chestX: 0.14, py: -1.3, ...feet(0.85, 2.2, 0.9, -1.8, 0.05, 0.85) },
  walk: { pitch: 0.18, chestX: 0.06, py: -0.85, ...feet(0.35, 0, 0.35, 0, 0.05, 0.1) },
  dash: { pitch: 1.34, waistX: -0.14, chestX: -0.24, headX: -0.95, ...legs([-0.12, 0.12, 1.05, 0.08], [-0.2, 0.42, 1.05, 0.1]), ...armR([0.35, 0.28, -0.7]), ...armL([0.7, 0.34, -0.2]) },
  cruise: { pitch: 1.12, waistX: -0.12, chestX: -0.2, headX: -0.8, ...legs([0.18, 0.7, 0.9, 0.1], [-0.2, 0.3, 1.0, 0.1]), ...armR([0.3, 0.28, -0.8]), ...armL([0.6, 0.34, -0.3]) },
  land: { py: -3.7, pitch: 0.2, waistX: 0.3, chestX: 0.34, chestY: 0.3, headX: -0.75, ...feet(1.0, 2.0, 1.3, -2.1, 0.1, 0.8, 0.5), ...armR([0.3, 0.6, -0.8]), ...armL([-0.55, 0.45, -0.3]) },
};

const BALL: Scenes = {
  ...KNIGHT,
  stand: { yaw: -0.2, chestX: 0.12, waistX: 0.08, py: -0.95, ...feet(1.1, 1.3, 1.1, -0.9, 0.2, 0.45) },
  walk: { pitch: 0.12, chestX: 0.08, py: -0.7, ...feet(0.8, 0, 0.8, 0, 0.18, 0.22) },
  dash: { pitch: 0.98, waistX: 0.2, chestX: 0.16, headX: -0.95, ...legs([1.0, 1.75, 0.5, 0.2, 0.2], [0.55, 1.55, 0.7, 0.22, 0.2]), ...armR([-0.7, 0.4, -1.2]), ...armL([-0.6, 0.4, -1.2]) },
  cruise: { pitch: 0.74, waistX: 0.16, chestX: 0.12, headX: -0.75, ...legs([0.85, 1.45, 0.4, 0.2, 0.2], [0.25, 1.1, 0.7, 0.22, 0.2]), ...armR([-0.55, 0.42, -1.2]), ...armL([-0.45, 0.42, -1.2]) },
  rise: { pitch: 0.06, chestX: 0.04, headX: -0.02, ...legs([0.95, 1.6, 0.35, 0.22, 0.2], [0.6, 1.3, 0.5, 0.22, 0.2]), ...armR([0.1, 0.6, -0.9]), ...armL([0.1, 0.6, -0.9]) },
  float: { pitch: 0.12, chestX: 0.14, headX: -0.06, ...legs([0.9, 1.25, 0.2, 0.3, 0.25], [0.45, 1.0, 0.35, 0.3, 0.25]), ...armR([-0.35, 0.95, -0.8]), ...armL([-0.35, 0.95, -0.8]) },
  land: { py: -3.1, pitch: 0.14, waistX: 0.26, chestX: 0.32, headX: -0.6, ...feet(1.4, 1.4, 1.4, -1.3, 0.3, 0.5, 0.15), ...armR([-0.2, 0.85, -0.9]), ...armL([-0.2, 0.85, -0.9]) },
  kneel: { py: -3.6, pitch: 0.2, waistX: 0.34, chestX: 0.42, headX: -0.8, ...feet(1.5, 1.9, 1.4, -1.9, 0.3, 0.5, 0.7), ...armR([-0.75, 0.35, -0.25]), ...armL([-0.75, 0.35, -0.25]), lg: -0.1, rg: -0.1 },
};

const SKI: Scenes = {
  ...KNIGHT,
  stand: { chestX: 0.06, py: -1.05, ...feet(1.35, 0.75, 1.35, -0.55, 0.32, 0.32) },
  walk: { pitch: 0.12, chestX: 0.06, py: -1.0, ...feet(1.2, 0, 1.2, 0, 0.2, 0.24) },
  dash: { pitch: 0.52, waistX: 0.12, chestX: 0.08, headX: -0.5, ...legs([1.0, 1.3, -0.1, 0.2, 0.18], [0.5, 1.25, 0.2, 0.22, 0.18]), ...armR([0.35, 0.5, -0.8]), ...armL([0.35, 0.5, -0.8]) },
  cruise: { pitch: 0.36, waistX: 0.1, chestX: 0.06, headX: -0.36, ...legs([0.85, 1.05, -0.05, 0.2, 0.18], [0.3, 0.95, 0.3, 0.22, 0.18]), ...armR([0.2, 0.5, -0.8]), ...armL([0.2, 0.5, -0.8]) },
  rise: { pitch: 0.04, chestX: -0.06, headX: 0.02, ...legs([0.5, 0.75, 0.45, 0.2, 0.18], [0.15, 0.55, 0.65, 0.2, 0.18]), ...armR([0.2, 0.6, -0.6]), ...armL([0.2, 0.6, -0.6]) },
  float: { pitch: 0.08, chestX: 0.12, headX: 0, ...legs([0.6, 0.8, 0.15, 0.26, 0.2], [0.2, 0.7, 0.4, 0.26, 0.2]), ...armR([-0.2, 0.9, -0.6]), ...armL([-0.2, 0.9, -0.6]) },
  land: { py: -2.7, pitch: 0.12, waistX: 0.24, chestX: 0.26, headX: -0.5, ...feet(1.9, 1.3, 1.9, -1.2, 0.35, 0.4), ...armR([-0.1, 0.9, -0.7]), ...armL([-0.1, 0.9, -0.7]) },
  kneel: { py: -3.3, pitch: 0.2, waistX: 0.3, chestX: 0.36, headX: -0.7, ...feet(1.9, 1.9, 1.8, -1.8, 0.35, 0.45, 0.4), ...armR([-0.5, 0.55, -0.4]), ...armL([-0.5, 0.55, -0.4]) },
};

const scenes = (base: Scenes, own: Partial<Scenes>): Scenes => Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v, ...own[k as Scene] }])) as Scenes;

const STYLES: Record<string, Style> = {
  halyard: {
    leg: 7.7, arm: 5.25, stride: 13, gait: { bob: 1, sway: 1, twist: 1, arms: 1, high: 1 }, heavy: 1, hover: false, gunBody: false, aimWrist: 0, swap: true, wield: { reach: 6.1, always: false },
    carry: { ...armR([-0.1, 0.24, -1.25, 0, 0.1]), ...armL([0.12, 0.24, -0.55]), gun: 1, rg: 1, lg: 0.35 },
    poses: scenes(KNIGHT, {
      stand: { sail: 0.12, sailL: 0.42, sailUp: 0.12 },
      walk: { sail: 0.16, ...armR([0.08, 0.2, -1.05]) },
      dash: { sail: 0.62, sailBack: 0.85 },
      cruise: { sail: 0.46, sailBack: 0.55 },
      push: { sail: 0.05, sailBack: 0.5 },
      rise: { sail: 0.3, sailBack: -0.05 },
      float: { sail: 0.5, sailUp: 0.4 },
      reach: { sail: 0.8, sailUp: 0.75 },
      brake: { sail: 0.7, sailUp: 0.25 },
      land: { sail: 0.16, sailUp: -0.4, sailBack: 0.3 },
      kneel: { sail: 0.35, sailUp: -0.45, sailBack: 0.3 },
      guard: { sail: 0.1, sailBack: 0.3 },
    }),
  },
  cutwater: {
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
  bollard: {
    leg: 5.41, arm: 4.96, stride: 11, gait: { bob: 1, sway: 1, twist: 0, arms: 0, high: 1 }, heavy: 0.72, hover: true, gunBody: true, aimWrist: 0, knee: 1.7,
    carry: { ...armR([-0.2, 0.42, -0.75]), ...armL([-0.2, 0.42, -0.75]), gun: 1, blade: 1, rg: 0.8, lg: 0.8 },
    poses: scenes(SKI, {
      stand: { ...armR([0.12, 0.55, -0.95]), ...armL([0.12, 0.55, -0.95]), aimP: 0.12 },
      walk: { pitch: 0.14, py: -1.35, ...feet(1.5, 1.2, 1.5, -1.0, 0.2, 0.3), ...armR([0.25, 0.55, -0.9]), ...armL([0.25, 0.55, -0.9]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.3, headX: -0.3, headY: 0, ...feet(1.6, 1.4, 1.6, -1.3, 0.3, 0.35), ...armR([-1.15, 0.02, -1.4, 0.55]), ...armL([-1.15, 0.02, -1.4, -0.55]) },
    }),
  },
  kedge: {
    leg: 7.2, arm: 4.75, stride: 11, gait: { bob: 0.9, sway: 0.7, twist: 0.7, arms: 0.4, high: 0.9 }, heavy: 1.12, hover: false, gunBody: false, aimWrist: 0,
    carry: { ...armR([-0.42, 0.2, -1.15, 0, 0.2]), ...armL([0.05, 0.3, -0.75]), gun: 1, rg: 1, lg: 0.5 },
    poses: scenes(DART, {
      stand: { yaw: 0.3, waistX: 0.16, chestX: 0.26, waistY: -0.08, chestY: -0.16, py: -1.1, ...feet(0.85, -0.9, 0.7, 1.0, 0.5, 0.1), ...armR([-0.42, 0.12, -1.05, 0, 0.35]), hold: 1 },
      walk: { pitch: 0.16, chestX: 0.2, waistX: 0.1, ...armR([-0.42, 0.14, -1.05, 0, 0.3]), hold: 1 },
      dash: { pitch: 1.16, ...armR([-0.2, 0.26, -1.5]), ...armL([0.85, 0.34, -0.2]) },
      cruise: { pitch: 0.94, ...armR([-0.25, 0.26, -1.55]), ...armL([0.7, 0.36, -0.35]) },
      push: { ...armR([0.2, 0.24, -0.9]) },
      rise: { ...legs([0.75, 1.5, 0.6, 0.12], [0.5, 1.2, 0.8, 0.12]), ...armR([0, 0.34, -1.1]), ...armL([0.3, 0.6, -0.4]) },
      float: { ...legs([0.7, 1.2, 0.4, 0.2], [0.1, 0.9, 0.6, 0.2]), ...armR([-0.3, 0.6, -1.0]), ...armL([-0.6, 0.9, -0.4]) },
      land: { py: -3.4, ...feet(1.0, -1.6, 1.0, 1.9, 0.6, 0.15, 0, 0.4), chestY: -0.2, ...armR([-0.1, 0.5, -1.1]), ...armL([0.5, 0.8, -0.3]) },
      kneel: { py: -3.9, chestY: -0.2, ...feet(0.9, -2.4, 0.9, 2.2, 0.4, 0.15, 0, 1.0), ...armR([0.1, 0.6, -0.8]), ...armL([-0.7, 0.35, -0.25]) },
      guard: { py: -1.8, waistY: 0.3, chestY: 0.4, headY: -0.6, ...feet(0.9, -1.8, 0.8, 1.7, 0.6, 0.1, 0, 0.3), ...armR([-1.2, 0.1, -1.3, 0.5]), ...armL([-0.9, 0.2, -1.6, -0.3]) },
    }),
  },
  fresnel: {
    leg: 8.4, arm: 5.65, stride: 13.6, gait: { bob: 0.6, sway: 0.7, twist: 0.8, arms: 0.8, high: 0.85 }, heavy: 0.94, hover: false, gunBody: false, aimWrist: 0,
    carry: { ...armR([-0.05, 0.26, -1.2, 0, 0.1]), ...armL([0.1, 0.26, -0.6]), gun: 1, rg: 1, lg: 0.4 },
    poses: scenes(SAIL, {
      stand: { ...armR([-0.3, 0.22, -1.5]), ...armL([0.2, 0.32, -0.3]) },
      walk: { chestX: -0.08, ...armR([-0.15, 0.24, -1.3]), ...armL([0.12, 0.28, -0.4]) },
      dash: { pitch: 0.6, chestX: -0.24, ...armL([0.9, 0.5, -0.15]) },
      cruise: { pitch: 0.34, chestX: -0.2, ...armL([0.6, 0.6, -0.2]) },
      rise: { chestX: -0.26, ...armL([0.35, 0.75, -0.25]) },
      land: { chestX: 0.1, waistX: 0.12, py: -2.7, ...armR([-0.7, 0.45, -1.1]), ...armL([-0.3, 0.75, -0.5]) },
      kneel: { chestX: 0.2, ...armR([-0.75, 0.3, -0.75]), ...armL([0.2, 0.55, -0.7]) },
      guard: { chestX: 0.02, ...armL([-1.45, 0.15, -0.35, 0.1, -0.6]), lt: 0, ...armR([0.5, 0.4, -1.0]) },
    }),
  },
  fid: {
    leg: 8.55, arm: 5.65, stride: 13.5, gait: { bob: 0.5, sway: 0.5, twist: 1.2, arms: 0.7, high: 0.9 }, heavy: 1.1, hover: false, gunBody: false, aimWrist: -1.35, grasp: -1.6,
    wield: {
      reach: 6.1, always: true,
      keel: {
        rest: { h: [-3.9, -0.4, -0.6], d: [-0.22, -0.32, -0.92], e: [0, -1, 0.3] },
        trail: { h: [-4.4, -0.2, -1.6], d: [-0.3, 0.12, -0.94], e: [0, -1, 0] },
        lift: { h: [-4.8, 0.4, -0.6], d: [-0.42, 0.42, -0.8], e: [0, -1, -0.3] },
        side: { h: [-4.6, 0.6, 0.4], d: [-0.55, 0.5, -0.66], e: [0, -1, -0.4] },
      },
    },
    carry: { ...armR([0.1, 0.34, -0.8]), ...armL([-0.1, 0.32, -0.95]), blade: 1, rg: 1, lg: 0.5 },
    poses: scenes(DART, {
      stand: { yaw: -0.62, waistY: 0.12, chestY: 0.24, waistX: 0.08, chestX: 0.12, py: -1.6, ...feet(0.95, 2.6, 0.95, -2.0, 0.05, 0.95), ...armL([-0.75, 0.2, -0.95]) },
      walk: { pitch: 0.24, chestX: 0.08, py: -1.0, ...armL([-0.1, 0.3, -1.1]) },
      dash: { ...armL([1.05, 0.36, -0.1]) },
      cruise: { ...armL([0.95, 0.4, -0.15]) },
      push: { roll: 0.1, ...armL([0.3, 0.7, -0.3]) },
      rise: { roll: 0.08, chestY: 0.3, ...legs([1.15, 1.8, 0.7, 0.08], [-0.1, 0.35, 0.95, 0.1]), ...armL([-0.6, 0.6, -0.9]) },
      float: { ...legs([1.0, 1.5, 0.5, 0.14], [-0.3, 1.0, 0.8, 0.16]), ...armL([-0.9, 0.9, -0.5]) },
      reach: { ...armL([-0.7, 0.8, -0.4]) },
      land: { py: -3.9, chestY: 0.45, roll: -0.08, ...feet(1.6, 2.4, 1.0, -1.5, 0.35, 0.7, 0.8), ...armL([-0.7, 0.5, -0.2]), lg: -0.2 },
      kneel: { py: -4.3, chestY: 0.5, roll: -0.12, ...feet(2.6, 2.4, 0.9, -1.4, 0.5, 0.6, 1.1), ...armL([-0.8, 0.35, -0.1]), lg: -0.2 },
      guard: { ...armL([-1.3, 0.1, -1.0, 0.2]) },
    }),
  },
  sextant: {
    leg: 8.65, arm: 5.55, stride: 13, gait: { bob: 0.7, sway: 0.8, twist: 0.9, arms: 0.6, high: 0.9 }, heavy: 1, hover: false, gunBody: false, aimWrist: 0, swap: true, wield: { reach: 6.1, always: false },
    carry: { ...armR([-0.1, 0.24, -1.2, 0, 0.1]), ...armL([0.1, 0.24, -0.6]), gun: 1, rg: 1, lg: 0.35 },
    poses: scenes(SAIL, {
      stand: { yaw: 0.36, waistY: -0.08, chestY: -0.16, chestX: -0.05, headX: 0.05, py: -0.6, ...feet(0.7, -1.2, 0.8, 1.5, 0.7, 0.05), ...armL([-0.55, 0.1, -1.85, -0.3]) },
      walk: { chestX: -0.02, ...armL([0.35, 0.34, -1.35]) },
      dash: { yaw: 0.25, chestY: -0.14, ...legs([-0.05, 1.5, 0.8, 0.14], [0.55, 0.45, 0.85, 0.12]), ...armL([0.65, 0.4, -0.9]) },
      cruise: { yaw: 0.28, chestY: -0.18, ...legs([0.1, 1.4, 0.75, 0.14], [0.66, 0.6, 0.75, 0.12]), ...armL([0.5, 0.42, -1.1]) },
      rise: { pack: 0.5, ...armL([0.1, 0.5, -0.9]) },
      float: { pack: 0.35 },
      reach: { pack: 0.4 },
      land: { chestZ: 0.1, chestX: 0.16, ...feet(0.8, -2.0, 0.8, 1.8, 0.5, 0.1, 0, 0.6), ...armR([-0.75, 0.4, -0.9]), ...armL([0.4, 0.7, -0.9]) },
      kneel: { ...feet(0.8, -2.8, 0.9, 2.4, 0.35, 0.1, 0, 1.1), ...armR([-0.65, 0.35, -0.85]), ...armL([0.35, 0.6, -1.2]) },
      guard: { waistY: 0.3, chestY: 0.45, headY: -0.7, ...feet(0.9, -1.9, 0.8, 1.8, 0.6, 0.1, 0, 0.3), ...armR([-1.35, 0.1, -1.15, 0.3]), ...armL([0.4, 0.4, -1.3]) },
    }),
  },
  harpoon: {
    leg: 7.4, arm: 5.42, stride: 13, gait: { bob: 1.2, sway: 1.3, twist: 1.2, arms: 1.1, high: 1.1 }, heavy: 0.94, hover: false, gunBody: false, aimWrist: -1.35, grasp: 3.4,
    wield: {
      reach: 5.6, always: true,
      keel: {
        rest: { h: [-4.6, -0.2, 3.7], d: [-0.12, 0.95, 0.28], e: [0, 0.28, -0.95] },
        trail: { h: [-4.6, -1.3, 1.4], d: [0.1, -0.02, 0.99], e: [0, -1, 0] },
        lift: { h: [-4.7, 0.2, 2.2], d: [0.08, 0.42, 0.9], e: [0, -0.9, 0.42] },
        side: { h: [-4.7, -0.6, 2.4], d: [0.3, 0.42, 0.86], e: [0, -1, 0.4] },
        guard: { h: [-3.0, -0.8, 4.6], d: [0.18, 0.4, 0.9], e: [0, -0.9, 0.4] },
      },
    },
    carry: { ...armR([0.1, 0.38, -0.8]), ...armL([0, 0.4, -0.8]), blade: 1, rg: 1, lg: 0.6 },
    poses: scenes(KNIGHT, {
      stand: { yaw: -0.36, waistY: 0.08, chestY: 0.16, chestX: 0.06, waistX: 0.06, py: -1.15, ...feet(1.2, 1.6, 1.2, -1.4, 0.2, 0.7), ...armL([0.32, 0.62, -1.35]) },
      walk: { pitch: 0.16, chestX: 0.1, py: -0.8, ...feet(0.6, 0, 0.6, 0, 0.14, 0.18), ...armL([0.1, 0.44, -0.9]) },
      dash: { yaw: 0.3, chestY: 0.14, ...legs([-0.3, 0.25, 0.95, 0.16], [0.35, 1.5, 0.65, 0.16]), ...armL([0.9, 0.5, -0.4]) },
      cruise: { yaw: 0.28, chestY: 0.12, ...legs([-0.2, 0.55, 0.9, 0.16], [0.7, 1.3, 0.55, 0.16]), ...armL([0.75, 0.52, -0.5]) },
      rise: { chestX: 0, ...legs([1.0, 1.5, 0.4, 0.18, 0.15], [-0.1, 0.75, 0.75, 0.16]), ...armL([-0.4, 0.8, -0.7]) },
      float: { chestX: 0.16, ...armL([-0.7, 0.95, -0.6]) },
      land: { py: -3.6, ...feet(1.4, 2.1, 1.3, -2.1, 0.25, 0.6, 0.4), ...armL([-0.6, 0.6, -0.4]) },
      kneel: { ...feet(1.3, 2.5, 1.1, -2.7, 0.25, 0.5, 1.0) },
      guard: { hold: 1, chestY: -0.25, waistY: -0.2, headY: 0.4 },
    }),
  },
  fender: {
    leg: 5.66, arm: 4.8, stride: 11, gait: { bob: 1.6, sway: 1.2, twist: 0.9, arms: 0.5, high: 1.1 }, heavy: 0.84, hover: false, gunBody: false, aimWrist: 0, fold: 1.9, bounce: 1,
    carry: { ...armR([-0.5, 0.4, -1.3]), ...armL([-0.6, 0.4, -1.25]), gun: 1, rg: 1.1, lg: 1.1 },
    poses: scenes(BALL, {
      stand: { ...armR([-0.5, 0.42, -1.3]), ...armL([-0.75, 0.42, -1.25]) },
      walk: { ...armR([-0.45, 0.42, -1.3]), ...armL([-0.55, 0.42, -1.3]) },
      dash: { ...armR([-1.0, 0.34, -1.6]), ...armL([-0.9, 0.34, -1.6]) },
      cruise: { ...armR([-0.85, 0.38, -1.5]), ...armL([-0.75, 0.38, -1.5]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.32, headX: -0.3, headY: 0, ...feet(1.3, 1.6, 1.3, -1.5, 0.2, 0.4, 0.2), ...armR([-1.25, 0.3, -1.5, 1.05]), ...armL([-1.25, 0.3, -1.5, -1.05]) },
    }),
  },
  foghorn: {
    leg: 5.68, arm: 5.23, stride: 11.5, gait: { bob: 1.1, sway: 2.2, twist: 0.7, arms: 0.8, high: 0.85 }, heavy: 0.76, hover: false, gunBody: false, aimWrist: 0, cant: 0.32,
    carry: { ...armR([-0.05, 0.36, -0.95, 0, 0.1]), ...armL([0.05, 0.4, -0.8]), gun: 1, rg: 1, lg: 0.6 },
    poses: scenes(SKI, {
      stand: { yaw: 0.12, chestX: 0.04, waistX: 0.06, chestZ: -0.05, py: -0.75, ...feet(1.0, 0.9, 1.0, -0.7, 0.3, 0.3), ...armR([0.1, 0.42, -0.8]), ...armL([-0.35, 0.5, -1.5]) },
      walk: { py: -0.7, chestX: 0.02, ...feet(0.7, 0, 0.7, 0, 0.2, 0.24) },
      dash: { chestX: -0.04, ...armR([-0.2, 0.42, -1.3]), ...armL([0.55, 0.55, -0.4]) },
      cruise: { chestX: -0.06, ...armR([-0.2, 0.42, -1.2]), ...armL([0.4, 0.55, -0.5]) },
      rise: { chestX: 0.06, ...armR([0.05, 0.5, -0.9]) },
      land: { ...feet(1.5, 1.6, 1.5, -1.6, 0.3, 0.45, 0.2), ...armR([-0.2, 0.7, -1.1]), ...armL([-0.5, 0.85, -0.6]) },
      guard: { ...armL([-1.2, 0.15, -1.3, -0.2]), ...feet(1.2, 1.7, 1.2, -1.7, 0.2, 0.5, 0.2) },
    }),
  },
  limpet: {
    leg: 4.54, arm: 3.95, stride: 9, gait: { bob: 1, sway: 1, twist: 0, arms: 0, high: 0.7 }, heavy: 0.86, hover: true, gunBody: false, aimWrist: 0, dome: true,
    carry: { ...armR([-0.3, 0.34, -0.8]), ...armL([-0.3, 0.34, -0.8]), gun: 1, rg: 0.8, lg: 0.8 },
    poses: scenes(BALL, {
      stand: { yaw: 0, chestX: 0.2, waistX: 0.16, headX: -0.3, py: -1.0, ...feet(0.9, 0.6, 0.9, -0.5, 0.45, 0.45), ...armR([-0.45, 0.4, -0.85]), ...armL([-0.45, 0.4, -0.85]) },
      walk: { pitch: 0.16, chestX: 0.22, waistX: 0.16, py: -1.2, ...feet(1.1, 0.9, 1.1, -0.8, 0.35, 0.4) },
      dash: { ...armR([0.1, 0.4, -0.8]), ...armL([0.1, 0.4, -0.8]) },
      cruise: { ...armR([0.05, 0.42, -0.8]), ...armL([0.05, 0.42, -0.8]) },
      land: { py: -2.0, ...feet(1.3, 1.0, 1.3, -0.9, 0.45, 0.5) },
      kneel: { py: -2.4, ...feet(1.4, 1.2, 1.4, -1.2, 0.45, 0.5, 0.3) },
      guard: { pack: 0.7, py: -1.9, chestX: 0.5, waistX: 0.35, headX: -0.4, waistY: 0, chestY: 0, headY: 0, ...feet(1.2, 0.9, 1.2, -0.9, 0.4, 0.45), ...armR([-0.9, 0.15, -1.4]), ...armL([-0.9, 0.15, -1.4]) },
    }),
  },
  semaphore: {
    leg: 7.1, arm: 4.75, stride: 12, gait: { bob: 0.9, sway: 0.3, twist: 0.6, arms: 1.7, high: 1.5 }, heavy: 1.12, hover: false, gunBody: false, aimWrist: -1.35,
    wield: {
      reach: 6.1, always: true,
      keel: {
        rest: { h: [-4.9, -1.2, 1.2], d: [-0.42, 0.88, 0.2], e: [0.9, 0.42, 0] },
        trail: { h: [-5.2, -0.4, -0.6], d: [-0.86, -0.1, -0.5], e: [0, -1, 0] },
        lift: { h: [-5.2, 0.6, 0.2], d: [-0.84, 0.5, -0.2], e: [0, -1, -0.4] },
        side: { h: [-5.0, 0.6, 1.2], d: [-0.8, 0.5, 0.3], e: [0, -1, -0.4] },
      },
    },
    carry: { ...armR([0.1, 0.4, -0.5]), ...armL([0.15, 0.42, -0.45, 0, -0.7, 3]), blade: 1, rg: 1, lg: 1 },
    poses: scenes(SAIL, {
      stand: { yaw: 0.1, waistY: -0.05, chestY: -0.05, chestX: -0.1, waistX: -0.04, py: -0.3, ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25), ...armL([0.1, 0.42, -0.3, 0, 0.9]) },
      walk: { pitch: 0.02, chestX: -0.08, ...feet(0.25, 0, 0.25, 0, 0.12, 0.12), ...armL([0.1, 0.36, -0.4, 0, 0.7]) },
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
  ballast: {
    leg: 7.05, arm: 4.9, stride: 11, gait: { bob: 1.3, sway: 1.5, twist: 0.6, arms: 0.2, high: 0.95 }, heavy: 0.86, hover: false, gunBody: false, aimWrist: 0, twin: true, curl: 0.2, heel: 0.35,
    carry: { ...armR([-0.46, 0.36, -1.06]), ...armL([-0.46, 0.36, -1.06]), gun: 1, rg: 1, lg: 1 },
    poses: scenes(SKI, {
      stand: { yaw: 0.16, waistX: 0.14, chestX: 0.18, headX: -0.26, py: -1.0, ...feet(1.25, 1.3, 1.2, -1.2, 0.2, 0.5), ...armR([-0.5, 0.36, -1.02]), ...armL([-0.62, 0.34, -0.94]) },
      walk: { pitch: 0.14, waistX: 0.1, chestX: 0.16, headX: -0.22, py: -0.95, ...feet(0.85, 0, 0.85, 0, 0.16, 0.2), ...armR([-0.46, 0.36, -1.04]), ...armL([-0.46, 0.36, -1.04]) },
      dash: { pitch: 0.72, waistX: 0.1, chestX: 0.06, headX: -0.64, ...legs([0.8, 1.6, 0.4, 0.2, 0.16], [0.05, 0.9, 0.9, 0.2, 0.16]), ...armR([0.1, 0.5, -1.45]), ...armL([0.1, 0.5, -1.45]) },
      cruise: { pitch: 0.52, waistX: 0.08, chestX: 0.06, headX: -0.5, ...legs([0.7, 1.3, 0.4, 0.2, 0.16], [0.1, 0.8, 0.8, 0.2, 0.16]), ...armR([-0.05, 0.48, -1.4]), ...armL([-0.05, 0.48, -1.4]) },
      rise: { ...armR([0.0, 0.5, -1.2]), ...armL([0.0, 0.5, -1.2]) },
      float: { ...armR([-0.35, 0.8, -1.0]), ...armL([-0.35, 0.8, -1.0]) },
      reach: { ...armR([-0.3, 0.95, -0.9]), ...armL([-0.3, 0.95, -0.9]) },
      brake: { ...armR([-0.7, 0.6, -1.0]), ...armL([-0.7, 0.6, -1.0]) },
      land: { py: -3.2, ...feet(1.6, 1.6, 1.5, -1.5, 0.3, 0.5, 0.3), ...armR([-0.15, 0.85, -1.1]), ...armL([-0.15, 0.85, -1.1]) },
      kneel: { ...feet(1.5, 2.0, 1.4, -2.1, 0.3, 0.5, 0.8), ...armR([-0.5, 0.5, -0.5]), ...armL([-0.5, 0.5, -0.5]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.3, headX: -0.3, headY: 0, ...feet(1.3, 1.5, 1.3, -1.5, 0.2, 0.45, 0.2), ...armR([-1.2, 0.06, -1.5, 0.45]), ...armL([-1.2, 0.06, -1.5, -0.45]) },
    }),
  },
  skipjack: {
    leg: 8, arm: 4.8, stride: 13.4, gait: { bob: 1.4, sway: 0.4, twist: 1.1, arms: 0.9, high: 1.3 }, heavy: 1.16, hover: false, gunBody: false, aimWrist: 0, swap: true, bounce: 0.8, prop: 0.3, wield: { reach: 6, always: false },
    carry: { ...armR([0.18, 0.3, -0.75]), ...armL([-0.4, 0.26, -1.05]), gun: 1, rg: 0.7, lg: 0.8 },
    poses: scenes(DART, {
      stand: { yaw: 0.42, waistX: 0.14, chestX: 0.2, chestY: -0.2, waistY: -0.08, headX: -0.3, py: -1.35, ...feet(0.8, -1.5, 0.75, 1.9, 0.75, 0.05, 0, 0.35), ...armR([0.3, 0.42, -0.95]), ...armL([-0.6, 0.22, -0.92]), sail: 0.06 },
      walk: { pitch: 0.24, chestX: 0.14, waistX: 0.08, headX: -0.3, py: -0.95, ...armR([0.24, 0.34, -0.9]), ...armL([-0.35, 0.28, -1.05]), sail: 0.1 },
      dash: { pitch: 1.4, ...armR([0.95, 0.3, -0.12]), ...armL([0.6, 0.34, -0.4]), sail: 0.1, sailBack: 0.05 },
      cruise: { pitch: 1.16, ...armR([0.85, 0.34, -0.2]), ...armL([0.4, 0.36, -0.6]), sail: 0.14, sailBack: 0.1 },
      push: { ...armR([0.5, 0.5, -0.3]), ...armL([0.2, 0.5, -0.5]), sail: 0.8, sailUp: 0.3 },
      rise: { chestX: 0.02, ...legs([1.2, 1.85, 0.6, 0.1], [-0.05, 0.3, 1.0, 0.1]), ...armR([0.35, 0.75, -0.4]), ...armL([-0.35, 0.6, -0.8]), sail: 0.7, sailUp: 0.1 },
      float: { ...legs([1.0, 1.6, 0.5, 0.14], [0.3, 1.3, 0.6, 0.16]), ...armR([-0.2, 1.05, -0.45]), ...armL([-0.45, 0.9, -0.7]), sail: 0.7, sailUp: 0.3 },
      reach: { ...armR([-0.2, 1.2, -0.35]), ...armL([-0.4, 1.05, -0.6]), sail: 0.85, sailUp: 0.45 },
      brake: { sail: 0.55, sailUp: 0.2 },
      land: { py: -4.0, chestY: -0.3, ...feet(1.0, -1.8, 1.1, 2.0, 0.8, 0.1, 0, 0.6), ...armR([0.6, 0.85, -0.35]), ...armL([-0.6, 0.6, -0.6]), sail: 0.35, sailUp: 0.1 },
      kneel: { py: -4.4, chestY: -0.26, ...feet(0.9, -2.6, 0.9, 2.3, 0.45, 0.15, 0, 1.1), ...armR([0.4, 0.7, -0.4]), ...armL([-0.7, 0.4, -0.3]), sail: 0.45, sailUp: 0.1 },
      guard: { py: -1.9, waistY: 0.3, chestY: 0.42, headY: -0.6, ...feet(0.9, -1.8, 0.85, 1.8, 0.6, 0.1, 0, 0.3), ...armR([-1.3, 0.05, -1.45, 0.4]), ...armL([-0.5, 0.3, -1.6, -0.2]), sail: 0.24 },
    }),
  },
  outrigger: {
    leg: 7.25, arm: 5, stride: 11.6, gait: { bob: 1, sway: 2, twist: 0.5, arms: 0.3, high: 0.85 }, heavy: 0.76, hover: false, gunBody: false, aimWrist: 0, twin: true,
    carry: { ...armR([-0.34, 0.5, -1.16]), ...armL([-0.34, 0.5, -1.16]), gun: 1, rg: 0.9, lg: 0.9 },
    poses: scenes(SKI, {
      stand: { yaw: -0.1, chestX: 0.04, waistX: 0.08, headX: -0.1, py: -0.9, ...feet(1.3, 0.9, 1.3, -0.8, 0.28, 0.36), ...armR([-0.3, 0.52, -1.16]), ...armL([-0.36, 0.52, -1.12]) },
      walk: { py: -0.8, chestX: 0.04, ...feet(0.85, 0, 0.85, 0, 0.2, 0.24), ...armR([-0.28, 0.5, -1.16]), ...armL([-0.28, 0.5, -1.16]) },
      dash: { pitch: 0.86, chestX: 0, headX: -0.78, ...armR([0.05, 0.66, -0.9]), ...armL([0.05, 0.66, -0.9]) },
      cruise: { pitch: 0.62, chestX: 0.02, headX: -0.56, ...armR([0.02, 0.62, -1.0]), ...armL([0.02, 0.62, -1.0]) },
      rise: { ...armR([0.12, 0.7, -0.8]), ...armL([0.12, 0.7, -0.8]) },
      float: { ...armR([-0.2, 1.1, -0.7]), ...armL([-0.2, 1.1, -0.7]) },
      reach: { ...armR([-0.2, 1.25, -0.6]), ...armL([-0.2, 1.25, -0.6]) },
      land: { py: -3.0, ...feet(1.8, 1.5, 1.8, -1.4, 0.35, 0.45, 0.2), ...armR([-0.2, 1.0, -0.8]), ...armL([-0.2, 1.0, -0.8]) },
      kneel: { ...feet(1.7, 2.0, 1.6, -2.1, 0.35, 0.5, 0.8), ...armR([-0.45, 0.7, -0.35]), ...armL([-0.45, 0.7, -0.35]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, headX: -0.24, headY: 0, ...feet(1.4, 1.6, 1.4, -1.5, 0.25, 0.45, 0.2), chestX: 0.12, ...armR([-1.05, 0.42, -1.58, 0.74]), ...armL([-1.05, 0.42, -1.58, -0.74]), rg: 1.2, lg: 1.2, rf: 1, lf: 1 },
    }),
  },
  capstan: {
    leg: 7.25, arm: 5.05, stride: 12.6, gait: { bob: 0.9, sway: 1.1, twist: 0.5, arms: 0.45, high: 0.9 }, heavy: 0.88, hover: false, gunBody: false, aimWrist: 0, swap: true, stoop: 0.6, grasp: -1.6,
    wield: { reach: 6.4, always: false }, fore: [-0.38, -3.6, -0.55], sling: { at: [-2.5, 1.2, -3.9], turn: [0.15, Math.PI, 0.45] },
    carry: { ...armR([-0.16, 0.32, -1.3, 0, 0.06]), ...armL([-0.3, 0.42, -1.3]), gun: 1, rg: 1.1, lg: 0.9 },
    poses: scenes(KNIGHT, {
      stand: { yaw: 0.34, waistY: -0.08, chestY: -0.16, waistX: 0.04, chestX: 0.04, headX: -0.08, py: -0.85, ...feet(1.0, -1.2, 1.05, 1.6, 0.6, 0.1), ...armR([-0.2, 0.3, -1.22, 0, 0.1]), ...armL([-0.55, 0.5, -1.35]) },
      walk: { pitch: 0.1, chestX: 0.04, py: -0.7, ...feet(0.6, 0, 0.6, 0, 0.12, 0.16), ...armL([-0.4, 0.46, -1.3]) },
      dash: { yaw: 0.24, chestY: -0.1, ...legs([-0.2, 0.3, 0.95, 0.14], [0.4, 1.4, 0.6, 0.14]), ...armR([-0.1, 0.34, -1.6]), ...armL([0.6, 0.5, -0.6]) },
      cruise: { yaw: 0.26, chestY: -0.12, ...legs([-0.1, 0.55, 0.9, 0.14], [0.6, 1.3, 0.55, 0.14]), ...armR([-0.12, 0.34, -1.6]), ...armL([0.4, 0.5, -0.8]) },
      rise: { ...armR([0.1, 0.42, -1.1]), ...armL([0.1, 0.7, -0.7]) },
      float: { ...armR([-0.3, 0.6, -1.0]), ...armL([-0.3, 1.0, -0.7]) },
      land: { py: -3.2, ...feet(1.2, -2.0, 1.2, 2.0, 0.55, 0.15, 0, 0.4), chestY: -0.16, ...armR([-0.2, 0.6, -1.1]), ...armL([-0.2, 0.95, -0.7]) },
      kneel: { ...feet(1.1, -2.6, 1.1, 2.4, 0.4, 0.2, 0, 1.0), chestY: -0.14, ...armR([-0.3, 0.45, -0.8]), ...armL([-0.6, 0.5, -0.4]) },
      guard: { py: -1.7, waistY: 0.24, chestY: 0.4, headY: -0.6, ...feet(1.1, -1.8, 1.0, 1.8, 0.55, 0.1, 0, 0.3), ...armR([-1.15, 0.12, -1.4, 0.5]), ...armL([-1.0, 0.3, -1.6, -0.3]) },
    }),
  },
  davit: {
    leg: 7.5, arm: 4.6, stride: 13, gait: { bob: 1.1, sway: 1.2, twist: 1.0, arms: 0.7, high: 1 }, heavy: 0.92, hover: false, gunBody: false, aimWrist: 0, fold: 1.9, bounce: 0.5,
    carry: { ...armR([-0.3, 0.4, -1.1]), ...armL([-0.45, 0.42, -1.15]), gun: 1, rg: 0.9, lg: 0.9 },
    poses: scenes(KNIGHT, {
      stand: { yaw: -0.22, waistY: 0.06, chestY: 0.12, waistX: 0.1, chestX: 0.14, headX: -0.2, py: -1.35, ...feet(1.35, 1.7, 1.3, -1.4, 0.2, 0.6), ...armR([-0.1, 0.5, -1.05]), ...armL([-0.62, 0.46, -1.3]) },
      walk: { pitch: 0.16, chestX: 0.12, py: -0.9, ...feet(0.8, 0, 0.8, 0, 0.15, 0.2) },
      dash: { pitch: 0.9, chestX: -0.1, headX: -0.5, ...legs([-0.2, 0.35, 0.95, 0.14], [0.35, 1.3, 0.65, 0.14]), ...armR([0.7, 0.42, -0.7]), ...armL([0.75, 0.42, -0.65]) },
      cruise: { pitch: 0.6, chestX: 0, headX: -0.4, ...legs([-0.1, 0.55, 0.9, 0.14], [0.55, 1.3, 0.55, 0.14]), ...armR([0.4, 0.5, -0.9]), ...armL([0.45, 0.5, -0.85]) },
      rise: { chestX: -0.1, ...armR([0.25, 0.6, -0.8]), ...armL([0.25, 0.6, -0.8]) },
      float: { ...legs([0.7, 1.2, 0.4, 0.24], [0.15, 0.9, 0.6, 0.24]), ...armR([-0.2, 0.85, -0.9]), ...armL([-0.3, 0.85, -0.9]) },
      reach: { ...armR([-0.3, 1.0, -0.7]), ...armL([-0.3, 1.0, -0.7]) },
      land: { py: -3.5, waistX: 0.2, chestX: 0.3, headX: -0.4, ...feet(1.7, 1.9, 1.6, -1.6, 0.3, 0.5, 0.2), ...armR([-0.75, 0.5, -0.4]), ...armL([0.4, 0.8, -0.7]) },
      kneel: { ...feet(1.4, 2.4, 1.2, -2.4, 0.25, 0.4, 1.0), ...armR([-0.8, 0.3, -0.25]), ...armL([-0.2, 0.6, -0.9]) },
      guard: { py: -1.9, waistY: 0, chestY: 0, chestX: 0.24, headX: -0.26, headY: 0, ...feet(1.3, 1.6, 1.3, -1.5, 0.2, 0.45, 0.2), ...armR([-1.25, 0.08, -1.6, 0.35]), ...armL([-1.25, 0.08, -1.6, -0.35]) },
    }),
  },
};

export const KEEL: Record<HoldName, Hold> = {
  guard: { h: [-2.6, -0.6, 5.2], d: [0.2, 0.5, 0.84], e: [0, -0.86, 0.5] },
  rest: { h: [-4.9, -2.3, 1.7], d: [-0.42, -0.36, 0.83], e: [-0.5, -0.8, -0.6] },
  trail: { h: [-5.5, -1.3, -1.5], d: [-0.52, 0.04, -0.86], e: [-0.5, -0.86, 0.1] },
  lift: { h: [-5.4, -0.6, -0.2], d: [-0.66, 0.3, -0.69], e: [-0.4, -0.9, 0] },
  side: { h: [-5.1, -1.6, 0.6], d: [-0.86, -0.2, -0.46], e: [-0.2, -0.94, 0.2] },
  plant: { h: [-3.6, -1.4, 4.4], d: [-0.2, -0.62, 0.76], e: [0, -0.78, -0.62] },
  hang: { h: [-4.8, -2.6, -1.4], d: [-0.3, -0.84, -0.45], e: [-0.5, 0.5, -0.7] },
};

const DEPTH: ReadonlySet<string> = new Set(["py", "Lz", "Rz"]);
const longer = (o: Part, k: number): Part => Object.fromEntries(Object.entries(o).map(([c, v]) => [c, DEPTH.has(c) ? v * k : v]));

export const styleOf = (id: string, bones: readonly { readonly name: string; readonly at: Hold["h"] }[]): Style => {
  const s = STYLES[id]!;
  const sum = (...names: string[]): number => bones.reduce((far, b) => (names.includes(b.name) ? far + Math.hypot(...b.at) : far), 0);
  const [tall, long] = [sum("kneeL", "ankleL") / s.leg, sum("elbowL", "wristL") / s.arm];
  const near = ([x, y, z]: Hold["h"]): Hold["h"] => [x * long, y * long, z * long];
  const keel = Object.fromEntries(Object.entries(s.wield?.keel ?? {}).map(([k, o]) => [k, { ...o, h: near(o.h) }]));
  return {
    ...s, stride: s.stride * tall,
    poses: Object.fromEntries(Object.entries(s.poses).map(([k, o]) => [k, longer(o, tall)])) as Scenes,
    ...(s.grasp === undefined ? {} : { grasp: s.grasp * long }),
    ...(s.wield ? { wield: { ...s.wield, reach: s.wield.reach * long, keel } } : {}),
  };
};

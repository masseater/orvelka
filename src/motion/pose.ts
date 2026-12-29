export const CHANNELS = [
  "py",
  "pz",
  "px",
  "pitch",
  "roll",
  "yaw",
  "tumble",
  "cart",
  "spin",
  "screw",
  "sink",
  "waistX",
  "waistY",
  "waistZ",
  "chestX",
  "chestY",
  "chestZ",
  "headX",
  "headY",
  "headZ",
  "rx",
  "ry",
  "rz",
  "re",
  "rt",
  "rw",
  "rwy",
  "rg",
  "rf",
  "lx",
  "ly",
  "lz",
  "le",
  "lt",
  "lw",
  "lwy",
  "lg",
  "lf",
  "Lx",
  "Lz",
  "Lp",
  "Lk",
  "Rx",
  "Rz",
  "Rp",
  "Rk",
  "Lh",
  "Lb",
  "La",
  "Ls",
  "Lt",
  "Rh",
  "Rb",
  "Ra",
  "Rs",
  "Rt",
  "sail",
  "sailL",
  "sailUp",
  "sailBack",
  "skirt",
  "heat",
  "blade",
  "gun",
  "aimP",
  "pack",
  "hold",
  "grip",
  "twirl",
] as const;
export type Channel = (typeof CHANNELS)[number];
export type Pose = Record<Channel, number>;
export type Part = Partial<Pose>;

const REST = Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Pose;
export const zero = (): Pose => ({ ...REST });

export type Arm = readonly [x: number, z: number, e: number, y?: number, w?: number, wy?: number];
export type LegKey = readonly [
  flex: number,
  bend: number,
  ankle?: number,
  spread?: number,
  out?: number,
];

export const armR = ([x, z, e, y = 0, w = 0, wy = 0]: Arm): Part => ({
  rx: x,
  rz: z,
  re: e,
  ry: y,
  rw: w,
  rwy: wy,
});
export const armL = ([x, z, e, y = 0, w = 0, wy = 0]: Arm): Part => ({
  lx: x,
  lz: z,
  le: e,
  ly: y,
  lw: w,
  lwy: wy,
});
export const legs = (
  [a, b, c = 0.3, d = 0.1, e = 0.1]: LegKey,
  [f, g, h = 0.3, i = 0.1, j = 0.1]: LegKey,
): Part => ({ Lh: a, Lb: b, La: c, Ls: d, Lt: e, Rh: f, Rb: g, Ra: h, Rs: i, Rt: j });
export const feet = (
  lx: number,
  lz: number,
  rx: number,
  rz: number,
  lk = 0.15,
  rk = 0.35,
  rp = 0,
  lp = 0,
): Part => ({ Lx: lx, Lz: lz, Rx: rx, Rz: rz, Lk: lk, Rk: rk, Rp: rp, Lp: lp });

const PAIR = { r: "l", l: "r", R: "L", L: "R" } as const;
const ODD: ReadonlySet<Channel> = new Set([
  "yaw",
  "roll",
  "px",
  "waistY",
  "waistZ",
  "chestY",
  "chestZ",
  "headY",
  "headZ",
  "ry",
  "ly",
  "rwy",
  "lwy",
  "sailL",
]);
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

export type Scene =
  | "stand"
  | "walk"
  | "dash"
  | "cruise"
  | "push"
  | "rise"
  | "float"
  | "reach"
  | "brake"
  | "land"
  | "kneel"
  | "guard";

export interface Gait {
  bob: number;
  sway: number;
  twist: number;
  arms: number;
  high: number;
}

export interface Chassis {
  trunk: number;
  depth: number;
  lean: number;
  cant: number;
  give: number;
  slack: number;
  tread: number;
  nod: number;
  lift: number;
  list: number;
  thigh: number;
}

export interface Style {
  leg: number;
  arm: number;
  stride: number;
  heavy: number;
  hover: boolean;
  surf?: { sink: Part; leap: Part; ride: Part; swell: number };
  gunBody: boolean;
  aimWrist: number;
  gait: Gait;
  chassis?: Chassis;
  knee?: number;
  astride?: readonly [fore: number, aft: number];
  fold?: number;
  swap?: boolean;
  twin?: boolean;
  curl?: number;
  heel?: number;
  dome?: boolean;
  prop?: number;
  stoop?: number;
  squat?: number;
  cant?: number;
  grasp?: number;
  sling?: { at: readonly [number, number, number]; turn: readonly [number, number, number] };
  fore?: readonly [number, number, number];
  wield?: Wield;
  carry: Part;
  poses: Record<Scene, Part>;
}

export const KEEL: Record<HoldName, Hold> = {
  guard: { h: [-2.6, -0.6, 5.2], d: [0.2, 0.5, 0.84], e: [0, -0.86, 0.5] },
  rest: { h: [-4.9, -2.3, 1.7], d: [-0.42, -0.36, 0.83], e: [-0.5, -0.8, -0.6] },
  trail: { h: [-5.5, -1.3, -1.5], d: [-0.52, 0.04, -0.86], e: [-0.5, -0.86, 0.1] },
  lift: { h: [-5.4, -0.6, -0.2], d: [-0.66, 0.3, -0.69], e: [-0.4, -0.9, 0] },
  side: { h: [-5.1, -1.6, 0.6], d: [-0.86, -0.2, -0.46], e: [-0.2, -0.94, 0.2] },
  plant: { h: [-3.6, -1.4, 4.4], d: [-0.2, -0.62, 0.76], e: [0, -0.78, -0.62] },
  hang: { h: [-4.8, -2.6, -1.4], d: [-0.3, -0.84, -0.45], e: [-0.5, 0.5, -0.7] },
};

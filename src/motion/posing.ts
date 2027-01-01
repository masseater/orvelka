import { clamp } from "#/math.ts";
import type { Climb, Fighter } from "#/sim/index.ts";
import type { Legs } from "#/tuning/index.ts";
import type { Footing } from "./feet.ts";
import { mix } from "./keyframes.ts";
import type { Side } from "./leg.ts";
import {
  armL,
  armR,
  feet,
  legs,
  type Channel,
  type LegKey,
  type Part,
  type Pose,
  type Style,
} from "./pose.ts";

export interface Blow {
  ahead: number;
  across: number;
  up: number;
  k: number;
}
export type Fate =
  | "flat"
  | "limp"
  | "blown"
  | "afloat"
  | "over"
  | "wheel"
  | "disc"
  | "drill"
  | "dart"
  | "slump"
  | "spike";
export interface Hang {
  tumble: number;
  spin: number;
  screw: number;
}
export interface Entry extends Hang {
  state: number;
  fall: number;
  speed: number;
  grounded: boolean;
  at: number;
  air: number;
  fate: Fate;
  sunk: boolean;
}
export interface Way {
  x: number;
  z: number;
}
export interface Ctx {
  f: Fighter;
  s: Style;
  way: Way;
  legs: Legs;
  climb: Climb;
  size: number;
  bare: Readonly<Record<Side, boolean>>;
  t: number;
  stateFrame: number;
  ahead: number;
  side: number;
  speed: number;
  walk: number;
  veer: number;
  curl: number;
  drop: number;
  phase: number;
  blow: Blow;
  from: Entry;
  bound: number;
  air: number;
  aloft: number;
  awake: number;
  snag: number;
  hung: Hang;
}
export interface Palm {
  k: number;
  out: number;
  fore: number;
}
export type Pressed = Partial<Record<Side, Palm>>;
export interface Plan {
  key?: string;
  foot: Footing;
  stiff: number;
  arms: number;
  pace: number;
  slack: number;
  look: number;
  limp: number;
}

export const put = (p: Pose, o: Part, k = 1): void => {
  for (const c in o) p[c as Channel] = mix(p[c as Channel], o[c as Channel]!, k);
};
export const add = (p: Pose, o: Part, k = 1): void => {
  for (const c in o) p[c as Channel] += o[c as Channel]! * k;
};
export const over = (o: Part, k: number, base: Part = {}): Part => {
  const out: Part = { ...o };
  for (const c in o) {
    const from = base[c as Channel] ?? 0;
    out[c as Channel] = from + (o[c as Channel]! - from) * k;
  }
  return out;
};
export const blend = (a: Part, b: Part, k: number): Part => {
  const out: Part = { ...a };
  for (const c in b)
    out[c as Channel] = mix(a[c as Channel] ?? b[c as Channel]!, b[c as Channel]!, k);
  return out;
};

const lateral = (dir: number, lead: LegKey, trail: LegKey): Part =>
  dir > 0 ? legs(lead, trail) : legs(trail, lead);
const lunge = (way: number): Part =>
  lateral(way, [0.85, 1.35, 0.4, 0.42, 0.2], [0.02, 0.22, 0.95, 0.72, 0.1]);

const LIST = 0.62;
export function carve(p: Pose, aside: number, bend: number): void {
  const list = LIST * (aside * 0.85 + bend);
  put(p, lunge(list), clamp(Math.abs(list) / LIST, 0, 1) * 0.85);
  add(p, {
    yaw: aside * 0.8,
    waistY: -aside * 0.36,
    chestY: -aside * 0.42,
    roll: -list,
    waistZ: list * 0.2,
    chestZ: list * 0.3,
    headZ: list * 0.4,
  });
}

export function drift(p: Pose, across: number, along: number, k: number, ground = false): void {
  const wide = Math.abs(across);
  const way = Math.sign(across) || 1;
  const side: Part = ground
    ? {
        ...(way > 0
          ? feet(1.1, 0.7, 3.3, -0.7, 0.35, 0.3, 0.2)
          : feet(3.3, -0.7, 1.1, 0.7, 0.3, 0.35, 0, 0.2)),
        py: -3,
        roll: -way * 0.34,
        waistZ: way * 0.1,
        chestZ: way * 0.12,
        chestY: -way * 0.16,
        yaw: way * 0.26,
      }
    : {
        ...lunge(way),
        roll: -way * LIST,
        waistZ: way * 0.16,
        chestZ: way * 0.26,
        chestY: -way * 0.2,
        yaw: way * 0.22,
      };
  const ahead: Part =
    along >= 0
      ? {
          pitch: 0.66,
          chestX: -0.16,
          headX: -0.4,
          ...legs([0.75, 1.4, 0.6, 0.12], [-0.42, 0.25, 1.0, 0.14]),
        }
      : {
          pitch: -0.42,
          chestX: 0.34,
          waistX: 0.14,
          headX: 0,
          ...legs([1.15, 0.7, -0.1, 0.14], [0.7, 1.25, 0.2, 0.18]),
        };
  put(p, side, wide * k);
  put(p, ahead, Math.abs(along) * k * (1 - wide * 0.5));
}

const BELOW: readonly Channel[] = [
  "px",
  "py",
  "pitch",
  "roll",
  "waistZ",
  "chestZ",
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
];
export function coast(
  p: Pose,
  way: Way,
  ridden: boolean,
  k: number,
  size: number,
  ground: boolean,
): void {
  const q = { ...p };
  if (ridden) drift(q, way.x, way.z, k, ground);
  else if (ground) put(q, skid(way, 0.35, size), k);
  else drift(q, -way.x, -way.z, k * 0.85);
  const tilt = q.pitch - p.pitch;
  for (const c of BELOW) p[c] = q[c];
  add(p, { chestX: -tilt * 0.5, headX: -tilt * 0.4 });
}

export function skid({ x, z }: Way, deep: number, size: number): Part {
  const way = Math.sign(x) || 1;
  const across: Part = {
    ...(way > 0
      ? feet(3.2 * size, 0.4, 0.3, -0.5 * size, 0.55, 0.2, 0, 0.75)
      : feet(0.3, -0.5 * size, 3.2 * size, 0.4, 0.2, 0.55, 0.75)),
    py: -(2.5 + 2 * deep) * size,
    px: -way * 0.6 * size,
    pitch: 0.08,
    roll: way * (0.14 + 0.2 * deep),
    yaw: way * 0.34,
    waistX: 0.18,
    waistY: way * 0.1,
    waistZ: way * 0.12,
    chestX: 0.24,
    chestY: way * 0.18,
    chestZ: way * 0.2,
    headX: -0.3,
    ...(way > 0
      ? { ...armL([-0.35, 1.2, -0.45]), ...armR([0.4, 0.9, -0.75]) }
      : { ...armR([-0.35, 1.2, -0.6]), ...armL([0.4, 0.9, -0.6]) }),
  };
  const along: Part =
    z < 0
      ? {
          ...feet(1.5 * size, 1.9 * size, 1.1 * size, -2.9 * size, 0.3, 0.35, 0, 0.55),
          py: -(2.4 + 1.9 * deep) * size,
          px: 0,
          pitch: 0.3 + 0.22 * deep,
          roll: 0,
          yaw: -0.2,
          waistX: 0.26,
          waistY: 0,
          waistZ: 0,
          chestX: 0.34,
          chestY: -0.12,
          chestZ: 0,
          headX: -0.85,
          ...armR([0.75, 0.8, -0.55]),
          ...armL([-0.6, 0.6, -0.35]),
        }
      : {
          ...feet(
            1.4 * size,
            -1.5 * size,
            1.0 * size,
            (2.6 + 1.2 * deep) * size,
            0.5,
            0.1,
            0.8,
            -0.16,
          ),
          py: -(2.4 + 2.3 * deep) * size,
          px: 0,
          pitch: -0.24 - 0.18 * deep,
          roll: 0,
          yaw: 0.24,
          waistX: 0.12,
          waistY: 0,
          waistZ: 0,
          chestX: 0.3,
          chestY: 0.1,
          chestZ: 0,
          headX: 0,
          ...armR([-0.7, 0.7, -0.7]),
          ...armL([0.7, 0.9, -0.35]),
        };
  return blend(across, along, Math.abs(z) / Math.max(0.01, Math.abs(x) + Math.abs(z)));
}

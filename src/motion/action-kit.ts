import type { Key } from "./keyframes.ts";
import type { Heft } from "./lead.ts";
import type { Tool } from "./melee-kit.ts";
import { armL, armR, type Part } from "./pose.ts";
import type { Palm } from "./posing.ts";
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
  pierce?: boolean;
  pump?: number;
  hand?: boolean;
  late?: number;
  bend?: number;
  flung?: number;
  climb?: number;
  fan?: readonly [open: number, from: number, to: number];
  whirl?: readonly [turns: number, from: number, to: number];
  heft?: Heft;
  cuff?: number;
  score?: readonly Key[];
  reel?: Reeling;
  palm?: Omit<Palm, "k">;
  row?: readonly Partial<Act>[];
  trail?: readonly [tool: Tool, pair: Tool];
}

export const lean = (x: number, y = 0, z = 0): Part => ({
  waistX: x * 0.42,
  chestX: x * 0.58,
  waistY: y * 0.45,
  chestY: y * 0.55,
  chestZ: z,
});
export const arms = (r: Parameters<typeof armR>[0], l: Parameters<typeof armL>[0]): Part => ({
  ...armR(r),
  ...armL(l),
});

export const SUPPORT: Part = armL([-0.95, 0, -1.05, -0.5]);
export const FREE: Part = armL([0.2, 0.4, -0.75]);
export const SPREAD = arms([0.3, 1.0, -0.4], [0.3, 1.0, -0.4]);
export const jab = (muzzle: string, side: "R" | "L" | "both", o: Partial<Act> = {}): Act => ({
  aim: side,
  kick: 1.7,
  legs: "charge",
  ...o,
  jab: muzzle,
  ready: {
    ...lean(0.32),
    pitch: 0.2,
    headX: -0.3,
    ...(side === "R"
      ? armL([-0.75, 0.3, -1.5, -0.2])
      : side === "L"
        ? armR([0.55, 0.5, -0.9])
        : {}),
    ...o.ready,
  },
  fire: {
    ...lean(-0.05),
    pitch: 0.04,
    headX: -0.08,
    pz: -0.3,
    ...(side === "R" ? armL([0.35, 0.9, -0.6]) : side === "L" ? armR([0.8, 0.6, -0.6]) : {}),
    ...o.fire,
  },
});

export const REFILL = 48;

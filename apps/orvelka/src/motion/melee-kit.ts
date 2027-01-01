import type { Trick } from "./flight.ts";
import type { Heft } from "./lead.ts";
import type { Side } from "./leg.ts";
import { armL, armR, feet, flipped, legs, type HoldName, type LegKey, type Part } from "./pose.ts";
import type { Reeling } from "./winch.ts";

export type Barrel = "cannonL" | "cannonR";
export type Tool =
  | "blade"
  | "pole"
  | "fistR"
  | "fistL"
  | "legR"
  | "legL"
  | "head"
  | "body"
  | "barL"
  | "barR"
  | Barrel;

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
  drill?: "bore" | "stab" | "stride";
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
  pointblank?: number;
  taut?: number;
  wake?: number;
  reel?: Reeling;
  sling?: "one" | "both";
  moor?: readonly Side[];
  lash?: boolean;
  next?: Strike;
}

export const twist = (y: number, lean = 0, side = 0): Part => ({
  yaw: y * 0.42,
  waistY: y * 0.48,
  chestY: y * 0.62,
  waistX: lean * 0.42,
  chestX: lean * 0.58,
  chestZ: side,
  waistZ: side * 0.4,
});

export const lunge = (
  lead: Side,
  ahead: number,
  behind: number,
  low: number,
  shift = 0,
  heel = 1,
): Part =>
  lead === "L"
    ? { ...feet(0.75, ahead, 0.85, -behind, 0.05, 0.55, heel), py: -low, pz: shift }
    : { ...feet(0.85, -behind, 0.75, ahead, 0.55, 0.05, 0, heel), py: -low, pz: shift };

export const air = (lead: Side, front: LegKey, rear: LegKey): Part =>
  lead === "L" ? legs(front, rear) : legs(rear, front);

export const COIL = (lead: Side): Part => ({
  ...lunge(lead, 1.0, 2.0, 1.7, -0.7, 0.2),
  ...air(lead, [1.15, 1.6, 0.4, 0.1], [-0.2, 0.75, 0.85, 0.14]),
});
export const DRIVE = (lead: Side): Part => ({
  ...lunge(lead, 3.4, 3.2, 2.8, 1.0),
  ...air(lead, [0.86, 0.95, 0.15, 0.12], [-0.52, 0.5, 1.0, 0.16]),
});

export const UPRIGHT = 1.15;
export const HANDS = {
  fore: { hand: [-1.2, 1.5], cross: -0.15 },
  back: { hand: [0.7, -2.1], cross: 0.5 },
} as const;
export const OFFHAND = {
  fore: [armL([-1.2, 0.2, -0.55, -0.15]), armL([0.95, 0.75, -0.5])],
  back: [armL([0.55, 0.6, -0.85]), armL([0.45, 1.1, -0.45])],
} as const;
export const handOf = (way: number): "fore" | "back" => (way > 0 ? "fore" : "back");

export const cut = (o: {
  tilt: number;
  from: number;
  to: number;
  lead: Side;
  lean?: number;
  side?: number;
  reach?: number;
  lift?: number;
}): Strike => {
  const way = Math.sign(o.to - o.from);
  const [back, front] = OFFHAND[handOf(way)];
  return {
    tool: "blade",
    lead: o.lead,
    wind: {
      ...twist(-way * 0.95, (o.lean ?? 0.5) * 0.1, way * 0.12),
      pitch: -0.05,
      ...COIL(o.lead),
      ...back,
    },
    hit: {
      ...twist(way * 0.92, o.lean ?? 0.5, -way * 0.3),
      pitch: 0.2,
      roll: -way * 0.1,
      ...DRIVE(o.lead),
      ...front,
    },
    arc: {
      tilt: o.tilt,
      edge: [o.from, o.to],
      ...HANDS[handOf(way)],
      ...(o.reach ? { reach: o.reach } : {}),
      ...(o.lift ? { lift: o.lift } : {}),
    },
  };
};

export const flash = (way: 1 | -1, tilt = 0.12): Strike => {
  const lead: Side = way > 0 ? "R" : "L";
  const [back, front] = OFFHAND[handOf(way)];
  return {
    tool: "blade",
    lead,
    apart: true,
    swing: 4.5,
    wind: {
      ...twist(-way * 1.15, 0.1),
      pitch: 0.95,
      roll: way * 0.3,
      headX: -0.55,
      headY: way * 0.4,
      ...COIL(lead),
      py: -1.6,
      ...back,
    },
    hit: {
      ...twist(way * 1.12, 0.3, -way * 0.16),
      pitch: 0.9,
      roll: -way * 0.5,
      headX: -0.5,
      headY: -way * 0.3,
      ...DRIVE(lead),
      py: -2.2,
      ...front,
    },
    arc: {
      tilt,
      edge: [-way * 2.45, way * 2.05],
      ...(way > 0 ? { hand: [-1.3, 1.5], cross: 0.45 } : { hand: [0.9, -2.1], cross: -0.2 }),
    },
  };
};

export const linger = (way: 1 | -1, o: Part = {}): Partial<Strike> & { after: Part } => {
  const lead: Side = way > 0 ? "R" : "L";
  return {
    poise: true,
    after: {
      ...twist(way * 1.25, 0.32, -way * 0.12),
      pitch: 0.24,
      headX: -0.12,
      headY: -way * 0.6,
      ...lunge(lead, 4.6, 4.4, 4.4, 0.4),
      ...air(lead, [1.3, 1.55, 0.3, 0.16], [-0.62, 0.5, 1.0, 0.2]),
      ...(way > 0 ? armL([1.05, 0.95, -0.2]) : armL([-0.7, 0.95, -0.35])),
      ...o,
    },
  };
};

export const brace = (lead: Side, o: Part = {}): Partial<Strike> & { after: Part } => ({
  poise: true,
  after: {
    ...twist(0, 0.66),
    pitch: 0.34,
    headX: -0.66,
    ...lunge(lead, 3.8, 3.6, 4.7, 1.1),
    ...air(lead, [1.2, 1.5, 0.3, 0.2], [-0.3, 1.0, 0.95, 0.24]),
    ...o,
  },
});

export const BASE = {
  kesa: cut({ tilt: 0.92, from: -2.15, to: 2.0, lead: "R", lean: 0.75 }),
  gyaku: cut({ tilt: 0.14, from: 2.05, to: -2.1, lead: "L", lean: 0.3 }),
  dou: cut({ tilt: 0.1, from: -2.2, to: 2.1, lead: "R", lean: 0.35 }),
  kaeshi: cut({ tilt: -0.55, from: 2.0, to: -2.1, lead: "L", lean: -0.1 }),
  kabuto: {
    tool: "blade",
    lead: "L",
    wind: {
      ...twist(-0.25, -0.85),
      pitch: -0.14,
      headX: 0.4,
      ...COIL("L"),
      py: 0.15,
      pz: -0.5,
      ...armL([-2.2, 0.25, -0.9]),
    },
    hit: {
      ...twist(0.18, 1.15),
      pitch: 0.28,
      headX: -0.7,
      ...DRIVE("L"),
      py: -3.6,
      pz: 1.2,
      ...armL([0.95, 0.7, -0.4]),
    },
    arc: { tilt: 1.5, hand: [-1.4, 1.3], edge: [-2.5, 1.35], cross: -0.3 },
  },
  age: {
    tool: "blade",
    lead: "R",
    wind: {
      ...twist(-0.55, 0.85),
      pitch: 0.2,
      headX: -0.5,
      ...COIL("R"),
      py: -3.7,
      ...legs([0.5, 1.8, 0.5], [1.2, 2.0, 0.3]),
      ...armL([-0.7, 0.35, -0.8]),
    },
    hit: {
      ...twist(0.6, -0.55),
      pitch: -0.1,
      headX: -0.1,
      ...lunge("R", 1.2, 1.4, -0.3, 0.3, 0.9),
      ...legs([-0.35, 0.3, 1.05], [0.5, 0.9, 0.9]),
      ...armL([0.7, 0.75, -0.3]),
    },
    arc: { tilt: 1.36, hand: [0.7, -2.0], edge: [2.0, -2.15], cross: 0.5 },
  },
  nuki: {
    tool: "blade",
    lead: "R",
    apart: true,
    wind: {
      ...twist(-0.95, 0.35),
      pitch: 0.42,
      headX: -0.4,
      ...COIL("R"),
      py: -2.4,
      ...armL([-0.9, 0.3, -0.9]),
    },
    hit: {
      ...twist(1.0, 0.45, -0.24),
      pitch: 0.46,
      headX: -0.3,
      ...DRIVE("R"),
      ...lunge("R", 3.8, 3.8, 3.3, 1.1),
      ...armL([1.0, 0.85, -0.25]),
    },
    arc: { tilt: 0.3, hand: [-0.9, 1.6], edge: [-2.4, 2.2], cross: 0.6 },
  },
  tsuki: {
    tool: "blade",
    lead: "R",
    wind: {
      ...twist(-1.05, 0.12),
      pitch: 0.04,
      ...COIL("R"),
      py: -2.1,
      pz: -1.1,
      ...armL([-1.35, 0.1, -0.35, -0.2]),
    },
    hit: {
      ...twist(0.72, 0.25),
      pitch: 0.3,
      headX: -0.3,
      ...DRIVE("R"),
      ...lunge("R", 4.0, 3.8, 3.1, 1.5),
      ...armL([1.05, 0.5, -0.2]),
    },
    lance: { wind: [-3.9, 0.7, -2.8], hit: [-1.2, 1.5, 6.4] },
  },
} satisfies Record<string, Strike>;

export const on = (
  base: Strike,
  o: { wind?: Part; hit?: Part; after?: Part; arc?: Partial<Arc>; both?: Part } & Partial<
    Omit<Strike, "wind" | "hit" | "after" | "arc">
  >,
): Strike => {
  const { wind, hit, arc, both, after, ...rest } = o;
  return {
    ...base,
    ...rest,
    wind: { ...base.wind, ...both, ...wind },
    hit: { ...base.hit, ...both, ...hit },
    ...(after ? { after } : {}),
    ...(base.arc ? { arc: { ...base.arc, ...arc } } : {}),
  };
};

export const LOOSE = (lead: Side): Part => ({
  ...lunge(lead, 1.6, 1.8, 1.8, 0.2, 0.4),
  ...air(lead, [0.9, 1.3, 0.3, 0.16], [-0.1, 0.9, 0.7, 0.2]),
});

export const FIST = {
  straight: {
    tool: "fistR",
    lead: "R",
    wind: {
      ...twist(-1.0, 0.12),
      ...COIL("R"),
      pz: -0.9,
      ...armR([0.85, 0.35, -1.95, 0.1]),
      ...armL([-1.2, 0.15, -1.2, -0.2]),
      rg: 1.2,
      lg: 1.2,
    },
    hit: {
      ...twist(0.95, 0.35),
      pitch: 0.24,
      headX: -0.3,
      ...DRIVE("R"),
      pz: 1.4,
      ...armR([-1.58, 0.02, -0.03, -0.35]),
      ...armL([0.35, 0.5, -1.7]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  jab: {
    tool: "fistL",
    lead: "L",
    wind: {
      ...twist(0.6, 0.12),
      ...COIL("L"),
      pz: -0.5,
      ...armL([0.7, 0.35, -1.95, -0.1]),
      ...armR([-1.15, 0.15, -1.45, 0.2]),
      rg: 1.2,
      lg: 1.2,
    },
    hit: {
      ...twist(-0.7, 0.32),
      pitch: 0.22,
      headX: -0.28,
      ...DRIVE("L"),
      pz: 1.3,
      ...armL([-1.58, 0.02, -0.03, 0.35]),
      ...armR([-0.6, 0.35, -1.95]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  body: {
    tool: "fistR",
    lead: "R",
    wind: {
      ...twist(-0.95, 0.5, 0.2),
      pitch: 0.1,
      ...COIL("R"),
      py: -3.2,
      ...armR([0.6, 0.7, -1.25]),
      ...armL([-1.1, 0.2, -1.7]),
      rg: 1.2,
      lg: 1.2,
    },
    hit: {
      ...twist(0.95, 0.5, -0.12),
      pitch: 0.24,
      headX: -0.5,
      ...DRIVE("R"),
      py: -3.5,
      ...armR([-1.05, 0.12, -0.85, 0.55]),
      ...armL([0.15, 0.5, -1.95]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  hook: {
    tool: "fistL",
    lead: "L",
    wind: {
      ...twist(1.0, 0.2, -0.1),
      ...COIL("L"),
      ...armL([0.45, 0.85, -1.35, 0.5]),
      ...armR([-0.75, 0.25, -1.6]),
      rg: 1.2,
      lg: 1.2,
    },
    hit: {
      ...twist(-1.0, 0.3, 0.2),
      pitch: 0.18,
      ...DRIVE("L"),
      ...armL([-1.45, 0.05, -0.85, -0.75]),
      ...armR([0.45, 0.45, -1.6]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  upper: {
    tool: "fistR",
    lead: "R",
    wind: {
      ...twist(-0.7, 0.85, 0.15),
      ...COIL("R"),
      py: -3.4,
      ...armR([0.55, 0.3, -1.3]),
      ...armL([-0.9, 0.3, -1.5]),
      rg: 1.2,
      lg: 1.2,
    },
    hit: {
      ...twist(0.75, -0.6),
      pitch: -0.1,
      headX: 0.1,
      ...lunge("R", 1.8, 1.8, -0.2, 0.6, 0.9),
      ...legs([-0.4, 0.25, 1.05], [0.6, 1.0, 0.7]),
      ...armR([-2.55, 0.1, -0.7]),
      ...armL([0.4, 0.5, -1.2]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  swat: {
    tool: "fistR",
    lead: "R",
    wind: {
      ...twist(-1.05, 0.1, 0.1),
      ...COIL("R"),
      ...armR([-1.35, 0.1, -0.7, -1.05]),
      ...armL([-1.0, 0.25, -0.8]),
    },
    hit: {
      ...twist(1.0, 0.45, -0.25),
      pitch: 0.18,
      ...DRIVE("R"),
      ...armR([-1.35, 0.05, -0.12, 0.65]),
      ...armL([0.7, 0.75, -0.6]),
    },
  },
  jabgun: {
    tool: "fistR",
    lead: "R",
    wind: {
      ...twist(-0.95, 0.1),
      ...COIL("R"),
      pz: -1.0,
      ...armR([0.7, 0.25, -1.85]),
      ...armL([-1.2, 0.2, -0.6]),
    },
    hit: {
      ...twist(0.85, 0.3),
      pitch: 0.26,
      headX: -0.3,
      ...DRIVE("R"),
      pz: 1.4,
      ...armR([-1.56, 0.02, -0.03, -0.3]),
      ...armL([0.8, 0.6, -0.5]),
    },
  },
  hammer: {
    tool: "fistR",
    lead: "L",
    wind: {
      ...twist(-0.5, -0.8),
      pitch: -0.12,
      headX: 0.35,
      ...COIL("L"),
      py: 0,
      ...armR([-2.9, 0.25, -0.7]),
      ...armL([-1.0, 0.4, -0.7]),
      rg: 1.2,
    },
    hit: {
      ...twist(0.5, 1.1),
      pitch: 0.26,
      headX: -0.7,
      ...DRIVE("L"),
      py: -3.2,
      ...armR([-0.9, 0.05, -0.1, 0.2]),
      ...armL([0.7, 0.7, -0.6]),
      rg: 1.2,
    },
  },
  shove: {
    tool: "fistR",
    lead: "L",
    wind: {
      ...twist(0, -0.35),
      pitch: -0.06,
      ...COIL("L"),
      py: -2.4,
      pz: -1.2,
      ...armR([0.45, 0.3, -2.1]),
      ...armL([0.45, 0.3, -2.1]),
      rg: -0.1,
      lg: -0.1,
    },
    hit: {
      ...twist(0, 0.6),
      pitch: 0.36,
      headX: -0.55,
      ...DRIVE("L"),
      pz: 1.6,
      ...armR([-1.72, 0.06, -0.08]),
      ...armL([-1.72, 0.06, -0.08]),
      rg: -0.2,
      lg: -0.2,
    },
  },
  tackle: {
    tool: "body",
    lead: "L",
    wind: {
      ...twist(0.2, 0.3),
      pitch: 0.1,
      ...COIL("L"),
      py: -2.8,
      pz: -0.9,
      ...armL([-0.4, 0.3, -1.6]),
      ...armR([0.3, 0.4, -1.2]),
    },
    hit: {
      ...twist(-1.05, 0.35, 0.1),
      pitch: 0.5,
      roll: 0.14,
      headX: -0.35,
      headY: 0.7,
      ...DRIVE("L"),
      ...lunge("L", 3.0, 3.6, 2.6, 1.4),
      ...armL([-0.6, 0.45, -1.95, 0.2]),
      ...armR([0.85, 0.5, -0.7]),
    },
  },
  butt: {
    tool: "head",
    lead: "L",
    wind: {
      ...twist(0, -0.6),
      pitch: -0.14,
      headX: 0.2,
      ...COIL("L"),
      py: -2.0,
      ...armR([0.3, 0.6, -1.1]),
      ...armL([0.3, 0.6, -1.1]),
    },
    hit: {
      ...twist(0, 0.9),
      pitch: 0.56,
      headX: -0.3,
      ...DRIVE("L"),
      ...lunge("L", 2.4, 3.4, 2.4, 1.6),
      ...armR([1.0, 0.7, -0.45]),
      ...armL([1.0, 0.7, -0.45]),
    },
  },
  whirl: {
    tool: "fistR",
    lead: "L",
    turns: 1,
    wind: {
      ...twist(-0.75, 0.2),
      ...COIL("L"),
      py: -2.6,
      ...armR([-0.5, 0.75, -1.2, -0.6]),
      ...armL([-0.9, 0.35, -1.4]),
    },
    hit: {
      ...twist(0.35, 0.2),
      pitch: 0.05,
      ...LOOSE("L"),
      py: -2.0,
      ...armR([-0.25, 1.5, -0.08]),
      ...armL([-0.25, 1.5, -0.08]),
      rg: 1.2,
      lg: 1.2,
    },
  },
  stomp: {
    tool: "legR",
    lead: "R",
    leap: true,
    press: 3,
    at: [0, 0.4],
    wind: {
      ...twist(0.12, -0.3),
      pitch: -0.16,
      headX: 0.45,
      py: 3.8,
      pz: -0.4,
      ...legs([1.0, 1.75, 0.5, 0.14], [2.0, 2.05, -0.25, 0.14]),
      Lx: 0.5,
      Lz: 0.6,
      Rx: 0.5,
      Rz: 1.2,
      ...armR([-0.7, 1.25, -0.6]),
      ...armL([-0.7, 1.25, -0.6]),
    },
    hit: {
      ...twist(-0.1, 0.3),
      pitch: -0.1,
      headX: -0.55,
      py: 2.4,
      pz: 1.4,
      ...legs([0.5, 1.8, 0.6, 0.18], [1.3, 0.14, -0.25, 0.04]),
      Lx: 0.6,
      Lz: 0.4,
      Rx: 0.4,
      Rz: 3.0,
      ...armR([0.75, 1.15, -0.45]),
      ...armL([0.75, 1.15, -0.45]),
    },
    after: {
      ...twist(0, 0.7),
      pitch: 0.3,
      headX: -0.6,
      ...lunge("R", 3.0, 1.8, 3.4, 1.6, 0.4),
      ...legs([0.2, 1.5, 0.8, 0.14], [1.1, 1.5, 0.2, 0.12]),
      ...armR([0.7, 0.95, -0.5]),
      ...armL([0.7, 0.95, -0.5]),
    },
  },
  push: {
    tool: "legR",
    lead: "L",
    wind: {
      ...twist(-0.35, 0.35),
      pitch: 0,
      py: -1.6,
      pz: -0.6,
      ...legs([0.15, 0.5, 0.2, 0.1], [1.9, 2.05, -0.2, 0.1]),
      Lx: 0.4,
      Lz: -0.4,
      ...armR([0.2, 0.55, -1.0]),
      ...armL([-0.6, 0.55, -0.9]),
    },
    hit: {
      ...twist(0.3, -0.55),
      pitch: -0.42,
      headX: 0.4,
      py: -0.9,
      pz: 1.0,
      ...legs([-0.35, 0.3, 0.6, 0.1], [1.95, 0.12, -0.25, 0.02]),
      Lx: 0.35,
      Lz: -0.9,
      ...armR([0.8, 0.75, -0.6]),
      ...armL([0.35, 0.95, -0.6]),
    },
  },
  round: {
    tool: "legR",
    lead: "L",
    wind: {
      ...twist(-0.8, 0.15),
      pitch: 0.06,
      py: -1.8,
      ...legs([0.2, 0.7, 0.3, 0.1], [0.5, 1.9, 0.7, 0.6]),
      Lx: 0.4,
      Lz: 0.2,
      ...armR([0.5, 0.7, -0.9]),
      ...armL([-0.8, 0.5, -0.9]),
    },
    hit: {
      yaw: 1.15,
      waistY: -0.45,
      chestY: -0.5,
      waistX: 0.1,
      chestX: 0.12,
      chestZ: 0.25,
      pitch: -0.2,
      roll: 0.62,
      py: -0.5,
      pz: 0.6,
      headX: 0.1,
      ...legs([-0.1, 0.3, 0.7, 0.05], [1.35, 0.08, 0.85, 0.75]),
      Lx: 0.3,
      Lz: 0,
      ...armR([0.9, 0.9, -0.5]),
      ...armL([-0.3, 1.0, -0.7]),
    },
  },
  high: {
    tool: "legR",
    lead: "L",
    flip: -1,
    at: [0, 1.6],
    wind: {
      ...twist(-0.2, 0.65),
      pitch: 0.2,
      py: -3.2,
      ...legs([0.9, 1.7, 0.3, 0.1], [0.3, 1.5, 0.8, 0.12]),
      Lx: 0.5,
      Lz: 0.6,
      ...armR([0.8, 0.5, -0.5]),
      ...armL([0.8, 0.5, -0.5]),
    },
    hit: {
      ...twist(0.1, -0.3),
      pitch: -0.32,
      headX: -0.1,
      py: 0.6,
      pz: 0.6,
      ...legs([-0.3, 0.3, 0.9, 0.1], [1.4, 0.1, 0.5, 0.06]),
      Lx: 0.4,
      Lz: -0.6,
      ...armR([0.6, 1.0, -0.5]),
      ...armL([0.6, 1.0, -0.5]),
    },
    after: {
      ...twist(0, -0.2),
      pitch: -0.2,
      headX: -0.1,
      py: 0.2,
      ...legs([0.7, 1.5, 0.8, 0.12], [1.1, 0.5, 0.9, 0.08]),
      Lx: 0.4,
      Lz: -0.4,
      ...armR([0.3, 1.1, -0.7]),
      ...armL([0.3, 1.1, -0.7]),
    },
  },
  flying: {
    tool: "legR",
    lead: "R",
    wind: {
      ...twist(-0.3, 0.45),
      pitch: 0.2,
      py: -0.8,
      ...legs([1.1, 1.9, 0.6, 0.1], [1.7, 2.0, 0.2, 0.1]),
      Lx: 0.5,
      Lz: -0.6,
      ...armR([0.3, 0.6, -1.1]),
      ...armL([-0.5, 0.6, -1.1]),
    },
    hit: {
      ...twist(0.35, -0.3),
      pitch: -0.75,
      headX: 0.6,
      py: 0.4,
      pz: 1.0,
      ...legs([0.55, 1.9, 0.8, 0.12], [1.5, 0.06, 0.1, 0.02]),
      Lx: 0.5,
      Lz: -0.6,
      ...armR([0.9, 0.8, -0.4]),
      ...armL([0.5, 1.1, -0.5]),
    },
  },
} satisfies Record<string, Strike>;

export const TWO = { two: true } as const;
export const GLOVE: Part = { rg: 1.2, lg: 1.2 };

export const wide: Part = { Lx: 1.3, Rx: 1.3 };

export const OTHER: Partial<Record<Tool, Tool>> = {
  fistR: "fistL",
  fistL: "fistR",
  legR: "legL",
  legL: "legR",
  barR: "barL",
  barL: "barR",
  cannonL: "cannonR",
  cannonR: "cannonL",
  blade: "pole",
  pole: "blade",
};
export const mirrored = (S: Strike): Strike => ({
  ...S,
  tool: OTHER[S.tool] ?? S.tool,
  lead: S.lead === "R" ? "L" : "R",
  wind: flipped(S.wind),
  hit: flipped(S.hit),
  ...(S.after ? { after: flipped(S.after) } : {}),
  ...(S.heft
    ? { heft: { ...(S.heft.R ? { L: S.heft.R } : {}), ...(S.heft.L ? { R: S.heft.L } : {}) } }
    : {}),
  ...(S.at ? { at: [-S.at[0], S.at[1]] } : {}),
  ...(S.moor ? { moor: S.moor.map((side) => (side === "R" ? "L" : "R")) } : {}),
  ...(S.next ? { next: mirrored(S.next) } : {}),
});

export const HEFTY = { two: true, both: wide } as const;

export const THRUST: Strike = on(BASE.tsuki, {
  swing: 4,
  apart: true,
  wind: {
    ...twist(-1.1, 0.05),
    pitch: 1.0,
    headX: -0.6,
    py: -1.6,
    ...armL([-1.9, 0.1, -0.5, -0.2]),
  },
  hit: { ...twist(0.75, 0.05), pitch: 1.12, headX: -0.75, py: -1.8, ...armL([1.2, 0.5, -0.15]) },
  lance: { wind: [-3.5, 0.6, -2.6], hit: [-1.1, 0.9, 6.4] },
});

export const SAILS = {
  open: { sail: 1.25, sailUp: 0.55, sailBack: -0.2 },
  furled: { sail: 0.1, sailUp: -0.2, sailBack: 0.9 },
} satisfies Record<string, Part>;

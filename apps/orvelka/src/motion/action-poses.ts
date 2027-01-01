import { byMove } from "#/by-move.ts";
import { FREE, lean, type Act, type Brace } from "./action-kit.ts";
import { MOTIONS } from "./motions.ts";
import { feet, legs, type Part } from "./pose.ts";

export const BRACES: Record<Brace, { ground: Part; air: Part }> = {
  none: { ground: {}, air: {} },
  stand: {
    ground: { ...feet(0.8, 1.2, 0.9, -1.3, 0.12, 0.4, 0.1), py: -1.1 },
    air: legs([0.45, 0.8, 0.5, 0.14], [0.05, 0.6, 0.7, 0.16]),
  },
  brace: {
    ground: { ...feet(1.0, 2.3, 1.1, -2.5, 0.1, 0.55, 0.3), py: -2.3 },
    air: legs([0.62, 0.7, 0.2, 0.18], [-0.36, 0.62, 0.8, 0.2]),
  },
  wide: {
    ground: { ...feet(1.8, 1.5, 1.8, -1.7, 0.4, 0.5, 0.15), py: -2.2 },
    air: legs([0.7, 1.0, 0.25, 0.34, 0.2], [0.35, 1.0, 0.35, 0.34, 0.2]),
  },
  kneel: {
    ground: { ...feet(1.0, 2.5, 0.9, -2.3, 0.1, 0.25, 1.05), py: -4.0 },
    air: legs([1.0, 1.35, 0.25, 0.16], [-0.02, 1.35, 0.8, 0.18]),
  },
  charge: {
    ground: { ...feet(0.9, 2.6, 0.9, -3.2, 0.1, 0.4, 0.9), py: -2.4 },
    air: legs([0.8, 1.2, 0.6, 0.14], [-0.46, 0.45, 1.0, 0.16]),
  },
  leap: {
    ground: { ...feet(0.9, 1.4, 0.9, -1.8, 0.1, 0.4, 0.5), py: -1.8 },
    air: legs([1.1, 1.75, 0.5, 0.14], [0.5, 1.7, 0.8, 0.16]),
  },
};

export const REFILLS = byMove(MOTIONS, (m) => m.refills);

const ACTS = byMove(MOTIONS, (m) => m.acts);

const KIND: Record<string, Act> = {
  shot: { ready: { ...FREE }, aim: "R", kick: 1.2, legs: "brace" },
  melee: { ready: { ...lean(0.35), pitch: 0.4, headX: -0.3 }, legs: "charge" },
};

export function actOf(id: string, weapon: string, timesInRow = 1): Act {
  for (let n = id; n.includes("."); n = n.slice(0, n.lastIndexOf("."))) {
    const act = ACTS[n];
    if (act) return { ...act, ...act.row?.[Math.min(timesInRow - 2, act.row.length - 1)] };
  }
  return KIND[weapon === "melee" ? "melee" : "shot"]!;
}

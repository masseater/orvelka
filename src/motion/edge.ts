import type { Strike } from "./melee-kit.ts";
import { MIGHT, STRIKES } from "./melee-poses.ts";

export type Edge = "slash" | "thrust" | "bash";

const PLANKS: ReadonlySet<string> = new Set(["capstan"]);

export const strikeOn = (id: string, stage: number): Strike | undefined =>
  STRIKES[id]?.[stage] ?? STRIKES[id]?.at(-1) ?? MIGHT[id]?.strike;

export function edgeOf(id: string, stage: number): Edge | undefined {
  const strike = strikeOn(id, stage);
  if (!strike) return undefined;
  if (strike.tool !== "blade" && strike.tool !== "pole") return "bash";
  if (strike.lance || strike.drill) return "thrust";
  return PLANKS.has(id.split(".")[0]!) ? "bash" : "slash";
}

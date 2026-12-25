import { MACHINES } from "#/tuning/index.ts";
import { hasMech } from "./library.ts";

export const ROSTER: readonly number[] = MACHINES.map((m, i) => ({ m, i }))
  .filter(({ m }) => hasMech(m.id))
  .sort((p, q) => q.m.cost - p.m.cost || p.i - q.i)
  .map(({ i }) => i);
export const COSTS: readonly number[] = [...new Set(ROSTER.map((i) => MACHINES[i]!.cost))];

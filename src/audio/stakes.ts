import { PERIL } from "#/hud/index.ts";
import { bySlot } from "#/sim/index.ts";
import type { Hearing } from "./hearing.ts";

export function outcome({ w, ears }: Hearing): number {
  return w.winner === 2 ? 0 : ears.some((q) => bySlot(w, q.slot)!.team === w.winner) ? 1 : -1;
}

export function stakes({ w, ears }: Hearing): number {
  const me = bySlot(w, ears[0]!.slot)!;
  if (w.over) return 0;
  const poor = Math.min(...w.gauge) < 2500 ? 0.5 : 0;
  const hurt = me.hp < me.hpMax * PERIL ? 0.25 : 0;
  const lit = w.fighters.some((f) => f.burstLeft > 0) ? 0.6 : 0;
  const late = w.timeLeft < 60 * 45 ? 0.35 : 0;
  return Math.min(1, poor + hurt + lit + late);
}

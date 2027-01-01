import { TAU, clamp } from "#/math.ts";
import { meleeOf, type Fighter, type World } from "#/sim/state.ts";
import { stageTiming } from "#/sim/timing.ts";
import { legOf } from "./plot.ts";

function spunAt(f: Fighter, frame: number): number {
  const { stages } = meleeOf(f)!;
  const spin = stages[f.meleeStage]!.path?.spin ?? 0;
  const { at, past } = stageTiming(f);
  if (!stages[f.meleeStage - 1]?.path?.spin)
    return spin * TAU * clamp(frame / past, 0, 1) * clamp(frame / past, 0, 1);
  const rate = spin / at;
  const rest = Math.ceil(spin) - spin + 1;
  const slowing = clamp(((frame - at) * rate) / (2 * rest), 0, 1);
  return (Math.min(frame, at) * rate + rest * slowing * (2 - slowing)) * TAU;
}
export const turnsAt = (f: Fighter, frame: number): number => spunAt(f, frame) / TAU;
export const spinOf = (w: World, f: Fighter): number =>
  f.meleePhase === 1 && meleeOf(f)?.stages[f.meleeStage]!.path?.spin && !spilled(w, f)
    ? f.meleeSide * (spunAt(f, f.moveFrame) - spunAt(f, f.moveFrame - 1))
    : 0;

export const holds = (w: World, f: Fighter): boolean =>
  w.fighters.some((v) => v.grippedBy === f.slot);
export function spilled(w: World, f: Fighter): boolean {
  const d = meleeOf(f)!;
  return (
    !holds(w, f) &&
    (f.moveFrame > stageTiming(f).at
      ? d.stages[f.meleeStage]!.grip !== undefined && f.hitsLanded > 0
      : legOf(d, f.meleeStage)?.freed !== undefined)
  );
}

import { atan2, wrap } from "#/math.ts";
import { ST, meleeOf, type Fighter } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";

export const tier = (table: readonly (readonly [number, number])[], ratio: number): number => {
  for (const [limit, rate] of table) if (ratio <= limit) return rate;
  return 1;
};

export function facingError(f: Fighter, x: number, z: number): number {
  return Math.abs(wrap(atan2(x - f.x, z - f.z) - f.yaw));
}

const during = (f: Fighter, span: { from: number; to: number } | undefined): boolean =>
  span !== undefined && f.moveFrame >= span.from && f.moveFrame <= span.to;
export const shielded = (f: Fighter, angle: number): boolean =>
  f.state === ST.guard &&
  f.stateFrame < f.stateLength - SYSTEM.react.guardEnd &&
  angle <= SYSTEM.react.guardArc;
export const walled = (f: Fighter, angle: number): boolean =>
  during(f, f.action?.barrier) &&
  (f.action!.barrier!.around === true || angle < SYSTEM.react.barrierArc);
export const braced = (f: Fighter): boolean => during(f, f.action?.counter);

export function armored(f: Fighter): boolean {
  const d = meleeOf(f);
  if (!d) return during(f, f.action?.armor);
  const [first] = d.stages;
  return (
    d.armor === true &&
    f.meleeStage === 0 &&
    (f.meleePhase === 0 || f.moveFrame < first!.start + first!.active)
  );
}

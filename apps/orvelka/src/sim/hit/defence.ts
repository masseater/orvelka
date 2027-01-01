import { atan2, wrap } from "#/math.ts";
import { ST, meleeOf, type Fighter } from "#/sim/state.ts";
import { SYSTEM, type ActionDef, type MeleeDef } from "#/tuning/index.ts";

export const tier = (table: readonly (readonly [number, number])[], ratio: number): number => {
  for (const [limit, rate] of table) if (ratio <= limit) return rate;
  return 1;
};

export function facingError(f: Fighter, x: number, z: number): number {
  return Math.abs(wrap(atan2(x - f.x, z - f.z) - f.yaw));
}

const during = (f: Fighter, span: { from: number; to: number } | undefined): boolean =>
  span !== undefined && f.moveFrame >= span.from && f.moveFrame <= span.to;
const raised = (f: Fighter): boolean =>
  f.state === ST.guard
    ? f.stateFrame < f.stateLength - SYSTEM.react.guardEnd
    : f.state === ST.guardHit && f.stateLength <= SYSTEM.react.guardLock;
export const shielded = (f: Fighter, angle: number): boolean =>
  raised(f) && angle <= SYSTEM.react.guardArc;
const opens = (f: Fighter, { stages: [first] }: MeleeDef): boolean =>
  f.meleeStage === 0 && (f.meleePhase === 0 || f.moveFrame < first!.start + first!.active);

const FRONTAL: ActionDef["barrier"] = { from: 0, to: 0 };

export function barrierOf(f: Fighter): ActionDef["barrier"] {
  const d = meleeOf(f);
  if (d) return d.barrier && opens(f, d) ? FRONTAL : undefined;
  return during(f, f.action?.barrier) ? f.action!.barrier : undefined;
}

export function walled(f: Fighter, angle: number): boolean {
  const barrier = barrierOf(f);
  return barrier !== undefined && (barrier.around === true || angle < SYSTEM.react.barrierArc);
}

export const braced = (f: Fighter): boolean => during(f, f.action?.counter);

export function armored(f: Fighter): boolean {
  const d = meleeOf(f);
  return d ? d.armor === true && opens(f, d) : during(f, f.action?.armor);
}

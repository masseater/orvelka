import { DEG, atan2, len2, turnTo, wrap } from "#/math.ts";
import { alive, floored, limp } from "#/sim/condition.ts";
import { drag, toGoal } from "#/sim/move/index.ts";
import { burstOf, bySlot, type Fighter, type World } from "#/sim/state.ts";
import { strikeFrame } from "#/sim/timing.ts";
import { SYSTEM, windup, type MeleeDef, type MeleeStage } from "#/tuning/index.ts";

export function targetIsFloored(w: World, f: Fighter): boolean {
  const foe = bySlot(w, f.moveTarget);
  return foe !== undefined && floored(foe);
}

const climbsBy = (f: Fighter, s: MeleeStage): number =>
  s.path
    ? SYSTEM.melee.path.trackHeight
    : SYSTEM.melee.bladeTall + SYSTEM.melee.swing.climbMax * (strikeFrame(f, s) - 1);

export function inReach(w: World, f: Fighter, d: MeleeDef, scale: number): boolean {
  const t = bySlot(w, f.moveTarget);
  return (
    t !== undefined &&
    alive(t) &&
    Math.abs(t.y - f.y) < climbsBy(f, d.stages[0]!) &&
    len2(t.x - f.x - f.vx, t.z - f.z - f.vz) <= windup(d, f.rushPace) * scale
  );
}

export function fleeing(w: World, f: Fighter): number {
  const t = bySlot(w, f.moveTarget);
  if (!t || !limp(t)) return 0;
  const [dx, dz] = [t.x - f.x, t.z - f.z];
  return Math.max(0, (t.vx * dx + t.vz * dz) / Math.max(1, len2(dx, dz)));
}

export const rushLimit = (f: Fighter, d: MeleeDef, far: number): number =>
  (far - windup(d)) * (burstOf(f)?.chase ?? 1) + f.rushFled;

export function waitBraced(w: World, f: Fighter): void {
  const { fx, fz } = toGoal(w, f);
  f.dirX = fx;
  f.dirZ = fz;
  f.yaw = turnTo(f.yaw, atan2(fx, fz), SYSTEM.move.stopTurn);
  drag(f, SYSTEM.melee.brake);
  f.vy *= SYSTEM.melee.sink;
}

export function targetInFront(w: World, f: Fighter): boolean {
  const t = bySlot(w, f.moveTarget);
  return (
    t !== undefined &&
    Math.abs(wrap(atan2(t.x - f.x, t.z - f.z) - atan2(f.dirX, f.dirZ))) <=
      SYSTEM.melee.rush.frontCone * DEG
  );
}

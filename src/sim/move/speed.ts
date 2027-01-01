import { len2 } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { glideSpeed, legsOf } from "#/sim/legs.ts";
import { groundAt } from "#/sim/stage.ts";
import { burstOf, spec, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM, type Legs } from "#/tuning/index.ts";

export function drag(f: Fighter, keep: number): void {
  f.vx *= keep;
  f.vz *= keep;
}

export function coast(f: Fighter, keep: number): void {
  const v = len2(f.vx, f.vz);
  const least = f.grounded ? 0 : SYSTEM.inertia.least * glideSpeed(legs(f)) * speedRate(f);
  if (v > 0) drag(f, Math.max(keep, Math.min(1, least / v)));
}

const brave = (f: Fighter): number => (f.standLeft > 0 ? SYSTEM.stand.speed : 1);
const thrift = (f: Fighter): number =>
  (burstOf(f)?.boostCost ?? 1) * (f.standLeft > 0 ? SYSTEM.stand.boostCost : 1);
export const speedRate = (f: Fighter): number =>
  (burstOf(f)?.speed ?? 1) *
  brave(f) *
  spec(f).modes[f.mode]!.speed *
  (f.slowLeft > 0 ? SYSTEM.react.slow : 1);
export const rushRate = (f: Fighter): number =>
  speedRate(f) * (1 + ((burstOf(f)?.chase ?? 1) - 1) * SYSTEM.melee.rush.chaseShare);
export const dashCost = (f: Fighter): number =>
  Math.round((SYSTEM.boostMax / spec(f).modes[f.mode]!.dashes) * thrift(f));

export function spend(f: Fighter, amount: number): void {
  f.boost = Math.max(0, f.boost - amount * thrift(f));
}

export const legs = (f: Fighter): Legs => legsOf(spec(f), f.mode);

export function roomBefore(
  f: Fighter,
  t: Fighter | undefined,
  x: number,
  z: number,
  wide: number,
): number {
  if (!t || !alive(t)) return Infinity;
  const [dx, dz] = [t.x - f.x, t.z - f.z];
  const along = dx * x + dz * z;
  return along > 0 && Math.abs(dx * z - dz * x) < wide ? along : Infinity;
}

export function levelAhead(w: World, f: Fighter, t: Fighter, x: number, z: number): number {
  const { radius, vault } = SYSTEM.body;
  const far = 2 * radius + len2(f.vx, f.vz);
  return Math.max(t.y, groundAt(w.stage, f.x + x * far, f.z + z * far, f.y + vault));
}

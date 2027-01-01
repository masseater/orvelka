import { atan2, clamp, cos, len2, sin, turnTo } from "#/math.ts";
import { alive, limp } from "#/sim/condition.ts";
import { bySlot, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { levelAhead, roomBefore } from "./speed.ts";

export function brakeFrom(
  f: Fighter,
  [vx, vz]: readonly [number, number],
  dx: number,
  dz: number,
  stop: number,
): void {
  const v = len2(vx, vz);
  if (v < 0.01) return;
  const [x, z] = [vx / v, vz / v];
  const lack = Math.min(v - SYSTEM.melee.rush.brake, dx * x + dz * z - stop) - f.vx * x - f.vz * z;
  if (lack <= 0) return;
  f.vx += x * lack;
  f.vz += z * lack;
}

const straight = (): number => 0;

export function chase(
  w: World,
  f: Fighter,
  speed: number,
  bend: number,
  hold = 0,
  led = true,
  veer: (far: number) => number = straight,
): number {
  const t = bySlot(w, f.moveTarget);
  const homing = f.tracking > 0 && led;
  let ty = led || !f.tracking ? 0 : f.vy;
  let dist = 999;
  if (t && alive(t)) {
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    dist = len2(dx, dz);
    if (homing) {
      f.yaw = turnTo(f.yaw, atan2(dx, dz), bend);
      const way = f.yaw + veer(dist);
      f.dirX = sin(way);
      f.dirZ = cos(way);
      ty = clamp(
        t.vy + (levelAhead(w, f, t, f.dirX, f.dirZ) - f.y) * SYSTEM.melee.rush.climb,
        -speed * SYSTEM.melee.rush.climbMax,
        speed * SYSTEM.melee.rush.climbMax,
      );
    }
  }
  if (!homing)
    f.yaw = turnTo(f.yaw, atan2(f.dirX, f.dirZ), Math.max(bend, SYSTEM.melee.swing.turn));
  const v = Math.min(
    speed,
    Math.max(0, (homing ? dist : roomBefore(f, t, f.dirX, f.dirZ, hold)) - hold),
  );
  f.vx = f.dirX * v;
  f.vz = f.dirZ * v;
  f.vy = ty;
  if (ty > 0.02) f.grounded = 0;
  return dist;
}

export function roomShare(w: World, f: Fighter): number {
  const t = bySlot(w, f.moveTarget);
  const v = len2(f.vx, f.vz);
  return t && limp(t) && v >= 0.1
    ? clamp(
        (roomBefore(f, t, f.vx / v, f.vz / v, SYSTEM.glide.foe.stop) - SYSTEM.glide.foe.stop) / v,
        0,
        1,
      )
    : 1;
}

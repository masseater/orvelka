import { atan2, cos, len2, len3, sin } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { segmentHit } from "#/sim/stage.ts";
import { bySlot, serial, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { bearing, goalAt } from "./goal.ts";
import { launch, releaseChild } from "./launch.ts";
import { lockOn } from "./lock.ts";

export function stepDrone(w: World, s: Shot): void {
  const o = bySlot(w, s.owner)!;
  const d = s.spec;
  if (s.age > d.life) {
    s.dead = 1;
    return;
  }
  const foe = bySlot(w, s.target);
  if (!foe || !alive(foe)) s.target = o.target;
  if (s.fuse && --s.fuse === 0) {
    const { target, red } = lockOn(w, o, bySlot(w, s.target));
    return releaseChild(w, o, s, goalAt(s.target, target, red));
  }
  const prey = d.wary && s.age > (d.delay ?? 0) ? closest(w, s, d.wary) : null;
  if (prey) return releaseChild(w, o, s, goalAt(prey.slot, prey, true));
  if (d.wary && !d.seek) return;
  const own = d.around === "owner";
  const near = d.seek && s.age <= (d.park ?? d.life) ? (own ? o : bySlot(w, s.target)) : undefined;
  if (near && alive(near)) {
    const a = near.yaw + ((serial(s.id) * 5) % 8) * 0.785398 + s.age * SYSTEM.shot.drone.spin;
    const gx = near.x + sin(a) * d.seek! - s.x;
    const gy =
      near.y + SYSTEM.shot.drone.height + ((serial(s.id) * 3) % 5) * SYSTEM.shot.drone.layer - s.y;
    const gz = near.z + cos(a) * d.seek! - s.z;
    const far = Math.max(0.01, len3(gx, gy, gz));
    const v = Math.min(d.speed, far * SYSTEM.shot.drone.rate);
    const k = own ? 1 : 0;
    s.vx += ((gx / far) * v + o.vx * k - s.vx) * SYSTEM.shot.drone.grip;
    s.vy += ((gy / far) * v + o.vy * k - s.vy) * SYSTEM.shot.drone.grip;
    s.vz += ((gz / far) * v + o.vz * k - s.vz) * SYSTEM.shot.drone.grip;
    if (!own) s.length = atan2(near.x - s.x, near.z - s.z);
  } else if (!d.run) {
    s.vx *= SYSTEM.shot.drone.drag;
    s.vy *= SYSTEM.shot.drone.drag;
    s.vz *= SYSTEM.shot.drone.drag;
  } else if (segmentHit(w.stage, s.x, s.y, s.z, s.x + s.vx, s.y, s.z + s.vz) >= 0) {
    s.vx = 0;
    s.vz = 0;
  }
  s.x += s.vx;
  s.y += s.vy;
  s.z += s.vz;
  const at = s.age - (d.delay ?? 0);
  if (!d.wary && at >= 0 && at % (d.every ?? 40) === 0 && s.hits < (d.shots ?? 1) && d.child) {
    s.hits++;
    const lock = lockOn(w, o, bySlot(w, s.target));
    if (lock.target && alive(lock.target)) {
      s.length = bearing(s, lock.target);
      launch(
        w,
        o,
        d.child,
        [s.x, s.y, s.z],
        s.length,
        0,
        0,
        s.source,
        s.damageRate,
        goalAt(s.target, lock.target, lock.red),
      );
    }
  }
}

export function closest(w: World, s: Shot, sight: number): Fighter | null {
  let best: Fighter | null = null;
  let far = sight;
  for (const v of w.fighters) {
    if (v.team === s.team || !alive(v)) continue;
    const d = len2(v.x - s.x, v.z - s.z);
    if (d < far) {
      far = d;
      best = v;
    }
  }
  return best;
}

import { atan2, cos, len2, len3, sin } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { segmentHit } from "#/sim/stage.ts";
import { bySlot, serial, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { bearing, goalAt } from "./goal.ts";
import { launch, nextChild, releaseChild } from "./launch.ts";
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
    const { rate, grip } = d.dial === undefined ? SYSTEM.shot.drone : SYSTEM.shot.drone.dial;
    const [x, y, z] = d.dial === undefined ? ringed(s, near) : dialed(s, o, near);
    const [gx, gy, gz] = [x - s.x, y - s.y, z - s.z];
    const far = Math.max(0.01, len3(gx, gy, gz));
    const v = Math.min(d.speed, far * rate);
    const k = own ? 1 : 0;
    s.vx += ((gx / far) * v + o.vx * k - s.vx) * grip;
    s.vy += ((gy / far) * v + o.vy * k - s.vy) * grip;
    s.vz += ((gz / far) * v + o.vz * k - s.vz) * grip;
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
  const next = nextChild(s);
  if (!d.wary && at >= 0 && at % (d.every ?? 40) === 0 && s.hits < (d.shots ?? 1) && next) {
    s.hits++;
    const lock = lockOn(w, o, bySlot(w, s.target));
    if (lock.target && alive(lock.target)) {
      s.length = bearing(s, lock.target);
      launch(
        w,
        o,
        next,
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

function ringed({ id, age, spec }: Shot, { x, y, z, yaw }: Fighter): [number, number, number] {
  const { spin, height, layer } = SYSTEM.shot.drone;
  const a = yaw + ((serial(id) * 5) % 8) * 0.785398 + age * spin;
  return [
    x + sin(a) * spec.seek!,
    y + height + ((serial(id) * 3) % 5) * layer,
    z + cos(a) * spec.seek!,
  ];
}

function dialed({ spec }: Shot, o: Fighter, { x, y, z }: Fighter): [number, number, number] {
  const { ahead, height } = SYSTEM.shot.drone.dial;
  const h = atan2(x - o.x, z - o.z);
  const side = sin(spec.dial!) * spec.seek!;
  return [
    x - sin(h) * ahead - cos(h) * side,
    y + height + cos(spec.dial!) * spec.seek!,
    z - cos(h) * ahead + sin(h) * side,
  ];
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

import { atan2, clamp, cos, len2, outsideCone, sin, turnTo } from "#/math.ts";
import { heartOf } from "#/sim/condition.ts";
import type { Hit } from "#/sim/hit/index.ts";
import { segmentHit, surfaceAt } from "#/sim/stage.ts";
import { ST, bySlot, type Shot, type World } from "#/sim/state.ts";
import { erode } from "#/sim/walls.ts";
import { SYSTEM, reachOf } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { firstObstacle, segToBody, type Block } from "./collide.ts";
import { homeIn } from "./flight.ts";
import { aimPoint, goalOf, sway } from "./goal.ts";
import { LASER_TICK, hitBy, hurtObstacle, wears } from "./impact.ts";
import { poseFacing, turnsBody } from "./launch.ts";
import {
  clearMuzzle,
  detachedAt,
  isDetached,
  muzzleOffset,
  shinesOnTheMove,
  swings,
} from "./muzzle.ts";

export function stepLaser(w: World, s: Shot, hits: Hit[], lures: readonly Shot[]): void {
  const o = bySlot(w, s.owner)!;
  if (s.age > s.spec.life || !o.action || o.action.id !== s.source || o.state === ST.dead) {
    s.dead = 1;
    return;
  }
  const sp = o.action.spawns![s.spawnIndex]!;
  const heading = atan2(s.vx, s.vz);
  const free = swings(o, sp);
  if (
    shinesOnTheMove(o, sp) &&
    outsideCone(
      o.yaw,
      s.vx,
      s.vy,
      s.vz,
      (o.action.arc ?? SYSTEM.lock.sideArc) + SYSTEM.lock.beamOverrun,
    )
  ) {
    s.dead = 1;
    return;
  }
  const [right, up, front] = muzzleOffset(o, sp);
  const from: V3 = [right * o.side, up, front];
  [s.x, s.y, s.z] = isDetached(o, sp)
    ? detachedAt(w, o, from, goalOf(w, o))
    : free
      ? clearMuzzle(
          w,
          o,
          poseFacing(o, o.action.move === "free" ? heading : o.yaw),
          from,
          atan2(s.vy, len2(s.vx, s.vz)),
        )
      : clearMuzzle(w, o, o, from);
  const t = bySlot(w, s.target);
  if (t && s.tracking) {
    const m = aimPoint(w, lures, s, t);
    homeIn(
      s,
      { x: m.x, y: s.spec.mirror ? 2 * surfaceAt(w.stage, m.x, m.z) - m.y : m.y, z: m.z },
      s.spec.home + sway(o, s, m),
    );
  }
  if (s.spec.bend && o.input.x) {
    const flat = len2(s.vx, s.vz);
    const a = atan2(s.vx, s.vz) - o.input.x * s.spec.bend;
    s.vx = sin(a) * flat;
    s.vz = cos(a) * flat;
  }
  if (free) {
    const { up, down } = reachOf(o.action);
    const flat = len2(s.vx, s.vz);
    const rise = clamp(atan2(s.vy, flat), -down, up);
    const k = cos(rise) / Math.max(1e-6, flat);
    [s.vx, s.vy, s.vz] = [s.vx * k, sin(rise), s.vz * k];
  }
  if (turnsBody(o, sp)) o.yaw = turnTo(o.yaw, atan2(s.vx, s.vz), SYSTEM.move.stopTurn);
  const long = Math.min(SYSTEM.shot.laserLength, s.length + s.mirroredLength + s.spec.speed);
  const tick = s.age % (s.spec.every ?? LASER_TICK) === 0;
  const near = ray(w, s, { x: s.x, y: s.y, z: s.z }, s.vy, long, tick);
  s.length = near.long;
  s.mirroredLength = 0;
  let far: Ray | undefined;
  if (
    s.spec.mirror &&
    !near.stop &&
    near.long < long - 0.01 &&
    s.vy < 0 &&
    near.y - surfaceAt(w.stage, near.x, near.z) < 0.5
  ) {
    s.prevX = near.x;
    s.prevY = near.y + 0.2;
    s.prevZ = near.z;
    far = ray(w, s, { x: s.prevX, y: s.prevY, z: s.prevZ }, -s.vy, long - near.long, tick);
    s.mirroredLength = far.long;
  }
  if (!tick) return;
  erode(w, s, near, s.spec.radius, wears(s));
  if (far) erode(w, near, far, s.spec.radius, wears(s));
  for (const v of w.fighters) {
    if (v.slot === s.owner) continue;
    const reach = s.spec.radius + SYSTEM.body.hurt;
    if (
      segToBody(s.x, s.y, s.z, near.x, near.y, near.z, v).d <= reach ||
      (far && segToBody(s.prevX, s.prevY, s.prevZ, far.x, far.y, far.z, v).d <= reach)
    ) {
      hits.push(hitBy(w, s, v, v.x, v.y + heartOf(v), v.z));
    }
  }
}

interface Ray {
  long: number;
  x: number;
  y: number;
  z: number;
  stop: Block | null;
}

function ray(
  w: World,
  s: Shot,
  a: { x: number; y: number; z: number },
  vy: number,
  reach: number,
  tick: boolean,
): Ray {
  let long = reach;
  const block = segmentHit(
    w.stage,
    a.x,
    a.y,
    a.z,
    a.x + s.vx * long,
    a.y + vy * long,
    a.z + s.vz * long,
  );
  if (block >= 0) long *= block;
  const stop = firstObstacle(
    w,
    s,
    a.x,
    a.y,
    a.z,
    a.x + s.vx * long,
    a.y + vy * long,
    a.z + s.vz * long,
    tick,
  );
  if (stop) long *= stop.t;
  const end = { x: a.x + s.vx * long, y: a.y + vy * long, z: a.z + s.vz * long };
  if (stop && tick) hurtObstacle(w, s, stop, end);
  return { long, ...end, stop };
}

import { clamp, cos, len2, len3, sin } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import type { Hit } from "#/sim/hit/index.ts";
import { groundAt, segmentHit } from "#/sim/stage.ts";
import { bySlot, emit, type Shot, type World } from "#/sim/state.ts";
import { erode } from "#/sim/walls.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { wallHeight } from "./collide.ts";
import { closest } from "./drone.ts";
import { hitBy, spared, wears } from "./impact.ts";

export function crawl(w: World, s: Shot, speed: number): void {
  const best = closest(w, s, SYSTEM.shot.mine.sight);
  const floor = groundAt(w.stage, s.x, s.z, s.y + 3) + SYSTEM.shot.mine.rest;
  s.vy = clamp(floor - s.y, -0.7, 0.7);
  if (!best) return;
  const k = speed / Math.max(1, len2(best.x - s.x, best.z - s.z));
  s.vx += ((best.x - s.x) * k - s.vx) * 0.2;
  s.vz += ((best.z - s.z) * k - s.vz) * 0.2;
}

export function slowInPool(w: World, s: Shot): void {
  for (const v of w.fighters) {
    if (
      v.team === s.team ||
      !alive(v) ||
      len2(v.x - s.x, v.z - s.z) > s.spec.radius ||
      Math.abs(v.y - s.y) > SYSTEM.shot.pool.tall
    )
      continue;
    v.slowLeft = Math.max(v.slowLeft, s.spec.slow ?? 0);
  }
}

export function stepWall(w: World, s: Shot, hits: Hit[]): void {
  const { radius, run = 0 } = s.spec;
  const [x, z] = [s.x + s.vx, s.z + s.vz];
  const blocked =
    run > 0 &&
    segmentHit(w.stage, s.x, s.y + SYSTEM.shot.roll.eye, s.z, x, s.y + SYSTEM.shot.roll.eye, z) >=
      0;
  if (blocked)
    erode(
      w,
      { x: s.x, y: s.y + SYSTEM.shot.roll.eye, z: s.z },
      { x, y: s.y + SYSTEM.shot.roll.eye, z },
      0,
      wears(s),
    );
  if (s.age > s.spec.life || blocked) {
    s.dead = 1;
    emit(w, "fizzle", null, 0, "wall", s.owner, s);
    return;
  }
  if (!run) return;
  s.x = x;
  s.z = z;
  s.y = Math.max(groundAt(w.stage, x, z, s.y + 4), s.y - SYSTEM.shot.roll.fall);
  const [sn, cs] = [sin(s.length), cos(s.length)];
  for (const v of w.fighters) {
    if (spared(s, v)) continue;
    const [dx, dz] = [v.x - x, v.z - z];
    if (
      Math.abs(dx * sn + dz * cs) > SYSTEM.body.hurt + run ||
      Math.abs(dx * cs - dz * sn) > radius + SYSTEM.body.hurt ||
      v.y - s.y > wallHeight(s.spec) ||
      v.y + SYSTEM.body.height < s.y
    )
      continue;
    s.hitMask |= 1 << v.slot;
    hits.push(hitBy(w, s, v, v.x, v.y + SYSTEM.body.center, v.z));
  }
}

export function dragRope(w: World, s: Shot, i: number): void {
  const { gravity, keep, floor } = SYSTEM.shot.rope;
  const o = bySlot(w, s.owner)!;
  let lead = { x: o.x, y: o.y + SYSTEM.body.center, z: o.z };
  for (let k = i - 1; k >= 0; k--) {
    const q = w.shots[k]!;
    if (q.dead || q.owner !== s.owner || q.source !== s.source || !q.spec.rope) continue;
    lead = q;
    break;
  }
  const rope = s.spec.rope!;
  let [x, y, z] = [s.x + s.vx * keep, s.y + s.vy * keep - gravity, s.z + s.vz * keep];
  const far = len3(x - lead.x, y - lead.y, z - lead.z);
  const k = Math.min(1, rope / Math.max(0.001, far));
  [x, y, z] = [lead.x + (x - lead.x) * k, lead.y + (y - lead.y) * k, lead.z + (z - lead.z) * k];
  y = Math.max(y, groundAt(w.stage, x, z, y + 3) + floor);
  [s.vx, s.vy, s.vz] = [x - s.x, y - s.y, z - s.z];
}

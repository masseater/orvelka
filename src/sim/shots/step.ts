import { clamp, len3 } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import type { Hit } from "#/sim/hit/index.ts";
import { groundAt, segmentHit } from "#/sim/stage.ts";
import { ST, bySlot, emit, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { erode } from "#/sim/walls.ts";
import { SYSTEM, swarms } from "#/tuning/index.ts";
import { firstObstacle, segToBody } from "./collide.ts";
import { stepDrone } from "./drone.ts";
import {
  accelerate,
  bounceOn,
  finalDart,
  homeIn,
  leapOver,
  phaseOf,
  radiusOf,
  steer,
} from "./flight.ts";
import { aimPoint } from "./goal.ts";
import { crawl, dragRope, slowInPool, stepWall } from "./ground.ts";
import {
  explode,
  explodeOnHit,
  hitBy,
  hurtObstacle,
  leaveBehind,
  spared,
  wears,
} from "./impact.ts";
import { stepLaser } from "./laser.ts";
import { stickToBearer } from "./launch.ts";
import { hiddenByFog } from "./lock.ts";

const FELLED: ReadonlySet<number> = new Set([ST.knock, ST.down, ST.dead]);
const keeperOf = (w: World, { bearer, owner, spec: { cling } }: Shot): Fighter =>
  bySlot(w, bearer >= 0 && cling !== "foe" ? bearer : owner)!;
function recalled(w: World, s: Shot): boolean {
  const { until } = s.spec;
  if (!until || s.age > (finalDart(s.spec)?.from ?? Infinity)) return false;
  const { state } = keeperOf(w, s);
  return FELLED.has(state) || (until === "stun" && state === ST.stun);
}

function retrack(w: World, s: Shot): void {
  s.tracking = 1;
  emit(w, "seek", bySlot(w, s.owner)!, 0, `${s.source}|${s.spec.look}`, s.id, s);
}

function hunt(w: World, s: Shot, t: Fighter): void {
  if (t.state === ST.dash || !alive(t)) s.lostFor = 0;
  else if (++s.lostFor > s.spec.hunts!) {
    s.lostFor = 0;
    retrack(w, s);
  }
}

export function stepShots(w: World): Hit[] {
  const hits: Hit[] = [];
  const lures = w.shots.filter((s) => s.spec.lure);
  const n = w.shots.length;
  for (let i = 0; i < n; i++) {
    const s = w.shots[i]!;
    if (s.dead) continue;
    s.age++;
    const d = s.spec;
    if (recalled(w, s)) {
      s.dead = 1;
      emit(
        w,
        "recall",
        bySlot(w, s.owner)!,
        d.until === "stun" ? 1 : 0,
        `${s.source}|${d.look}`,
        s.id,
        s,
      );
      continue;
    }
    if (d.kind === "laser") {
      stepLaser(w, s, hits, lures);
      continue;
    }
    if (d.kind === "drone") {
      stepDrone(w, s);
      continue;
    }
    if (d.kind === "fog" || d.kind === "pool") {
      if (s.age > d.life) s.dead = 1;
      else if (s.bearer >= 0) stickToBearer(w, s);
      if (!s.dead && d.kind === "pool") slowInPool(w, s);
      continue;
    }
    if (d.kind === "wall") {
      if (s.bearer >= 0) stickToBearer(w, s);
      if (!s.dead) stepWall(w, s, hits);
      continue;
    }
    if (s.age > d.life) {
      s.dead = 1;
      if (d.kind === "mine") explode(w, s, hits);
      leaveBehind(w, s);
      continue;
    }
    const t = bySlot(w, s.target);
    if (s.lostFor && t) hunt(w, s, t);
    if (accelerate(s) && t && alive(t)) retrack(w, s);
    const mark = s.tracking && t ? aimPoint(w, lures, s, t) : undefined;
    if (d.kind === "mine") {
      if (d.rope) dragRope(w, s, i);
      else {
        s.vx *= SYSTEM.shot.mine.drag;
        s.vy *= SYSTEM.shot.mine.sink;
        s.vz *= SYSTEM.shot.mine.drag;
      }
      if (d.crawl && s.age > SYSTEM.shot.mine.wake) crawl(w, s, d.crawl);
      if (s.age > SYSTEM.shot.mine.arm) {
        for (const v of w.fighters) {
          if (v.team === s.team || !alive(v) || v.yellowLock || v.invincibleLeft > 0) continue;
          const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
          if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= d.radius) {
            s.dead = 1;
            break;
          }
        }
        if (s.dead) {
          explode(w, s, hits);
          continue;
        }
      }
    } else if (d.kind === "lob") {
      s.vy -= SYSTEM.shot.gravity;
    } else if (d.kind === "skim") {
      s.vy -= SYSTEM.shot.skim.gravity;
    } else if (d.kind === "boomerang") {
      const o = bySlot(w, s.owner)!;
      if (s.age === SYSTEM.shot.boomerang.turn) {
        s.hitMask = 0;
        s.vx = -s.vx;
        s.vy = -s.vy;
        s.vz = -s.vz;
      }
      if (s.age >= SYSTEM.shot.boomerang.turn) {
        steer(s, o.x, o.y + 12, o.z, SYSTEM.shot.boomerang.steer);
        if (len3(o.x - s.x, o.y + 12 - s.y, o.z - s.z) < SYSTEM.shot.boomerang.catch) {
          s.dead = 1;
          continue;
        }
      } else if (mark) steer(s, mark.x, mark.y, mark.z, d.home);
    } else if (mark && hiddenByFog(w, t!, s.x, s.y, s.z)) s.tracking = 0;
    else if (mark) {
      const facing = homeIn(s, mark);
      const lose = swarms(d) ? SYSTEM.shot.missile : SYSTEM.shot.lose;
      if (facing < lose.facing && s.age - (phaseOf(s)?.from ?? 0) > lose.after) s.tracking = 0;
    }
    s.prevX = s.x;
    s.prevY = s.y;
    s.prevZ = s.z;
    s.x += s.vx;
    s.y += s.vy;
    s.z += s.vz;
    if (d.rope) continue;
    let stopAt = segmentHit(w.stage, s.prevX, s.prevY, s.prevZ, s.x, s.y, s.z);
    if (d.kind === "mine") {
      if (stopAt >= 0) {
        s.x = s.prevX;
        s.y = s.prevY;
        s.z = s.prevZ;
        s.vx = 0;
        s.vy = 0;
        s.vz = 0;
      }
      continue;
    }
    let stop = firstObstacle(w, s, s.prevX, s.prevY, s.prevZ, s.x, s.y, s.z, true);
    if (stop && (stopAt < 0 || stop.t < stopAt)) stopAt = stop.t;
    else stop = null;
    let best: { v: Fighter; t: number } | null = null;
    for (const v of w.fighters) {
      if (spared(s, v)) continue;
      const r = segToBody(s.prevX, s.prevY, s.prevZ, s.x, s.y, s.z, v);
      if (r.d > radiusOf(s) + SYSTEM.body.hurt || (stopAt >= 0 && r.t > stopAt)) continue;
      if (d.pierce) {
        s.hitMask |= 1 << v.slot;
        hits.push(hitBy(w, s, v, s.prevX + s.vx * r.t, s.prevY + s.vy * r.t, s.prevZ + s.vz * r.t));
      } else if (!best || r.t < best.t) best = { v, t: r.t };
    }
    if (best) {
      const k = best.t;
      s.x = s.prevX + s.vx * k;
      s.y = s.prevY + s.vy * k;
      s.z = s.prevZ + s.vz * k;
      s.dead = 1;
      s.hitMask |= 1 << best.v.slot;
      hits.push(hitBy(w, s, best.v, s.x, s.y, s.z));
      explodeOnHit(w, s, hits, best.v);
      continue;
    }
    if (s.fuse && s.age >= s.fuse) {
      s.dead = 1;
      explodeOnHit(w, s, hits);
      continue;
    }
    if (stopAt >= 0) {
      if (d.kind === "boomerang" && s.age >= SYSTEM.shot.boomerang.turn) continue;
      s.x = s.prevX + s.vx * stopAt;
      s.y = s.prevY + s.vy * stopAt;
      s.z = s.prevZ + s.vz * stopAt;
      if (d.kind === "boomerang") {
        s.age = SYSTEM.shot.boomerang.turn - 1;
        if (!stop) erode(w, s, s, radiusOf(s), wears(s));
        continue;
      }
      if (
        d.kind === "skim" &&
        !stop &&
        s.vy < 0 &&
        s.hits < (d.hops ?? 0) &&
        s.y - groundAt(w.stage, s.x, s.z, s.y + 1) < 0.5
      ) {
        s.hits++;
        s.y += 0.2;
        if (d.renew && !s.tracking && t && alive(t)) retrack(w, s);
        const to = s.tracking && t ? aimPoint(w, lures, s, t) : undefined;
        bounceOn(s, to);
        s.vy = leapOver(w, s, to);
        emit(w, "wall", null, 1, d.look, s.owner, s);
        continue;
      }
      s.dead = 1;
      if (stop) hurtObstacle(w, s, stop, s);
      else if (!d.blast) erode(w, s, s, radiusOf(s), wears(s));
      if (stop?.dome || (stop?.wall?.bearer ?? -1) >= 0) {
        leaveBehind(w, s);
        continue;
      }
      if (!d.blast) emit(w, "wall", null, 0, d.look, s.owner, s);
      explodeOnHit(w, s, hits);
    }
  }
  return hits;
}

import { atan2, clamp, cos, len2, sin, turnTo } from "#/math.ts";
import { NOTHING } from "#/sim/ask.ts";
import { alive, endAction, limp } from "#/sim/condition.ts";
import { swingHit, type Hit } from "#/sim/hit/index.ts";
import {
  brakeFrom,
  chase,
  drag,
  levelAhead,
  rushRate,
  spend,
  toNeutral,
} from "#/sim/move/index.ts";
import { legOf } from "#/sim/path/index.ts";
import { fire, goalOf } from "#/sim/shots/index.ts";
import { bySlot, emit, meleeOf, spec, type Fighter, type World } from "#/sim/state.ts";
import { finalHitOf, stageTiming, strikeFrame } from "#/sim/timing.ts";
import { cleave } from "#/sim/walls.ts";
import {
  CMD,
  SYSTEM,
  charges,
  gainOf,
  swerve,
  type MeleeDef,
  type MeleeStage,
} from "#/tuning/index.ts";
import {
  fleeing,
  inReach,
  rushLimit,
  targetInFront,
  targetIsFloored,
  waitBraced,
} from "./approach.ts";
import { followPath, startSwing } from "./ride.ts";

const chains = ({ planned: { cmd, x, y } }: Fighter): boolean =>
  cmd === CMD.melee && x === 0 && y === 0;

export function updateMelee(w: World, f: Fighter, hits: Hit[]): void {
  const d = meleeOf(f)!;
  const scale = spec(f).modes[f.mode]!.reach ?? 1;
  f.moveFrame++;
  if (f.meleePhase === 0) {
    if (f.moveFrame === 1) emit(w, d === spec(f).actions.super ? "super" : "charge", f, 1, d.id);
    const waits = d.brace ?? 0;
    if (f.moveFrame <= waits) return waitBraced(w, f);
    const rate = rushRate(f);
    f.rushFled += fleeing(w, f) / rate;
    const left = rushLimit(f, d, d.track) - f.rushDistance;
    const led = left > 0;
    if (f.boost > 0) spend(f, SYSTEM.boost.meleeRushDrain);
    const [t, was] = [bySlot(w, f.moveTarget), [f.vx, f.vz] as const];
    chase(
      w,
      f,
      f.rushPace * rate,
      d.bend,
      d.hold * scale,
      led,
      (far) => -f.meleeSide * swerve(d, Math.min(far, d.hold + left)),
    );
    if (t) brakeFrom(f, was, t.x - f.x, t.z - f.z, SYSTEM.glide.foe.stop);
    f.rushDistance += f.rushPace * (f.dirX * sin(f.yaw) + f.dirZ * cos(f.yaw));
    f.rushPace = Math.min(d.speed, f.rushPace + gainOf(d));
    const met = inReach(w, f, d, scale) && (led || targetInFront(w, f));
    if (
      f.moveFrame >= 2 &&
      (met ||
        (f.tracking
          ? f.rushDistance >= rushLimit(f, d, d.stretch)
          : f.moveFrame - waits >= SYSTEM.melee.rush.noTargetFrames))
    ) {
      if (charges(d) && !met) f.tracking = 0;
      startSwing(w, f, d, 0, charges(d) ? Infinity : SYSTEM.melee.path.trackWithin);
      f.vy *= SYSTEM.melee.rush.climbKeep;
    }
    return;
  }
  const s = d.stages[f.meleeStage]!;
  const { at, past, end } = stageTiming(f);
  if (s.reach > 0 && f.moveFrame === Math.max(1, at - SYSTEM.melee.swing.warn))
    emit(w, "swing", f, at - f.moveFrame, d.id);
  if (s.backfire && f.moveFrame === strikeFrame(f, { start: s.start - s.backfire }))
    emit(w, "backfire", f, 0, d.id);
  const leg = legOf(d, f.meleeStage);
  if (leg) followPath(w, f, d, leg, at, past);
  else stepIn(w, f, d, s, scale, at, past);
  for (const q of s.spawns ?? [])
    if (f.moveFrame === at + q.at) fire(w, f, q, d.id, f.cancelRate, goalOf(w, f));
  if (
    s.reach > 0 &&
    f.moveFrame >= at &&
    f.moveFrame < at + s.active &&
    (s.hits
      ? (f.moveFrame - at) % (s.every ?? 99) === 0 && f.hitsLanded < s.hits
      : f.hitsLanded === 0)
  ) {
    const from = s.far
      ? { x: f.aimX, y: f.aimY, z: f.aimZ, yaw: atan2(f.aimX - f.x, f.aimZ - f.z) }
      : f;
    if (f.moveFrame === at || s.hits) cleave(w, from, s, { by: f.slot, source: d.id }, scale);
    if (swingHit(w, from, f, finalHitOf(f, s, at), hits, d.id, f.cancelRate, scale, s.far))
      f.hitsLanded++;
  }
  f.foeFell = f.hitsLanded > 0 && targetIsFloored(w, f) ? 1 : 0;
  if (
    f.moveFrame >= past &&
    (d.auto || chains(f)) &&
    f.hitsLanded > 0 &&
    f.meleeStage + 1 < d.stages.length &&
    !f.foeFell
  ) {
    f.tracking = 1;
    f.planned = NOTHING;
    startSwing(w, f, d, f.meleeStage + 1, SYSTEM.melee.path.trackWithin);
  } else if (f.moveFrame >= end) {
    endAction(f);
    toNeutral(f);
  }
}

function stepIn(
  w: World,
  f: Fighter,
  d: MeleeDef,
  s: MeleeStage,
  scale: number,
  at: number,
  past: number,
): void {
  if (f.moveFrame >= past) {
    drag(f, SYSTEM.melee.brake);
    f.vy *= SYSTEM.melee.sink;
    return;
  }
  const every = s.every ?? 0;
  const due = f.moveFrame < at ? at : at + (Math.floor((f.moveFrame - at) / every) + 1) * every;
  if (
    f.moveFrame >= at &&
    !(s.hits && f.hitsLanded > 0 && f.hitsLanded < s.hits && due < at + s.active)
  ) {
    drag(f, SYSTEM.melee.swing.drag);
    f.vy *= SYSTEM.melee.swing.sink;
    return;
  }
  const t = bySlot(w, f.moveTarget);
  const foe = t && f.tracking && alive(t) ? t : undefined;
  const [dx, dz] = foe ? [foe.x - f.x, foe.z - f.z] : [f.aimX - f.x, f.aimZ - f.z];
  const gap = len2(dx, dz);
  if (foe) f.yaw = turnTo(f.yaw, atan2(dx, dz), SYSTEM.melee.swing.turn);
  const flown = foe && gap > 0 ? (foe.vx * dx + foe.vz * dz) / gap : 0;
  const step = (2 * (gap - d.hold * scale)) / Math.max(2, due - f.moveFrame + 2);
  const push = s.lunge * SYSTEM.melee.swing.lunge;
  const most =
    foe && limp(foe)
      ? push + Math.max(0, flown)
      : Math.min(push, len2(f.vx, f.vz) + SYSTEM.melee.swing.speedGain);
  const close = clamp(step + flown, foe ? -SYSTEM.melee.swing.backSpeed : 0, most);
  const was = [f.vx, f.vz] as const;
  const way = f.yaw - (foe && !f.meleeStage && f.moveFrame < at ? f.meleeSide * swerve(d, gap) : 0);
  f.vx = sin(way) * close;
  f.vz = cos(way) * close;
  if (f.moveFrame < at) brakeFrom(f, was, dx, dz, SYSTEM.glide.foe.stop);
  f.vy = foe
    ? clamp(
        foe.vy + (levelAhead(w, f, foe, sin(f.yaw), cos(f.yaw)) - f.y) * SYSTEM.melee.swing.climb,
        -SYSTEM.melee.swing.climbMax,
        SYSTEM.melee.swing.climbMax,
      )
    : 0;
  if (f.vy > 0.02) f.grounded = 0;
}

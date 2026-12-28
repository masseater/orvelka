import { atan2, clamp, cos, len2, len3, sin, turnTo } from "#/math.ts";
import { callAssists, echoShots } from "#/sim/assist.ts";
import { alive, endAction, isReacting } from "#/sim/condition.ts";
import { swingHit, type Hit } from "#/sim/hit/index.ts";
import { PRESS, gripped } from "#/sim/input.ts";
import { regainAmmo } from "#/sim/magazine.ts";
import {
  aimAt,
  chase,
  cutHoming,
  drag,
  landingFrames,
  lever,
  roomBefore,
  roomShare,
  speedRate,
  spend,
  toGoal,
  toNeutral,
} from "#/sim/move/index.ts";
import { LASER_TICK, bearing, fire, goalOf, lockOn, relay } from "#/sim/shots/index.ts";
import { groundAt } from "#/sim/stage.ts";
import { ST, allyOf, ammoSlot, bySlot, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { finalHitOf, firesAt, steadiesAt } from "#/sim/timing.ts";
import { cleave } from "#/sim/walls.ts";
import {
  CARDS,
  SLIDES,
  SYSTEM,
  actionsOf,
  beamOf,
  formAfter,
  type ActionDef,
  type MeleeStage,
  type MoveKey,
  type Weapon,
} from "#/tuning/index.ts";
import { leap } from "./leap.ts";
import { foeOutsideArc, stopInPlace } from "./start.ts";

const firstEffectFrame = (a: ActionDef): number =>
  Math.min(a.start, a.glide?.from ?? a.start, a.evade?.from ?? a.start);

function loopsAgain(w: World, f: Fighter, a: ActionDef): boolean {
  const r = a.loop!;
  const c = CARDS.get(a.id)!;
  const button = c.weapon === "branch" ? c.forks[0]!.press : (c.weapon as Weapon);
  const mashed = PRESS[f.input.cmd] === button;
  if (
    (!mashed && !gripped(f.input.btn, button) && f.rounds + 1 >= (r.least ?? 1)) ||
    (r.max !== undefined && f.rounds + 1 >= r.max)
  )
    return false;
  if (actionsOf(spec(f))[c.slot]?.ammo) {
    if (f.ammo[c.slot]! < 1) return false;
    f.ammo[c.slot]!--;
  }
  if (r.swap) f.side = -f.side;
  f.redLock = lockOn(w, f, bySlot(w, f.moveTarget)).red ? 1 : 0;
  f.tracking = f.redLock;
  f.rounds++;
  return true;
}

function switchMode(w: World, f: Fighter, a: ActionDef): void {
  const q = a.mode!;
  const form = formAfter(a, f.mode);
  if (form === f.mode && q.set === undefined) return;
  f.modeLeft = (q.frames ?? 0) * (q.release ? f.mode : 1);
  f.mode = form;
  emit(w, "mode", f, form);
}

function kickBack(f: Fighter, kick: number, yaw: number): void {
  f.kickX -= sin(yaw) * kick;
  f.kickZ -= cos(yaw) * kick;
}

const quickened = (f: Fighter, a: ActionDef, was: number): boolean =>
  f.burstLeft > 0 && was < a.start && was > 0 && was % SYSTEM.ex.quickenEvery === 0 && !a.noDash;

function warnOfBlow(w: World, f: Fighter, a: ActionDef, blow: MeleeStage, was: number): void {
  const from = Math.max(1, blow.start - SYSTEM.melee.swing.warn);
  const every = blow.every ?? Infinity;
  const turn = (af: number): number => Math.floor((af - from) / every);
  if (
    f.moveFrame < from ||
    f.moveFrame >= from + blow.active ||
    (was >= from && turn(f.moveFrame) === turn(was))
  )
    return;
  const lands = blow.start + (turn(f.moveFrame) && turn(f.moveFrame) * every);
  let left = 0;
  for (let moveFrame = f.moveFrame; moveFrame < lands; left++)
    moveFrame += quickened(f, a, moveFrame) ? 2 : 1;
  emit(w, "swing", f, left, a.id);
}

function firstBeamHit(a: ActionDef): number {
  const beam = beamOf(a);
  return beam ? beam.at + (beam.shot.every ?? LASER_TICK) : 0;
}

export function updateAction(w: World, f: Fighter, hits: Hit[]): void {
  const a = f.action!;
  const was = f.moveFrame;
  const quick = quickened(f, a, was);
  f.moveFrame += quick ? 2 : 1;
  const begins = f.moveFrame >= a.start && was < a.start;
  const slot = ammoSlot(a);
  if (
    !f.rounds &&
    was < firstEffectFrame(a) &&
    f.moveFrame >= firstEffectFrame(a) &&
    actionsOf(spec(f))[slot]?.ammo
  )
    f.ammo[slot]!--;
  if (a.loop && f.moveFrame >= a.loop.to && was < a.loop.to && loopsAgain(w, f, a))
    f.moveFrame = a.loop.from;
  if (was < firstBeamHit(a) && !f.turnedAround && f.state !== ST.land && foeOutsideArc(w, f, a)) {
    f.turnedAround = 1;
    stopInPlace(f);
  }
  const d = a.dive;
  const diving = d !== undefined && was === d.from + 1;
  if (diving)
    f.moveFrame = f.grounded
      ? a.total - landingFrames(f)
      : f.stateFrame < SYSTEM.dive.maxFrames
        ? was
        : a.total;
  if (a.evade && f.moveFrame >= a.evade.from && f.moveFrame <= a.evade.to) cutHoming(w, f);
  const still = steadiesAt(a);
  const foe =
    f.tracking && was < still && f.moveFrame >= still ? bySlot(w, f.moveTarget) : undefined;
  if (foe && alive(foe)) aimAt(f, foe);
  for (const s of a.spawns ?? []) {
    if (f.moveFrame === s.at || (quick && f.moveFrame === s.at + 1)) {
      const g = goalOf(w, f);
      if (a.face === "follow" && g.slot >= 0) f.yaw = bearing(f, g);
      fire(w, f, s, a.id, f.cancelPenalty ? SYSTEM.damage.cancelRate : 1, g);
      if (s === a.spawns![0]) {
        const live = goalOf(w, f, false);
        echoShots(w, f, a.id, live);
        relay(w, f, a.id, live);
      }
      if (a.kick && s.at !== a.spawns![a.spawns!.indexOf(s) - 1]?.at)
        kickBack(f, a.kick, s.nose === undefined && g.slot >= 0 ? bearing(f, g) : f.yaw);
    }
  }
  if (begins && (a.assist || !a.spawns?.length)) {
    const g = goalOf(w, f);
    if (a.assist) callAssists(w, f, a.id, a.assist, g, a.join);
    relay(w, f, a.id, g);
  }
  if (begins) regainAmmo(f, CARDS.get(a.id)!.key as MoveKey);
  if (a.mode && begins) switchMode(w, f, a);
  if (a.aid && begins) {
    const m = allyOf(w, f);
    if (m && alive(m)) {
      m.boost = Math.min(SYSTEM.boostMax, m.boost + SYSTEM.boostMax * a.aid.boost);
      actionsOf(spec(m)).forEach((q, i) => {
        if (q?.ammo)
          m.ammo[i] = Math.min(
            q.ammo.max,
            m.ammo[i]! + (CARDS.get(q.id)!.weapon === "main" ? a.aid!.ammo : 1),
          );
      });
      emit(w, "tow", f, 2, "", m.slot);
      emit(w, "mode", m, 0, "aid");
    }
  }
  if (a.tow && f.moveFrame === a.start) {
    const m = allyOf(w, f);
    if (m && isReacting(m) && !m.yellowLock) {
      const dx = f.x - m.x;
      const dz = f.z - m.z;
      const d = Math.max(1, len2(dx, dz));
      const pull = Math.min(SYSTEM.tow.reach, Math.max(0, d - SYSTEM.tow.stop));
      m.vx = (dx / d) * pull * SYSTEM.tow.speed;
      m.vz = (dz / d) * pull * SYSTEM.tow.speed;
      m.vy = SYSTEM.tow.lift;
      m.grounded = 0;
      m.hitstop = 0;
      f.dirX = 0;
      f.dirZ = 0;
      emit(w, "tow", f, 1, "", m.slot);
    } else if (m && alive(m)) emit(w, "tow", f, 0, "", m.slot);
  }
  const blow = a.blow;
  const most = blow?.hits ?? 1;
  const slam =
    d !== undefined &&
    f.grounded === 1 &&
    (diving || (was > d.from + 1 && len2(f.vx, f.vz) > SYSTEM.dive.slamSpeed));
  if (blow && f.hitsLanded < most) warnOfBlow(w, f, a, blow, was);
  if (
    blow &&
    f.hitsLanded < most &&
    (slam ||
      (f.moveFrame >= blow.start &&
        f.moveFrame < blow.start + blow.active &&
        (!blow.hits || (f.moveFrame - blow.start) % (blow.every ?? 99) === 0)))
  ) {
    if ((slam && diving) || blow.hits || was < blow.start)
      cleave(w, f, blow, { by: f.slot, source: a.id });
    if (swingHit(w, f, f, finalHitOf(f, blow, blow.start), hits, a.id)) {
      f.hitsLanded++;
      if (blow.hits) f.tracking = 1;
    }
  }
  const stopped = a.move === "stop" || f.turnedAround === 1;
  if (stopped && f.state === ST.act) {
    const mark = goalOf(w, f);
    const aim = mark.slot >= 0 ? bearing(f, mark) : f.yaw;
    const g = a.glide;
    const struck = blow !== undefined && f.hitsLanded >= most;
    if (d && f.moveFrame <= d.from + 1 && (f.moveFrame < d.from ? g !== undefined : !f.grounded))
      leap(w, f, a, was);
    else if (
      g &&
      (!struck || g.from > blow.start) &&
      f.moveFrame >= g.from &&
      f.moveFrame <= g.to
    ) {
      if (g.toward === "ally") {
        const m = allyOf(w, f);
        if (m && alive(m) && !(f.dirX === 0 && f.dirZ === 0)) {
          const dx = m.x - f.x;
          const dy = m.y - f.y;
          const dz = m.z - f.z;
          const d = Math.max(0.01, len3(dx, dy, dz));
          const { stop, ease } = SYSTEM.glide.ally;
          const v = clamp((d - stop) * ease, 0, g.speed);
          f.vx = (dx / d) * v;
          f.vz = (dz / d) * v;
          f.vy = (dy / d) * v + g.lift;
          f.yaw = atan2(dx, dz);
          f.grounded = 0;
        } else if (!m) {
          const [lx, lz] = lever(w, f);
          f.vx = lx * g.speed;
          f.vz = lz * g.speed;
        }
      } else if (g.toward === "lever" || g.toward === "away") {
        const k = (f.moveFrame - g.from) / (g.to - g.from);
        const v = g.speed * speedRate(f) * (1 - k * k * SYSTEM.glide.fade);
        const away = g.toward === "away";
        f.vx = (away ? -sin(aim) : f.dirX) * v;
        f.vz = (away ? -cos(aim) : f.dirZ) * v;
        f.vy = g.lift * (1 - k);
        if (g.lift) f.grounded = 0;
        if (away || a.face === "follow") f.yaw = turnTo(f.yaw, aim, SYSTEM.glide.turn);
      } else {
        if (f.moveFrame === g.from) {
          const b = toGoal(w, f);
          f.dirX = b.fx;
          f.dirZ = b.fz;
          f.yaw = atan2(b.fx, b.fz);
        }
        const rise = f.vy;
        const v = g.speed * speedRate(f);
        const upon = f.tracking === 1 && len2(mark.x - f.x, mark.z - f.z) <= SYSTEM.glide.foe.stop;
        chase(
          w,
          f,
          v,
          upon
            ? SYSTEM.glide.turn
            : blow?.hits && f.hitsLanded > 0
              ? SYSTEM.melee.swing.turn
              : (g.bend ?? SYSTEM.glide.bend),
        );
        const ahead = f.tracking
          ? (mark.x - f.x) * f.dirX + (mark.z - f.z) * f.dirZ
          : roomBefore(f, bySlot(w, f.moveTarget), f.dirX, f.dirZ, SYSTEM.glide.foe.stop);
        drag(
          f,
          clamp(
            (ahead - SYSTEM.glide.foe.stop) / v,
            upon && blow && f.moveFrame < blow.start ? 0 : SYSTEM.glide.foe.brake,
            1,
          ),
        );
        if (g.lift) {
          const k = (f.moveFrame - g.from) / (g.to - g.from);
          const top = v * SYSTEM.melee.rush.climbMax;
          f.vy = !f.tracking
            ? g.lift * (1 - k * SYSTEM.glide.leap)
            : clamp((mark.y - f.y) / (g.to - f.moveFrame + 1), -top, top) +
              (g.lift * SYSTEM.glide.leap * (1 - k)) / 2;
          f.grounded = 0;
        } else if (!f.tracking) f.vy = rise * SYSTEM.glide.float;
      }
    } else {
      const slip = 1 - SYSTEM.move.stopGrip / SLIDES[a.slip ?? SYSTEM.move.stopSlip].coast;
      drag(f, Math.min(struck ? SYSTEM.melee.brake : slip, roomShare(w, f)));
      const left = a.start - SYSTEM.move.toGround.ahead - f.moveFrame;
      if (a.ground && !f.grounded && (left < 0 || !g))
        f.vy = Math.max(
          -Math.max(
            SYSTEM.move.toGround.sink,
            -f.vy * SYSTEM.move.stopSink,
            left > 0 ? (f.y - groundAt(w.stage, f.x, f.z, f.y)) / left : 0,
          ),
          f.vy - SYSTEM.move.toGround.gravity,
        );
      else f.vy *= SYSTEM.move.stopSink;
      if ((a.face === "follow" || f.turnedAround) && f.moveFrame <= a.start)
        f.yaw = turnTo(f.yaw, aim, SYSTEM.move.stopTurn);
    }
    if (!f.grounded) spend(f, SYSTEM.boost.stopActionDrain);
  }
  if (f.moveFrame >= a.total || (f.firesAnyway && f.moveFrame >= firesAt(a))) {
    const back = f.state === ST.act;
    endAction(f);
    if (back) toNeutral(f);
  }
}

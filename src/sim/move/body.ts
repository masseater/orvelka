import { atan2, clamp, cos, len2, sin, turnTo } from "#/math.ts";
import { keepOnlyWhileHeld } from "#/sim/ask.ts";
import { setState } from "#/sim/condition.ts";
import { slipOut, toss } from "#/sim/hit/index.ts";
import { BTN } from "#/sim/input.ts";
import { climbOf, dashSpeed, halting, stepSpeed } from "#/sim/legs.ts";
import { ST, UKEMI, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { flail, rouseIn } from "#/sim/thrown.ts";
import { SYSTEM, collapses } from "#/tuning/index.ts";
import { basis, lever, turnToTarget } from "./bearing.ts";
import { HOP, driftInAir, underCeiling } from "./jump.ts";
import { land, landingFrames, toNeutral } from "./landing.ts";
import { doUkemi, lie, stand } from "./recovery.ts";
import { coast, drag, legs, speedRate, spend } from "./speed.ts";
import { cutHoming, stepLeft, stride } from "./step.ts";

export function updateBody(w: World, f: Fighter): void {
  const m = spec(f);
  const g = legs(f);
  const i = f.input;
  const rate = speedRate(f);
  const [lx, lz] = lever(w, f);
  const steered = lx !== 0 || lz !== 0;
  const holdJump = (i.btn & BTN.jump) !== 0;
  f.stateFrame++;
  switch (f.state) {
    case ST.ground: {
      if (!f.stepRest) f.boost = SYSTEM.boostMax;
      f.skipsLeft = m.skip?.times ?? 0;
      const v = g.walk * rate;
      const stops =
        f.stepRest > 0 && !steered ? SYSTEM.step.endLoss / g.ride : SYSTEM.move.walkGrip;
      const slides = !f.stepRest && len2(f.vx, f.vz) > v;
      const grip = slides ? Math.min(stops, SYSTEM.inertia.lose.land) : stops;
      f.vx += (lx * v - f.vx) * grip;
      f.vz += (lz * v - f.vz) * grip;
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn * SYSTEM.move.walkTurn);
      break;
    }
    case ST.rise: {
      if (f.hop === HOP.low && f.stateFrame <= SYSTEM.input.lowHopUndo && !steered)
        f.hop = HOP.high;
      const { rise, kick } = climbOf(m, f.mode);
      f.vy = underCeiling(f, f.vy + (rise * rate * (f.hop === HOP.low ? g.low : 1) - f.vy) * kick);
      driftInAir(f, g, lx, lz, rate);
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn);
      spend(f, SYSTEM.boostMax / SYSTEM.boost.riseFrames);
      if ((!holdJump && f.stateFrame > SYSTEM.move.riseMin) || f.boost <= 0) setState(f, ST.fall);
      break;
    }
    case ST.fall: {
      const { gravity, sink } = climbOf(m, f.mode);
      f.vy =
        f.vy > 0
          ? underCeiling(f, f.vy - SYSTEM.lift.releaseLoss)
          : Math.max(-sink, f.vy - gravity);
      driftInAir(f, g, lx, lz, rate);
      break;
    }
    case ST.dash: {
      if (steered) {
        const a = turnTo(atan2(f.dirX, f.dirZ), atan2(lx, lz), g.veer);
        f.dirX = sin(a);
        f.dirZ = cos(a);
        f.yaw = a;
      }
      const v = dashSpeed(g, f.stateFrame) * rate * (f.rainbow ? SYSTEM.boost.backDash.speed : 1);
      f.vx = f.dirX * v;
      f.vz = f.dirZ * v;
      f.vy = m.crawler
        ? f.grounded
          ? 0
          : Math.max(SYSTEM.move.crawl.terminal, f.vy - SYSTEM.move.crawl.gravity)
        : f.stateFrame < SYSTEM.move.dashLiftFrames
          ? SYSTEM.move.dashLift
          : 0;
      const hold = steered || holdJump;
      if (f.stateFrame > SYSTEM.boost.cruiseStart) spend(f, SYSTEM.boost.cruisePerFrame);
      if (
        (f.stateFrame >= SYSTEM.move.dashMin && !hold) ||
        (f.boost <= 0 && f.stateFrame > SYSTEM.boost.cruiseStart)
      ) {
        if (f.grounded) setState(f, ST.slide, SYSTEM.move.slideFrames);
        else setState(f, ST.dashEnd, SYSTEM.move.dashEnd);
      }
      break;
    }
    case ST.morph: {
      const q = m.morph!;
      const a = f.action;
      if (f.veer > 0) {
        f.veer--;
        const b = basis(w, f);
        f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), SYSTEM.morph.veer.turn);
      } else if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), q.turn);
      const k = clamp(1 - f.stateFrame / SYSTEM.morph.burstFade, 0, 1);
      const v = (q.speed + (q.burst - q.speed) * k * (2 - k)) * rate * (a?.pace ?? 1);
      if (!holdJump) f.plunge = 0;
      const climb = !holdJump ? 0 : f.plunge ? -q.dive : q.climb;
      f.vx = sin(f.yaw) * v;
      f.vz = cos(f.yaw) * v;
      f.vy += (climb * rate - f.vy) * SYSTEM.morph.climbGrip;
      spend(f, q.drain);
      if (
        (f.stateFrame >= SYSTEM.morph.minFrames &&
          !holdJump &&
          i.leverStill > SYSTEM.morph.exitRest) ||
        f.boost <= 0
      )
        setState(f, ST.dashEnd, q.slide);
      break;
    }
    case ST.dashEnd: {
      coast(f, halting(g, f.stateFrame, f.stateLength));
      f.vy =
        f.vy > 0
          ? underCeiling(f, f.vy - SYSTEM.lift.releaseLoss)
          : Math.max(-climbOf(m, f.mode).sink, f.vy - SYSTEM.move.dashEndSink);
      if (f.stateFrame >= f.stateLength) setState(f, ST.fall);
      break;
    }
    case ST.slide: {
      drag(f, halting(g, f.stateFrame, f.stateLength));
      if (f.stateFrame >= f.stateLength) {
        if (f.boost <= 0 || !m.treads) land(w, f);
        else toNeutral(f);
      }
      break;
    }
    case ST.step: {
      const left = stepLeft(f);
      const v = stepSpeed(g, f.stepDistance, f.stepKick);
      if (f.stepDistance >= SYSTEM.step.distance * g.stride) spend(f, SYSTEM.boost.cruisePerFrame);
      f.stepDistance += v;
      f.vx = f.dirX * v * stride(f);
      f.vz = f.dirZ * v * stride(f);
      f.vy = 0;
      if (f.homingCutLeft > 0) {
        f.homingCutLeft--;
        cutHoming(w, f);
      }
      if (left <= v * 1.5) {
        if (f.grounded && f.boost > 0) toNeutral(f);
        else if (f.grounded) {
          f.vy = SYSTEM.step.emptyLift;
          f.grounded = 0;
          setState(f, ST.fall);
        } else setState(f, ST.stepEnd, SYSTEM.step.end);
      }
      break;
    }
    case ST.stepEnd: {
      drag(f, 1 - SYSTEM.step.endLoss / g.ride);
      f.vy = -SYSTEM.step.sink * f.stateFrame;
      if (f.stateFrame >= f.stateLength) setState(f, ST.fall);
      break;
    }
    case ST.land: {
      drag(f, 1 - SYSTEM.inertia.lose.land);
      f.vy = 0;
      if (f.stateFrame >= f.stateLength) {
        f.boost = SYSTEM.boostMax;
        f.airborneOver = 0;
        setState(f, ST.ground);
      }
      break;
    }
    case ST.guard: {
      coast(f, SYSTEM.drag.guard);
      f.vy *= SYSTEM.sink.guard;
      const active = f.stateFrame < f.stateLength - SYSTEM.react.guardEnd;
      if (
        active &&
        f.stateFrame >= f.stateLength - SYSTEM.react.guardEnd - 1 &&
        i.y > 0 &&
        f.boost > 0 &&
        f.guardDrain < SYSTEM.boost.guardHoldMax
      ) {
        f.stateLength++;
        f.guardDrain += SYSTEM.boost.guardDrain;
        spend(f, SYSTEM.boost.guardDrain);
      }
      if (f.stateFrame >= f.stateLength) toNeutral(f);
      break;
    }
    case ST.guardHit: {
      drag(f, SYSTEM.drag.guardHit);
      f.vy = 0;
      if (f.stateFrame >= f.stateLength) toNeutral(f);
      break;
    }
    case ST.recoil:
    case ST.burst: {
      if (f.state === ST.burst) coast(f, SYSTEM.drag.recoil);
      else drag(f, SYSTEM.drag.recoil);
      f.vy *= SYSTEM.sink.recoil;
      if (f.stateFrame >= f.stateLength) toNeutral(f);
      break;
    }
    case ST.stagger:
    case ST.stun: {
      flail(f);
      if (f.stateFrame < f.stateLength) break;
      if (collapses(f.reaction)) {
        if (f.grounded) lie(w, f);
        else toss(w, f, "dust", 0, 0, 0);
        break;
      }
      f.boost = Math.max(f.boost, SYSTEM.boost.staggerFloor);
      toNeutral(f);
      break;
    }
    case ST.knock: {
      slipOut(w, f);
      flail(f);
      if (f.ukemiPress > 0 && rouseIn(f) === 0) doUkemi(w, f);
      break;
    }
    case ST.ukemi: {
      const q = f.ukemi >= UKEMI.slide ? SYSTEM.react.ukemi.slide : SYSTEM.react.ukemi.leap;
      drag(f, q.drag);
      f.vy = f.grounded ? 0 : f.vy - q.gravity;
      turnToTarget(w, f);
      if (f.stateFrame >= f.stateLength)
        setState(f, f.grounded ? ST.land : ST.fall, f.grounded ? landingFrames(f) : 0);
      break;
    }
    case ST.down: {
      drag(f, SYSTEM.drag.down);
      f.vy = 0;
      const pop = steered || f.ukemiPress > 0;
      if (f.stateFrame >= SYSTEM.react.downMin && (pop || f.stateFrame >= SYSTEM.react.downMax)) {
        setState(f, ST.getUp, pop ? SYSTEM.react.popUp.frames : SYSTEM.react.getUp);
        f.rainbow = pop ? 1 : 0;
        f.ukemiPress = 0;
        f.dirX = lx;
        f.dirZ = lz;
        f.invincibleLeft = f.stateLength + SYSTEM.react.wakeInvincible;
        f.yellowLock = 0;
        keepOnlyWhileHeld(i);
      }
      break;
    }
    case ST.getUp: {
      const q = SYSTEM.react.popUp;
      f.yellowLock = 0;
      if (f.rainbow) turnToTarget(w, f);
      if (f.rainbow && f.stateFrame === q.from) {
        f.vx = f.dirX * q.speed;
        f.vz = f.dirZ * q.speed;
        f.vy = q.lift;
        f.grounded = 0;
        emit(w, "jump", f, 3);
      } else if (f.grounded) {
        drag(f, SYSTEM.drag.down);
        f.vy = 0;
      } else f.vy -= climbOf(m, f.mode).gravity;
      if (f.stateFrame >= f.stateLength) {
        stand(w, f);
        setState(f, f.grounded ? ST.ground : ST.fall);
      }
      break;
    }
    case ST.enter: {
      f.vy = Math.max(SYSTEM.move.enter.terminal, f.vy - SYSTEM.move.enter.gravity);
      break;
    }
    default:
  }
}

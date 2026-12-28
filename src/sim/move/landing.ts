import { len2 } from "#/math.ts";
import { endAction, helpless, setState } from "#/sim/condition.ts";
import { groundAt } from "#/sim/stage.ts";
import { ST, UKEMI, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { allReleased } from "#/sim/timing.ts";
import { SYSTEM, actionsOf, rebounds } from "#/tuning/index.ts";
import { lever } from "./bearing.ts";
import { doUkemi, lie } from "./recovery.ts";
import { drag } from "./speed.ts";

export function landingFrames(f: Fighter): number {
  const left = f.boost / SYSTEM.boostMax;
  let n = SYSTEM.landing.base;
  if (f.boost <= 0) n = SYSTEM.landing.overheat;
  else if (left < SYSTEM.landing.growsBelow)
    n =
      SYSTEM.landing.base +
      (SYSTEM.landing.nearEmpty - SYSTEM.landing.base) * (1 - left / SYSTEM.landing.growsBelow);
  return Math.round(n * (f.burstLeft > 0 ? SYSTEM.ex.landingRate : 1));
}

export function land(w: World, f: Fighter): void {
  emit(w, "land", f, f.boost <= 0 ? 1 : 0);
  setState(f, ST.land, landingFrames(f));
  f.vy = 0;
  f.grounded = 1;
}

export function toNeutral(f: Fighter): void {
  f.reaction = "";
  if (f.grounded) {
    if (!f.stepRest) f.boost = SYSTEM.boostMax;
    setState(f, ST.ground);
  } else setState(f, ST.fall);
}

export function travel(f: Fighter): void {
  f.x += f.vx + f.kickX;
  if (f.vy > 0 && f.y + f.vy > SYSTEM.move.ceiling) f.vy = Math.max(0, SYSTEM.move.ceiling - f.y);
  f.y += f.vy;
  f.z += f.vz + f.kickZ;
  f.kickX *= SYSTEM.move.recoilKeep;
  f.kickZ *= SYSTEM.move.recoilKeep;
}

const onOwnPool = (w: World, f: Fighter): boolean =>
  w.shots.some(
    (s) =>
      s.spec.kind === "pool" &&
      !s.dead &&
      s.team === f.team &&
      len2(f.x - s.x, f.z - s.z) < s.spec.radius &&
      Math.abs(f.y - s.y) < 1,
  );

function skipOnGround(w: World, f: Fighter): boolean {
  const q = spec(f).skip;
  if (!q || !f.input.leverHeld) return false;
  if (onOwnPool(w, f)) drag(f, q.keep);
  else {
    if (f.skipsLeft <= 0) return false;
    f.skipsLeft--;
    const [lx, lz] = lever(w, f);
    const v = Math.max(q.push, len2(f.vx, f.vz) * q.keep);
    f.vx = lx * v;
    f.vz = lz * v;
  }
  f.vy = q.lift;
  actionsOf(spec(f)).forEach((a, k) => {
    if (a?.ammo?.mode === "land") f.ammo[k] = a.ammo.max;
  });
  emit(w, "skip", f, f.skipsLeft);
  return true;
}

export function meetGround(w: World, f: Fighter): void {
  if (f.state === ST.dead) return;
  const floor = groundAt(w.stage, f.x, f.z, f.y - Math.min(0, f.vy));
  if (f.grounded) {
    if (f.y - floor > SYSTEM.body.stepUp) {
      f.grounded = 0;
      if (f.state === ST.slide) setState(f, ST.dashEnd, SYSTEM.move.dashEnd);
      else if (f.state === ST.ground || f.state === ST.land) setState(f, ST.fall);
      else if (f.state === ST.act && f.action && allReleased(f.action, f.moveFrame)) {
        endAction(f);
        setState(f, ST.fall);
      }
    } else f.y = floor;
    return;
  }
  const hover = f.state === ST.morph || (f.state === ST.dash && !spec(f).crawler);
  if (hover && f.y < floor + SYSTEM.move.hover.height) {
    f.y = Math.min(floor + SYSTEM.move.hover.height, f.y + SYSTEM.move.hover.rise);
    if (f.y < floor) f.y = floor;
    return;
  }
  if (f.y > floor) return;
  f.y = floor;
  if (f.vy > 0) return;
  switch (f.state) {
    case ST.fall:
    case ST.dashEnd:
    case ST.stepEnd:
      if (f.action && f.turnedAround) return;
      if (skipOnGround(w, f)) setState(f, ST.fall);
      else land(w, f);
      break;
    case ST.ukemi:
      if (f.action && f.turnedAround) return;
      if (f.ukemi < UKEMI.slide) return land(w, f);
      f.vy = 0;
      f.grounded = 1;
      emit(w, "land", f, 0);
      break;
    case ST.act:
      if (f.action?.dive) {
        const { bounce } = f.action.dive;
        if (bounce) {
          f.vy = bounce;
          emit(w, "skip", f, f.skipsLeft);
        }
        if (bounce || skipOnGround(w, f)) {
          endAction(f);
          setState(f, ST.fall);
          return;
        }
        emit(w, "land", f, f.boost <= 0 ? 1 : 0);
      }
      f.grounded = 1;
      f.vy = 0;
      break;
    case ST.dash:
      f.grounded = 1;
      f.vy = 0;
      break;
    case ST.knock:
      if (rebounds(f.reaction) && !f.yellowLock) {
        f.reaction = "dust";
        f.vy = SYSTEM.react.bounce;
        emit(w, "down", f, 0);
        return;
      }
      f.vy = 0;
      f.grounded = 1;
      if (f.ukemiPress > 0 && f.stateFrame >= f.stateLength && !helpless(f)) {
        doUkemi(w, f);
        emit(w, "land", f, 0);
        return;
      }
      lie(w, f);
      break;
    case ST.enter:
      f.grounded = 1;
      f.boost = SYSTEM.boostMax;
      f.invincibleLeft = SYSTEM.react.wakeInvincible;
      emit(w, "land", f, 1);
      setState(f, ST.ground);
      break;
    case ST.rise:
      break;
    default:
      f.grounded = 1;
      f.vy = 0;
  }
}

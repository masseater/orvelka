import { len2 } from "#/math.ts";
import { isMeleeAct, leaveMove, setState, shootsOnTheMove } from "#/sim/condition.ts";
import { legsOf } from "#/sim/legs.ts";
import { ST, burstOf, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { reaimsEachShot } from "#/sim/timing.ts";
import { SYSTEM, aimTurnOf } from "#/tuning/index.ts";
import { aimAt, basis } from "./bearing.ts";
import { legs, speedRate, spend } from "./speed.ts";

export function cutHoming(w: World, f: Fighter): void {
  let cut = 0;
  for (const s of w.shots) {
    if (s.target === f.slot && s.team !== f.team && s.tracking) {
      s.tracking = 0;
      s.lostFor = s.spec.hunts ? 1 : 0;
      cut = 1;
    }
  }
  for (const o of w.fighters) {
    if (o.team === f.team || o.moveTarget !== f.slot || !o.tracking || reaimsEachShot(o)) continue;
    o.tracking = 0;
    if (!o.action || aimTurnOf(o.action) === Infinity) aimAt(o, f);
  }
  for (const q of w.assists)
    if (q.team !== f.team && q.target === f.slot && q.spec.style === "rush") q.tracking = 0;
  if (cut) emit(w, "cut", f);
}

export const stride = (f: Fighter): number => (f.rainbow ? SYSTEM.step.rainbow : 1) * speedRate(f);
const slant = (f: Fighter, x: number, y: number): number =>
  x !== 0 && y !== 0 && burstOf(f)?.key !== "E" ? 0 : y;
const stepWay = (f: Fighter, x: number, y: number): number => (x + 1) * 3 + slant(f, x, y) + 2;
export const stepShut = (f: Fighter, x: number, y: number): boolean =>
  f.stepRest > 0 && f.stepWay === stepWay(f, x, y);

export function startStep(w: World, f: Fighter): void {
  const rainbow = isMeleeAct(f) || (f.action !== null && burstOf(f)?.shotStep === true);
  const { x } = f.input.ask;
  const y = slant(f, x, f.input.ask.y);
  const was = len2(f.vx, f.vz) * (f.stepRest > 0 ? 1 : SYSTEM.step.carryOver);
  const { snap } = legs(f);
  spend(f, SYSTEM.boost.step);
  const b = basis(w, f);
  const l = Math.max(1, len2(x, y));
  if ((f.action || f.meleeKey) && !shootsOnTheMove(f)) leaveMove(f);
  setState(f, ST.step);
  f.dirX = (b.fx * y + b.rx * x) / l;
  f.dirZ = (b.fz * y + b.rz * x) / l;
  f.rainbow = rainbow ? 1 : 0;
  f.stepWay = stepWay(f, x, y);
  f.stepDistance = 0;
  f.stepKick = Math.max(
    SYSTEM.step.kick * snap,
    Math.min(was, SYSTEM.step.kickMax * snap * speedRate(f)) / stride(f),
  );
  f.stepRest = SYSTEM.step.end;
  f.homingCutLeft = SYSTEM.step.cutFrames;
  f.vy = 0;
  cutHoming(w, f);
  emit(w, "step", f, rainbow ? 1 : 0);
}

export function stepLeft(f: Fighter): number {
  const way = f.stepWay - 1;
  const held = f.input.x * (Math.floor(way / 3) - 1) + f.input.y * ((way % 3) - 1) > 0;
  return (
    (f.boost > 0 && held ? SYSTEM.step.heldDistance : SYSTEM.step.distance) *
      legsOf(spec(f), f.mode).stride -
    f.stepDistance
  );
}
export const stepTime = (f: Fighter): number =>
  Math.max(0, stepLeft(f)) / (SYSTEM.step.holdSpeed * legsOf(spec(f), f.mode).snap);

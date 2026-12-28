import { len2, len3 } from "#/math.ts";
import { keepOnlyWhileHeld } from "#/sim/ask.ts";
import { setState } from "#/sim/condition.ts";
import { ST, emit, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { basis, lever } from "./bearing.ts";
import { cutHoming } from "./step.ts";

export function stand(w: World, f: Fighter): void {
  f.reaction = "";
  f.correction = 0;
  f.comboDamage = 0;
  f.downValue = 0;
  f.boost = SYSTEM.boostMax;
  emit(w, "wake", f, 1);
}

export function lie(w: World, f: Fighter): void {
  emit(w, "down", f, len3(f.vx, 0, f.vz));
  setState(f, ST.down);
}

function wayOut(w: World, f: Fighter): [number, number] {
  const flown = len2(f.vx, f.vz);
  if (flown > 0.05) return [f.vx / flown, f.vz / flown];
  const { fx, fz } = basis(w, f);
  return [-fx, -fz];
}

export function doUkemi(w: World, f: Fighter): void {
  const q = SYSTEM.react.ukemi;
  const held = f.input.x !== 0 || f.input.y !== 0;
  [f.dirX, f.dirZ] = held ? lever(w, f) : wayOut(w, f);
  const speed = held ? q.speed : Math.max(q.drifts, len2(f.vx, f.vz));
  keepOnlyWhileHeld(f.input);
  cutHoming(w, f);
  f.ukemiPress = 0;
  f.reaction = "";
  f.boost = Math.max(f.boost, SYSTEM.boostMax * q.refill);
  setState(f, ST.ukemi, q.frames);
  f.grounded = 0;
  [f.vx, f.vy, f.vz] = [f.dirX * speed, q.lift, f.dirZ * speed];
  emit(w, "ukemi", f, held ? 1 : 0);
}

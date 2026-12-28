import { len3 } from "#/math.ts";
import { keepOnlyWhileHeld } from "#/sim/ask.ts";
import { setState } from "#/sim/condition.ts";
import { groundAt } from "#/sim/stage.ts";
import { ST, UKEMI, emit, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { lever } from "./bearing.ts";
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

export function doUkemi(w: World, f: Fighter): void {
  const q = SYSTEM.react.ukemi;
  const [lx, lz] = lever(w, f);
  const still = lx === 0 && lz === 0;
  const low = f.grounded === 1 || f.y - groundAt(w.stage, f.x, f.z, f.y) < q.low;
  const { speed } = low ? q.slide : q.leap;
  keepOnlyWhileHeld(f.input);
  cutHoming(w, f);
  f.ukemiPress = 0;
  f.reaction = "";
  f.boost = Math.max(f.boost, SYSTEM.boostMax * q.refill);
  setState(f, ST.ukemi, q.frames);
  f.ukemi = low ? (still ? UKEMI.kneel : UKEMI.slide) : still ? UKEMI.spot : UKEMI.leap;
  f.dirX = lx;
  f.dirZ = lz;
  if (!still) {
    f.vx = lx * speed;
    f.vz = lz * speed;
  }
  f.vy = low ? Math.min(0, f.vy) : q.leap.lift;
  emit(w, "ukemi", f, f.ukemi);
}

import { atan2 } from "#/math.ts";
import { leaveMove, retire, setState } from "#/sim/condition.ts";
import { recall } from "#/sim/form.ts";
import { ST, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { aboutToFire } from "#/sim/timing.ts";
import { lever } from "./bearing.ts";
import { spend } from "./speed.ts";

export function startMorph(w: World, f: Fighter): void {
  const [lx, lz] = lever(w, f, f.input.ask.x, f.input.ask.y);
  if (aboutToFire(f)) leaveMove(f);
  else retire(f);
  recall(w, f);
  spend(f, spec(f).morph!.cost);
  setState(f, ST.morph);
  f.yaw = atan2(lx, lz);
  f.vy = 0;
  f.veer = 0;
  f.plunge = 0;
  f.grounded = 0;
  emit(w, "morph", f, 1);
}

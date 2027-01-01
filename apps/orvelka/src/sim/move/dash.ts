import { atan2 } from "#/math.ts";
import { leaveMove, setState } from "#/sim/condition.ts";
import { groundAt } from "#/sim/stage.ts";
import { ST, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { basis, lever } from "./bearing.ts";
import { dashCost } from "./speed.ts";

const hugsGround = (w: World, f: Fighter): boolean =>
  spec(f).crawler && f.y - groundAt(w.stage, f.x, f.z, f.y) < SYSTEM.move.crawl.hug;

export function startDash(w: World, f: Fighter): void {
  const [lx, lz] = lever(w, f, f.input.x, f.input.y);
  const base = basis(w, f);
  let dx = lx;
  let dz = lz;
  let cost = dashCost(f);
  if (!lx && !lz) {
    dx = base.fx;
    dz = base.fz;
  }
  const back = dx * base.fx + dz * base.fz < -SYSTEM.boost.backDash.cone;
  if (back && spec(f).cost >= SYSTEM.boost.backDash.from)
    cost = Math.round((cost * spec(f).dashes) / (spec(f).dashes - 1));
  if (f.state === ST.rise && f.stateFrame <= SYSTEM.input.doubleTap + 1)
    f.boost = Math.max(f.boost, f.tapBoost);
  f.boost = Math.max(0, f.boost - cost);
  leaveMove(f);
  setState(f, ST.dash);
  f.dirX = dx;
  f.dirZ = dz;
  f.rainbow = back ? 1 : 0;
  f.yaw = atan2(dx, dz);
  f.vy = hugsGround(w, f) ? SYSTEM.move.crawl.terminal : 0;
  if (!spec(f).crawler || !f.grounded) f.grounded = 0;
  emit(w, "dash", f);
}

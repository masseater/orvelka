import { clamp } from "#/math.ts";
import type { Fighter } from "#/sim/index.ts";
import { SYSTEM, leapStep, type ActionDef } from "#/tuning/index.ts";
import { MIGHT } from "./melee-poses.ts";

const SWOOP = 6;

export class Swoop {
  private k = 0;

  tick(f: Fighter, t: Fighter | undefined, floor: number): number {
    const a = f.action;
    const d = a?.dive;
    if (!d || f.moveFrame < d.from - SWOOP - 1 || f.moveFrame > d.from + 1) return (this.k = 0);
    if (f.hitstop > 0) return this.k;
    if (f.grounded && f.moveFrame >= d.from) return (this.k = Math.max(1.2, this.k));
    if (MIGHT[a.id]?.strike.dart)
      return (this.k = f.moveFrame < d.from ? 0 : Math.min(1, this.k + 0.3));
    const goal = f.hitsLanded > 0 ? 1.8 : 1 - clamp((soon(f, t, a, d, floor) - 1) / SWOOP, 0, 1);
    return (this.k = clamp(goal, this.k, this.k + 0.28));
  }
}

function soon(
  f: Fighter,
  t: Fighter | undefined,
  a: ActionDef,
  d: NonNullable<ActionDef["dive"]>,
  floor: number,
): number {
  const { start, reach } = a.blow!;
  const [dx, dz] = t ? [t.x - f.x, t.z - f.z] : [0, 0];
  let far = t ? Math.hypot(dx, dz) : 999;
  let over = t ? f.y - t.y : 999;
  let high = -floor;
  const run = (vx: number, vz: number): number =>
    t && far > 0.1 ? ((vx - t.vx) * dx + (vz - t.vz) * dz) / far : 0;
  const closing = run(f.vx, f.vz);
  const q = { at: f.moveFrame, vy: f.vy };
  for (let k = 1; k <= SWOOP + 1; k++) {
    if (f.moveFrame + k >= start && far <= reach && Math.abs(over) <= SYSTEM.melee.bladeTall)
      return k;
    leapStep(a, q);
    far = Math.max(4, far - closing);
    over += q.vy;
    high += q.vy;
    if (q.at >= d.from && high <= 0) return k;
  }
  return 99;
}

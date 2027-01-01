import { atan2, clamp, cos, len2, sin, turnTo } from "#/math.ts";
import { endAction, setState } from "#/sim/condition.ts";
import { glideSpeed } from "#/sim/legs.ts";
import { ST, emit, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM, type Legs } from "#/tuning/index.ts";
import { drag, legs } from "./speed.ts";

export const HOP = { none: 0, high: 1, low: 2 } as const;
const skids = (f: Fighter): boolean =>
  f.state === ST.dash || f.state === ST.dashEnd || f.state === ST.slide;

export function startJump(w: World, f: Fighter): void {
  const i = f.input;
  f.tapBoost = f.boost;
  if (f.state === ST.act) endAction(f);
  if (f.stepRest > 0) drag(f, SYSTEM.step.jumpKeep);
  f.hop =
    len2(f.vx, f.vz) < legs(f).walk * SYSTEM.move.hopAboveWalk
      ? HOP.none
      : skids(f) && i.ask.leverHeld > SYSTEM.input.lowHopRest
        ? HOP.low
        : HOP.high;
  if (f.hop) f.hopAge = 0;
  else emit(w, "jump", f);
  setState(f, ST.rise);
  f.grounded = 0;
}

export const underCeiling = (f: Fighter, vy: number): number =>
  Math.min(vy, Math.max(0, SYSTEM.move.ceiling - f.y) * SYSTEM.lift.ceilingEase);

export function driftInAir(f: Fighter, g: Legs, lx: number, lz: number, rate: number): void {
  const { ride, steer } = g;
  const steered = lx !== 0 || lz !== 0;
  const v = len2(f.vx, f.vz);
  const along = v > 1e-6 ? (f.vx * lx + f.vz * lz) / v : 0;
  const top = glideSpeed(g) * rate * (1 + Math.max(0, along) * SYSTEM.inertia.leverGain);
  if (v > 1e-6) {
    const worn = steered
      ? ((1 - Math.max(0, along)) * SYSTEM.inertia.lose.side) / ride +
        Math.max(0, -along) * SYSTEM.inertia.lose.against
      : 0;
    if (steered && along > SYSTEM.move.bendCos) {
      const to = turnTo(atan2(f.vx, f.vz), atan2(lx, lz), SYSTEM.inertia.bend * steer);
      f.vx = sin(to) * v;
      f.vz = cos(to) * v;
    }
    drag(f, (v > top ? 1 - (SYSTEM.inertia.lose.over * (v - top)) / v : 1) * (1 - worn));
  }
  const gain = clamp(top - f.vx * lx - f.vz * lz, 0, SYSTEM.inertia.steerPush * steer * rate);
  f.vx += lx * gain;
  f.vz += lz * gain;
}

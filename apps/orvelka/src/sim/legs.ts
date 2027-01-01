import { clamp } from "#/math.ts";
import { SYSTEM, type Legs, type MachineSpec } from "#/tuning/index.ts";

export interface Climb {
  rise: number;
  kick: number;
  gravity: number;
  sink: number;
}

export function legsOf(m: MachineSpec, mode: number): Legs {
  const own = m.modes[mode]!.legs;
  return own ? { ...m.legs, ...own } : m.legs;
}
export function climbOf(m: MachineSpec, mode: number): Climb {
  const { light, float } = legsOf(m, mode);
  const at = (ends: readonly [number, number], k: number): number =>
    ends[0] + (ends[1] - ends[0]) * k;
  return {
    rise: at(SYSTEM.lift.rise, light),
    kick: at(SYSTEM.lift.kick, light),
    gravity: at(SYSTEM.lift.gravity, float),
    sink: at(SYSTEM.lift.sink, float),
  };
}
export function dashSpeed(g: Legs, frame: number): number {
  const k = clamp(1 - frame / g.fade, 0, 1);
  return g.cruise + (g.dash - g.cruise) * k * (2 - k);
}
export function stepSpeed(g: Legs, run: number, kick: number): number {
  const k = run / (SYSTEM.step.distance * g.stride);
  const hold = SYSTEM.step.holdSpeed * g.snap;
  return hold + (kick - hold) * Math.max(0, 1 - k * k);
}
export const glideSpeed = (g: Legs): number =>
  (g.cruise * SYSTEM.inertia.glide * g.ride) / (g.ride + SYSTEM.inertia.halfRide);
export const halting = (g: Legs, frame: number, frames: number): number =>
  (1 - (g.halt * frame) / frames) / (1 - (g.halt * (frame - 1)) / frames);

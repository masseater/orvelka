import { type MachineSpec, SYSTEM } from "../tuning.ts";

const L = SYSTEM.lift;

export interface Climb {
  rise: number;
  kick: number;
  gravity: number;
  sink: number;
}

export function climbOf(m: MachineSpec, mode: number): Climb {
  const { light, float } = m.modes[mode]!.lift ?? m.lift;
  const at = (ends: readonly [number, number], k: number): number => ends[0] + (ends[1] - ends[0]) * k;
  return { rise: at(L.rise, light), kick: at(L.kick, light), gravity: at(L.gravity, float), sink: at(L.sink, float) };
}

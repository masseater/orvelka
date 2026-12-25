import { legsOf } from "#/sim/index.ts";
import { MACHINES, type Legs } from "#/tuning/index.ts";

export interface Rider {
  machine: number;
  mode: number;
  id: string;
  name: string;
}

export const RIDERS: readonly Rider[] = MACHINES.flatMap((m, machine) =>
  m.modes.flatMap((q, mode) =>
    mode && !q.legs
      ? []
      : [
          {
            machine,
            mode,
            id: mode ? `${m.id}/${mode}` : m.id,
            name: mode ? `${m.name} ${q.name}` : m.name,
          },
        ],
  ),
);

export const riderOf = (machine: number): number => RIDERS.findIndex((r) => r.machine === machine);
export const bodyOf = (rider: number): (typeof MACHINES)[number] =>
  MACHINES[RIDERS[rider]!.machine]!;
export const legs = (rider: number): Legs => legsOf(bodyOf(rider), RIDERS[rider]!.mode);
export const rate = (rider: number): number => bodyOf(rider).modes[RIDERS[rider]!.mode]!.speed;

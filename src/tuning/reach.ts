import { swarms, type ActionDef, type ShotSpec, type Spawn } from "./moves.ts";
import { SYSTEM } from "./rules.ts";

export interface Reach {
  side: number;
  up: number;
  down: number;
}

const BARRELLED: ReadonlySet<ShotSpec["kind"]> = new Set(["shot", "laser", "boomerang"]);

export const trained = ({ shot, over, place, nose }: Spawn): boolean =>
  over === undefined &&
  place === undefined &&
  nose === undefined &&
  !shot.phases &&
  !swarms(shot) &&
  BARRELLED.has(shot.kind);

export const trains = (a: ActionDef): boolean => a.spawns?.some(trained) ?? false;

export function reachOf(a: ActionDef | null | undefined): Reach {
  const { beam, stop, free } = SYSTEM.lock.reach;
  const kind = a?.spawns?.some((s) => s.shot.kind === "laser")
    ? beam
    : a?.move === "free"
      ? free
      : stop;
  return {
    side: a?.move === "free" ? (a.arc ?? SYSTEM.lock.sideArc) : Infinity,
    up: a?.aimUp ?? kind.up,
    down: a?.aimDown ?? kind.down,
  };
}

export const aimTurnOf = (a: ActionDef): number =>
  a.aimTurn ?? (trains(a) ? SYSTEM.lock.aimTurn : Infinity);

import { clamp } from "#/math.ts";
import { legOf, meleeOf, planned, type Fighter } from "#/sim/index.ts";
import type { MeleeDef } from "#/tuning/index.ts";

const BETTER = 0.15;
const RUN_UP = 30;
const CATCH = 0.08;
const FASTEST = 0.15;
const SWEPT = 0.2;
const AHEAD = { pathHeading: 0, meleeSide: 1 };

const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

function swept(d: MeleeDef, stage: number): number {
  const leg = legOf(d, stage);
  if (!leg) return 0;
  const bearing = (at: number): number => {
    const [x, z] = planned(AHEAD, leg, at);
    return Math.atan2(-x, -z);
  };
  const from = Math.max(-RUN_UP, 1 - d.stages[stage]!.start);
  let eye = bearing(from);
  for (let at = from + 1; at <= 0; at++)
    eye += clamp(wrap(bearing(at) - eye) * CATCH, -FASTEST, FASTEST);
  return wrap(bearing(0) - eye);
}

const TURNS = new WeakMap<MeleeDef, readonly number[]>();
function turnsOf(d: MeleeDef): readonly number[] {
  const had = TURNS.get(d);
  if (had) return had;
  const turns = d.stages.map((_, i) => swept(d, i));
  TURNS.set(d, turns);
  return turns;
}

export function freer(side: number, clear: number, open: (side: number) => number): number {
  const seen = open(side);
  return seen < clear && open(-side) > seen + BETTER ? -side : side;
}

export function openSide(f: Fighter, held: number): number {
  const d = meleeOf(f);
  if (!d?.stages.some((s) => s.path)) return held;
  const turns = turnsOf(d);
  const wide = (turn: number): boolean => Math.abs(turn) > SWEPT;
  const turn = turns.slice(f.meleeStage).find(wide) ?? turns.findLast(wide) ?? 1;
  return -Math.sign(turn) * (f.meleeSide || 1);
}

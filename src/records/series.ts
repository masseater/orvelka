import type { MatchSetup } from "#/sim/index.ts";
import type { BurstId } from "#/tuning/index.ts";

export type Bout = [
  stage: number,
  seed: number,
  machines: number[],
  bursts: number[],
  frames: number,
  winner: number,
];

export interface Series {
  at: number;
  from: number;
  mode: "endless";
  rev: number;
  levels: number[];
  bouts: Bout[];
}

export interface Score {
  bouts: number;
  squads: [number, number];
  flown: Map<number, { bouts: number; wins: number }>;
}

export const DRAW = 2;
export const UNFINISHED = -1;

export function boutOf({ stage, seed, slots }: MatchSetup, frames: number, winner: number): Bout {
  const crew = slots.map((s) => s!);
  return [stage, seed, crew.map((s) => s.machine), crew.map((s) => s.burst), frames, winner];
}

export const boutSetup = ([stage, seed, machines, bursts]: Bout): MatchSetup => ({
  stage,
  seed,
  slots: machines.map((machine, i) => ({ machine, burst: bursts[i] as BurstId })),
});

export const blank = (): Score => ({ bouts: 0, squads: [0, 0], flown: new Map() });

export function record(score: Score, [, , machines, , , winner]: Bout): void {
  score.bouts++;
  if (winner !== DRAW) score.squads[winner as 0 | 1]++;
  machines.forEach((m, slot) => {
    const { bouts, wins } = score.flown.get(m) ?? { bouts: 0, wins: 0 };
    score.flown.set(m, {
      bouts: bouts + 1,
      wins: wins + (winner === DRAW ? 0.5 : Number(winner === slot >> 1)),
    });
  });
}

export const bound = (parts: readonly Series[]): Series[] =>
  [...Map.groupBy(parts, (s) => s.at).values()].map((run) => {
    const [first] = run;
    return { ...first!, bouts: run.flatMap((s) => s.bouts) };
  });

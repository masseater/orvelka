import { playMatch, type Tally } from "#/ai/index.ts";
import type { MatchSetup } from "#/sim/index.ts";
import { STAGES, machineIndex, type BurstId } from "#/tuning/index.ts";

export const LEVEL = 4;

export interface Take {
  slots: [machine: string, burst: BurstId][];
  stage: string;
  seed: number;
  hash: number;
  frames: number;
  seat: number;
  at: number;
}

export const setupOf = ({ slots, stage, seed }: Take): MatchSetup => ({
  stage: STAGES.findIndex((s) => s.id === stage),
  slots: slots.map(([id, burst]) => ({ machine: machineIndex(id), burst })),
  seed,
});

export function playTake(take: Take): Tally & { words: number[][] } {
  const words: number[][] = [[], [], [], []];
  const tally = playMatch(setupOf(take), LEVEL, (_, pads) =>
    pads.forEach((pad, i) => words[i]!.push(pad)),
  );
  return { ...tally, words };
}

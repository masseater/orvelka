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
  since?: number;
}

export const setupOf = ({ slots, stage, seed }: Take): MatchSetup => ({
  stage: STAGES.findIndex((s) => s.id === stage),
  slots: slots.map(([id, burst]) => ({ machine: machineIndex(id), burst })),
  seed,
});

export interface Step {
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  target: number;
}

export const stepOf = ({ x, y, z, yaw, hp, target }: Step): Step => ({ x, y, z, yaw, hp, target });

export function playTake(take: Take): Tally & { words: number[][]; steps: Step[][] } {
  const words: number[][] = [[], [], [], []];
  const steps: Step[][] = [];
  const tally = playMatch(setupOf(take), LEVEL, (w, pads) => {
    pads.forEach((pad, i) => words[i]!.push(pad));
    steps[w.frame] = w.fighters.map(stepOf);
  });
  return { ...tally, words, steps };
}

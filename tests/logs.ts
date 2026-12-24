import type { LogEntry } from "../src/app/logbook.ts";
import type { Log } from "../src/app/rerun.ts";
import { packWords } from "../src/app/words.ts";
import { type MatchSetup, type World, createWorld } from "../src/sim/state.ts";
import { hashWorld, stepWorld } from "../src/sim/world.ts";

export const logOf = (setup: MatchSetup, tracks: number[][], w: World, more: Partial<LogEntry>): Log => ({
  name: "", at: 0, setup, words: packWords(tracks), frames: tracks[0]!.length, hash: hashWorld(w), winner: w.winner, seat: 0, rev: 0, kept: false, ...more,
});

export function played(setup: MatchSetup, frames: number, words: (i: number) => number[], more: Partial<LogEntry>, watch?: (w: World) => void): Log {
  const w = createWorld(setup);
  const tracks: number[][] = [[], [], [], []];
  for (let i = 0; i < frames; i++) {
    const now = words(i);
    now.forEach((v, n) => tracks[n]!.push(v));
    stepWorld(w, now);
    watch?.(w);
  }
  return logOf(setup, tracks, w, more);
}

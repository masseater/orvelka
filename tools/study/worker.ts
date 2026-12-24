import { parentPort } from "node:worker_threads";
import { runnerImport } from "vite";
import { playMatch } from "../../src/ai/league.ts";
import type { Log } from "../../src/app/rerun.ts";
import { packWords } from "../../src/app/words.ts";
import { type Pad, packPad } from "../../src/sim/input.ts";
import type { MatchSetup } from "../../src/sim/state.ts";
import type { Edit } from "./bend.ts";
import type { Sheet, study } from "./sheet.ts";

export type Job = { root: string; logs: Log[]; trials: readonly (readonly Edit[])[] } | { bout: MatchSetup; rev: number };

const LEVEL = 4;
const kept = new Map<string, Promise<typeof study>>();
const load = (root: string): Promise<typeof study> => {
  const had = kept.get(root) ?? runnerImport<{ study: typeof study }>(`${root}/tools/study/sheet.ts`).then((r) => r.module.study);
  kept.set(root, had);
  return had;
};

function play(setup: MatchSetup, rev: number): Log {
  const tracks: number[][] = [[], [], [], []];
  const { frames, hash, winner } = playMatch(setup, LEVEL, (w) => w.fighters.forEach((f) => tracks[f.slot]!.push(packPad(f.input as Pad))));
  return { name: "CPU どうし", at: setup.seed, setup, words: packWords(tracks), frames, hash, winner, seat: 0, rev, kept: false, mode: "bench", own: [], levels: Array(4).fill(LEVEL) };
}

parentPort?.on("message", async ({ id, job }: { id: number; job: Job }) => {
  try {
    if ("bout" in job) return parentPort!.postMessage({ id, value: play(job.bout, job.rev) });
    const run = await load(job.root);
    const value: Sheet[] = job.logs.map((log) => run(log, job.trials));
    parentPort!.postMessage({ id, value });
  } catch (e) {
    parentPort!.postMessage({ id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) });
  }
});

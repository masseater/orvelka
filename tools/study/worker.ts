import { parentPort } from "node:worker_threads";
import { runnerImport } from "vite-plus";
import type { playMatch } from "../../src/ai/league.ts";
import type { Log } from "../../src/app/rerun.ts";
import { packWords } from "../../src/app/words.ts";
import { type Pad, packPad } from "../../src/sim/input.ts";
import type { MatchSetup } from "../../src/sim/state.ts";
import type { Edit } from "./bend.ts";
import type { Sheet, study } from "./sheet.ts";

export interface CpuBout {
  setup: MatchSetup;
  levels: number[];
  rev: number;
  ends?: readonly [frames: number, winner: number];
}

export type Job = { root: string; logs: Log[]; trials: readonly (readonly Edit[])[] } | { root: string; bout: CpuBout };

const kept = new Map<string, Promise<unknown>>();
const load = <T>(file: string): Promise<T> => {
  const had = kept.get(file) ?? runnerImport<T>(file).then((r) => r.module);
  kept.set(file, had);
  return had as Promise<T>;
};

async function play(root: string, { setup, levels, rev }: CpuBout): Promise<Log> {
  const league = await load<{ playMatch: typeof playMatch }>(`${root}/src/ai/league.ts`);
  const tracks: number[][] = [[], [], [], []];
  const { frames, hash, winner } = league.playMatch(setup, levels, (w) => w.fighters.forEach((f) => tracks[f.slot]!.push(packPad(f.input as Pad))));
  return { name: "CPU どうし", at: setup.seed, setup, words: packWords(tracks), frames, hash, winner, seat: 0, rev, kept: false, mode: "bench", own: [], levels };
}

parentPort?.on("message", async ({ id, job }: { id: number; job: Job }) => {
  try {
    if ("bout" in job) return parentPort!.postMessage({ id, value: await play(job.root, job.bout) });
    const sheets = await load<{ study: typeof study }>(`${job.root}/tools/study/sheet.ts`);
    const value: Sheet[] = job.logs.map((log) => sheets.study(log, job.trials));
    parentPort!.postMessage({ id, value });
  } catch (e) {
    parentPort!.postMessage({ id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) });
  }
});

import { parentPort } from "node:worker_threads";
import type { playMatch } from "#/ai/index.ts";
import type { Log } from "#/records/index.ts";
import { packWords } from "#/replay/index.server.ts";
import { throughVite } from "#/runner.ts";
import { packPad, type MatchSetup, type Pad } from "#/sim/index.ts";
import type { Edit } from "./bend.ts";
import type { Sheet, study } from "./sheet.ts";
import { sheetIn } from "./shelf.ts";

export interface CpuBout {
  setup: MatchSetup;
  levels: number[];
  rev: number;
  ends?: readonly [frames: number, winner: number];
}

export type Job =
  | { root: string; logs: Log[]; trials: readonly (readonly Edit[])[] }
  | { root: string; bout: CpuBout };

async function play(root: string, { setup, levels, rev }: CpuBout): Promise<Log> {
  const league = await throughVite<{ playMatch: typeof playMatch }>(`${root}/src/ai/league.ts`);
  const tracks: number[][] = [[], [], [], []];
  const { frames, hash, winner } = league.playMatch(setup, levels, (w) =>
    w.fighters.forEach((f) => tracks[f.slot]!.push(packPad(f.input as Pad))),
  );
  return {
    name: "CPU どうし",
    at: setup.seed,
    setup,
    words: packWords(tracks),
    frames,
    hash,
    winner,
    seat: 0,
    rev,
    kept: false,
    mode: "bench",
    own: [],
    levels,
  };
}

parentPort?.on("message", async ({ id, job }: { id: number; job: Job }) => {
  try {
    if ("bout" in job)
      return parentPort!.postMessage({ id, value: await play(job.root, job.bout) });
    const sheets = await throughVite<{ study: typeof study }>(`${job.root}/${sheetIn(job.root)}`);
    const value: Sheet[] = job.logs.map((log) => sheets.study(log, job.trials));
    parentPort!.postMessage({ id, value });
  } catch (e) {
    parentPort!.postMessage({ id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) });
  }
});

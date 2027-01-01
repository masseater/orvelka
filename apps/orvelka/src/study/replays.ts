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

interface Fight {
  root: string;
  bout: CpuBout;
}

interface Reading {
  root: string;
  logs: readonly Log[];
  trials: readonly (readonly Edit[])[];
}

export async function fight({ root, bout: { setup, levels, rev } }: Fight): Promise<Log> {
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

export async function read({ root, logs, trials }: Reading): Promise<Sheet[]> {
  const sheets = await throughVite<{ study: typeof study }>(`${root}/${sheetIn(root)}`);
  return logs.map((log) => sheets.study(log, trials));
}

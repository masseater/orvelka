import type { Tally } from "#/ai/index.ts";
import { share } from "#/pool.ts";
import type { MatchSetup } from "#/sim/index.ts";
import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import type { Tried } from "./weights.ts";

export interface Edit {
  path: string[];
  value: unknown;
}

export interface Bout {
  setup: MatchSetup;
  levels: number | number[];
  weights?: readonly (Tried | undefined)[];
}

interface Batch {
  edits: readonly Edit[];
  bouts: readonly Bout[];
}

type Tree = { [key: string]: Tree };

const BATCH = 20;

function apply({ path, value }: Edit): void {
  const own = MACHINES.find((m) => m.id === path[0]);
  const keys = own ? path.slice(1) : path;
  const last = keys.at(-1) ?? "";
  const at = keys
    .slice(0, -1)
    .reduce<Tree | undefined>((o, k) => o?.[k], (own ?? SYSTEM) as unknown as Tree);
  if (!at || !(last in at)) throw new Error(`${path.join(".")} がない`);
  at[last] = value as Tree;
}

export async function playBatch({ edits, bouts }: Batch): Promise<Tally[]> {
  edits.forEach(apply);
  const { playMatch } = await import("#/ai/index.ts");
  return bouts.map(({ setup, levels, weights }) => playMatch(setup, levels, undefined, weights));
}

export async function playAll(
  bouts: readonly Bout[],
  edits: readonly Edit[] = [],
): Promise<Tally[]> {
  const batches = Array.from({ length: Math.ceil(bouts.length / BATCH) }, (_, i) => ({
    edits,
    bouts: bouts.slice(i * BATCH, (i + 1) * BATCH),
  }));
  return (await share(import.meta.url, playBatch, batches)).flat();
}

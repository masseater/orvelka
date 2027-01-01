import { Errands } from "#/errand.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Wanted } from "./quarry.worker.ts";
import { rocks } from "./rocks.ts";
import { cut, rockFrom, type Rock, type Slabs } from "./slabs.ts";
import { gather } from "./weather.ts";

const PATIENCE = 2500;

const ready = new Map<string, Rock>();
const coming = new Map<string, Promise<void>>();

export function rockOf(stage: Stage): Rock {
  let r = ready.get(stage.id);
  if (!r) ready.set(stage.id, (r = cut(stage)));
  return r;
}

async function fetched(url: string): Promise<Uint8Array | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
    return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

async function wantedFor({ id }: Stage): Promise<Wanted> {
  const url = rocks[id];
  return { id, file: url ? await fetched(url) : null };
}

const errands = new Errands(
  () => new Worker(new URL("./quarry.worker.ts", import.meta.url), { type: "module" }),
);
const send = (stage: Stage): Promise<Rock> =>
  errands.run<Slabs, Rock>(wantedFor(stage), rockFrom, () => cut(stage));

function hewn(stage: Stage): Promise<void> {
  if (ready.has(stage.id)) return Promise.resolve();
  let p = coming.get(stage.id);
  if (!p) {
    p = send(stage)
      .then((rock) => {
        if (!ready.has(stage.id)) ready.set(stage.id, rock);
      })
      .finally(() => coming.delete(stage.id));
    coming.set(stage.id, p);
  }
  return p;
}

export async function quarry(stage: Stage): Promise<void> {
  if (stage.training) return;
  if (typeof Worker !== "undefined") await Promise.all([hewn(stage), gather(stage.id)]);
}

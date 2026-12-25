import type { Log } from "#/records/index.ts";
import { throughVite } from "#/runner.ts";
import { hashWorld, type World } from "#/sim/index.ts";

export async function differs(log: Log): Promise<boolean> {
  const { rerun } = await throughVite<typeof import("#/records/index.ts")>(
    new URL("../records/rerun.ts", import.meta.url).pathname,
  );
  let end: World | undefined;
  for (const w of rerun(log)) end = w;
  return !end || hashWorld(end) !== log.hash;
}

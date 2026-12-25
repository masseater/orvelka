import type { Log } from "../src/app/rerun.ts";
import type { World } from "../src/sim/state.ts";
import { hashWorld } from "../src/sim/world.ts";
import { throughVite } from "./runner.ts";

export async function differs(log: Log): Promise<boolean> {
  const { rerun } = await throughVite<typeof import("../src/app/rerun.ts")>(new URL("../src/app/rerun.ts", import.meta.url).pathname);
  let end: World | undefined;
  for (const w of rerun(log)) end = w;
  return !end || hashWorld(end) !== log.hash;
}

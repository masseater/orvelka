import { runnerImport } from "vite-plus";
import type { Log } from "../src/app/rerun.ts";
import type { World } from "../src/sim/state.ts";
import { hashWorld } from "../src/sim/world.ts";

const { module: { rerun } } = await runnerImport<typeof import("../src/app/rerun.ts")>(new URL("../src/app/rerun.ts", import.meta.url).pathname);

export function differs(log: Log): boolean {
  let end: World | undefined;
  for (const w of rerun(log)) end = w;
  return !end || hashWorld(end) !== log.hash;
}

import { runnerImport } from "vite-plus";
import type { Log } from "../src/app/rerun.ts";
import type { World } from "../src/sim/state.ts";

const load = async <T>(file: string): Promise<T> => (await runnerImport<T>(`${import.meta.dirname}/../src/${file}.ts`)).module;
const [{ rerun }, { hashWorld }] = await Promise.all([load<typeof import("../src/app/rerun.ts")>("app/rerun"), load<typeof import("../src/sim/world.ts")>("sim/world")]);

export function differs(log: Log): boolean {
  let end: World | undefined;
  for (const w of rerun(log)) end = w;
  return !end || hashWorld(end) !== log.hash;
}

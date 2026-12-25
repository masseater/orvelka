import { loadTypeface } from "#/lettering/index.ts";
import { crew, load, refine, stock } from "#/mech/index.ts";
import { quarry } from "#/stage/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

export async function assemble(machines: readonly number[], stage: number): Promise<void> {
  const ids = crew(machines).map((i) => MACHINES[i]!.id);
  await Promise.all([
    loadTypeface(),
    stock(),
    quarry(STAGES[stage]!),
    ...ids.map((id) => load(id, true)),
  ]);
  await Promise.all(ids.map(refine));
}

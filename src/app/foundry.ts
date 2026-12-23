import { load, mechOf, refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { MACHINES, actionsOf, machineIndex, variantsOf } from "../tuning.ts";
import { ROSTER } from "./form.ts";

export const crew = (list: readonly number[]): number[] => [...new Set(list.flatMap((i) => [i, ...actionsOf(MACHINES[i]!).flatMap((a) => [a, ...variantsOf(a).map(([, v]) => v)]).flatMap((a) => a?.assist?.map((s) => machineIndex(s.unit)) ?? [])]))].filter((i) => i >= 0);

const LATE = 6000;
const rest = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function patient(run: () => Promise<unknown>): Promise<void> {
  for (const wait of [400, 1200, 3600]) {
    try {
      await run();
      return;
    } catch (e) {
      console.warn(e);
      await rest(wait);
    }
  }
  await run();
}

export class Foundry {
  private done = new Set<number>();

  has(i: number): boolean {
    return this.done.has(i);
  }

  async make(i: number): Promise<void> {
    if (this.done.has(i)) return;
    await rest(20);
    await patient(() => Promise.all([load(MACHINES[i]!.id), stock()]));
    mechOf(MACHINES[i]!.id);
    this.done.add(i);
    void this.sharpen(i);
  }

  async sharpen(i: number): Promise<void> {
    await Promise.race([refine(MACHINES[i]!.id).catch((e: unknown) => console.warn(e)), rest(LATE)]);
  }

  async warm(free: () => boolean): Promise<void> {
    for (const i of ROSTER) {
      if (this.done.has(i)) continue;
      while (!free()) await rest(4000);
      await this.make(i).catch((e: unknown) => console.warn(e));
      await rest(900);
    }
  }
}

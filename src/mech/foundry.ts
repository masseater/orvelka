import { MACHINES, machineIndex, unitsOf } from "#/tuning/index.ts";
import { load, mechOf, refine } from "./library.ts";
import { stock } from "./munition.ts";
import { ROSTER } from "./roster.ts";

export const crew = (list: readonly number[]): number[] =>
  [...new Set(list.flatMap((i) => [i, ...unitsOf(i).map(machineIndex)]))].filter((i) => i >= 0);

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
    await Promise.race([
      refine(MACHINES[i]!.id).catch((e: unknown) => console.warn(e)),
      rest(LATE),
    ]);
  }

  async warm(free: () => boolean, soon: () => readonly number[]): Promise<void> {
    const tried = new Set<number>();
    for (;;) {
      while (!free()) await rest(4000);
      const i = [...soon(), ...ROSTER].find((k) => !this.done.has(k) && !tried.has(k));
      if (i === undefined) return;
      tried.add(i);
      await this.make(i).catch((e: unknown) => console.warn(e));
      await rest(900);
    }
  }
}

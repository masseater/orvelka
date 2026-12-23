import { mechOf, refine } from "../mech/index.ts";
import { MACHINES, actionsOf, machineIndex, variantsOf } from "../tuning.ts";
import { ROSTER } from "./form.ts";

export const crew = (list: readonly number[]): number[] => [...new Set(list.flatMap((i) => [i, ...actionsOf(MACHINES[i]!).flatMap((a) => [a, ...variantsOf(a).map(([, v]) => v)]).flatMap((a) => a?.assist?.map((s) => machineIndex(s.unit)) ?? [])]))].filter((i) => i >= 0);

const LATE = 6000;

export class Foundry {
  private done = new Set<number>();

  has(i: number): boolean {
    return this.done.has(i);
  }

  async make(i: number): Promise<void> {
    if (this.done.has(i)) return;
    await new Promise((r) => setTimeout(r, 20));
    mechOf(MACHINES[i]!.id);
    this.done.add(i);
    void this.sharpen(i);
  }

  async sharpen(i: number): Promise<void> {
    await Promise.race([refine(MACHINES[i]!.id).catch((e: unknown) => console.warn(e)), new Promise((r) => setTimeout(r, LATE))]);
  }

  async warm(free: () => boolean): Promise<void> {
    for (const i of ROSTER) {
      if (this.done.has(i)) continue;
      while (!free()) await new Promise((r) => setTimeout(r, 4000));
      await this.make(i);
      await new Promise((r) => setTimeout(r, 900));
    }
  }
}

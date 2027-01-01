import { Cpu } from "#/ai/index.ts";
import { NEUTRAL, createWorld, stepWorld, type MatchSetup, type World } from "#/sim/index.ts";

const WARM = 420;

export class Bout {
  readonly world: World;
  private readonly setup: MatchSetup;
  private readonly levels: readonly number[];
  private minds: readonly Cpu[] = [];
  private rounds = 0;

  constructor(setup: MatchSetup, levels: readonly number[]) {
    this.setup = setup;
    this.levels = levels;
    this.world = this.raise();
    this.warm();
  }

  private raise(): World {
    const { setup, levels } = this;
    const seed = setup.seed + this.rounds++;
    this.minds = setup.slots.flatMap((q, slot) =>
      q ? [new Cpu(slot, levels[slot] ?? 2, seed)] : [],
    );
    return createWorld({ ...setup, seed });
  }

  private step(): void {
    const words = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
    for (const m of this.minds) words[m.slot] = m.think(this.world);
    stepWorld(this.world, words);
  }

  private warm(): void {
    for (let i = 0; i < WARM; i++) this.step();
  }

  tick(): boolean {
    if (!this.world.over) {
      this.step();
      return false;
    }
    Object.assign(this.world, this.raise());
    this.warm();
    return true;
  }
}

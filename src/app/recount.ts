import { NEUTRAL } from "../sim/input.ts";
import { type MatchSetup, type World, createWorld } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { Ledger } from "./ledger.ts";

export class Recount {
  readonly ledger = new Ledger();
  readonly world: World;
  readonly words: readonly number[][];

  constructor(setup: MatchSetup, words: readonly number[][]) {
    this.world = createWorld(setup);
    this.words = words;
  }

  get done(): boolean {
    return this.world.over > 0;
  }

  run(steps: number): void {
    for (let n = 0; n < steps && !this.done; n++) {
      const { frame } = this.world;
      this.ledger.before(this.world);
      stepWorld(this.world, this.words.map((t) => t[frame] ?? NEUTRAL));
      this.ledger.after(this.world);
    }
  }
}

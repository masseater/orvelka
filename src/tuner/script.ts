import { NEUTRAL } from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { Player, type Place } from "./player.ts";

export interface Act {
  name: string;
  group?: string;
  mine?: string;
  theirs?: string;
  far?: number;
  at?: Place;
}
const HERE: Place = [120, 205];
const FAR = 60;
const REST = 40;

export class Script extends Player {
  private readonly acts: readonly Act[];
  private lines: readonly [number[], number[]] = [[], []];

  constructor(acts: readonly Act[], machine: number, foe: number) {
    super(machine, foe);
    this.acts = acts;
  }

  protected get over(): boolean {
    return this.clock >= Math.max(...this.lines.map((q) => q.length)) + REST;
  }

  protected place(): void {
    const { mine = "5", theirs = "5", far = FAR, at = HERE } = this.acts[Number(this.scene)]!;
    this.put(at, [at[0], at[1] - far]);
    this.lines = [parse(mine), parse(theirs)];
  }

  protected words(own: number): readonly [number, number] {
    const [mine, theirs] = this.lines;
    return [this.byHand ? own : (mine[this.clock] ?? NEUTRAL), theirs[this.clock] ?? NEUTRAL];
  }
}

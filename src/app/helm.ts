import { AUTO } from "../net/timeline.ts";
import { NEUTRAL } from "../sim/input.ts";

export interface Deck {
  now(): number;
  hidden(): boolean;
  focused(): boolean;
  busy(): boolean;
}

const HIDDEN = 1000;
const BLURRED = 3000;
const BUSY = 5000;
const IDLE = 15000;

export class Helm {
  private readonly touched = new Map<number, number>();
  private readonly asleep = new Set<number>();
  private readonly levels: readonly number[];
  private readonly deck: Deck;
  private steered = false;

  constructor(levels: readonly number[], deck: Deck) {
    this.levels = levels;
    this.deck = deck;
  }

  get relieved(): boolean {
    return this.asleep.size > 0;
  }

  get unmanned(): boolean {
    return this.relieved && !this.steered;
  }

  private get patience(): number {
    const { deck } = this;
    return deck.hidden() ? HIDDEN : deck.busy() ? BUSY : deck.focused() ? IDLE : BLURRED;
  }

  read(slot: number, word: number): number {
    const now = this.deck.now();
    if (word !== NEUTRAL) this.steered = true;
    if (word !== NEUTRAL || !this.touched.has(slot)) this.touched.set(slot, now);
    if (now - this.touched.get(slot)! <= this.patience) {
      this.asleep.delete(slot);
      return word;
    }
    this.asleep.add(slot);
    return AUTO + this.levels[slot]!;
  }
}

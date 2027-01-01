import { CPU_PLAYS } from "#/net/index.ts";
import { NEUTRAL } from "#/sim/index.ts";

export interface Attention {
  now(): number;
  hidden(): boolean;
  focused(): boolean;
  inMenu(): boolean;
}

const HIDDEN_FOR_MS = 1000;
const UNFOCUSED_FOR_MS = 3000;
const IN_MENU_FOR_MS = 5000;
const IDLE_FOR_MS = 15000;

export class Autopilot {
  private readonly touchedAt = new Map<number, number>();
  private readonly flownByCpu = new Set<number>();
  private readonly cpuLevels: readonly number[];
  private readonly attention: Attention;
  private wasSteered = false;

  constructor(cpuLevels: readonly number[], attention: Attention) {
    this.cpuLevels = cpuLevels;
    this.attention = attention;
  }

  get isFlying(): boolean {
    return this.flownByCpu.size > 0;
  }

  get wasNeverSteered(): boolean {
    return this.isFlying && !this.wasSteered;
  }

  private get takesOverAfter(): number {
    const { attention } = this;
    return attention.hidden()
      ? HIDDEN_FOR_MS
      : attention.inMenu()
        ? IN_MENU_FOR_MS
        : attention.focused()
          ? IDLE_FOR_MS
          : UNFOCUSED_FOR_MS;
  }

  read(slot: number, word: number): number {
    const now = this.attention.now();
    if (word !== NEUTRAL) this.wasSteered = true;
    if (word !== NEUTRAL || !this.touchedAt.has(slot)) this.touchedAt.set(slot, now);
    if (now - this.touchedAt.get(slot)! <= this.takesOverAfter) {
      this.flownByCpu.delete(slot);
      return word;
    }
    this.flownByCpu.add(slot);
    return CPU_PLAYS + this.cpuLevels[slot]!;
  }
}

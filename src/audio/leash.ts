import { bySlot, type Fighter, type World } from "#/sim/index.ts";
import type { Voice } from "./bank.ts";
import type { Desk } from "./desk.ts";
import { moveOf } from "./fighters.ts";

export class Leash {
  private readonly desk: Desk;
  private held: { slot: number; voice: Voice; move: string; until: number }[] = [];

  constructor(desk: Desk) {
    this.desk = desk;
  }

  tie(f: Fighter | undefined, voice: Voice | null, after = Infinity): void {
    if (f && voice)
      this.held.push({
        slot: f.slot,
        voice,
        move: moveOf(f),
        until: Math.min(voice.ends, this.desk.now + after),
      });
  }

  tick(w: World): void {
    this.held = this.held.filter(({ slot, voice, move, until }) => {
      if (this.desk.now >= until) return false;
      const f = bySlot(w, slot);
      if (f && moveOf(f) === move) return true;
      this.desk.end(voice, 0.03);
      return false;
    });
  }

  clear(): void {
    this.held = [];
  }
}

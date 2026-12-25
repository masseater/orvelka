import { bySlot, isStray, type Fighter, type World } from "#/sim/index.ts";

export interface Dealt {
  hits: number;
  dmg: number;
  age: number;
}

export const LINGER = 56;

export class Tally {
  private readonly onFoe = new Map<number, Dealt & { ended: boolean }>();

  tick(w: World, me: Fighter): void {
    for (const [slot, d] of this.onFoe) {
      d.age++;
      d.ended ||= bySlot(w, slot)!.comboDamage === 0;
    }
    for (const e of w.events) {
      if (e.t !== "hit" || e.b !== me.slot || isStray(w, e)) continue;
      const last = this.onFoe.get(e.a);
      const { hits, dmg } = last && !last.ended ? last : { hits: 0, dmg: 0 };
      this.onFoe.set(e.a, { hits: hits + 1, dmg: dmg + e.v, age: 0, ended: false });
    }
  }

  shown(target: number): Dealt | undefined {
    const fresh = [...this.onFoe].filter(([, d]) => d.age <= LINGER);
    return (
      fresh.find(([slot]) => slot === target) ?? fresh.toSorted(([, a], [, b]) => a.age - b.age)[0]
    )?.[1];
  }
}

import { spec, type Fighter } from "#/sim/index.ts";
import type { Voice } from "./bank.ts";
import type { Desk } from "./desk.ts";

const LATCH = { frames: 30, clicks: 0.4 };

export class Winding {
  private readonly desk: Desk;
  private readonly held = new Map<string, number>();
  private readonly voices = new Map<string, Voice>();

  constructor(desk: Desk) {
    this.desk = desk;
  }

  tick(f: Fighter, bias: number, tune: number): void {
    const { desk, voices } = this;
    const { charge, actions } = spec(f);
    const kinds = [
      ["shot", charge.shot, f.input.shotHold],
      ["melee", actions.chargeMelee ? charge.melee : 0, f.input.meleeHold],
    ] as const;
    for (const [pick, [kind, need, hold]] of kinds.entries()) {
      const key = `${kind}${f.slot}`;
      const v = voices.get(key);
      const was = this.held.get(key) ?? hold;
      this.held.set(key, hold);
      const due = need - LATCH.frames;
      if (due > 0 && was < due && hold >= due && hold < need && desk.once(`wind${key}`, 0.2)) {
        const next = desk.play("charge", desk.bus({ pan: bias, far: 0, vol: 1 }, desk.own, 0), {
          gain: 0.9,
          pick,
          tune,
          at: LATCH.frames / 60 - LATCH.clicks / tune,
        });
        if (next) voices.set(key, next);
      } else if (v && hold < was) {
        if (v.ends > desk.now + 0.35) desk.end(v, 0.03);
        voices.delete(key);
      }
    }
  }

  clear(): void {
    for (const v of this.voices.values()) if (v.ends > this.desk.now) this.desk.end(v, 0.03);
    this.held.clear();
    this.voices.clear();
  }
}

import { PERIL } from "#/hud/index.ts";
import { bySlot, rouseIn, type Fighter } from "#/sim/index.ts";
import type { Cue, Lane } from "./bank.ts";
import type { Desk } from "./desk.ts";
import { TUNED, type Hearing } from "./hearing.ts";
import type { SoundName } from "./names.ts";
import { Winding } from "./winding.ts";

const RUNGS = [100, 50] as const;
const REFUEL = 600;
const TOLL = { lull: 0.09, most: 0.34, yield: 0.5, hold: 0.42, twice: 0.24 };

type Ring = (name: SoundName, to: AudioNode | Lane, cue: Cue) => void;

export class Gauges {
  private readonly desk: Desk;
  private readonly winding: Winding;
  private readonly rung = new Map<number, number>();
  private readonly toll = new Map<number, { full: boolean; twice: boolean; since: number }>();
  private readonly imperiled = new Set<number>();
  private readonly dry = new Set<number>();
  private readonly roused = new Set<number>();
  private bell = Infinity;

  constructor(desk: Desk) {
    this.desk = desk;
    this.winding = new Winding(desk);
  }

  tick({ w, ears, silent }: Hearing): void {
    const { desk } = this;
    const tune = desk.tune(w);
    const ring: Ring = (name, to, cue) => {
      if (!silent) desk.play(name, to, TUNED.has(name) ? { ...cue, tune } : cue);
    };
    for (const e of ears) {
      const f = bySlot(w, e.slot)!;
      const pan = ears.length > 1 ? e.bias * 0.8 : 0;
      this.winding.tick(f, pan, tune);
      this.climb(f, silent, ring);
      const lane = (): Lane => desk.bus({ pan, far: 0, vol: 1 }, desk.own, 0.4);
      if (f.boost > REFUEL || f.hp <= 0) this.dry.delete(f.slot);
      else if (f.boost <= 0 && !this.dry.has(f.slot)) {
        this.dry.add(f.slot);
        if (!silent) ring("spent", lane(), { gain: 0.9 });
      }
      if (rouseIn(f) > 0) this.roused.delete(f.slot);
      else if (!this.roused.has(f.slot)) {
        this.roused.add(f.slot);
        if (!silent) ring("rouse", lane(), { gain: 1.2 });
      }
    }
    const left = Math.ceil(w.timeLeft / 60);
    if (left < this.bell && !w.over) {
      if (left === 30) ring("time", desk.ui, { pick: 0 });
      else if (left <= 5 && left > 0) ring("count", desk.ui, { pick: 0, gain: 0.7 });
    }
    if (left < this.bell || left > this.bell + 2) this.bell = left;
  }

  private climb(f: Fighter, silent: boolean, ring: Ring): void {
    const { desk, rung, toll, imperiled } = this;
    const { slot } = f;
    const at = RUNGS.find((k) => f.ex >= k) ?? 0;
    const was = rung.get(slot) ?? at;
    const twice = at > 0 && !f.burstLeft && f.hp > 0 && f.hp <= f.hpMax * PERIL;
    if ((at > was && !f.burstLeft) || (twice && !imperiled.has(slot)))
      toll.set(slot, { full: at === 100, twice, since: desk.now });
    rung.set(slot, at > was || f.ex < was - 4 ? at : was);
    if (twice) imperiled.add(slot);
    else imperiled.delete(slot);
    const due = toll.get(slot);
    if (due && (f.burstLeft || f.hp <= 0)) toll.delete(slot);
    else if (due && (desk.now - desk.struck > TOLL.lull || desk.now - due.since > TOLL.most)) {
      toll.delete(slot);
      if (!silent) desk.makeWay(TOLL.yield, TOLL.hold);
      for (const after of due.twice ? [0, TOLL.twice] : [0])
        ring("gauge", desk.ui, {
          pick: due.full ? 1 : 0,
          gain: due.full ? 1.1 : 0.95,
          at: after,
        });
    }
  }

  clear(): void {
    this.winding.clear();
    this.rung.clear();
    this.toll.clear();
    this.imperiled.clear();
    this.dry.clear();
    this.roused.clear();
    this.bell = Infinity;
  }
}

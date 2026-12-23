import type { World } from "../sim/state.ts";
import { type Bout, type BoutPlan, SILENT, STEP } from "./bout.ts";
import type { Room } from "./room.ts";
import { Show } from "./show.ts";
import type { Verdict } from "./table.ts";

const CLOSE = 0.9;
const SWAY = 0.25;
const RUSH = 5;
const ROOM = 4;
const LONG = 24;
const DOUBT = 2000;

export interface Due {
  steps: number;
  alpha: number;
}

export function pace(head: number, phase: number, refresh: number): Due {
  const due = Math.max(0, Math.floor(phase) + 1 - head);
  if (Math.abs(refresh - STEP) > CLOSE) return { steps: due, alpha: refresh > STEP ? 1 : phase - Math.floor(phase) };
  const lead = head + 1 - phase;
  return { steps: lead > 1 + SWAY ? 0 : lead < -SWAY ? due : 1, alpha: 1 };
}

export class Voyage {
  readonly plan: BoutPlan;
  readonly seats: number[];
  readonly show: Show;
  private readonly room: Room;
  private readonly read: (slot: number) => number;
  private lag = ROOM;
  private seen: Verdict | null = null;
  private doubt = 0;

  constructor(room: Room, plan: BoutPlan, read: (slot: number) => number) {
    this.room = room;
    this.plan = plan;
    this.read = read;
    this.seats = plan.seats.flatMap((no, slot) => (no === room.no && plan.setup.slots[slot] ? [slot] : []));
    this.show = new Show(plan.setup);
  }

  get world(): World {
    return this.show.world;
  }

  get bout(): Bout | null {
    return this.room.bout?.plan.id === this.plan.id ? this.room.bout : null;
  }

  get over(): boolean {
    return this.world.over > 0;
  }

  phase(now: number): number {
    return this.bout?.phase(now) ?? Number.NEGATIVE_INFINITY;
  }

  due(now: number, refresh: number): Due {
    const b = this.bout;
    const at = this.world.frame;
    if (!b) return { steps: 0, alpha: 1 };
    if (this.seats.length || (at > b.final && !b.over)) return pace(at, b.phase(now), refresh);
    const short = Math.floor(b.phase(now) - this.lag) + 1 - b.final;
    if (b.over) this.lag = Math.min(this.lag, LONG);
    else if (short > 0) this.lag += short;
    else if (short < -LONG) this.lag += short + ROOM;
    else if (short < -ROOM) this.lag = Math.max(0, this.lag - 0.02);
    return pace(at, b.phase(now) - this.lag, refresh);
  }

  step(steps: number, seen: () => void): void {
    const b = this.bout;
    if (!b) return;
    const to = this.world.frame + steps;
    for (let f = Math.max(this.world.frame + 1, to - RUSH + 1); f <= to; f++) {
      b.timeline.kept = this.world.frame;
      this.room.play(f, this.read);
      if (b.timeline.head <= this.world.frame && !b.over) return;
      this.show.turn(b.timeline, Math.min(f, b.timeline.head), (slot) => b.known(slot));
      if (this.over) this.seen ??= b.verdict();
      seen();
    }
  }

  revised(now: number): boolean {
    const b = this.bout;
    if (!this.seen || !b) return false;
    this.room.follow();
    if (b.over) return b.verdict().hash !== this.seen.hash;
    this.doubt ||= now;
    return this.room.running && now - this.doubt > DOUBT && b.phase(now) - b.final < SILENT;
  }
}

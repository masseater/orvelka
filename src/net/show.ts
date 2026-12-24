import { wrap } from "../sim/math.ts";
import { groundAt } from "../sim/stage.ts";
import { type Fighter, type MatchSetup, ST, type SimEvent, type World, bySlot, createWorld } from "../sim/state.ts";
import { cloneWorld } from "../sim/world.ts";
import type { Timeline } from "./timeline.ts";

const LEAP = 8;
const NEAR = 12;
const STALE = 20;
const FAR = 30;
const EASE = 0.18;
const MOST = 2;
const PATIENT = 12;
const WAITS: Record<SimEvent["t"], "settled" | "input" | null> = {
  kill: "settled", spawn: "settled", over: "settled",
  jump: "input", land: "input", charge: "input", mode: "input", swing: "input", cancel: "input", wake: "input", empty: "input", call: "input", morph: "input", skip: "input", ukemi: "input", load: "input",
  shoot: null, seek: null, hit: null, guard: null, deflect: null, blast: null, wall: null, step: null, dash: null, clash: null, down: null, forced: null, burst: null, burstEnd: null, search: null,
  counter: null, tow: null, order: null, cut: null, super: null, fizzle: null, leave: null, recall: null,
};

interface Drift {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface Told {
  key: string;
  frame: number;
  undone: boolean;
}

const nameOf = (e: SimEvent): string => `${e.t} ${e.a} ${e.b} ${e.s}`;

export class Show {
  readonly world: World;
  private drifts = new Map<number, Drift>();
  private told: Told[] = [];
  private owed = Number.POSITIVE_INFINITY;

  constructor(setup: MatchSetup) {
    this.world = createWorld(setup);
  }

  turn(line: Timeline, to: number, known: (slot: number) => number): void {
    const at = this.world.frame;
    const leapt = to - at > LEAP || to < at;
    const next = cloneWorld(line.worldAt(to) ?? line.settled);
    const before = leapt ? undefined : line.worldAt(at);
    const { settled } = line;
    let open = false;
    next.fighters = next.fighters.map((f) => {
      const was = bySlot(this.world, f.slot)!;
      const sure = bySlot(settled, f.slot)!;
      if (f.st === ST.dead && was.st !== ST.dead && !leapt && sure.deaths < f.deaths) {
        open = true;
        return { ...was, hp: 0 };
      }
      if (f.st !== ST.dead && was.st === ST.dead && !leapt && sure.st === ST.dead) return { ...was };
      this.steer(next, f, was, before && bySlot(before, f.slot), leapt);
      return f;
    });
    if (open) next.gauge = [settled.gauge[0], settled.gauge[1]];
    if (!settled.over) Object.assign(next, { over: 0, winner: -1 });
    next.events = this.tell(line, next.frame, known, leapt);
    Object.assign(this.world, next);
  }

  private steer(w: World, f: Fighter, was: Fighter, truth: Fighter | undefined, leapt: boolean): void {
    const calm = f.st === ST.dead || was.st === ST.dead || f.deaths !== was.deaths;
    if (leapt || calm) {
      this.drifts.delete(f.slot);
      return;
    }
    const d = truth ? { x: was.x - truth.x, y: was.y - truth.y, z: was.z - truth.z, yaw: wrap(was.yaw - truth.yaw) } : this.drifts.get(f.slot);
    if (!d) return;
    const far = Math.hypot(d.x, d.y, d.z);
    const left = Math.max(0, far - Math.min(MOST, far * EASE + 0.01));
    const k = far > FAR || far < 1e-6 ? 0 : left / far;
    const drift = { x: d.x * k, y: d.y * k, z: d.z * k, yaw: Math.abs(d.yaw) < 0.01 ? 0 : d.yaw * (1 - EASE) };
    if (!k && !drift.yaw) {
      this.drifts.delete(f.slot);
      return;
    }
    this.drifts.set(f.slot, drift);
    const afoot = f.y - groundAt(w.stage, f.x, f.z, f.y + 2) < 0.05;
    f.x += drift.x;
    f.y += drift.y;
    f.z += drift.z;
    f.yaw = wrap(f.yaw + drift.yaw);
    const floor = groundAt(w.stage, f.x, f.z, f.y + 2);
    f.y = afoot && Math.abs(drift.y) < 0.5 ? floor : Math.max(floor, f.y);
  }

  private tell(line: Timeline, to: number, known: (slot: number) => number, leapt: boolean): SimEvent[] {
    const from = leapt ? to - 1 : Math.min(line.news(), this.owed);
    if (leapt) {
      line.news();
      this.told = [];
    }
    this.owed = Number.POSITIVE_INFINITY;
    const fresh: { e: SimEvent; key: string; frame: number }[] = [];
    const free = new Set(this.told.filter((t) => t.undone || t.frame >= from));
    const same = (key: string, ok: (t: Told) => boolean): Told | undefined => {
      for (const t of free) if (t.key === key && ok(t)) return t;
      return undefined;
    };
    for (let frame = from; frame < to; frame++) {
      for (const e of line.events(frame)) {
        const key = nameOf(e);
        const t = same(key, (x) => x.frame === frame);
        if (t) {
          free.delete(t);
          t.undone = false;
        } else fresh.push({ e, key, frame });
      }
    }
    for (const t of free) t.undone = true;
    const out: SimEvent[] = [];
    const early = (e: SimEvent, frame: number): boolean => (WAITS[e.t] === "settled" ? frame >= line.base : WAITS[e.t] === "input" && to - frame < PATIENT && known(e.a) <= frame);
    for (const { e, key, frame } of fresh) {
      const t = same(key, (x) => Math.abs(x.frame - frame) <= NEAR);
      if (t) {
        free.delete(t);
        Object.assign(t, { frame, undone: false });
      } else if (early(e, frame)) this.owed = Math.min(this.owed, frame);
      else {
        this.told.push({ key, frame, undone: false });
        if (WAITS[e.t] === "settled" || to - frame <= STALE) out.push(e);
      }
    }
    this.told = this.told.filter((t) => t.frame > to - 120);
    return out;
  }
}

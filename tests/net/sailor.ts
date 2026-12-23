import { Cpu } from "../../src/ai/cpu.ts";
import { NEUTRAL } from "../../src/sim/input.ts";
import { type BurstId, MACHINES } from "../../src/tuning.ts";
import { type SimEvent, type World, bySlot, createWorld } from "../../src/sim/state.ts";
import { hashWorld, stepWorld } from "../../src/sim/world.ts";
import type { Bout } from "../../src/net/bout.ts";
import { Room } from "../../src/net/room.ts";
import type { Wish } from "../../src/net/table.ts";
import { AUTO, type End, SEATS, Timeline } from "../../src/net/timeline.ts";
import { Voyage } from "../../src/net/voyage.ts";
import type { Wire } from "../../src/net/wire.ts";
import type { Sea } from "./sea.ts";

export interface Habit {
  opens?: boolean;
  hands?: number;
  skew?: number;
  drift?: number;
  delay?: number;
  machine?: number;
  load?: number;
  ready?: boolean;
  jitter?: number;
  sight?: boolean;
}

export interface Glimpse {
  frame: number;
  events: SimEvent[];
  fighters: { slot: number; x: number; y: number; z: number; v: number; st: number; deaths: number }[];
  gauge: number[];
  over: number;
}

export interface Ending {
  bout: number;
  winner: number;
  hash: number;
  frames: number;
}

const w150 = (v: Voyage): boolean => v.world.over > 150;

export class Sailor {
  readonly id: string;
  room: Room;
  readonly endings: Ending[] = [];
  readonly bouts: Bout[] = [];
  readonly back: number[] = [];
  readonly own: number[] = [];
  readonly far: number[] = [];
  steps = 0;
  frames = 0;
  frozen = 0;
  lapse = 0;
  leap = 0;
  away = false;
  dead = false;
  passes = 0;
  widest = 0;
  returns = 0;
  fell = 0;
  reloads = 0;
  voyage: Voyage | null = null;
  readonly seen: Glimpse[] = [];
  private record = { bout: 0, most: 0 };
  private closing: Ending | null = null;
  private minds = new Map<number, Cpu>();
  private held: (() => void)[] = [];
  private loading = 0;
  private loadedAt = 0;
  private readonly sea: Sea;
  private readonly habit: Habit;

  constructor(sea: Sea, id: string, habit: Habit = {}) {
    this.sea = sea;
    this.id = id;
    this.habit = habit;
    this.room = this.board(habit.opens ? 0 : Number.POSITIVE_INFINITY);
    sea.at(sea.now + sea.random() * 16, () => this.loop());
  }

  clock(): number {
    return this.sea.now * (this.habit.drift ?? 1) + (this.habit.skew ?? 0) + 1e6 - this.lapse;
  }

  doze(last: number): void {
    this.frozen = this.sea.now + last;
    this.lapse += last;
  }

  private board(opens: number): Room {
    return new Room(this.wire(), {
      rev: 1, name: this.id, hands: Array.from({ length: this.habit.hands ?? 1 }, (_, i) => ({ machine: ((this.habit.machine ?? this.id.charCodeAt(0) * 5) + i * 3) % MACHINES.length, burst: ((this.id.charCodeAt(0) + i) % 4) as BurstId })), opens, lead: () => 1500, delay: () => this.habit.delay ?? 2, now: () => this.clock(), date: () => 1.8e12 + this.sea.now + this.leap, random: () => this.sea.random(),
    });
  }

  private wire(): Wire {
    const port = this.sea.port(this.id);
    const hold = <A extends unknown[]>(run: (...a: A) => void) => (...a: A): void => {
      if (this.sea.now < this.frozen || this.held.length) this.held.push(() => run(...a));
      else run(...a);
    };
    return { ...port, listen: ({ join, leave, fast, sure }) => port.listen({ join: hold(join), leave: hold(leave), fast: hold(fast), sure: hold(sure) }) };
  }

  reload(): void {
    this.held = [];
    this.room = this.board(this.habit.opens ? 4000 : Number.POSITIVE_INFINITY);
    this.minds.clear();
    this.reloads++;
    this.loading = 0;
    this.voyage = null;
    this.closing = null;
  }

  wish(w: Wish): void {
    this.room.wish(w);
  }

  private read(world: World, slot: number): number {
    if (this.away) return AUTO + 2;
    if (!bySlot(world, slot)) return NEUTRAL;
    let m = this.minds.get(slot);
    if (!m) {
      m = new Cpu(slot, 3 + (slot % 2), this.id.length * 31 + this.id.charCodeAt(0) + slot);
      this.minds.set(slot, m);
    }
    return m.think(world);
  }

  private loop(): void {
    if (this.dead) return;
    if (this.sea.now >= this.frozen) {
      if (Math.floor(this.frozen) % 2) this.catchUp();
      this.frame();
      this.catchUp();
    }
    const wobble = (this.sea.random() - 0.5) * (this.habit.jitter ?? 3);
    this.sea.at(this.sea.now + 1000 / 60 + wobble, () => this.loop());
  }

  private catchUp(): void {
    for (const run of this.held.splice(0)) run();
  }

  private frame(): void {
    const { room } = this;
    const t = room.table;
    if (t?.bout && !t.loaded.includes(room.no) && room.no >= 0) {
      if (this.loading !== t.bout.id) {
        this.loading = t.bout.id;
        this.loadedAt = this.sea.now + (this.habit.load ?? 400);
      } else if (this.sea.now > this.loadedAt) {
        room.loaded(t.bout.id);
      }
    }
    if (t && !t.bout && (this.habit.ready ?? true) && t.seats.some((q) => q.no === room.no && !q.ready) && this.endings.length === 0) room.wish({ do: "ready", ready: true });
    const b = room.bout;
    if (b && this.bouts.at(-1) !== b) {
      this.bouts.push(b);
      this.minds.clear();
    }
    if (b && !this.endings.some((e) => e.bout === b.plan.id)) this.play(b);
    room.tick();
    this.watch(room.bout);
    if (!this.voyage?.revised(this.clock())) return;
    this.voyage = null;
    this.closing = null;
    if (this.endings.at(-1)?.bout === b!.plan.id) this.endings.pop();
    this.returns++;
  }

  private watch(b: Bout | null): void {
    if (!b) return;
    if (this.record.bout !== b.plan.id) this.record = { bout: b.plan.id, most: 0 };
    this.fell = Math.max(this.fell, this.record.most - b.final);
    this.record.most = Math.max(this.record.most, b.final);
  }

  private look(b: Bout): void {
    if (this.voyage?.plan.id !== b.plan.id) {
      this.voyage = new Voyage(this.room, b.plan, (slot) => this.read(this.voyage!.world, slot));
      this.closing = null;
    }
    const { voyage } = this;
    voyage.step(voyage.due(this.clock(), 1000 / 60).steps, () => {
      const w = voyage.world;
      this.seen.push({ frame: w.frame, events: w.events, gauge: [...w.gauge], over: w.over, fighters: w.fighters.map((f) => ({ slot: f.slot, x: f.x, y: f.y, z: f.z, v: Math.hypot(f.vx, f.vy, f.vz), st: f.st, deaths: f.deaths })) });
    });
    if (voyage.over) this.closing ??= { ...b.verdict(), frames: b.timeline.end!.frame };
    if (w150(voyage)) this.endings.push(this.closing!);
  }

  private play(b: Bout): void {
    if (this.habit.sight) return this.look(b);
    const to = Math.floor(b.phase(this.clock())) + 1;
    if (to <= 0) return;
    const line = b.timeline;
    const head = line.head;
    const before = line.world;
    const pass = this.room.play(to, (slot) => this.read(before, slot));
    this.passes++;
    this.steps += pass.steps;
    this.widest = Math.max(this.widest, line.head - line.base);
    this.back.push(pass.redone < 0 ? 0 : head - pass.redone);
    if (pass.redone >= 0) {
      const after = line.worldAt(head);
      if (after) {
        for (const f of after.fighters) {
          const o = bySlot(before, f.slot)!;
          const d = Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z);
          (b.mine.includes(f.slot) ? this.own : this.far).push(d);
        }
      }
    }
    if (b.over) {
      const v = b.verdict();
      this.endings.push({ ...v, frames: line.end!.frame });
    }
  }
}

export function replay(b: Bout): End | null {
  const line = new Timeline(b.plan.setup, (f, s) => (b.plan.setup.slots[s] ? b.tape[s]!.at(f) : NEUTRAL));
  while (!line.end && line.base < b.final) line.advance(line.base + 600, Math.min(b.final, line.base + 600));
  return line.end;
}

export function plain(b: Bout): number {
  const w = createWorld(b.plan.setup);
  const minds: (Cpu | null)[] = [null, null, null, null];
  for (let f = 0; f < b.final && !w.over; f++) {
    const words = SEATS.map((s) => {
      const k = b.plan.setup.slots[s] ? b.tape[s]!.at(f) : NEUTRAL;
      if (k < AUTO) {
        minds[s] = null;
        return k;
      }
      if (minds[s]?.level !== k - AUTO) minds[s] = new Cpu(s, k - AUTO, b.plan.setup.seed + f);
      return minds[s]!.think(w);
    });
    stepWorld(w, words);
  }
  return hashWorld(w);
}

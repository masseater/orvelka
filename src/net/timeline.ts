import { Cpu } from "../ai/cpu.ts";
import { type MatchSetup, type SimEvent, type World, createWorld } from "../sim/state.ts";
import { cloneWorld, hashWorld, stepWorld } from "../sim/world.ts";
import { Track } from "./track.ts";

export const AUTO = 1 << 20;
export const SEATS = [0, 1, 2, 3] as const;

interface Moment {
  world: World;
  minds: (Cpu | null)[];
  words: number[];
  keys: number[];
}

export interface End {
  frame: number;
  winner: number;
  hash: number;
}

export interface Pass {
  redone: number;
  steps: number;
}

const MARK = 300;
const CHECK = 60;
const HEARD = 120;
const MOST = 600;

export class Timeline {
  base = 0;
  end: End | null = null;
  kept = Number.POSITIVE_INFINITY;
  private moments: Moment[];
  private marks = new Map<number, Moment>();
  readonly hashes = new Map<number, number>();
  readonly log = SEATS.map(() => new Track());
  lastHash: readonly [frame: number, hash: number] = [0, 0];
  private readonly heard = new Map<number, readonly SimEvent[]>();
  private redone = 0;
  private readonly setup: MatchSetup;
  private readonly key: (frame: number, slot: number) => number;

  constructor(setup: MatchSetup, key: (frame: number, slot: number) => number) {
    this.setup = setup;
    this.key = key;
    this.moments = [{ world: createWorld(setup), minds: [null, null, null, null], words: [], keys: [] }];
    this.mark(0, this.moments[0]!);
  }

  get head(): number {
    return this.base + this.moments.length - 1;
  }

  get world(): World {
    return this.moments.at(-1)!.world;
  }

  get settled(): World {
    return this.moments[0]!.world;
  }

  events(frame: number): readonly SimEvent[] {
    return this.heard.get(frame) ?? [];
  }

  news(): number {
    const from = this.redone;
    this.redone = this.head;
    return from;
  }

  worldAt(frame: number): World | undefined {
    return this.moments[frame - this.base]?.world;
  }

  private copy(m: Moment): Moment {
    return { world: cloneWorld(m.world), minds: m.minds.map((c) => c?.clone() ?? null), words: [], keys: [] };
  }

  private mark(frame: number, m: Moment): void {
    if (m.world.over === 1) this.end = { frame, winner: m.world.winner, hash: hashWorld(m.world) };
    if (frame % MARK === 0) this.marks.set(frame, this.copy(m));
    if (frame % CHECK === 0) {
      this.lastHash = [frame, hashWorld(m.world)];
      this.hashes.set(...this.lastHash);
      this.hashes.delete(frame - CHECK * 20);
    }
  }

  private run(frame: number, from: Moment, into: Moment): void {
    const w = into.world;
    from.keys = SEATS.map((s) => this.key(frame, s));
    from.words = from.keys.map((k, s) => {
      if (k < AUTO) {
        into.minds[s] = null;
        return k;
      }
      const level = k - AUTO;
      const mind = into.minds[s]?.level === level ? into.minds[s]! : new Cpu(s, level, this.setup.seed + frame);
      into.minds[s] = mind;
      return mind.think(w);
    });
    stepWorld(w, from.words);
    this.heard.set(frame, w.events);
    this.heard.delete(frame - HEARD);
    this.redone = Math.min(this.redone, frame);
  }

  private settle(from: Moment): void {
    from.words.forEach((v, s) => this.log[s]!.put(this.base, v));
    this.base++;
  }

  private changed(): number {
    for (let i = 0; i < this.moments.length - 1; i++) {
      const { keys } = this.moments[i]!;
      for (const s of SEATS) if (keys[s] !== this.key(this.base + i, s)) return this.base + i;
    }
    return -1;
  }

  advance(to: number, sure: number, most = MOST): Pass {
    let steps = 0;
    while (this.moments.length === 1 && this.base < Math.min(to, sure) && steps < most) {
      const m = this.moments[0]!;
      this.run(this.base, m, m);
      this.settle(m);
      this.mark(this.base, m);
      steps++;
    }
    const redone = this.changed();
    const goal = Math.max(to, this.head);
    if (redone >= 0) this.moments.length = redone - this.base + 1;
    while (this.head < goal && steps < most) {
      const from = this.moments.at(-1)!;
      const into = this.copy(from);
      this.run(this.head, from, into);
      this.moments.push(into);
      steps++;
    }
    while (this.moments.length > 1 && this.base < Math.min(sure, this.kept)) {
      this.settle(this.moments.shift()!);
      this.mark(this.base, this.moments[0]!);
    }
    return { redone, steps };
  }

  redo(): void {
    const { base } = this;
    this.cut(0);
    this.advance(base, base, Number.POSITIVE_INFINITY);
  }

  cut(frame: number): void {
    if (frame >= this.base) return;
    let at = -1;
    for (const f of this.marks.keys()) {
      if (f > frame) this.marks.delete(f);
      else at = Math.max(at, f);
    }
    for (const f of this.hashes.keys()) if (f > at) this.hashes.delete(f);
    for (const t of this.log) t.cut(at);
    if (this.end && this.end.frame > at) this.end = null;
    this.moments = [this.copy(this.marks.get(at)!)];
    this.base = at;
    this.mark(at, this.moments[0]!);
  }
}

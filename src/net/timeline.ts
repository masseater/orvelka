import { Cpu } from "#/ai/index.ts";
import {
  cloneWorld,
  createWorld,
  hashWorld,
  stepWorld,
  type MatchSetup,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { Track } from "./track.ts";

export const CPU_PLAYS = 1 << 20;
export const SEATS = [0, 1, 2, 3] as const;

interface Snapshot {
  world: World;
  cpus: (Cpu | null)[];
  words: number[];
  inputs: number[];
}

export interface End {
  frame: number;
  winner: number;
  hash: number;
}

export interface Advance {
  redoneFrom: number;
  steps: number;
}

const SNAPSHOT_EVERY_FRAMES = 300;
const HASH_EVERY_FRAMES = 60;
const HASHES_KEPT = 20;
const EVENTS_KEPT_FRAMES = 120;
const MOST_STEPS_AT_ONCE = 600;

export class Timeline {
  settledFrame = 0;
  end: End | null = null;
  shownFrame = Number.POSITIVE_INFINITY;
  private unsettled: Snapshot[];
  private snapshots = new Map<number, Snapshot>();
  readonly hashes = new Map<number, number>();
  readonly settledWords = SEATS.map(() => new Track());
  lastHash: readonly [frame: number, hash: number] = [0, 0];
  private readonly eventsByFrame = new Map<number, readonly SimEvent[]>();
  private redoneFrom = 0;
  private readonly setup: MatchSetup;
  private readonly inputAt: (frame: number, slot: number) => number;

  constructor(setup: MatchSetup, inputAt: (frame: number, slot: number) => number) {
    this.setup = setup;
    this.inputAt = inputAt;
    this.unsettled = [
      { world: createWorld(setup), cpus: [null, null, null, null], words: [], inputs: [] },
    ];
    this.record(0, this.unsettled[0]!);
  }

  get headFrame(): number {
    return this.settledFrame + this.unsettled.length - 1;
  }

  get headWorld(): World {
    return this.unsettled.at(-1)!.world;
  }

  get settledWorld(): World {
    return this.unsettled[0]!.world;
  }

  eventsAt(frame: number): readonly SimEvent[] {
    return this.eventsByFrame.get(frame) ?? [];
  }

  takeRedoneFrom(): number {
    const from = this.redoneFrom;
    this.redoneFrom = this.headFrame;
    return from;
  }

  worldAt(frame: number): World | undefined {
    return this.unsettled[frame - this.settledFrame]?.world;
  }

  private copy(s: Snapshot): Snapshot {
    return {
      world: cloneWorld(s.world),
      cpus: s.cpus.map((c) => c?.clone() ?? null),
      words: [],
      inputs: [],
    };
  }

  private record(frame: number, s: Snapshot): void {
    if (s.world.over === 1) this.end = { frame, winner: s.world.winner, hash: hashWorld(s.world) };
    if (frame % SNAPSHOT_EVERY_FRAMES === 0) this.snapshots.set(frame, this.copy(s));
    if (frame % HASH_EVERY_FRAMES === 0) {
      this.lastHash = [frame, hashWorld(s.world)];
      this.hashes.set(...this.lastHash);
      this.hashes.delete(frame - HASH_EVERY_FRAMES * HASHES_KEPT);
    }
  }

  private simulate(frame: number, from: Snapshot, into: Snapshot): void {
    const { world, cpus } = into;
    from.inputs = SEATS.map((slot) => this.inputAt(frame, slot));
    from.words = from.inputs.map((input, slot) => {
      if (input < CPU_PLAYS) {
        cpus[slot] = null;
        return input;
      }
      const level = input - CPU_PLAYS;
      if (cpus[slot]?.level !== level) cpus[slot] = new Cpu(slot, level, this.setup.seed + frame);
      return cpus[slot]!.think(world);
    });
    stepWorld(world, from.words);
    this.eventsByFrame.set(frame, world.events);
    this.eventsByFrame.delete(frame - EVENTS_KEPT_FRAMES);
    this.redoneFrom = Math.min(this.redoneFrom, frame);
  }

  private settle(words: readonly number[], next: Snapshot): void {
    words.forEach((word, slot) => this.settledWords[slot]!.put(this.settledFrame, word));
    this.settledFrame++;
    this.record(this.settledFrame, next);
  }

  private firstChangedInput(): number {
    for (let i = 0; i < this.unsettled.length - 1; i++) {
      const { inputs } = this.unsettled[i]!;
      for (const slot of SEATS)
        if (inputs[slot] !== this.inputAt(this.settledFrame + i, slot))
          return this.settledFrame + i;
    }
    return -1;
  }

  private replayDecided(until: number, most: number): number {
    let steps = 0;
    for (; this.unsettled.length === 1 && this.settledFrame < until && steps < most; steps++) {
      const only = this.unsettled[0]!;
      this.simulate(this.settledFrame, only, only);
      this.settle(only.words, only);
    }
    return steps;
  }

  private predict(until: number, most: number): number {
    let steps = 0;
    for (; this.headFrame < until && steps < most; steps++) {
      const from = this.unsettled.at(-1)!;
      const into = this.copy(from);
      this.simulate(this.headFrame, from, into);
      this.unsettled.push(into);
    }
    return steps;
  }

  advance(to: number, decidedUntil: number, most = MOST_STEPS_AT_ONCE): Advance {
    const replayed = this.replayDecided(Math.min(to, decidedUntil), most);
    const redoneFrom = this.firstChangedInput();
    const goal = Math.max(to, this.headFrame);
    if (redoneFrom >= 0) this.unsettled.length = redoneFrom - this.settledFrame + 1;
    const predicted = this.predict(goal, most - replayed);
    while (this.unsettled.length > 1 && this.settledFrame < Math.min(decidedUntil, this.shownFrame))
      this.settle(this.unsettled.shift()!.words, this.unsettled[0]!);
    return { redoneFrom, steps: replayed + predicted };
  }

  recomputeSettled(): void {
    const { settledFrame } = this;
    this.rewindTo(0);
    this.advance(settledFrame, settledFrame, Number.POSITIVE_INFINITY);
  }

  rewindTo(frame: number): void {
    if (frame >= this.settledFrame) return;
    for (const f of this.snapshots.keys()) if (f > frame) this.snapshots.delete(f);
    const restart = Math.max(...this.snapshots.keys());
    for (const f of this.hashes.keys()) if (f > restart) this.hashes.delete(f);
    for (const words of this.settledWords) words.clearFrom(restart);
    if (this.end && this.end.frame > restart) this.end = null;
    this.unsettled = [this.copy(this.snapshots.get(restart)!)];
    this.settledFrame = restart;
    this.record(restart, this.unsettled[0]!);
  }
}

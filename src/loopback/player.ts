import { Cpu } from "#/ai/index.ts";
import {
  CPU_PLAYS,
  Playback,
  Room,
  SEATS,
  type Bout,
  type Request,
  type Transport,
} from "#/net/index.ts";
import {
  NEUTRAL,
  bySlot,
  createWorld,
  hashWorld,
  stepWorld,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { MACHINES, type BurstId } from "#/tuning/index.ts";
import type { Network } from "./network.ts";

export interface Traits {
  opensRoom?: boolean;
  hands?: number;
  clockOffset?: number;
  clockSpeed?: number;
  inputDelay?: number;
  machine?: number;
  loadingMs?: number;
  getsReady?: boolean;
  frameJitterMs?: number;
  playsBack?: boolean;
}

export interface ShownFrame {
  frame: number;
  events: SimEvent[];
  fighters: {
    slot: number;
    x: number;
    y: number;
    z: number;
    movedInMatch: number;
    state: number;
    deaths: number;
  }[];
  gauge: number[];
  over: number;
}

export interface Ending {
  bout: number;
  winner: number;
  hash: number;
  frames: number;
}

interface Place {
  x: number;
  y: number;
  z: number;
}

export const distance = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const FRAME_MS = 1000 / 60;
const REOPENS_AFTER_MS = { founder: 4000, guest: 8000 };
const RESULT_SCREEN_AFTER_FRAMES = 150;
const WALL_CLOCK_START = 1.8e12;

export class Player {
  readonly id: string;
  room: Room;
  dead = false;
  letsCpuPlay = false;
  wallClockError = 0;
  frozenUntil = 0;
  playback: Playback | null = null;
  readonly bouts: Bout[] = [];
  readonly endings: Ending[] = [];
  readonly shown: ShownFrame[] = [];
  readonly rewinds: number[] = [];
  steps = 0;
  rewound = 0;
  overturned = 0;
  reloads = 0;
  private sleptMs = 0;
  private clockBeforeReload = 0;
  private decidedAtMost = { bout: 0, frames: 0 };
  private endingToCome: Ending | null = null;
  private readonly cpus = new Map<number, Cpu>();
  private readonly thinkCache = new Map<number, { frame: number; word: number }>();
  private heldWhileFrozen: (() => void)[] = [];
  private loading = { bout: 0, doneAt: 0 };
  private readonly network: Network;
  private readonly traits: Traits;

  constructor(network: Network, id: string, traits: Traits = {}) {
    this.network = network;
    this.id = id;
    this.traits = traits;
    this.room = this.enterRoom(traits.opensRoom ? 0 : Number.POSITIVE_INFINITY);
    network.at(network.now + network.random() * 16, () => this.loop());
  }

  clock(): number {
    return (
      this.network.now * (this.traits.clockSpeed ?? 1) +
      (this.traits.clockOffset ?? 0) +
      1e6 -
      this.sleptMs -
      this.clockBeforeReload
    );
  }

  sleep(ms: number): void {
    this.frozenUntil = this.network.now + ms;
    this.sleptMs += ms;
  }

  private enterRoom(openAfterMs: number): Room {
    const letter = this.id.charCodeAt(0);
    const { hands = 1, machine = letter * 5, inputDelay = 2 } = this.traits;
    return new Room(this.transport(), {
      rev: 1,
      name: this.id,
      hands: Array.from({ length: hands }, (_, i) => ({
        machine: (machine + i * 3) % MACHINES.length,
        burst: ((letter + i) % 4) as BurstId,
      })),
      openAfterMs,
      leadTime: () => 1500,
      inputDelay: () => inputDelay,
      now: () => this.clock(),
      wallClock: () =>
        WALL_CLOCK_START + this.network.now + (this.traits.clockOffset ?? 0) + this.wallClockError,
      random: () => this.network.random(),
    });
  }

  private transport(): Transport {
    const transport = this.network.transport(this.id);
    const unlessFrozen =
      <A extends unknown[]>(run: (...a: A) => void) =>
      (...a: A): void => {
        if (this.network.now < this.frozenUntil || this.heldWhileFrozen.length)
          this.heldWhileFrozen.push(() => run(...a));
        else run(...a);
      };
    return {
      ...transport,
      listen: ({ connected, disconnected, receiveLossy, receiveReliable }) =>
        transport.listen({
          connected: unlessFrozen(connected),
          disconnected: unlessFrozen(disconnected),
          receiveLossy: unlessFrozen(receiveLossy),
          receiveReliable: unlessFrozen(receiveReliable),
        }),
    };
  }

  reload(): void {
    this.heldWhileFrozen = [];
    this.clockBeforeReload += this.clock();
    this.room = this.enterRoom(REOPENS_AFTER_MS[this.traits.opensRoom ? "founder" : "guest"]);
    this.cpus.clear();
    this.thinkCache.clear();
    this.reloads++;
    this.loading.bout = 0;
    this.playback = null;
    this.endingToCome = null;
  }

  request(request: Request): void {
    this.room.request(request);
  }

  private read(world: World, slot: number): number {
    if (this.letsCpuPlay) return CPU_PLAYS + 2;
    if (!bySlot(world, slot)) return NEUTRAL;
    let cpu = this.cpus.get(slot);
    if (!cpu) {
      cpu = new Cpu(slot, 3 + (slot % 2), this.id.length * 31 + this.id.charCodeAt(0) + slot);
      this.cpus.set(slot, cpu);
    }
    const cached = this.thinkCache.get(slot);
    if (cached && world.frame >= cached.frame && world.frame - cached.frame < 3) return cached.word;
    const word = cpu.think(world);
    this.thinkCache.set(slot, { frame: world.frame, word });
    return word;
  }

  private loop(): void {
    if (this.dead) return;
    if (this.network.now >= this.frozenUntil) {
      const readsBeforeDrawing = Math.floor(this.frozenUntil) % 2 === 1;
      if (readsBeforeDrawing) this.receiveHeld();
      this.drawFrame();
      this.receiveHeld();
    }
    const wobble = (this.network.random() - 0.5) * (this.traits.frameJitterMs ?? 3);
    this.network.at(this.network.now + FRAME_MS + wobble, () => this.loop());
  }

  private receiveHeld(): void {
    for (const run of this.heldWhileFrozen.splice(0)) run();
  }

  private drawFrame(): void {
    const { room } = this;
    this.loadCalledBout();
    this.getReady();
    const { bout } = room;
    if (bout && this.bouts.at(-1) !== bout) {
      this.bouts.push(bout);
      this.cpus.clear();
      this.thinkCache.clear();
    }
    if (bout && !this.endings.some((e) => e.bout === bout.plan.id)) {
      if (this.traits.playsBack) this.playBack(bout);
      else this.play(bout);
    }
    room.tick();
    this.measureRewind(room.bout);
    if (!this.playback?.resultOverturned(this.clock())) return;
    this.playback = null;
    this.endingToCome = null;
    if (this.endings.at(-1)?.bout === bout!.plan.id) this.endings.pop();
    this.overturned++;
  }

  private loadCalledBout(): void {
    const { room, loading } = this;
    const called = room.table?.bout;
    if (!called || room.no < 0 || room.table!.loaded.includes(room.no)) return;
    if (loading.bout !== called.id)
      this.loading = { bout: called.id, doneAt: this.network.now + (this.traits.loadingMs ?? 400) };
    else if (this.network.now > loading.doneAt) room.reportLoaded(called.id);
  }

  private getReady(): void {
    const { room, traits } = this;
    const waitsForMe =
      room.table &&
      !room.table.bout &&
      room.table.seats.some((seat) => seat.no === room.no && !seat.ready);
    if (waitsForMe && (traits.getsReady ?? true) && !this.endings.length)
      room.request({ do: "ready", ready: true });
  }

  private measureRewind(bout: Bout | null): void {
    if (!bout) return;
    if (this.decidedAtMost.bout !== bout.plan.id)
      this.decidedAtMost = { bout: bout.plan.id, frames: 0 };
    this.rewound = Math.max(this.rewound, this.decidedAtMost.frames - bout.decidedUntil);
    this.decidedAtMost.frames = Math.max(this.decidedAtMost.frames, bout.decidedUntil);
  }

  private playBack(bout: Bout): void {
    if (this.playback?.plan.id !== bout.plan.id) {
      this.playback = new Playback(this.room, bout.plan, (slot) =>
        this.read(this.playback!.world, slot),
      );
      this.endingToCome = null;
    }
    const { playback } = this;
    playback.advance(playback.due(this.clock(), FRAME_MS).steps, () => {
      const w = playback.world;
      const { timeline } = playback.bout!;
      const [before, now] = [w.frame - 1, w.frame].map((frame) => timeline.worldAt(frame));
      const movedInMatch = (slot: number): number =>
        before && now ? distance(bySlot(before, slot)!, bySlot(now, slot)!) : Number.NaN;
      this.shown.push({
        frame: w.frame,
        events: w.events,
        gauge: [...w.gauge],
        over: w.over,
        fighters: w.fighters.map(
          ({ slot, x, y, z, state, deaths }): ShownFrame["fighters"][number] => ({
            slot,
            x,
            y,
            z,
            movedInMatch: movedInMatch(slot),
            state: state,
            deaths,
          }),
        ),
      });
    });
    if (playback.over) this.endingToCome ??= { ...bout.result(), frames: bout.timeline.end!.frame };
    if (playback.world.over > RESULT_SCREEN_AFTER_FRAMES) this.endings.push(this.endingToCome!);
  }

  private play(bout: Bout): void {
    const to = Math.floor(bout.frameAt(this.clock())) + 1;
    if (to <= 0) return;
    const { timeline } = bout;
    const { headFrame, headWorld } = timeline;
    const { steps, redoneFrom } = this.room.advanceBout(to, (slot) => this.read(headWorld, slot));
    this.steps += steps;
    this.rewinds.push(redoneFrom < 0 ? 0 : headFrame - redoneFrom);
    if (bout.over) this.endings.push({ ...bout.result(), frames: timeline.end!.frame });
  }
}

export function recomputedHash(bout: Bout): number {
  const { setup } = bout.plan;
  const world = createWorld(setup);
  const cpus: (Cpu | null)[] = [null, null, null, null];
  for (let f = 0; f < bout.decidedUntil && !world.over; f++) {
    const words = SEATS.map((slot) => {
      const word = setup.slots[slot] ? bout.decided[slot]!.at(f) : NEUTRAL;
      const level = word - CPU_PLAYS;
      if (level < 0) {
        cpus[slot] = null;
        return word;
      }
      if (cpus[slot]?.level !== level) cpus[slot] = new Cpu(slot, level, setup.seed + f);
      return cpus[slot]!.think(world);
    });
    stepWorld(world, words);
  }
  return hashWorld(world);
}

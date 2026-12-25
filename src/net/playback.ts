import type { World } from "#/sim/index.ts";
import { CPU_TAKES_OVER_FRAMES, FRAME_MS, type Bout } from "./bout.ts";
import type { Room } from "./room.ts";
import { ShownWorld } from "./shown.ts";
import type { BoutPlan, BoutResult } from "./table.ts";

const SIXTY_HZ_WITHIN_MS = 0.9;
const OFF_BEAT_AT_MOST_FRAMES = 0.25;
const MOST_FRAMES_SHOWN_AT_ONCE = 5;
const SPECTATOR_MARGIN_FRAMES = 4;
const SPECTATOR_MARGIN_AT_MOST_FRAMES = 24;
const SPECTATOR_CATCHES_UP_FRAMES_PER_DRAW = 0.02;
const OVERTURNED_AFTER_MS = 2000;

export interface Due {
  steps: number;
  alpha: number;
}

export function framesDue(shown: number, present: number, refresh: number): Due {
  const behind = Math.max(0, Math.floor(present) + 1 - shown);
  const isSixtyHz = Math.abs(refresh - FRAME_MS) <= SIXTY_HZ_WITHIN_MS;
  if (!isSixtyHz)
    return { steps: behind, alpha: refresh > FRAME_MS ? 1 : present - Math.floor(present) };
  const lead = shown + 1 - present;
  if (lead > 1 + OFF_BEAT_AT_MOST_FRAMES) return { steps: 0, alpha: 1 };
  if (lead < -OFF_BEAT_AT_MOST_FRAMES) return { steps: behind, alpha: 1 };
  return { steps: 1, alpha: 1 };
}

export class Playback {
  readonly plan: BoutPlan;
  readonly seats: number[];
  readonly shown: ShownWorld;
  private readonly room: Room;
  private readonly readInput: (slot: number) => number;
  private spectatorLag = SPECTATOR_MARGIN_FRAMES;
  private shownResult: BoutResult | null = null;
  private doubtedAt = 0;

  constructor(room: Room, plan: BoutPlan, readInput: (slot: number) => number) {
    this.room = room;
    this.plan = plan;
    this.readInput = readInput;
    this.seats = plan.seats.flatMap((no, slot) =>
      no === room.no && plan.setup.slots[slot] ? [slot] : [],
    );
    this.shown = new ShownWorld(plan.setup);
  }

  get world(): World {
    return this.shown.world;
  }

  get bout(): Bout | null {
    return this.room.bout?.plan.id === this.plan.id ? this.room.bout : null;
  }

  get over(): boolean {
    return this.world.over > 0;
  }

  frameAt(now: number): number {
    return this.bout?.frameAt(now) ?? Number.NEGATIVE_INFINITY;
  }

  due(now: number, refresh: number): Due {
    const { bout, world } = this;
    if (!bout) return { steps: 0, alpha: 1 };
    const present = bout.frameAt(now);
    const wasRewound = world.frame > bout.decidedUntil && !bout.over;
    if (this.seats.length || wasRewound) return framesDue(world.frame, present, refresh);
    this.adjustSpectatorLag(bout, present);
    return framesDue(world.frame, present - this.spectatorLag, refresh);
  }

  private adjustSpectatorLag(bout: Bout, present: number): void {
    const missing = Math.floor(present - this.spectatorLag) + 1 - bout.decidedUntil;
    if (bout.over) this.spectatorLag = Math.min(this.spectatorLag, SPECTATOR_MARGIN_AT_MOST_FRAMES);
    else if (missing > 0) this.spectatorLag += missing;
    else if (missing < -SPECTATOR_MARGIN_AT_MOST_FRAMES)
      this.spectatorLag += missing + SPECTATOR_MARGIN_FRAMES;
    else if (missing < -SPECTATOR_MARGIN_FRAMES)
      this.spectatorLag = Math.max(0, this.spectatorLag - SPECTATOR_CATCHES_UP_FRAMES_PER_DRAW);
  }

  advance(steps: number, frameShown: () => void): void {
    const { bout, world } = this;
    if (!bout) return;
    const { timeline } = bout;
    const until = world.frame + steps;
    for (
      let frame = Math.max(world.frame, until - MOST_FRAMES_SHOWN_AT_ONCE) + 1;
      frame <= until;
      frame++
    ) {
      timeline.shownFrame = world.frame;
      this.room.advanceBout(frame, this.readInput);
      if (timeline.headFrame <= world.frame && !bout.over) return;
      this.shown.advanceTo(timeline, Math.min(frame, timeline.headFrame), (slot) =>
        bout.pressedUntil(slot),
      );
      if (this.over) this.shownResult ??= bout.result();
      frameShown();
    }
  }

  resultOverturned(now: number): boolean {
    const { bout, shownResult } = this;
    if (!shownResult || !bout) return false;
    this.room.settleBout();
    if (bout.over) return bout.result().hash !== shownResult.hash;
    this.doubtedAt ||= now;
    const isPlayedOn =
      this.room.boutIsRunning && bout.frameAt(now) - bout.decidedUntil < CPU_TAKES_OVER_FRAMES;
    return isPlayedOn && now - this.doubtedAt > OVERTURNED_AFTER_MS;
  }
}

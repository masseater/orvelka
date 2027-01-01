import { clamp, wrap } from "#/math.ts";
import {
  ST,
  bySlot,
  cloneWorld,
  createWorld,
  groundAt,
  type Fighter,
  type MatchSetup,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import type { Timeline } from "./timeline.ts";

const JUMPED_FRAMES = 8;
const SAME_EVENT_WITHIN_FRAMES = 12;
const WAIT_FOR_INPUT_AT_MOST_FRAMES = 12;
const TOO_LATE_TO_SHOW_FRAMES = 20;
const SHOWN_EVENTS_KEPT_FRAMES = 120;
const TOO_FAR_TO_GLIDE = 60;
const GLIDE_SHARE = 0.18;
const GLIDE_AT_MOST = 2;
const YAW_TOO_SMALL_TO_SEE = 0.01;
const ON_FOOT_WITHIN = 0.05;
const STEP_HEIGHT = 0.5;
const WAITS_FOR: Record<SimEvent["t"], "settled" | "input" | "nothing"> = {
  kill: "settled",
  spawn: "settled",
  over: "settled",
  jump: "input",
  land: "input",
  charge: "input",
  mode: "input",
  swing: "input",
  cancel: "input",
  wake: "input",
  empty: "input",
  call: "input",
  morph: "input",
  skip: "input",
  ukemi: "input",
  load: "input",
  shoot: "nothing",
  backfire: "nothing",
  seek: "nothing",
  hit: "nothing",
  guard: "nothing",
  deflect: "nothing",
  blast: "nothing",
  wall: "nothing",
  step: "nothing",
  dash: "nothing",
  clash: "nothing",
  down: "nothing",
  forced: "nothing",
  rally: "nothing",
  stand: "nothing",
  soak: "nothing",
  standEnd: "nothing",
  burst: "nothing",
  burstEnd: "nothing",
  search: "nothing",
  counter: "nothing",
  tow: "nothing",
  order: "nothing",
  cut: "nothing",
  super: "nothing",
  fizzle: "nothing",
  leave: "nothing",
  recall: "nothing",
  chip: "nothing",
  crumble: "nothing",
};

interface Offset {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface ShownEvent {
  key: string;
  frame: number;
  withdrawn: boolean;
}

type PressedUntil = (slot: number) => number;

const identityOf = (e: SimEvent): string => `${e.t} ${e.a} ${e.b} ${e.s}`;
const withFramesUntilItLands = (e: SimEvent, framesLate: number): SimEvent =>
  e.t === "swing" ? { ...e, v: Math.max(0, e.v - framesLate) } : e;
const distanceBetween = (a: Offset, b: Offset): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const offsetFrom = (truth: Fighter, shown: Fighter): Offset => ({
  x: shown.x - truth.x,
  y: shown.y - truth.y,
  z: shown.z - truth.z,
  yaw: wrap(shown.yaw - truth.yaw),
});

function shrink({ x, y, z, yaw }: Offset): Offset | null {
  const distance = Math.hypot(x, y, z);
  const rest = Math.max(0, distance - Math.min(GLIDE_AT_MOST, distance * GLIDE_SHARE + 0.01));
  const k = distance > TOO_FAR_TO_GLIDE || distance < 1e-6 ? 0 : rest / distance;
  const restYaw = Math.abs(yaw) < YAW_TOO_SMALL_TO_SEE ? 0 : yaw * (1 - GLIDE_SHARE);
  return k || restYaw ? { x: x * k, y: y * k, z: z * k, yaw: restYaw } : null;
}

export class ShownWorld {
  readonly world: World;
  private shownEvents: ShownEvent[] = [];
  private heldBackFrom = Number.POSITIVE_INFINITY;
  private stoppedFrom = Number.NEGATIVE_INFINITY;

  constructor(setup: MatchSetup) {
    this.world = createWorld(setup);
  }

  advanceTo(timeline: Timeline, to: number, pressedUntil: PressedUntil): void {
    const at = this.world.frame;
    const jumped = to - at > JUMPED_FRAMES || to < at;
    const { settledWorld } = timeline;
    const next = cloneWorld(timeline.worldAt(to) ?? settledWorld);
    const truth = jumped ? undefined : timeline.worldAt(at);
    const staysStopped =
      this.world.halt > 0 && (next.halt === 0 || next.haltBy === this.world.haltBy);
    if (next.halt > 0) this.stoppedFrom = next.frame + next.halt - SYSTEM.ex.halt;
    const revealed = staysStopped ? this.world : settledWorld;
    let hidesDeath = false;
    next.fighters = next.fighters.map((f) => {
      const shown = bySlot(this.world, f.slot)!;
      const { deaths, state } = bySlot(revealed, f.slot)!;
      const diesUnrevealed = f.state === ST.dead && shown.state !== ST.dead && deaths < f.deaths;
      const returnsUnrevealed = f.state !== ST.dead && shown.state === ST.dead && state === ST.dead;
      if (diesUnrevealed && !jumped) {
        hidesDeath = true;
        return { ...shown, hp: 0 };
      }
      if (returnsUnrevealed && !jumped) return { ...shown };
      if (truth) this.glide(next, f, shown, bySlot(truth, f.slot)!);
      return f;
    });
    if (hidesDeath) next.gauge = [revealed.gauge[0], revealed.gauge[1]];
    if (!settledWorld.over) Object.assign(next, { over: 0, winner: -1 });
    next.events = this.eventsToShow(timeline, next.frame, pressedUntil, jumped, staysStopped);
    Object.assign(this.world, next);
  }

  private glide(w: World, f: Fighter, shown: Fighter, truth: Fighter): void {
    const isOtherBody = f.state === ST.dead || shown.state === ST.dead || f.deaths !== shown.deaths;
    const offset = offsetFrom(truth, shown);
    const rest = shrink(offset);
    if (isOtherBody || !rest) return;
    const groundAboveFeet = (): number => groundAt(w.stage, f.x, f.z, f.y) - f.y;
    const isOnFoot = groundAboveFeet() > -ON_FOOT_WITHIN;
    f.x += rest.x;
    f.y += rest.y;
    f.z += rest.z;
    f.yaw = wrap(f.yaw + rest.yaw);
    const lift = groundAboveFeet();
    const isInAir = lift < (isOnFoot ? -STEP_HEIGHT : 0);
    const isInsideWall = lift > SYSTEM.body.stepUp;
    const liftAtMost = GLIDE_AT_MOST - distanceBetween(offset, rest);
    if (!isInAir && !isInsideWall) f.y += clamp(lift, -liftAtMost, liftAtMost);
  }

  private framesMovedBetween(from: number, to: number): number {
    const stopped =
      Math.min(to, this.stoppedFrom + SYSTEM.ex.halt) - Math.max(from, this.stoppedFrom);
    return to - from - Math.max(0, stopped);
  }

  private eventsToShow(
    timeline: Timeline,
    to: number,
    pressedUntil: PressedUntil,
    jumped: boolean,
    staysStopped: boolean,
  ): SimEvent[] {
    const redoneFrom = timeline.takeRedoneFrom();
    const from = jumped ? to - 1 : Math.min(redoneFrom, this.heldBackFrom);
    if (jumped) this.shownEvents = [];
    this.heldBackFrom = Number.POSITIVE_INFINITY;
    const unmatched = new Set(this.shownEvents.filter((s) => s.withdrawn || s.frame >= from));
    const takeMatch = (
      key: string,
      withinFrames: number,
      frame: number,
    ): ShownEvent | undefined => {
      for (const s of unmatched)
        if (s.key === key && Math.abs(s.frame - frame) <= withinFrames) {
          unmatched.delete(s);
          return Object.assign(s, { frame, withdrawn: false });
        }
      return undefined;
    };
    const notShown: { e: SimEvent; key: string; frame: number }[] = [];
    for (let frame = from; frame < to; frame++)
      for (const e of timeline.eventsAt(frame)) {
        const key = identityOf(e);
        if (!takeMatch(key, 0, frame)) notShown.push({ e, key, frame });
      }
    for (const s of unmatched) s.withdrawn = true;
    const out: SimEvent[] = [];
    for (const { e, key, frame } of notShown) {
      if (takeMatch(key, SAME_EVENT_WITHIN_FRAMES, frame)) continue;
      const waitsFor = WAITS_FOR[e.t];
      const isUnsettled = waitsFor === "settled" && frame >= timeline.settledFrame;
      const mayBeTakenBack =
        waitsFor === "input" &&
        to - frame < WAIT_FOR_INPUT_AT_MOST_FRAMES &&
        pressedUntil(e.a) <= frame;
      const isFromBeforeTheStop = staysStopped && frame < this.stoppedFrom;
      if (isUnsettled || mayBeTakenBack || isFromBeforeTheStop) {
        this.heldBackFrom = Math.min(this.heldBackFrom, frame);
        continue;
      }
      this.shownEvents.push({ key, frame, withdrawn: false });
      if (waitsFor === "settled" || this.framesMovedBetween(frame, to) <= TOO_LATE_TO_SHOW_FRAMES)
        out.push(withFramesUntilItLands(e, this.framesMovedBetween(frame + 1, to)));
    }
    this.shownEvents = this.shownEvents.filter((s) => s.frame > to - SHOWN_EVENTS_KEPT_FRAMES);
    return out;
  }
}

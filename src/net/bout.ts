import { NEUTRAL } from "#/sim/index.ts";
import type { Reader, Writer } from "./bytes.ts";
import type { BoutPlan, BoutResult } from "./table.ts";
import { CPU_PLAYS, SEATS, Timeline, type Advance } from "./timeline.ts";
import { Track } from "./track.ts";

export const FRAME_MS = 1000 / 60;
export const LATE_INPUT_LIMIT_FRAMES = 15;
export const REPEAT_INPUT_FRAMES = 10;
export const CPU_TAKES_OVER_FRAMES = 90;
const PAGE_WAS_FROZEN_MS = 100;
const MOST_DECIDED_FRAMES_PER_BEAT = 240;
const MOST_PRESSED_FRAMES_PER_BEAT = 120;
const MOST_PREDICTED_FRAMES = 600;
const DECIDE_AHEAD_OF_HEAD_FRAMES = 30;
const NOT_FOLLOWING_HOST_CLOCK = 99;
const CLOCK_SOURCE_LOST_AFTER_MS = 1000;
const CLOCK_SNAPS_WHEN_OFF_BY_MS = 60;
const CLOCK_EASES_PER_BEAT = { share: 0.1, atMostMs: 0.2 };
const UNDECIDED = -1;

export interface Jury {
  witnesses: ReadonlySet<number>;
  hostIsAlone: boolean;
}

interface Exchange {
  theirDecidedUntil: number;
  theirPressedUntil: number[];
  sentDecidedUntil: number;
  resendNewestPressed: boolean;
}

export class Bout {
  readonly plan: BoutPlan;
  readonly me: number;
  readonly ownSlots: number[];
  readonly timeline: Timeline;
  startsAt: number;
  inputDelay = -1;
  repairs = 0;
  goneMembers: ReadonlySet<number> = new Set();
  heardMembers: ReadonlySet<number> = new Set();

  readonly pressed = SEATS.map(() => new Track());
  private readonly arrivedInTime = SEATS.map(() => new Track());
  private readonly witnessedUntil = new Map<number, number[]>();
  readonly decided = SEATS.map(() => new Track());
  decidedUntil = 0;

  private hopsToHost: number;
  private clockFrom = -1;
  private clockHeardAt = Number.NEGATIVE_INFINITY;
  private readonly exchanges = new Map<number, Exchange>();
  private readonly chooseInputDelay: () => number;
  private repairedUntil = 0;
  private ownInputsCountUntil = 0;
  private lookedAt = Number.POSITIVE_INFINITY;
  private blackout = { from: 0, until: 0 };

  constructor(
    plan: BoutPlan,
    me: number,
    isHost: boolean,
    startsAt: number,
    chooseInputDelay: () => number,
  ) {
    this.plan = plan;
    this.me = me;
    this.startsAt = startsAt;
    this.chooseInputDelay = chooseInputDelay;
    this.ownSlots = SEATS.filter((slot) => plan.setup.slots[slot] && plan.seats[slot] === me);
    this.hopsToHost = isHost ? 0 : NOT_FOLLOWING_HOST_CLOCK;
    this.timeline = new Timeline(plan.setup, (frame, slot) => this.inputAt(frame, slot));
  }

  get over(): boolean {
    return this.timeline.end !== null;
  }

  result(): BoutResult {
    const { winner, hash } = this.timeline.end!;
    return { bout: this.plan.id, winner, hash };
  }

  frameAt(now: number): number {
    return (now - this.startsAt) / FRAME_MS;
  }

  framesSinceEnd(now: number): number {
    return this.frameAt(now) - this.timeline.end!.frame;
  }

  decidedUntilOf(no: number): number {
    return this.exchanges.get(no)?.theirDecidedUntil ?? 0;
  }

  pressedUntil(slot: number): number {
    const owner = this.plan.seats[slot] ?? null;
    return owner === null || owner === this.me
      ? Number.POSITIVE_INFINITY
      : this.pressed[slot]!.filledUntil(this.decidedUntil);
  }

  advance(now: number, to: number, read: (slot: number) => number, jury: Jury | null): Advance {
    if (to > this.timeline.headFrame && !this.over)
      for (const slot of this.ownSlots) this.press(slot, to, read(slot));
    this.witnessAndDecide(now, jury);
    const seesOnlyDecided = !this.ownSlots.length && !this.over;
    return this.timeline.advance(
      Math.min(to, this.decidedUntil + (seesOnlyDecided ? 0 : MOST_PREDICTED_FRAMES)),
      this.decidedUntil,
    );
  }

  settle(now: number, jury: Jury | null): void {
    this.witnessAndDecide(now, jury);
    if (!this.over) this.timeline.advance(this.decidedUntil, this.decidedUntil);
  }

  rewindTo(frame: number, isHost: boolean): void {
    this.hopsToHost = isHost ? 0 : NOT_FOLLOWING_HOST_CLOCK;
    this.clockFrom = -1;
    this.exchanges.clear();
    const from = Math.min(frame, this.decidedUntil);
    for (const decided of this.decided) decided.clearFrom(from);
    if (from === this.decidedUntil) return;
    this.decidedUntil = from;
    this.timeline.rewindTo(from);
  }

  countOwnInputs(now: number): void {
    this.ownInputsCountUntil = this.frameAt(now);
  }

  hearNothingSince(since: number, now: number): void {
    this.blackout = { from: since, until: now + PAGE_WAS_FROZEN_MS };
  }

  private press(slot: number, to: number, word: number): void {
    const pressed = this.pressed[slot]!;
    if (this.inputDelay < 0) this.inputDelay = this.chooseInputDelay();
    if (!pressed.end) for (let f = 0; f < this.inputDelay; f++) pressed.put(f, NEUTRAL);
    const skippedFrom = Math.max(pressed.end, this.decidedUntil);
    const newestFrom = Math.max(skippedFrom, to - 1);
    const lastWord = Math.max(pressed.at(skippedFrom - 1), NEUTRAL);
    for (let f = skippedFrom; f < newestFrom; f++)
      pressed.put(f, f - skippedFrom < REPEAT_INPUT_FRAMES ? lastWord : NEUTRAL);
    for (let f = newestFrom; f < to + this.inputDelay; f++) pressed.put(f, word);
  }

  private inputAt(frame: number, slot: number): number {
    if (!this.plan.setup.slots[slot]) return NEUTRAL;
    if (this.plan.seats[slot] === null) return this.cpuWord(slot);
    if (frame < this.decidedUntil) return this.decided[slot]!.at(frame);
    const word = this.pressed[slot]!.at(frame);
    return word >= 0 && this.willCount(frame, slot) ? word : this.predict(frame, slot);
  }

  private cpuWord(slot: number): number {
    return CPU_PLAYS + this.plan.cpuLevels[slot]!;
  }

  private willCount(frame: number, slot: number): boolean {
    return this.plan.seats[slot] === this.me || this.arrivedInTime[slot]!.at(frame) === 1;
  }

  private predict(frame: number, slot: number): number {
    const pressed = this.pressed[slot]!;
    const decided = this.decided[slot]!;
    const counts = (f: number): boolean =>
      pressed.at(f) >= 0 &&
      (f < this.decidedUntil ? decided.at(f) === pressed.at(f) : this.willCount(f, slot));
    const searchFrom = Math.max(0, frame - CPU_TAKES_OVER_FRAMES);
    let last = frame - 1;
    while (last >= searchFrom && !counts(last)) last--;
    const found = last >= searchFrom;
    const word = found ? pressed.at(last) : NEUTRAL;
    const leftToCpu = word >= CPU_PLAYS;
    if (leftToCpu) return word;
    const missing = found ? frame - last : frame + 1;
    if (missing > CPU_TAKES_OVER_FRAMES) return this.cpuWord(slot);
    if (missing <= REPEAT_INPUT_FRAMES) return word;
    return this.goneMembers.has(this.plan.seats[slot]!) ? this.cpuWord(slot) : NEUTRAL;
  }

  private witnessAndDecide(now: number, jury: Jury | null): void {
    const present = this.presentFrame(now);
    this.witness(present);
    if (jury && !this.over) this.decide(present, jury);
  }

  private presentFrame(now: number): number {
    const wasFrozen = now - this.lookedAt > PAGE_WAS_FROZEN_MS;
    if (wasFrozen) this.hearNothingSince(this.lookedAt, now);
    this.lookedAt = now;
    return this.frameAt(now < this.blackout.until ? this.blackout.from : now);
  }

  private witness(present: number): void {
    const witnessed = this.witnessedUntilBy(this.me);
    for (const slot of SEATS) {
      const owner = this.plan.seats[slot]!;
      if (owner === this.me) continue;
      const othersAreHeard = [...this.heardMembers].some((no) => no !== owner);
      const waitFrames = othersAreHeard ? LATE_INPUT_LIMIT_FRAMES : CPU_TAKES_OVER_FRAMES;
      const tooLateBefore = Math.max(0, Math.floor(present - waitFrames) + 1);
      const arrivedUntil = this.pressed[slot]!.filledUntil(this.decidedUntil);
      for (let f = Math.max(witnessed[slot]!, tooLateBefore); f < arrivedUntil; f++)
        this.arrivedInTime[slot]!.put(f, 1);
      witnessed[slot] = Math.max(witnessed[slot]!, arrivedUntil, tooLateBefore);
    }
    this.witnessedUntil.set(this.me, witnessed);
  }

  private witnessedUntilBy(no: number): number[] {
    return this.witnessedUntil.get(no) ?? SEATS.map(() => 0);
  }

  private decide(present: number, jury: Jury): void {
    const until = this.timeline.headFrame + DECIDE_AHEAD_OF_HEAD_FRAMES;
    while (this.decidedUntil < until) {
      const words = SEATS.map((slot) => this.decideInput(this.decidedUntil, slot, present, jury));
      if (words.includes(UNDECIDED)) return;
      words.forEach((word, slot) => this.decided[slot]!.put(this.decidedUntil, word));
      this.decidedUntil++;
    }
  }

  private decideInput(frame: number, slot: number, present: number, jury: Jury): number {
    const owner = this.plan.seats[slot]!;
    if (owner === null || !this.plan.setup.slots[slot]) return this.inputAt(frame, slot);
    const word = this.pressed[slot]!.at(frame);
    const inTime = this.arrivedInTime[slot]!.at(frame) === 1;
    const needsNoWitness =
      jury.hostIsAlone || (owner === this.me && frame < this.ownInputsCountUntil);
    if (word >= 0 && (inTime || needsNoWitness)) return word;
    if (frame >= present) return UNDECIDED;
    if (this.goneMembers.has(owner)) return this.predict(frame, slot);
    const age = present - frame;
    const mayStillArrive =
      (jury.hostIsAlone && age <= LATE_INPUT_LIMIT_FRAMES) ||
      (inTime && age < CPU_TAKES_OVER_FRAMES);
    if (mayStillArrive) return UNDECIDED;
    const allWaitedInVain = [...jury.witnesses].every(
      (no) => no === owner || this.witnessedUntilBy(no)[slot]! > frame,
    );
    return allWaitedInVain ? this.predict(frame, slot) : UNDECIDED;
  }

  write(w: Writer, to: number): void {
    const exchange = this.exchanges.get(to) ?? {
      theirDecidedUntil: 0,
      theirPressedUntil: SEATS.map(() => 0),
      sentDecidedUntil: 0,
      resendNewestPressed: false,
    };
    this.exchanges.set(to, exchange);
    w.hash(this.plan.id);
    w.time(this.startsAt);
    w.byte(this.hopsToHost);
    w.count(this.decidedUntil);
    for (const pressed of this.pressed) w.count(pressed.filledUntil(this.decidedUntil));
    this.writeWitnessed(w, Math.max(exchange.theirDecidedUntil, this.decidedUntil));
    const [hashedFrame, hash] = this.timeline.lastHash;
    w.count(hashedFrame);
    w.hash(hash);
    this.writeDecided(w, exchange);
    this.writePressed(w, exchange, to);
  }

  read(r: Reader, from: number, sameReign: boolean, clockOffset: number, now: number): void {
    const theirStart = r.time() - clockOffset;
    const theirHops = r.byte();
    const theirDecidedUntil = r.count();
    const theirPressedUntil = SEATS.map(() => r.count());
    this.readWitnessed(r, from);
    const hashedFrame = r.count();
    const theirHash = r.hash();
    const { sentDecidedUntil = 0, resendNewestPressed = false } = this.exchanges.get(from) ?? {};
    this.exchanges.set(from, {
      theirDecidedUntil: sameReign ? theirDecidedUntil : 0,
      theirPressedUntil,
      sentDecidedUntil,
      resendNewestPressed,
    });
    this.readDecided(r, sameReign);
    if (sameReign) {
      if (this.hopsToHost) this.followClock(theirStart, theirHops, from, now);
      const isAuthority = theirHops < this.hopsToHost || !this.hopsToHost;
      if (isAuthority) this.repairIfDifferent(hashedFrame, theirHash);
    }
    this.readPressed(r);
    this.witness(this.presentFrame(now));
  }

  private writeWitnessed(w: Writer, from: number): void {
    const witnessed = this.witnessedUntilBy(this.me);
    w.count(from);
    for (const slot of SEATS) {
      const known =
        this.plan.seats[slot] === this.me
          ? Math.max(...[...this.witnessedUntil.values()].map((by) => by[slot]!))
          : witnessed[slot]!;
      const until = Math.max(from, Math.min(known, from + MOST_DECIDED_FRAMES_PER_BEAT));
      w.count(until);
      w.runs(from, until, (f) => Math.max(0, this.arrivedInTime[slot]!.at(f)));
    }
  }

  private readWitnessed(r: Reader, by: number): void {
    const from = r.count();
    const witnessed = this.witnessedUntilBy(by);
    for (const slot of SEATS) {
      const until = r.count();
      r.runs(from, until, (f, inTime) => inTime && this.arrivedInTime[slot]!.put(f, 1));
      witnessed[slot] = Math.max(witnessed[slot]!, until);
    }
    this.witnessedUntil.set(by, witnessed);
  }

  private writeDecided(w: Writer, exchange: Exchange): void {
    const { theirDecidedUntil, sentDecidedUntil } = exchange;
    const farBehind = this.decidedUntil - theirDecidedUntil > MOST_DECIDED_FRAMES_PER_BEAT;
    const nextPart = sentDecidedUntil >= this.decidedUntil ? 0 : sentDecidedUntil;
    const from = farBehind
      ? Math.max(theirDecidedUntil, nextPart)
      : Math.min(theirDecidedUntil, this.decidedUntil);
    const until = Math.min(this.decidedUntil, from + MOST_DECIDED_FRAMES_PER_BEAT);
    exchange.sentDecidedUntil = until;
    w.count(from);
    w.count(until);
    for (const decided of this.decided) w.runs(from, until, (f) => decided.at(f));
  }

  private readDecided(r: Reader, sameReign: boolean): void {
    const from = r.count();
    const until = r.count();
    for (const decided of this.decided)
      r.runs(from, until, (f, word) => sameReign && f >= this.decidedUntil && decided.put(f, word));
    if (sameReign)
      this.decidedUntil = Math.min(
        ...this.decided.map((decided) => decided.filledUntil(this.decidedUntil)),
      );
  }

  private writePressed(w: Writer, exchange: Exchange, to: number): void {
    exchange.resendNewestPressed = !exchange.resendNewestPressed;
    const oldestUseful = this.decidedUntil - LATE_INPUT_LIMIT_FRAMES * 2;
    for (const slot of SEATS) {
      const pressed = this.pressed[slot]!;
      const theyLackFrom =
        this.plan.seats[slot] === to
          ? pressed.end
          : pressed.nextFilled(Math.max(exchange.theirPressedUntil[slot]!, oldestUseful));
      const from = exchange.resendNewestPressed
        ? pressed.nextFilled(Math.max(theyLackFrom, pressed.end - MOST_PRESSED_FRAMES_PER_BEAT))
        : theyLackFrom;
      const until = Math.min(pressed.filledUntil(from), from + MOST_PRESSED_FRAMES_PER_BEAT);
      w.count(from);
      w.count(until);
      w.runs(from, until, (f) => pressed.at(f));
    }
  }

  private readPressed(r: Reader): void {
    for (const pressed of this.pressed) {
      const from = r.count();
      const until = r.count();
      r.runs(from, until, (f, word) => pressed.at(f) < 0 && pressed.put(f, word));
    }
  }

  private repairIfDifferent(frame: number, theirHash: number): void {
    const own = this.timeline.hashes.get(frame);
    if (own === undefined || own === theirHash || frame <= this.repairedUntil) return;
    this.repairs++;
    this.repairedUntil = this.timeline.settledFrame;
    if (this.hopsToHost) this.rewindTo(0, false);
    else this.timeline.recomputeSettled();
  }

  private followClock(theirStart: number, theirHops: number, from: number, now: number): void {
    if (Number.isNaN(theirStart)) return;
    const isCloserToHost = theirHops + 1 < this.hopsToHost;
    const sourceIsLost = now - this.clockHeardAt > CLOCK_SOURCE_LOST_AFTER_MS;
    if (from !== this.clockFrom && !isCloserToHost && !sourceIsLost) return;
    this.clockFrom = from;
    this.clockHeardAt = now;
    this.hopsToHost = theirHops + 1;
    const offBy = theirStart - this.startsAt;
    const { share, atMostMs } = CLOCK_EASES_PER_BEAT;
    this.startsAt +=
      Math.abs(offBy) > CLOCK_SNAPS_WHEN_OFF_BY_MS
        ? offBy
        : Math.max(-atMostMs, Math.min(atMostMs, offBy * share));
  }
}

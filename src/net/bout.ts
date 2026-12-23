import { NEUTRAL } from "../sim/input.ts";
import type { MatchSetup } from "../sim/state.ts";
import type { Reader, Writer } from "./bytes.ts";
import type { Verdict } from "./table.ts";
import { AUTO, type Pass, SEATS, Timeline } from "./timeline.ts";
import { Track } from "./track.ts";

export const STEP = 1000 / 60;
export const GRACE = 15;
export const HOLD = 10;
export const SILENT = 90;
const NAP = 100;
const BULK = 240;
const SPOKEN = 120;
const FARTHEST = 600;

export interface BoutPlan {
  id: number;
  serial: number;
  setup: MatchSetup;
  seats: (number | null)[];
  hands: number[];
  levels: number[];
}

export interface Court {
  witnesses: ReadonlySet<number>;
  alone: boolean;
}

interface Progress {
  final: number;
  have: number[];
  cursor: number;
  fresh: boolean;
}

export class Bout {
  readonly plan: BoutPlan;
  readonly me: number;
  readonly mine: number[];
  readonly timeline: Timeline;
  readonly tape = SEATS.map(() => new Track());
  readonly said = SEATS.map(() => new Track());
  gone: ReadonlySet<number> = new Set();
  near: ReadonlySet<number> = new Set();
  final = 0;
  zero: number;
  delay = -1;
  mended = 0;
  private hops: number;
  private source = -1;
  private sourceAt = Number.NEGATIVE_INFINITY;
  private readonly timely = SEATS.map(() => new Track());
  private readonly ruled = new Map<number, number[]>();
  private readonly progress = new Map<number, Progress>();
  private readonly ease: () => number;
  private trusted = 0;
  private solo = 0;
  private looked = Number.POSITIVE_INFINITY;
  private nap = { from: 0, until: 0 };

  constructor(plan: BoutPlan, me: number, judging: boolean, zero: number, ease: () => number) {
    this.plan = plan;
    this.me = me;
    this.zero = zero;
    this.ease = ease;
    this.mine = SEATS.filter((s) => plan.setup.slots[s] && plan.seats[s] === me);
    this.hops = judging ? 0 : 99;
    this.timeline = new Timeline(plan.setup, (f, s) => this.key(f, s));
  }

  get over(): boolean {
    return this.timeline.end !== null;
  }

  verdict(): Verdict {
    const { winner, hash } = this.timeline.end!;
    return { bout: this.plan.id, winner, hash };
  }

  phase(now: number): number {
    return (now - this.zero) / STEP;
  }

  finalOf(no: number): number {
    return this.progress.get(no)?.final ?? 0;
  }

  known(slot: number): number {
    const no = this.plan.seats[slot] ?? null;
    return no === null || no === this.me ? Number.POSITIVE_INFINITY : this.said[slot]!.gap(this.final);
  }

  private level(slot: number): number {
    return AUTO + this.plan.levels[slot]!;
  }

  private counts(frame: number, slot: number): boolean {
    return this.plan.seats[slot] === this.me || this.timely[slot]!.at(frame) === 1;
  }

  key(frame: number, slot: number): number {
    if (!this.plan.setup.slots[slot]) return NEUTRAL;
    if (this.plan.seats[slot] === null) return this.level(slot);
    if (frame < this.final) return this.tape[slot]!.at(frame);
    const w = this.said[slot]!.at(frame);
    return w >= 0 && this.counts(frame, slot) ? w : this.guess(frame, slot);
  }

  private guess(frame: number, slot: number): number {
    const said = this.said[slot]!;
    const tape = this.tape[slot]!;
    let k = frame - 1;
    const least = Math.max(0, frame - SILENT);
    while (k >= least && !(said.at(k) >= 0 && (k < this.final ? tape.at(k) === said.at(k) : this.counts(k, slot)))) k--;
    const known = k >= least;
    const word = known ? said.at(k) : NEUTRAL;
    if (word >= AUTO) return word;
    const quiet = known ? frame - k : frame + 1;
    if (quiet > SILENT || (quiet > HOLD && this.gone.has(this.plan.seats[slot]!))) return this.level(slot);
    return quiet <= HOLD ? word : NEUTRAL;
  }

  tick(now: number, to: number, read: (slot: number) => number, court: Court | null): Pass {
    if (to > this.timeline.head && !this.over) for (const s of this.mine) this.say(s, to, read(s));
    this.attend(now, court);
    return this.timeline.advance(Math.min(to, this.final + (this.mine.length || this.over ? FARTHEST : 0)), this.final);
  }

  vouch(now: number): void {
    this.solo = this.phase(now);
  }

  follow(now: number, court: Court | null): void {
    this.attend(now, court);
    if (!this.over) this.timeline.advance(this.final, this.final);
  }

  deafen(since: number, now: number): void {
    this.nap = { from: since, until: now + NAP };
  }

  private attend(now: number, court: Court | null): void {
    const present = this.watch(now);
    this.testify(present);
    if (court && !this.over) this.judge(present, court);
  }

  private say(slot: number, to: number, word: number): void {
    const said = this.said[slot]!;
    if (this.delay < 0) this.delay = this.ease();
    if (!said.end) for (let f = 0; f < this.delay; f++) said.put(f, NEUTRAL);
    const from = Math.max(said.end, this.final);
    const last = Math.max(said.at(from - 1), NEUTRAL);
    for (let f = from; f < to - 1; f++) said.put(f, f - from < HOLD ? last : NEUTRAL);
    for (let f = Math.max(from, to - 1); f < to + this.delay; f++) said.put(f, word);
  }

  private watch(now: number): number {
    if (now - this.looked > NAP) this.nap = { from: this.looked, until: now + NAP };
    this.looked = now;
    return this.phase(now < this.nap.until ? this.nap.from : now);
  }

  private testify(present: number): void {
    const seen = this.ruled.get(this.me) ?? [0, 0, 0, 0];
    for (const s of SEATS) {
      const owner = this.plan.seats[s]!;
      if (owner === this.me) continue;
      const due = Math.max(0, Math.floor(present - ([...this.near].some((n) => n !== owner) ? GRACE : SILENT)) + 1);
      const have = this.said[s]!.gap(this.final);
      for (let f = Math.max(seen[s]!, due); f < have; f++) this.timely[s]!.put(f, 1);
      seen[s] = Math.max(seen[s]!, have, due);
    }
    this.ruled.set(this.me, seen);
  }

  private judge(present: number, court: Court): void {
    const ahead = this.timeline.head + 30;
    while (this.final < ahead) {
      const words: number[] = [];
      for (const s of SEATS) {
        const w = this.rule(this.final, s, present, court);
        if (w < 0) return;
        words.push(w);
      }
      words.forEach((w, s) => this.tape[s]!.put(this.final, w));
      this.final++;
    }
  }

  private rule(frame: number, slot: number, present: number, court: Court): number {
    const owner = this.plan.seats[slot]!;
    if (owner === null || !this.plan.setup.slots[slot]) return this.key(frame, slot);
    const w = this.said[slot]!.at(frame);
    const proven = this.timely[slot]!.at(frame) === 1;
    if (w >= 0 && (proven || court.alone || (owner === this.me && frame < this.solo))) return w;
    if (frame >= present) return -1;
    if (this.gone.has(owner)) return this.guess(frame, slot);
    if (court.alone && present - frame <= GRACE) return -1;
    if (proven && present - frame < SILENT) return -1;
    for (const n of court.witnesses) if (n !== owner && (this.ruled.get(n)?.[slot] ?? 0) <= frame) return -1;
    return this.guess(frame, slot);
  }

  part(frame: number, judging: boolean): void {
    this.hops = judging ? 0 : 99;
    this.source = -1;
    this.progress.clear();
    const at = Math.min(frame, this.final);
    for (const t of this.tape) t.cut(at);
    if (at === this.final) return;
    this.final = at;
    this.timeline.cut(at);
  }

  write(w: Writer, to: number): void {
    const p = this.progress.get(to) ?? { final: 0, have: [0, 0, 0, 0], cursor: 0, fresh: false };
    w.hash(this.plan.id);
    w.time(this.zero);
    w.byte(this.hops);
    w.count(this.final);
    for (const s of SEATS) w.count(this.said[s]!.gap(this.final));
    const since = Math.max(p.final, this.final);
    const seen = this.ruled.get(this.me) ?? [0, 0, 0, 0];
    w.count(since);
    for (const s of SEATS) {
      const known = this.plan.seats[s] === this.me ? Math.max(...[...this.ruled.values()].map((r) => r[s]!)) : seen[s]!;
      const until = Math.max(since, Math.min(known, since + BULK));
      w.count(until);
      w.runs(since, until, (f) => Math.max(0, this.timely[s]!.at(f)));
    }
    const [check, hash] = this.timeline.lastHash;
    w.count(check);
    w.hash(hash);
    const behind = this.final - p.final;
    const from = behind > BULK ? Math.max(p.final, p.cursor >= this.final ? 0 : p.cursor) : Math.min(p.final, this.final);
    const until = Math.min(this.final, from + BULK);
    p.cursor = until;
    p.fresh = !p.fresh;
    this.progress.set(to, p);
    w.count(from);
    w.count(until);
    for (const s of SEATS) w.runs(from, until, (f) => this.tape[s]!.at(f));
    for (const s of SEATS) {
      const said = this.said[s]!;
      const owed = this.plan.seats[s] === to ? said.end : said.next(Math.max(p.have[s]!, this.final - GRACE * 2));
      const start = p.fresh ? said.next(Math.max(owed, said.end - SPOKEN)) : owed;
      const end = Math.min(said.gap(start), start + SPOKEN);
      w.count(start);
      w.count(end);
      w.runs(start, end, (f) => said.at(f));
    }
  }

  read(r: Reader, from: number, agreed: boolean, skew: number, now: number): void {
    const zero = r.time();
    const hops = r.byte();
    const final = r.count();
    const have = SEATS.map(() => r.count());
    const since = r.count();
    const ruled = this.ruled.get(from) ?? [0, 0, 0, 0];
    for (const s of SEATS) {
      const until = r.count();
      r.runs(since, until, (f, w) => w && this.timely[s]!.put(f, 1));
      ruled[s] = Math.max(ruled[s]!, until);
    }
    this.ruled.set(from, ruled);
    const checkAt = r.count();
    const check = r.hash();
    const start = r.count();
    const until = r.count();
    const { cursor, fresh } = this.progress.get(from) ?? { cursor: 0, fresh: false };
    this.progress.set(from, { final: agreed ? final : 0, have, cursor, fresh });
    for (const s of SEATS) r.runs(start, until, (f, w) => agreed && f >= this.final && this.tape[s]!.put(f, w));
    if (agreed) {
      this.final = Math.min(...this.tape.map((t) => t.gap(this.final)));
      if (this.hops) this.followClock(zero - skew, hops, from, now);
      const mine = this.timeline.hashes.get(checkAt);
      const upstream = hops < this.hops || !this.hops;
      if (upstream && mine !== undefined && mine !== check && checkAt > this.trusted) this.mend();
    }
    for (const s of SEATS) {
      const a = r.count();
      const b = r.count();
      r.runs(a, b, (f, w) => this.said[s]!.at(f) < 0 && this.said[s]!.put(f, w));
    }
    this.testify(this.watch(now));
  }

  private mend(): void {
    this.mended++;
    this.trusted = this.timeline.base;
    if (this.hops) this.part(0, false);
    else this.timeline.redo();
  }

  private followClock(target: number, hops: number, from: number, now: number): void {
    if (Number.isNaN(target)) return;
    const better = hops + 1 < this.hops || now - this.sourceAt > 1000;
    if (from !== this.source && !better) return;
    this.source = from;
    this.sourceAt = now;
    this.hops = hops + 1;
    const off = target - this.zero;
    this.zero += Math.abs(off) > 60 ? off : Math.max(-0.2, Math.min(0.2, off * 0.1));
  }
}

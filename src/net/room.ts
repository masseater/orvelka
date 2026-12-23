import { Bout, type BoutPlan, type Court } from "./bout.ts";
import { Reader, Writer } from "./bytes.ts";
import { Link } from "./link.ts";
import { type Line, extend, found, heir, latest, outranks, parting, readLine, soundLine, writeLine } from "./reign.ts";
import type { Slot } from "../sim/state.ts";
import { CREW, type Member, type Table, type Wish, admit, closeBout, dismiss, grant, hurry, openTable, sound, tardy, whole } from "./table.ts";
import type { Pass } from "./timeline.ts";
import type { Wire } from "./wire.ts";

const HEARS = { bout: 500, rest: 2500 };
const FAINT = { bout: 600, rest: 3000 };
const LOST = { bout: 1200, rest: 6000 };
const GONE = 8000;
const TURN = 250;
const RELAY = 300;
const AGAIN = 1000;
const PACE = { player: 12, spectator: 50, rest: 200 };
const LOADING = 20000;
const CLOSING = 5000;
const PATIENCE = 60000;
const AFTER = 2 ** 31 - 1;

export type Refusal = "rev" | "full";

interface Asked {
  n: number;
  wish: Wish;
}

type Hello = { k: "hello"; id: string; hops: number; rev: number; name: string; hands: readonly Slot[] };
type Ask = { k: "wish"; id: string; hops: number; asked: Asked[] };
type Claim = { k: "claim"; id: string; hops: number; line: Line };
type Note = Hello | Ask | Claim | { k: "no"; id: string; hops: number; why: Refusal } | { k: "table"; line: Line; at: number; table: Table } | { k: "bye" };

interface Mate {
  id: string;
  link: Link;
  seal: number;
  turn: number;
  told: number;
  sent: number;
}

interface Sign {
  pulse: number;
  at: number;
  hears: boolean;
}

export interface RoomOptions {
  rev: number;
  name: string;
  hands: readonly Slot[];
  opens: number;
  lead: (plan: BoutPlan) => number;
  delay: (room: Room) => number;
  now: () => number;
  date: () => number;
  random: () => number;
}

export class Room {
  readonly wire: Wire;
  readonly options: RoomOptions;
  table: Table | null = null;
  bout: Bout | null = null;
  refused: Refusal | null = null;
  changed: () => void = () => {};
  private line: Line | null = null;
  private reigning = false;
  private stale = false;
  private beat = 0;
  private beatAt: number;
  private wokenAt: number;
  private lapse: number;
  private rousedAt = Number.NaN;
  private toldAt = Number.NEGATIVE_INFINITY;
  private flock: ReadonlySet<number> = new Set();
  private readonly signs = new Map<number, Sign>();
  private readonly mates = new Map<string, Mate>();
  private readonly left = new Set<string>();
  private asked: Asked[] = [];
  private askedAt = Number.NEGATIVE_INFINITY;
  private asks = 0;
  private ready = 0;
  private settledAt = 0;
  private called = -1;
  private calledAt = 0;
  private overAt = 0;
  private readonly bornAt: number;

  constructor(wire: Wire, options: RoomOptions) {
    this.wire = wire;
    this.options = options;
    this.beatAt = this.wokenAt = this.bornAt = options.now();
    this.lapse = options.date() - options.now();
    if (!options.opens) this.open();
    wire.listen({
      join: (id) => this.join(id),
      leave: (id) => this.mates.delete(id) && this.changed(),
      fast: (id, bytes) => this.fast(id, bytes),
      sure: (id, text) => this.sure(id, text),
    });
  }

  private open(): void {
    this.table = openTable(this.wire.me, this.options.name, this.options.hands);
    this.line = found(this.no, Math.floor(this.options.now() / 1000) % 2 ** 31, Math.floor(this.options.random() * 2 ** 32));
    this.reigning = true;
    this.settle();
  }

  get me(): Member | undefined {
    return this.known(this.wire.me);
  }

  get no(): number {
    return this.me?.no ?? -1;
  }

  get host(): number {
    return this.line ? latest(this.line).host : -1;
  }

  get hosting(): boolean {
    return this.reigning;
  }

  get waiting(): boolean {
    return this.asked.length > 0;
  }

  get reigns(): number {
    return this.line ? this.line.at + this.line.reigns.length : 0;
  }

  get running(): boolean {
    return !!this.bout && !this.bout.over && this.bout.plan.id === this.table?.bout?.id;
  }

  get patience(): number {
    return this.table && tardy(this.table).length ? Math.max(0, this.settledAt + PATIENCE - this.options.now()) : Number.NaN;
  }

  private known(id: string): Member | undefined {
    return this.table?.members.find((m) => m.id === id);
  }

  member(no: number): Member | undefined {
    return this.table?.members.find((m) => m.no === no);
  }

  link(no: number): Link | undefined {
    const m = this.member(no);
    return m && this.mates.get(m.id)?.link;
  }

  private get pace(): "bout" | "rest" {
    return this.running && this.bout!.phase(this.options.now()) > 0 ? "bout" : "rest";
  }

  private get others(): Member[] {
    return this.table!.members.filter((m) => m.id !== this.wire.me);
  }

  quiet(no: number): number {
    return no === this.no ? 0 : this.options.now() - (this.signs.get(no)?.at ?? Number.NEGATIVE_INFINITY);
  }

  alive(no: number): boolean {
    return this.quiet(no) < LOST[this.pace];
  }

  parted(no: number): boolean {
    const m = this.member(no);
    return !m || this.left.has(m.id);
  }

  gone(no: number): boolean {
    const m = this.member(no);
    if (!m || this.parted(no)) return true;
    const quiet = this.quiet(no);
    return quiet > GONE || (quiet > LOST[this.pace] && !this.mates.has(m.id));
  }

  private send(to: string, note: Note): void {
    this.wire.sure(to, JSON.stringify(note));
  }

  private toHost(note: Hello | Ask | Claim, from = ""): void {
    const host = this.member(this.host);
    const direct = host && this.mates.get(host.id);
    if (direct && this.options.now() - direct.link.heard < LOST[this.pace]) return this.send(host.id, note);
    if (note.hops < 3) for (const id of this.mates.keys()) if (id !== from && id !== note.id) this.send(id, { ...note, hops: note.hops + 1 });
  }

  private join(id: string): void {
    const link = new Link();
    link.heard = this.options.now();
    this.left.delete(id);
    this.mates.set(id, { id, link, seal: 0, turn: 0, told: Number.NEGATIVE_INFINITY, sent: Number.NEGATIVE_INFINITY });
    if (!this.me) this.greetings(id);
  }

  private greetings(to: string): void {
    const { rev, name, hands } = this.options;
    this.send(to, { k: "hello", id: this.wire.me, hops: 0, rev, name, hands });
  }

  private sure(id: string, text: string): void {
    this.stir();
    let note: Note;
    try {
      note = JSON.parse(text) as Note;
    } catch {
      return;
    }
    const mate = this.mates.get(id);
    if (!mate || !note || typeof note !== "object") return;
    if (note.k === "table") this.adopt(mate, note);
    else if (note.k === "bye") this.farewell(id);
    else if (note.k === "no") this.turnedAway(note);
    else if (typeof note.id !== "string" || !whole(note.hops, 4)) return;
    else if (!this.reigning) {
      if (this.me) this.toHost(note, id);
    } else if (note.k === "hello") this.greet(note);
    else if (note.k === "wish") this.obey(note);
    else if (note.k === "claim" && soundLine(note.line)) this.weigh(note.line);
  }

  private farewell(id: string): void {
    this.left.add(id);
    const m = this.known(id);
    if (m?.no === this.host) this.beatAt = Number.NEGATIVE_INFINITY;
    this.changed();
  }

  private turnedAway(note: Note & { k: "no" }): void {
    if (note.id !== this.wire.me) {
      if (this.mates.has(note.id)) this.send(note.id, note);
      return;
    }
    if (this.table) return;
    this.refused = note.why === "full" ? "full" : "rev";
    this.changed();
  }

  private greet(note: Hello): void {
    const t = this.table!;
    const refuse = (why: Refusal): void => {
      const to = this.mates.has(note.id) ? [note.id] : [...this.mates.keys()];
      for (const id of to) this.send(id, { k: "no", id: note.id, hops: 0, why });
    };
    if (note.rev !== this.options.rev) return refuse("rev");
    const mate = this.mates.get(note.id);
    if (this.known(note.id)) return mate && this.tell(mate);
    if (t.members.length >= CREW) return refuse("full");
    admit(t, note.id, note.name, note.hands);
    this.publish();
  }

  private tell(m: Mate): void {
    const now = this.options.now();
    const t = this.table!;
    m.told = now;
    const start = t.start !== null && this.bout?.plan.id === t.bout?.id ? this.bout!.zero : t.start;
    this.send(m.id, { k: "table", line: this.line!, at: now, table: { ...t, start } });
  }

  private publish(): void {
    const { bout } = this.table!;
    if (bout && bout.id !== this.called) {
      this.called = bout.id;
      this.calledAt = this.options.now();
    }
    this.table!.turn++;
    for (const m of this.mates.values()) this.tell(m);
    this.settle();
  }

  private adopt(mate: Mate, note: Note & { k: "table" }): void {
    const { line, table, at } = note;
    if (!sound(table) || !soundLine(line) || !Number.isFinite(at)) return;
    if (!this.weigh(line) && (this.reigning || latest(line).seal !== latest(this.line!).seal)) return;
    if (!this.stale && this.table && table.turn <= this.table.turn) return;
    if (table.start !== null) table.start -= Number.isNaN(mate.link.skew) ? at - this.options.now() : mate.link.skew;
    this.table = table;
    this.stale = false;
    this.beatAt = this.options.now();
    const heard = this.me?.heard ?? 0;
    this.asks = Math.max(this.asks, heard);
    this.asked = this.asked.filter((a) => a.n > heard);
    this.settle();
  }

  private weigh(line: Line): boolean {
    const now = this.options.now();
    const claim = this.line && heir(line, this.line);
    if (claim && this.reigning && now - this.beatAt < FAINT.bout) this.reign(1 + this.flock.size);
    else if (claim && !this.reigning && claim.host !== this.host && now - this.beatAt < HEARS[this.pace]) {
      if (now - this.toldAt > RELAY) {
        this.toldAt = now;
        this.toHost({ k: "claim", id: this.wire.me, hops: 0, line });
      }
      return false;
    }
    if (this.line && !outranks(line, this.line)) return false;
    this.heed(line);
    return true;
  }

  private heed(line: Line): void {
    if (this.line) this.bout?.part(parting(this.line, line, this.bout.plan.serial), false);
    this.line = line;
    this.reigning = false;
    this.stale = true;
    this.beat = 0;
    this.beatAt = this.options.now();
    for (const s of this.signs.values()) s.hears = false;
  }

  private reign(weight: number): void {
    const t = this.table!;
    const from = this.bout?.plan.serial === t.serial ? this.bout.final : t.bout ? 0 : AFTER;
    this.line = extend(this.line!, { host: this.no, weight, serial: t.serial, from });
    for (const s of this.signs.values()) s.hears = false;
    this.flock = new Set();
  }

  private settle(): void {
    const t = this.table!;
    const now = this.options.now();
    this.settledAt = now;
    for (const m of t.members) if (!this.signs.has(m.no)) this.signs.set(m.no, { pulse: 0, at: now, hears: false });
    const plan = t.bout;
    if (this.bout && ![plan?.id, t.last?.bout].includes(this.bout.plan.id)) this.bout = null;
    if (plan && t.start !== null && this.no >= 0 && (this.bout?.plan.id !== plan.id || this.bout.me !== this.no)) {
      this.bout = new Bout(plan, this.no, this.reigning, t.start, () => this.options.delay(this));
      this.overAt = 0;
    }
    this.changed();
  }

  wish(wish: Wish): void {
    this.asked.push({ n: ++this.asks, wish });
    this.ask();
  }

  loaded(bout: number): void {
    this.ready = bout;
    this.report();
  }

  private ask(): void {
    if (!this.asked.length || !this.me) return;
    this.askedAt = this.options.now();
    const note: Ask = { k: "wish", id: this.wire.me, hops: 0, asked: this.asked };
    if (!this.reigning) return this.toHost(note);
    this.asked = [];
    this.obey(note);
  }

  private obey(note: Ask): void {
    const t = this.table!;
    const m = this.known(note.id);
    if (!m || !Array.isArray(note.asked)) return;
    let news = false;
    for (const a of note.asked) {
      if (!a || !whole(a.n, 2 ** 31) || a.n <= m.heard || !a.wish || typeof a.wish !== "object") continue;
      m.heard = a.n;
      news = true;
      grant(t, m, a.wish, this.host, this.options.random);
    }
    if (news) this.publish();
  }

  private report(): void {
    const b = this.table?.bout;
    const no = this.no;
    if (!b || no < 0) return;
    const insist = (wish: Wish): void => {
      if (!this.asked.some((a) => a.wish.do === wish.do)) this.wish(wish);
    };
    if (this.ready === b.id && !this.table!.loaded.includes(no)) insist({ do: "loaded", bout: b.id });
    if (this.bout?.over && this.bout.plan.id === b.id && !this.table!.done.some((d) => d.no === no)) insist({ do: "done", verdict: this.bout.verdict() });
  }

  private court(now: number): Court | null {
    if (!this.reigning || this.bout!.plan.serial !== this.table!.serial) return null;
    const seal = latest(this.line!).seal;
    const witnesses = new Set([this.no]);
    let sitting = false;
    for (const m of this.mates.values()) {
      const no = this.known(m.id)?.no;
      const quiet = now - m.link.heard;
      if (no === undefined || quiet > LOST.bout) continue;
      witnesses.add(no);
      sitting ||= quiet < HEARS.bout && m.seal === seal;
    }
    if (sitting) return { witnesses, alone: false };
    const living = this.others.filter((m) => !this.gone(m.no));
    const alone = !living.length || (living.length === 1 && !this.alive(living[0]!.no));
    return alone ? { witnesses, alone } : null;
  }

  play(to: number, read: (slot: number) => number): Pass {
    const now = this.options.now();
    return this.bout!.tick(now, to, read, this.court(now));
  }

  private stir(): void {
    const lapse = this.options.date() - this.options.now();
    if (lapse - this.lapse > LOST.bout) this.rouse();
    this.lapse = lapse;
  }

  private rouse(): void {
    this.rousedAt = this.options.now();
    if (this.reigning) this.reign(0);
    else this.beatAt = this.rousedAt;
  }

  tick(): void {
    const now = this.options.now();
    const nap = now - this.wokenAt;
    this.stir();
    if (nap > LOST[this.pace]) {
      this.rouse();
      for (const s of this.signs.values()) s.at = Math.min(now, s.at + nap);
    }
    this.wokenAt = now;
    if (!this.table && now - this.bornAt > this.options.opens) this.open();
    if (!this.me) {
      if (now - this.askedAt > AGAIN * 2) {
        this.askedAt = now;
        for (const id of this.mates.keys()) this.greetings(id);
      }
    } else {
      if (this.bout) this.bout.gone = new Set(this.bout.plan.seats.filter((n) => n !== null && n !== this.no && this.gone(n)) as number[]);
      if (this.reigning) this.keep(now);
      else this.succeed(now);
      this.report();
      if (now - this.askedAt > AGAIN) this.ask();
      this.pass(now);
    }
    for (const m of this.mates.values()) this.beatTo(m, now);
  }

  private pass(now: number): void {
    if (this.stale) return;
    const seal = latest(this.line!).seal;
    const t = this.table!;
    for (const m of this.mates.values()) {
      if (now - Math.max(m.told, this.settledAt) < RELAY) continue;
      if (m.seal === seal ? m.turn < t.turn : m.seal === 0 && this.known(m.id)) this.tell(m);
    }
  }

  private keep(now: number): void {
    const t = this.table!;
    this.beat++;
    this.beatAt = now;
    const faint = FAINT[this.pace];
    const flock = new Set(this.others.filter((m) => this.quiet(m.no) < faint && this.signs.get(m.no)!.hears).map((m) => m.no));
    const strayed = [...this.flock].some((no) => !flock.has(no) && !this.parted(no));
    this.flock = flock;
    if (strayed) this.reign(1 + flock.size);
    this.launch(now);
    this.conclude(now);
    if (this.patience === 0) {
      hurry(t, this.options.random);
      this.publish();
    }
    if (this.others.filter((m) => this.gone(m.no) && dismiss(t, m.no, this.options.random)).length) this.publish();
  }

  private awaited(answered: readonly number[]): boolean {
    return this.table!.bout!.seats.some((n) => n !== null && this.alive(n) && !answered.includes(n));
  }

  private launch(now: number): void {
    const t = this.table!;
    if (!t.bout || t.start !== null || !t.loaded.length) return;
    if (this.awaited(t.loaded) && now - this.calledAt < LOADING) return;
    t.start = now + this.options.lead(t.bout);
    this.publish();
  }

  private conclude(now: number): void {
    const t = this.table!;
    if (!t.bout) return;
    if (t.dropped.length && t.bout.seats.every((n) => n === null || t.dropped.includes(n) || this.gone(n))) {
      closeBout(t, null, this.options.random);
      return this.publish();
    }
    if (!this.bout?.over || this.bout.plan.id !== t.bout.id) return;
    this.overAt ||= now;
    if (this.awaited(t.done.map((d) => d.no)) && now - this.overAt < CLOSING) return;
    closeBout(t, this.bout.verdict(), this.options.random);
    this.publish();
  }

  private succeed(now: number): void {
    const lost = LOST[this.pace];
    const silent = now - this.beatAt;
    if (silent < (this.stale ? lost * 4 : lost)) return;
    const near = this.others.filter((m) => this.quiet(m.no) < lost && !this.parted(m.no));
    if (near.some((m) => this.signs.get(m.no)!.hears)) return;
    if (!near.length && this.others.filter((m) => !this.gone(m.no)).length > 1) return;
    const seated = (no: number): boolean => (this.table!.bout?.seats ?? this.table!.seats.map((q) => q.no)).includes(no);
    const rank = near.filter((m) => (seated(m.no) === seated(this.no) ? m.no < this.no : seated(m.no))).length;
    if (silent < lost + rank * TURN) return;
    const closed = !!this.bout && this.bout.plan.id !== this.table!.bout?.id;
    if (near.some((m) => this.link(m.no) && now - this.link(m.no)!.heard < lost && this.bout && this.bout.final + (closed ? 0 : 60) < this.bout.finalOf(m.no))) return;
    this.reign(near.length + Number(Number.isNaN(this.rousedAt) && !(closed && !this.bout!.over)));
    this.reigning = true;
    this.stale = false;
    this.beat = 0;
    this.calledAt = now;
    this.bout?.part(this.bout.final, true);
    this.publish();
    this.ask();
  }

  private beatTo(m: Mate, now: number): void {
    const to = this.known(m.id)?.no;
    const seats = this.bout && this.table?.bout?.id === this.bout.plan.id ? this.bout.plan.seats : null;
    const pace = !seats ? PACE.rest : seats.includes(this.no) && seats.includes(to!) ? PACE.player : PACE.spectator;
    if (now - m.sent < pace) return;
    m.sent = now;
    const w = new Writer();
    m.link.write(w, now);
    if (!this.me) {
      w.byte(0);
      return this.wire.fast(m.id, w.done());
    }
    const { seal } = latest(this.line!);
    w.byte(m.seal === seal ? 1 : 2);
    w.hash(seal);
    if (m.seal !== seal) writeLine(w, this.line!);
    w.count(this.stale ? 0 : this.table!.turn);
    w.count(this.beat);
    const signs = this.others.filter((x) => this.quiet(x.no) < 2000).map((x) => ({ no: x.no, ...this.signs.get(x.no)! }));
    signs.push({ no: this.no, pulse: Math.floor(now / 100) % 2 ** 27, at: now, hears: this.reigning || now - this.beatAt < HEARS[this.pace] });
    w.byte(signs.length);
    for (const s of signs) {
      w.count(s.no);
      w.count(s.pulse * 2 + Number(s.hears));
    }
    if (this.bout && to !== undefined) this.bout.write(w, to);
    this.wire.fast(m.id, w.done());
  }

  private fast(id: string, bytes: Uint8Array): void {
    const m = this.mates.get(id);
    if (!m) return;
    try {
      this.hear(m, new Reader(bytes));
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
    }
  }

  private hear(m: Mate, r: Reader): void {
    this.stir();
    const now = this.options.now();
    m.link.read(r, now);
    const kind = r.byte();
    m.seal = kind ? r.hash() : 0;
    const line = kind === 2 ? readLine(r) : null;
    m.turn = kind ? r.count() : 0;
    if (!kind || !this.me) return;
    if (line) this.weigh(line);
    const agreed = m.seal === latest(this.line!).seal;
    const beat = r.count();
    if (agreed && !this.reigning && beat > this.beat) {
      this.beat = beat;
      this.beatAt = now;
      if (now - this.rousedAt > LOST.bout) this.rousedAt = Number.NaN;
    }
    const from = this.known(m.id)?.no;
    for (let n = r.byte(); n > 0; n--) {
      const no = r.count();
      const v = r.count();
      const pulse = v >>> 1;
      const old = this.signs.get(no);
      if (no === this.no || (no !== from && old && pulse <= old.pulse)) continue;
      this.signs.set(no, { pulse, at: now, hears: agreed && (v & 1) === 1 });
    }
    if (from !== undefined && this.bout && r.left && r.hash() === this.bout.plan.id) this.bout.read(r, from, agreed, m.link.skew, now);
  }

  quit(): void {
    for (const id of this.mates.keys()) this.send(id, { k: "bye" });
    this.wire.close();
  }
}

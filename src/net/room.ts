import { Bout, type BoutPlan, type Court, GRACE } from "./bout.ts";
import { Reader, Writer } from "./bytes.ts";
import { Link } from "./link.ts";
import { type Line, extend, found, heaviest, latest, outranks, parting, prolongs, readLine, soundLine, writeLine } from "./reign.ts";
import type { Slot } from "../sim/state.ts";
import { CREW, type Member, type Table, type Wish, admit, agree, closeBout, dismiss, grant, hurry, openTable, sound, tardy, whole } from "./table.ts";
import type { Pass } from "./timeline.ts";
import type { Probe, Wire } from "./wire.ts";

const DOUBT = { bout: 200, rest: 2500 };
const HEARS = { bout: 500, rest: 2500 };
const FAINT = { bout: 600, rest: 3000 };
const LOST = { bout: 1200, rest: 6000 };
const GONE = 8000;
const TURN = 250;
const LATE = 3600;
const RELAY = 300;
const SWIFT = 600;
const AGAIN = 1000;
const HEFT = { player: [16, 256], spectator: [1, 2] } as const;
const SLACK = 60;
const PACE = { player: 12, spectator: 50, rest: 200 };
const LOADING = 20000;
const CLOSING = 5000;
const PATIENCE = 60000;
const AFTER = 2 ** 31 - 1;

type Refusal = "full" | { rev: number };

interface Asked {
  n: number;
  wish: Wish;
}

type Hello = { k: "hello"; id: string; hops: number; rev: number; name: string; hands: readonly Slot[] };
type Ask = { k: "wish"; id: string; hops: number; asked: Asked[] };
type Claim = { k: "claim"; id: string; hops: number; line: Line };
type Note = Hello | Ask | Claim | { k: "no"; id: string; hops: number; why: Refusal } | { k: "table"; rev: number; line: Line; at: number; table: Table } | { k: "bye" };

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
  beat: number;
}

interface Absence {
  at: number;
  serial: number;
  silent: boolean;
  proof: boolean | null;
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
  private line: Line | null = null;
  private reigning = false;
  private stale = false;
  private beat = 0;
  private since = 0;
  private beatAt: number;
  private wokenAt: number;
  private lapse: number;
  private rousedAt = Number.NaN;
  private toldAt = Number.NEGATIVE_INFINITY;
  private probe: Probe | null = null;
  private probedAt = 0;
  private readonly absent = new Map<number, Absence>();
  private flock: readonly number[] = [];
  private vowed = false;
  private poll = { at: Number.NaN, beat: 0 };
  private backedAt = 0;
  private beating = false;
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
      leave: (id) => void this.mates.delete(id),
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

  private get sole(): boolean {
    const { length } = this.others.filter((m) => !this.gone(m.no));
    return !length || (length < 2 && !!this.online);
  }

  get online(): boolean | null {
    return this.probe?.alive ?? null;
  }

  private seated(no: number): boolean {
    const { bout, seats } = this.table!;
    return (bout?.seats ?? seats.map((q) => q.no)).includes(no);
  }

  private get proof(): boolean | null {
    const proofs = [...this.absent.values()].map((a) => a.proof);
    return proofs.includes(false) ? false : proofs.includes(null) || !proofs.length ? null : true;
  }

  private ponder(now: number): void {
    const { absent } = this;
    const { serial, bout } = this.table!;
    const due = this.others.filter((m) => !this.parted(m.no)).map((m) => m.no);
    const away = new Map(due.map((no) => [no, this.quiet(no) > DOUBT[this.pace]] as const).filter(([no, silent]) => silent || !this.signs.get(no)!.hears));
    for (const [no, a] of absent) if (!away.has(no) && (this.member(no) || a.serial !== serial)) absent.delete(no);
    const fresh = [...away].filter(([no, silent]) => !absent.has(no) || (silent && !absent.get(no)!.silent));
    for (const [no, silent] of fresh) absent.set(no, { at: now, serial, silent, proof: null });
    if (!bout || !away.size) this.probe = null;
    else if (!this.probe || fresh.length) this.inquire(now);
    for (const a of absent.values()) a.proof ??= this.online ?? (this.probe && now - a.at >= SWIFT ? false : null);
  }

  private inquire(now: number): void {
    if (this.online !== null || !this.probe) this.probedAt = now;
    this.probe = this.wire.probe();
  }

  private worth(near: readonly number[]): number {
    const proven = this.proof ?? near.length > 0;
    const heft = (no: number): number => HEFT[this.seated(no) ? "player" : "spectator"][Number(proven) as 0 | 1];
    const short = this.closed && !this.bout!.over;
    return near.reduce((sum, no) => sum + heft(no), short || !Number.isNaN(this.rousedAt) ? 0 : heft(this.no));
  }

  private get near(): Member[] {
    return this.others.filter((m) => this.alive(m.no) && !this.parted(m.no));
  }

  private get adrift(): boolean {
    return !this.near.length && this.others.some((m) => !this.gone(m.no));
  }

  private get closed(): boolean {
    return !!this.bout && this.bout.plan.id !== this.table!.bout?.id;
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
  }

  private turnedAway(note: Note & { k: "no" }): void {
    if (note.id !== this.wire.me) {
      if (this.mates.has(note.id)) this.send(note.id, note);
      return;
    }
    if (this.me) return;
    this.refused = note.why === "full" ? "full" : { rev: Number(note.why?.rev) };
  }

  private greet(note: Hello): void {
    const t = this.table!;
    const refuse = (why: Refusal): void => {
      const to = this.mates.has(note.id) ? [note.id] : [...this.mates.keys()];
      for (const id of to) this.send(id, { k: "no", id: note.id, hops: 0, why });
    };
    if (note.rev !== this.options.rev) return refuse({ rev: this.options.rev });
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
    this.send(m.id, { k: "table", rev: this.options.rev, line: this.line!, at: now, table: { ...t, start } });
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
    const { rev, line, table, at } = note;
    if (rev !== this.options.rev || !sound(table) || !soundLine(line) || !Number.isFinite(at)) return;
    if (!this.weigh(line, mate.id) && (this.reigning || latest(line).seal !== latest(this.line!).seal)) return;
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

  private weigh(line: Line, from = ""): boolean {
    if (this.line && (!outranks(line, this.line) || !this.yields(line, from))) return false;
    this.heed(line);
    return true;
  }

  private clash(rev: number, crew: number): void {
    const own = this.table?.members.length ?? 0;
    if (own > 1 || (own && crew < 2 && rev > this.options.rev)) return;
    this.refused = { rev };
    this.reigning = false;
    this.table = this.line = this.bout = null;
  }

  private yields(line: Line, from: string): boolean {
    if (!this.me || !this.member(this.host)) return true;
    const now = this.options.now();
    if (!this.reigning && this.host !== this.no && now - this.beatAt < LOST[this.pace]) {
      if ([latest(line).host, this.known(from)?.no].includes(this.host)) return true;
      if (now - this.toldAt > RELAY) {
        this.toldAt = now;
        this.toHost({ k: "claim", id: this.wire.me, hops: 0, line });
      }
      return false;
    }
    const cost = this.place - parting(this.line!, line, this.table!.serial);
    if (!this.reigning) return cost <= SLACK;
    return (!!this.table!.bout && cost <= GRACE && (!this.proof || heaviest(line, this.line!) >= HEFT.player[1])) || this.outvoted(line, now);
  }

  private outvoted(line: Line, now: number): boolean {
    const wait = LOST[this.pace];
    if (!(now - this.poll.at < wait * 2)) this.poll = { at: now, beat: this.beat + 1 };
    const own = [0, ...this.line!.reigns.map((r) => r.seal)];
    const due = this.others.filter((m) => !this.gone(m.no) && own.includes(this.mates.get(m.id)?.seal ?? 0)).map((m) => m.no);
    const answer = this.claim(due.filter((no) => this.signs.get(no)!.hears && this.signs.get(no)!.beat >= this.poll.beat));
    if (outranks(answer, line)) {
      this.reign(answer);
      return false;
    }
    return now - this.poll.at >= wait || !outranks(this.claim(due), line);
  }

  private heed(line: Line): void {
    if (this.line) this.bout?.part(Math.max(0, parting(this.line, line, this.bout.plan.serial)), false);
    this.stale ||= !this.line || !prolongs(line, this.line);
    this.line = line;
    this.reigning = false;
    this.beat = this.since = 0;
    this.beatAt = this.options.now();
    this.probe = null;
    this.absent.clear();
    this.poll.at = Number.NaN;
    for (const s of this.signs.values()) s.hears = false;
  }

  private get place(): number {
    const t = this.table!;
    return this.bout?.plan.serial === t.serial ? this.bout.final : t.bout ? 0 : AFTER;
  }

  private claim(near: readonly number[]): Line {
    return extend(this.line!, { host: this.no, weight: this.worth(near), serial: this.table!.serial, from: this.place });
  }

  private reign(line: Line): void {
    this.line = line;
    this.poll.at = Number.NaN;
    for (const s of this.signs.values()) s.hears = false;
    this.flock = [];
  }

  private settle(): void {
    const t = this.table!;
    const now = this.options.now();
    this.settledAt = now;
    for (const m of t.members) if (!this.signs.has(m.no)) this.signs.set(m.no, { pulse: 0, at: now, hears: false, beat: 0 });
    const plan = t.bout;
    if (this.bout && ![plan?.id, t.last?.bout].includes(this.bout.plan.id)) this.bout = null;
    if (plan && t.start !== null && this.no >= 0 && (this.bout?.plan.id !== plan.id || this.bout.me !== this.no)) {
      this.bout = new Bout(plan, this.no, this.reigning, t.start, () => this.options.delay(this));
      this.overAt = 0;
    }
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
      if (a.wish.do !== "done" || a.wish.seal === latest(this.line!).seal) grant(t, m, a.wish, this.host, this.options.random);
    }
    if (news) this.publish();
  }

  private report(): void {
    const b = this.table?.bout;
    const no = this.no;
    if (!b || no < 0) return;
    const insist = (wish: Wish): void => {
      const said = this.asked.find((a) => a.wish.do === wish.do);
      if (said && JSON.stringify(said.wish) === JSON.stringify(wish)) return;
      this.asked = this.asked.filter((a) => a !== said);
      this.wish(wish);
    };
    if (this.ready === b.id && !this.table!.loaded.includes(no)) insist({ do: "loaded", bout: b.id });
    const verdict = this.bout?.over && this.bout.plan.id === b.id ? this.bout.verdict() : null;
    if (!verdict) this.asked = this.asked.filter((a) => a.wish.do !== "done");
    else if (!this.table!.done.some((d) => d.no === no && agree(d.verdict, verdict))) insist({ do: "done", verdict, seal: latest(this.line!).seal });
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
      sitting ||= quiet < HEARS.bout && m.seal === seal && this.signs.get(no)!.hears;
    }
    if (sitting) return { witnesses, alone: false };
    const alone = this.sole && now - this.backedAt > LOST.bout;
    return alone ? { witnesses, alone } : null;
  }

  play(to: number, read: (slot: number) => number): Pass {
    const now = this.options.now();
    if (this.reigning && this.online && !this.flock.some((no) => this.seated(no))) this.bout!.vouch(now);
    return this.bout!.tick(now, to, read, this.court(now));
  }

  follow(): void {
    const now = this.options.now();
    this.bout!.follow(now, this.court(now));
  }

  private stir(): void {
    const now = this.options.now();
    const lapse = this.options.date() - now;
    const nap = now - this.wokenAt;
    if (nap > LOST[this.pace]) {
      this.wokenAt = now;
      for (const s of this.signs.values()) s.at = Math.min(now, s.at + nap);
      this.rouse();
    } else if (lapse - this.lapse > LOST.bout) this.rouse();
    this.lapse = lapse;
  }

  private rouse(): void {
    this.rousedAt = this.options.now();
    this.since = this.beat + 1;
    this.flock = [];
    for (const s of this.signs.values()) s.hears = false;
    if (!this.reigning) this.beatAt = this.rousedAt;
  }

  tick(): void {
    const now = this.options.now();
    this.stir();
    this.wokenAt = now;
    if (!this.table && !this.refused && now - this.bornAt > this.options.opens) this.open();
    if (!this.me) {
      if (now - this.askedAt > AGAIN * 2) {
        this.askedAt = now;
        for (const id of this.mates.keys()) this.greetings(id);
      }
    } else {
      this.ponder(now);
      if (this.bout) {
        const rest = this.bout.plan.seats.filter((n): n is number => n !== null && n !== this.no);
        this.bout.gone = new Set(rest.filter((n) => this.gone(n)));
        const cut = !!this.probe && !this.online;
        this.bout.near = new Set(cut ? [] : rest.filter((n) => this.alive(n)));
        if (cut && this.adrift) this.bout.deafen(now - Math.min(...this.others.map((m) => this.quiet(m.no))), now);
      }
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
    this.beatAt = now;
    const near = this.others.filter((m) => this.quiet(m.no) < FAINT[this.pace]).map((m) => m.no);
    this.beating = near.length > 0 || now - this.backedAt < LOST[this.pace] || this.sole;
    if (this.beating) this.beat++;
    this.flock = near.filter((no) => this.signs.get(no)!.hears);
    if (this.flock.length) {
      this.backedAt = Math.max(...this.flock.map((no) => this.signs.get(no)!.at));
      this.rousedAt = Number.NaN;
    }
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
    const verdict = this.bout.verdict();
    if (this.awaited(t.done.filter((d) => agree(d.verdict, verdict)).map((d) => d.no)) && now - this.overAt < CLOSING) return;
    closeBout(t, verdict, this.options.random);
    this.publish();
  }

  private ripe(now: number): boolean {
    const { near, bout } = this;
    const lost = LOST[this.pace];
    const ahead = (m: Member): boolean => !!bout && now - (this.link(m.no)?.heard ?? Number.NEGATIVE_INFINITY) < lost && bout.final < bout.finalOf(m.no);
    const before = (m: Member): boolean => m.no !== this.host && (this.seated(m.no) === this.seated(this.no) ? m.no < this.no : this.seated(m.no));
    return now - this.beatAt >= lost + (this.stale ? LATE : 0) + near.filter(before).length * TURN && !near.some(ahead);
  }

  private succeed(now: number): void {
    const ripe = this.ripe(now);
    if (ripe && !this.vowed && this.probe) this.inquire(now);
    this.vowed = ripe;
    if (!ripe || (this.probe?.alive === null && now - this.probedAt < SWIFT) || (this.adrift && !this.online)) return;
    this.vowed = false;
    this.reign(this.claim([]));
    this.backedAt = this.near.length ? now : this.beatAt;
    this.reigning = true;
    this.stale = false;
    this.beat = this.since = 0;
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
    if (m.seal !== seal) {
      w.hash(this.options.rev);
      w.byte(this.table!.members.length);
      writeLine(w, this.line!);
    }
    w.hash(seal);
    w.count(this.stale ? 0 : this.table!.turn);
    w.count(this.beat);
    const signs = this.others.filter((x) => this.quiet(x.no) < 2000).map((x) => ({ no: x.no, ...this.signs.get(x.no)! }));
    signs.push({ no: this.no, pulse: Math.floor(now / 100) % 2 ** 27, at: now, beat: this.beat, hears: this.reigning ? this.beating : this.host !== this.no && now - this.beatAt < HEARS[this.pace] });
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
    const fresh = m.link.read(r, now);
    const kind = r.byte();
    const rev = kind === 2 ? r.hash() : this.options.rev;
    const crew = kind === 2 ? r.byte() : 0;
    if (rev !== this.options.rev) return this.clash(rev, crew);
    const line = kind === 2 ? readLine(r) : null;
    const seal = kind ? r.hash() : 0;
    const turn = kind ? r.count() : 0;
    if (fresh) Object.assign(m, { seal, turn });
    if (!kind || !this.me) return;
    if (fresh && line) this.weigh(line, m.id);
    const agreed = seal === latest(this.line!).seal;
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
      if (no === this.no || (no === from ? !fresh : old && pulse <= old.pulse)) continue;
      this.signs.set(no, { pulse, at: now, hears: agreed && beat >= this.since && (v & 1) === 1, beat });
    }
    if (from !== undefined && this.bout && r.left && r.hash() === this.bout.plan.id) this.bout.read(r, from, agreed, m.link.skew, now);
  }

  quit(): void {
    for (const id of this.mates.keys()) this.send(id, { k: "bye" });
    this.wire.close();
  }
}

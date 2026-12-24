import { type BoutPlan, STEP } from "../net/bout.ts";
import type { Side } from "../net/exits.ts";
import { Room } from "../net/room.ts";
import { type Member, type Wish, seatIn } from "../net/table.ts";
import { SEATS } from "../net/timeline.ts";
import { Voyage } from "../net/voyage.ts";
import type { Span } from "../net/wire.ts";
import type { Slot } from "../sim/state.ts";
import type { Lamp } from "../ui/online.ts";
import { OPENING } from "../view/staging.ts";

const RELAYS = 6000;
const SEARCH = 12000;
const LEAD = 900;
export const SLOWEST = 4;
const BACK = 600;

export interface Crossing {
  code: string;
  founder: boolean;
  opens: number;
  name: string;
  hands: readonly Slot[];
  delay: number;
  rev: number;
  reach: (code: string, founder: boolean) => Promise<Span>;
  shift: (rev: number) => Promise<boolean>;
  now: () => number;
  date: () => number;
  random: () => number;
}

export type Stage = "reaching" | "failed" | "seeking" | "refused" | "in";
export type Trouble = "relay" | "direct" | "nobody" | Side;
export interface News {
  what: "join" | "back" | "lost" | "left";
  name: string;
}

type Whereabouts = "here" | "lost" | "left";

export const nameOf = (m: Member, hand = -1): string => `${m.name || `ゲスト${m.no}`}${hand >= 0 && m.hands.length > 1 ? ` ${hand + 1}P` : ""}`;

const ahead = (room: Room, no: number): number => {
  const link = room.link(no);
  return link ? (link.oneWay + link.sway) / STEP : Number.NaN;
};

export const brief = (plan: BoutPlan): boolean => plan.serial > 1;
const lead = (plan: BoutPlan): number => LEAD + (brief(plan) ? OPENING.brief : OPENING.full) * STEP;

export function fairDelay(room: Room): number {
  const t = room.table!;
  const far = (t.bout?.seats ?? t.seats.map((q) => q.no)).flatMap((no) => (no === null || no === room.no ? [] : [ahead(room, no)]));
  if (!far.length) return 0;
  const most = Math.max(...far);
  return Number.isNaN(most) ? SLOWEST : Math.max(1, Math.min(SLOWEST, Math.ceil(most) + 1));
}

export class Party {
  readonly code: string;
  readonly hands: Slot[];
  room: Room | null = null;
  voyage: Voyage | null = null;
  private readonly crossing: Crossing;
  private span: Span | null = null;
  private failed = false;
  private closed = false;
  private shifting: boolean | null = null;
  private since = 0;
  private aboard = -1;
  private resting = false;
  private missed: number | null | undefined = undefined;
  strayed = false;
  private readonly met = new Map<string, { name: string; at: Whereabouts }>();

  constructor(crossing: Crossing) {
    this.crossing = crossing;
    this.code = crossing.code;
    this.hands = crossing.hands.map((h) => ({ ...h }));
    crossing.reach(crossing.code, crossing.founder).then((span) => this.moor(span), (e: unknown) => {
      console.warn(e);
      this.failed = true;
    });
  }

  private moor(span: Span): void {
    if (this.closed) return span.close();
    const { rev, name, opens, delay, now, date, random } = this.crossing;
    this.span = span;
    this.since = now();
    this.room = new Room(span, { rev, name, hands: this.hands, opens, lead, delay: (room) => delay || fairDelay(room), now, date, random });
  }

  get stage(): Stage {
    const { room } = this;
    if (!room) return this.failed ? "failed" : "reaching";
    return room.me ? "in" : !room.refused ? "seeking" : this.shifting ? "reaching" : "refused";
  }

  get trouble(): Trouble | null {
    const { span, room, stage } = this;
    if (!span || !room) return null;
    const waited = this.crossing.now() - this.since;
    if (waited > RELAYS && !span.relays.open) return "relay";
    const roundabout = room.table?.members.filter((m) => m.no !== room.no && !room.link(m.no)).length ?? 0;
    if (span.unmet > roundabout) return span.blame ?? "direct";
    return stage === "seeking" && waited > SEARCH && !this.sighted ? "nobody" : null;
  }

  get sighted(): boolean {
    return !!this.span?.sighted;
  }

  get state(): string {
    const { room } = this;
    return [this.stage, this.trouble, this.sighted, this.grace, room?.table?.turn, room?.waiting, room?.hosting, ...(room?.table?.members ?? []).map((m) => `${m.no}:${this.bars(m.no)}`)].join();
  }

  get grace(): number {
    return Math.ceil((this.room?.patience ?? Number.NaN) / 1000);
  }

  get soon(): string {
    return this.grace >= 0 ? `あと${this.grace}秒` : "";
  }

  get heading(): string {
    if (this.stage !== "in") return "";
    return (!this.ready && this.soon) || `${this.room!.table!.members.length}人`;
  }

  found(): void {
    if (this.room) this.room.options.opens = 0;
  }

  bars(no: number): number {
    const { room } = this;
    if (!room || no === room.no) return 3;
    if (!room.alive(no)) return 0;
    const far = ahead(room, no);
    return far <= 2.5 ? 3 : far <= 4.5 ? 2 : 1;
  }

  wish(w: Wish): void {
    if (w.do === "pick") this.hands[w.hand] = { ...w.pick };
    this.room!.wish(w);
  }

  rest(): void {
    this.resting = true;
  }

  get free(): boolean {
    return this.stage === "in" && !this.ready && !this.playing;
  }

  hold(hands: readonly Slot[]): void {
    hands.forEach((pick, hand) => {
      const { machine, burst } = this.hands[hand]!;
      if (machine !== pick.machine || burst !== pick.burst) this.wish({ do: "pick", hand, pick });
    });
  }

  names(plan: BoutPlan, here = false): Record<number, string> {
    return Object.fromEntries(SEATS.flatMap((n) => {
      if (!plan.setup.slots[n]) return [];
      const m = plan.seats[n] === null ? undefined : this.room!.member(plan.seats[n]!);
      return [[n, m && (!here || this.bars(m.no)) ? nameOf(m, plan.hands[n]) : "CPU"]];
    }));
  }

  tick(): News[] {
    const { room, span } = this;
    if (!room || !span) return [];
    span.tend();
    room.tick();
    if (room.refused && room.refused !== "full" && this.shifting === null) {
      this.shifting = true;
      void this.crossing.shift(room.refused.rev).then((gone) => (this.shifting = gone));
    }
    this.strayed = !!this.voyage?.revised(this.crossing.now());
    const { me, table } = room;
    if (!me || !table) return [];
    if (this.missed === undefined) this.missed = table.bout?.id ?? null;
    if (this.resting && !table.bout) {
      this.resting = false;
      me.hands.forEach((_, hand) => this.wish({ do: "stand", hand }));
    }
    if (!room.waiting) me.hands.forEach(({ machine, burst }, i) => (this.hands[i] = { machine, burst }));
    return this.watch(room, table.members);
  }

  private watch(room: Room, members: readonly Member[]): News[] {
    const news: News[] = [];
    const first = !this.met.size;
    for (const m of members) {
      const was = this.met.get(m.id)?.at;
      const heard = was === "lost" ? room.quiet(m.no) < BACK : room.alive(m.no);
      const at = room.parted(m.no) ? "left" : heard ? "here" : "lost";
      const name = nameOf(m);
      if (was !== at && !first) news.push({ what: at === "here" ? (was === "lost" ? "back" : "join") : at, name });
      this.met.set(m.id, { name, at });
    }
    for (const [id, { name, at }] of this.met) {
      if (members.some((m) => m.id === id)) continue;
      this.met.delete(id);
      if (at === "here") news.push({ what: "left", name });
    }
    return news;
  }

  get plan(): BoutPlan | null {
    return this.room?.table?.bout ?? null;
  }

  get playing(): boolean {
    return !!this.plan?.seats.includes(this.room!.no);
  }

  get call(): BoutPlan | null {
    if (this.strayed) return this.voyage!.plan;
    const { plan } = this;
    if (!plan || !this.room!.me || plan.id === this.aboard) return null;
    return this.playing || plan.id !== this.missed ? plan : null;
  }

  board(plan: BoutPlan, read: (slot: number) => number): Voyage {
    this.aboard = plan.id;
    this.strayed = false;
    this.voyage = new Voyage(this.room!, plan, read);
    return this.voyage;
  }

  watchBout(): void {
    this.aboard = -1;
    this.missed = null;
  }

  ashore(): void {
    this.voyage = null;
    this.strayed = false;
  }

  get calledOff(): "dropped" | "missed" | null {
    const { voyage, room } = this;
    if (!voyage || voyage.over || voyage.bout || this.plan?.id === voyage.plan.id) return null;
    return (room?.table?.serial ?? 0) > voyage.plan.serial ? "missed" : "dropped";
  }

  get adrift(): boolean {
    const { plan, room } = this;
    const others = this.playing ? room!.table!.members.filter((m) => m.no !== room!.no && plan!.seats.includes(m.no) && !room!.parted(m.no)) : [];
    return !(room!.online ?? others.length < 2) && others.length > 0 && !others.some((m) => room!.alive(m.no));
  }

  get late(): string[] {
    const { plan } = this;
    const t = this.room?.table;
    if (!plan || !t) return [];
    return t.members.filter((m) => plan.seats.includes(m.no) && !t.loaded.includes(m.no)).map((m) => nameOf(m));
  }

  lamps(): Lamp[] {
    const { voyage, room } = this;
    if (!voyage || !room) return [];
    const { seats } = voyage.plan;
    const own = (voyage.seats[0] ?? 0) >> 1;
    return room.table!.members.filter((m) => m.no !== room.no && seats.includes(m.no)).map((m) => ({ name: nameOf(m), bars: this.bars(m.no), own: seats.indexOf(m.no) >> 1 === own }));
  }

  get ready(): boolean {
    const { room } = this;
    return !!room?.table?.seats.some((q) => q.no === room.no && q.ready);
  }

  seat(hand: number): number {
    const { room } = this;
    return room?.table ? seatIn(room.table, room.no, hand) : -1;
  }

  close(): void {
    this.closed = true;
    if (this.room) this.room.quit();
    else this.span?.close();
  }
}

import { OPENING } from "#/camera/index.ts";
import {
  FRAME_MS,
  Playback,
  Room,
  SEATS,
  seatOf,
  type BoutPlan,
  type Connection,
  type Member,
  type RefusingSide,
  type Request,
} from "#/net/index.ts";
import type { Slot } from "#/sim/index.ts";
import { BOT, words } from "#/words.ts";
import type { MemberSignal } from "./panel.ts";

const SAYS = words(
  {
    guest: (no: number) => `ゲスト${no}`,
    left: (seconds: number) => `あと${seconds}秒`,
    crowd: (n: number) => `${n}人`,
  },
  {
    guest: (no) => `GUEST ${no}`,
    left: (seconds) => `${seconds}s left`,
    crowd: (n) => `${n} in room`,
  },
);
const RELAYS_SILENT_AFTER_MS = 6000;
const NOBODY_FOUND_AFTER_MS = 12000;
const START_MARGIN_MS = 900;
const BACK_WHEN_HEARD_WITHIN_MS = 600;
export const INPUT_DELAY_AT_MOST = 4;
const FULL_BARS = 3;
const FULL_BARS_WITHIN_FRAMES = 2.5;
const TWO_BARS_WITHIN_FRAMES = 4.5;

export interface PartyOptions {
  code: string;
  founder: boolean;
  openAfterMs: number;
  name: string;
  hands: readonly Slot[];
  inputDelay: number;
  rev: number;
  connect: (code: string, founder: boolean) => Promise<Connection>;
  moveToVersion: (rev: number) => Promise<boolean>;
  now: () => number;
  wallClock: () => number;
  random: () => number;
}

export type Stage = "reaching" | "failed" | "seeking" | "refused" | "in";
export type Trouble = "relay" | "direct" | "nobody" | RefusingSide;
export interface News {
  what: "join" | "back" | "lost" | "left";
  name: string;
}

type Whereabouts = "here" | "lost" | "left";

export const nameOf = (m: Member, hand = -1): string =>
  `${m.name || SAYS.guest(m.no)}${hand >= 0 && m.hands.length > 1 ? ` ${hand + 1}P` : ""}`;

const framesAway = (room: Room, no: number): number => {
  const link = room.link(no);
  return link ? (link.oneWay + link.jitter) / FRAME_MS : Number.NaN;
};

export const isRematch = (plan: BoutPlan): boolean => plan.nthBout > 1;
const leadTime = (plan: BoutPlan): number =>
  START_MARGIN_MS + (isRematch(plan) ? OPENING.brief : OPENING.full) * FRAME_MS;

export function fairInputDelay(room: Room): number {
  const t = room.table!;
  const seated = t.bout?.seats ?? t.seats.map((seat) => seat.no);
  const others = seated.filter((no): no is number => no !== null && no !== room.no);
  if (!others.length) return 0;
  const farthest = Math.max(...others.map((no) => framesAway(room, no)));
  return Number.isNaN(farthest)
    ? INPUT_DELAY_AT_MOST
    : Math.max(1, Math.min(INPUT_DELAY_AT_MOST, Math.ceil(farthest) + 1));
}

export class Party {
  readonly code: string;
  readonly hands: Slot[];
  room: Room | null = null;
  playback: Playback | null = null;
  resultOverturned = false;
  private readonly options: PartyOptions;
  connection: Connection | null = null;
  private connectedAt = 0;
  private failed = false;
  private closed = false;
  private movingToVersion: boolean | null = null;
  private enteredBout = -1;
  private boutUnderwayOnArrival: number | null | undefined = undefined;
  private sitsOutNext = false;
  private readonly whereabouts = new Map<string, { name: string; at: Whereabouts }>();

  constructor(options: PartyOptions) {
    this.options = options;
    this.code = options.code;
    this.hands = options.hands.map((h) => ({ ...h }));
    options.connect(options.code, options.founder).then(
      (connection) => this.enterRoom(connection),
      (e: unknown) => {
        console.warn(e);
        this.failed = true;
      },
    );
  }

  private enterRoom(connection: Connection): void {
    if (this.closed) return connection.close();
    const { rev, name, openAfterMs, inputDelay, now, wallClock, random } = this.options;
    this.connection = connection;
    this.connectedAt = now();
    this.room = new Room(connection, {
      rev,
      name,
      hands: this.hands,
      openAfterMs,
      leadTime,
      inputDelay: (room) => inputDelay || fairInputDelay(room),
      now,
      wallClock,
      random,
    });
  }

  close(): void {
    this.closed = true;
    if (this.room) this.room.leave();
    else this.connection?.close();
  }

  tick(): News[] {
    const { room, connection } = this;
    if (!room || !connection) return [];
    connection.reopenSilentRelays();
    room.tick();
    this.moveToVersionOfRoom(room);
    this.resultOverturned = !!this.playback?.resultOverturned(this.options.now());
    const { me, table } = room;
    if (!me || !table) return [];
    if (this.boutUnderwayOnArrival === undefined)
      this.boutUnderwayOnArrival = table.bout?.id ?? null;
    if (this.sitsOutNext && !table.bout) {
      this.sitsOutNext = false;
      me.hands.forEach((_, hand) => this.request({ do: "watch", hand }));
    }
    if (!room.hasOpenRequests)
      me.hands.forEach(({ machine, burst }, i) => (this.hands[i] = { machine, burst }));
    return this.newsOf(room, table.members);
  }

  private moveToVersionOfRoom({ refused }: Room): void {
    if (!refused || refused === "full" || this.movingToVersion !== null) return;
    this.movingToVersion = true;
    void this.options.moveToVersion(refused.rev).then((moved) => (this.movingToVersion = moved));
  }

  private newsOf(room: Room, members: readonly Member[]): News[] {
    const news: News[] = [];
    const justArrived = !this.whereabouts.size;
    for (const m of members) {
      const was = this.whereabouts.get(m.id)?.at;
      const isHeard =
        was === "lost" ? room.silentFor(m.no) < BACK_WHEN_HEARD_WITHIN_MS : room.isHeard(m.no);
      const at = room.hasLeft(m.no) ? "left" : isHeard ? "here" : "lost";
      const name = nameOf(m);
      if (was !== at && !justArrived)
        news.push({ what: at !== "here" ? at : was === "lost" ? "back" : "join", name });
      this.whereabouts.set(m.id, { name, at });
    }
    for (const [id, { name, at }] of this.whereabouts) {
      if (members.some((m) => m.id === id)) continue;
      this.whereabouts.delete(id);
      if (at === "here") news.push({ what: "left", name });
    }
    return news;
  }

  get stage(): Stage {
    const { room } = this;
    if (!room) return this.failed ? "failed" : "reaching";
    if (room.me) return "in";
    if (!room.refused) return "seeking";
    return this.movingToVersion ? "reaching" : "refused";
  }

  get trouble(): Trouble | null {
    const { connection, room, stage } = this;
    if (!connection || !room) return null;
    const waited = this.options.now() - this.connectedAt;
    if (waited > RELAYS_SILENT_AFTER_MS && !connection.relays.open) return "relay";
    const reachedThroughOthers =
      room.table?.members.filter((m) => m.no !== room.no && !room.link(m.no)).length ?? 0;
    if (connection.unconnected > reachedThroughOthers) return connection.refusingSide ?? "direct";
    return stage === "seeking" && waited > NOBODY_FOUND_AFTER_MS && !this.foundSomeone
      ? "nobody"
      : null;
  }

  get foundSomeone(): boolean {
    return !!this.connection?.foundSomeone;
  }

  get isAlone(): boolean {
    return this.room?.table?.members.length === 1;
  }

  openRoomHere(): void {
    if (this.room) this.room.options.openAfterMs = 0;
  }

  get displayState(): string {
    const { room } = this;
    return [
      this.stage,
      this.trouble,
      this.foundSomeone,
      this.secondsUntilReady,
      room?.table?.revision,
      room?.hasOpenRequests,
      room?.isHost,
      ...(room?.table?.members ?? []).map((m) => `${m.no}:${this.bars(m.no)}`),
    ].join();
  }

  get secondsUntilReady(): number {
    return Math.ceil((this.room?.msUntilReady ?? Number.NaN) / 1000);
  }

  get countdown(): string {
    return this.secondsUntilReady >= 0 ? SAYS.left(this.secondsUntilReady) : "";
  }

  get tabTitle(): string {
    if (this.stage !== "in") return "";
    return (!this.isReady && this.countdown) || SAYS.crowd(this.room!.table!.members.length);
  }

  bars(no: number): number {
    const { room } = this;
    if (!room || no === room.no) return FULL_BARS;
    if (!room.isHeard(no)) return 0;
    const away = framesAway(room, no);
    return away <= FULL_BARS_WITHIN_FRAMES ? FULL_BARS : away <= TWO_BARS_WITHIN_FRAMES ? 2 : 1;
  }

  names(plan: BoutPlan, onlyHeard = false): Record<number, string> {
    return Object.fromEntries(
      SEATS.flatMap((slot) => {
        if (!plan.setup.slots[slot]) return [];
        const no = plan.seats[slot] ?? null;
        const m = no === null ? undefined : this.room!.member(no);
        return [[slot, m && (!onlyHeard || this.bars(m.no)) ? nameOf(m, plan.hands[slot]) : BOT]];
      }),
    );
  }

  signals(): MemberSignal[] {
    const { playback, room } = this;
    if (!playback || !room) return [];
    const { seats } = playback.plan;
    const ownSide = (playback.seats[0] ?? 0) >> 1;
    return room
      .table!.members.filter((m) => m.no !== room.no && seats.includes(m.no))
      .map((m) => ({
        name: nameOf(m),
        bars: this.bars(m.no),
        own: seats.indexOf(m.no) >> 1 === ownSide,
      }));
  }

  request(request: Request): void {
    if (request.do === "pick") this.hands[request.hand] = { ...request.pick };
    this.room!.request(request);
  }

  showMachines(hands: readonly Slot[]): void {
    hands.forEach((pick, hand) => {
      const { machine, burst } = this.hands[hand]!;
      if (machine !== pick.machine || burst !== pick.burst)
        this.request({ do: "pick", hand, pick });
    });
  }

  get canChangeMachines(): boolean {
    return this.stage === "in" && !this.isReady && !this.playing;
  }

  get isReady(): boolean {
    const { room } = this;
    return !!room?.table?.seats.some((seat) => seat.no === room.no && seat.ready);
  }

  seatOf(hand: number): number {
    const { room } = this;
    return room?.table ? seatOf(room.table, room.no, hand) : -1;
  }

  sitOutAfterBout(): void {
    this.sitsOutNext = true;
  }

  get plan(): BoutPlan | null {
    return this.room?.table?.bout ?? null;
  }

  get playing(): boolean {
    return !!this.plan?.seats.includes(this.room!.no);
  }

  get boutToEnter(): BoutPlan | null {
    if (this.resultOverturned) return this.playback!.plan;
    const { plan } = this;
    if (!plan || !this.room!.me || plan.id === this.enteredBout) return null;
    return this.playing || plan.id !== this.boutUnderwayOnArrival ? plan : null;
  }

  enterBout(plan: BoutPlan, read: (slot: number) => number): Playback {
    this.enteredBout = plan.id;
    this.resultOverturned = false;
    this.playback = new Playback(this.room!, plan, read);
    return this.playback;
  }

  watchOngoingBout(): void {
    this.enteredBout = -1;
    this.boutUnderwayOnArrival = null;
  }

  leaveBout(): void {
    this.playback = null;
    this.resultOverturned = false;
  }

  get calledOff(): "stopped" | "missed" | null {
    const { playback, room } = this;
    if (!playback || playback.over || playback.bout || this.plan?.id === playback.plan.id)
      return null;
    return (room?.table?.boutCount ?? 0) > playback.plan.nthBout ? "missed" : "stopped";
  }

  get isCutOff(): boolean {
    const { plan, room } = this;
    const others = this.playing
      ? room!.table!.members.filter(
          (m) => m.no !== room!.no && plan!.seats.includes(m.no) && !room!.hasLeft(m.no),
        )
      : [];
    if (!others.length || others.some((m) => room!.isHeard(m.no))) return false;
    const theyMayBeCutInstead = room!.siteReached ?? others.length < 2;
    return !theyMayBeCutInstead;
  }

  get stillLoading(): string[] {
    const { plan } = this;
    const t = this.room?.table;
    if (!plan || !t) return [];
    return t.members
      .filter((m) => plan.seats.includes(m.no) && !t.loaded.includes(m.no))
      .map((m) => nameOf(m));
  }
}

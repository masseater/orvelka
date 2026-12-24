import type { Slot } from "../sim/state.ts";
import { Bout, type BoutPlan, type Jury, LATE_INPUT_LIMIT_FRAMES } from "./bout.ts";
import { Reader, Writer } from "./bytes.ts";
import { Link } from "./link.ts";
import { OwnLine } from "./ownline.ts";
import { Pulses } from "./pulses.ts";
import { type Succession, bestSupportSinceSplit, currentReign, firstSuccession, frameOfSplit, isSuccession, onlyRenewsReign, outranks, readSuccession, succeededBy, writeSuccession } from "./succession.ts";
import { MOST_MEMBERS, type Member, type Request, type Table, admit, applyRequest, callBoutWhenReady, closeBout, isCount, isTable, newTable, notReadyYet, readyEveryone, removeMember, sameResult } from "./table.ts";
import type { Advance } from "./timeline.ts";
import type { Transport } from "./transport.ts";

const CHECK_OWN_LINE_AFTER_MS = { bout: 200, lobby: 2500 };
const HOST_HEARD_WITHIN_MS = { bout: 500, lobby: 2500 };
const MEMBER_HEARD_WITHIN_MS = { bout: 600, lobby: 3000 };
const LOST_AFTER_MS = { bout: 1200, lobby: 6000 };
const GONE_AFTER_MS = 8000;
const SEAT_IS_HELD_FOR_MS = 20000;
const RELAY_PULSES_WITHIN_MS = 2000;
const BEAT_EVERY_MS = { player: 12, spectator: 50, lobby: 200 };
const NEXT_IN_LINE_WAITS_MS = 250;
const RELIABLE_RETRY_AT_MOST_MS = 3000;
const WAIT_FOR_TABLE_MS = RELIABLE_RETRY_AT_MOST_MS + 600;
const RESEND_AFTER_MS = 300;
const ASK_AGAIN_AFTER_MS = 1000;
const ASK_AGAIN_TO_JOIN_AFTER_MS = 2000;
const LOADING_AT_MOST_MS = 20000;
const AGREE_ON_RESULT_WITHIN_MS = 5000;
const GET_READY_WITHIN_MS = 60000;
const CHEAP_REWIND_FRAMES = 60;
const AFTER_LAST_FRAME = 2 ** 31 - 1;
const MOST_HOPS = 3;

const SPECTATOR_SUPPORT = { unproven: 1, proven: 2 };
const OUTWEIGHS_WHOLE_ROOM = MOST_MEMBERS * SPECTATOR_SUPPORT.proven;
const PLAYER_SUPPORT = { unproven: OUTWEIGHS_WHOLE_ROOM, proven: OUTWEIGHS_WHOLE_ROOM ** 2 };

const BEAT_FROM = { newcomer: 0, sameReign: 1, otherReign: 2 };

type Refusal = "full" | { rev: number };

interface NumberedRequest {
  n: number;
  request: Request;
}

type HelloNote = { k: "hello"; id: string; hops: number; rev: number; name: string; hands: readonly Slot[] };
type RefusalNote = { k: "no"; id: string; hops: number; why: Refusal };
type RequestNote = { k: "wish"; id: string; hops: number; asked: NumberedRequest[] };
type ClaimNote = { k: "claim"; id: string; hops: number; claim: Succession };
type TableNote = { k: "table"; rev: number; succession: Succession; sentAt: number; table: Table };
type NoteForHost = HelloNote | RequestNote | ClaimNote;
type Note = NoteForHost | RefusalNote | TableNote | { k: "bye" };

interface Peer {
  id: string;
  link: Link;
  reign: number;
  revision: number;
  tableSentAt: number;
  beatSentAt: number;
}

export interface RoomOptions {
  rev: number;
  name: string;
  hands: readonly Slot[];
  openAfterMs: number;
  leadTime: (plan: BoutPlan) => number;
  inputDelay: (room: Room) => number;
  now: () => number;
  wallClock: () => number;
  random: () => number;
}

function parseNote(text: string): Note | null {
  try {
    const note = JSON.parse(text) as Note | null;
    return typeof note === "object" ? note : null;
  } catch {
    return null;
  }
}

const isNumberedRequest = (v: NumberedRequest | null): v is NumberedRequest => !!v && isCount(v.n, 2 ** 31) && !!v.request && typeof v.request === "object";

export class Room {
  readonly transport: Transport;
  readonly options: RoomOptions;
  table: Table | null = null;
  bout: Bout | null = null;
  refused: Refusal | null = null;
  isHost = false;

  private readonly createdAt: number;
  private readonly peers = new Map<string, Peer>();
  private readonly farewells = new Set<string>();
  private readonly pulses: Pulses;
  private readonly ownLine: OwnLine;

  private succession: Succession | null = null;
  private lacksTable = false;
  private tableChangedAt = 0;
  private hostBeat = 0;
  private hostHeardAt: number;
  private aboutToTakeOver = false;
  private claimForwardedAt = Number.NEGATIVE_INFINITY;

  private followers: readonly Member[] = [];
  private followedAt = 0;
  private keepsBeating = false;
  private rollCall = { startedAt: Number.NaN, hostBeat: 0 };

  private openRequests: NumberedRequest[] = [];
  private requestCount = 0;
  private requestsSentAt = Number.NEGATIVE_INFINITY;

  private calledBout = -1;
  private boutCalledAt = 0;
  private loadedBout = 0;
  private boutOverAt = 0;

  private activeAt: number;
  private wallClockLead: number;
  private wokeAt = Number.NaN;
  private hostBeatsCountFrom = 0;

  constructor(transport: Transport, options: RoomOptions) {
    this.transport = transport;
    this.options = options;
    this.ownLine = new OwnLine(transport);
    this.hostHeardAt = this.activeAt = this.createdAt = options.now();
    this.wallClockLead = options.wallClock() - options.now();
    this.pulses = new Pulses(this.wallClockLead);
    if (!options.openAfterMs) this.openRoom();
    transport.listen({
      connected: (id) => this.peerConnected(id),
      disconnected: (id) => void this.peers.delete(id),
      receiveLossy: (id, bytes) => this.receiveBeat(id, bytes),
      receiveReliable: (id, text) => this.receiveNote(id, text),
    });
  }

  tick(): void {
    const now = this.options.now();
    this.noticeSleep();
    this.activeAt = now;
    const foundNoRoom = !this.table && !this.refused && now - this.createdAt > this.options.openAfterMs;
    if (foundNoRoom) this.openRoom();
    if (this.me) {
      this.watchOwnLine(now);
      this.tellBoutWhoIsHere(now);
      if (this.isHost) this.hostRoom(now);
      else this.takeOverWhenHostIsLost(now);
      this.reportOwnProgress();
      if (now - this.requestsSentAt > ASK_AGAIN_AFTER_MS) this.sendRequests();
      this.sendTableWhereItIsMissing(now);
    } else if (now - this.requestsSentAt > ASK_AGAIN_TO_JOIN_AFTER_MS) {
      this.requestsSentAt = now;
      for (const id of this.peers.keys()) this.askToJoin(id);
    }
    for (const peer of this.peers.values()) this.sendBeat(peer, now);
  }

  leave(): void {
    for (const id of this.peers.keys()) this.send(id, { k: "bye" });
    this.transport.close();
  }

  get me(): Member | undefined {
    return this.memberWithId(this.transport.me);
  }

  get no(): number {
    return this.me?.no ?? -1;
  }

  get host(): number {
    return this.succession ? currentReign(this.succession).host : -1;
  }

  get reignCount(): number {
    return this.succession ? this.succession.forgotten + this.succession.reigns.length : 0;
  }

  get siteReached(): boolean | null {
    return this.ownLine.siteReached;
  }

  member(no: number): Member | undefined {
    return this.table?.members.find((m) => m.no === no);
  }

  private memberWithId(id: string): Member | undefined {
    return this.table?.members.find((m) => m.id === id);
  }

  private get others(): Member[] {
    return this.table!.members.filter((m) => m.id !== this.transport.me);
  }

  private plays(no: number): boolean {
    const { bout, seats } = this.table!;
    return (bout?.seats ?? seats.map((seat) => seat.no)).includes(no);
  }

  private get readyForNthBout(): number {
    const isReady = this.table?.seats.some((seat) => seat.no === this.no && seat.ready);
    return isReady ? this.table!.boutCount + Number(!this.table!.bout) : -1;
  }

  link(no: number): Link | undefined {
    const m = this.member(no);
    return m && this.peers.get(m.id)?.link;
  }

  private get mode(): "bout" | "lobby" {
    return this.boutIsRunning && this.bout!.frameAt(this.options.now()) > 0 ? "bout" : "lobby";
  }

  silentFor(no: number): number {
    return no === this.no ? 0 : this.options.now() - this.pulses.heardAt(this.member(no)?.id ?? "");
  }

  isHeard(no: number): boolean {
    return this.silentFor(no) < LOST_AFTER_MS[this.mode];
  }

  hasLeft(no: number): boolean {
    const m = this.member(no);
    return !m || this.farewells.has(m.id);
  }

  isGone(no: number): boolean {
    const m = this.member(no);
    if (!m || this.hasLeft(no)) return true;
    const silence = this.silentFor(no);
    return silence > GONE_AFTER_MS || (silence > LOST_AFTER_MS[this.mode] && !this.peers.has(m.id));
  }

  private get heardOthers(): Member[] {
    return this.others.filter((m) => this.isHeard(m.no) && !this.hasLeft(m.no));
  }

  private get hearsNobody(): boolean {
    return !this.heardOthers.length && this.others.some((m) => !this.isGone(m.no));
  }

  private watchOwnLine(now: number): void {
    const { boutCount, bout } = this.table!;
    const away = new Map<number, { silent: boolean }>();
    for (const { no, id } of this.others) {
      const silent = this.silentFor(no) > CHECK_OWN_LINE_AFTER_MS[this.mode];
      if (!this.hasLeft(no) && (silent || !this.pulses.hearsHost(id))) away.set(no, { silent });
    }
    this.ownLine.watch(now, { boutCount, boutIsOn: !!bout, away, isMember: (no) => !!this.member(no) });
  }

  private send(to: string, note: Note): void {
    this.transport.sendReliable(to, JSON.stringify(note));
  }

  private sendTowardHost(note: NoteForHost, receivedFrom = ""): void {
    const host = this.member(this.host);
    const direct = host && this.peers.get(host.id);
    const reachesHost = direct && this.options.now() - direct.link.heardAt < LOST_AFTER_MS[this.mode];
    if (reachesHost) return this.send(host.id, note);
    if (note.hops >= MOST_HOPS) return;
    for (const id of this.peers.keys()) if (id !== receivedFrom && id !== note.id) this.send(id, { ...note, hops: note.hops + 1 });
  }

  private receiveNote(from: string, text: string): void {
    this.noticeSleep();
    const peer = this.peers.get(from);
    const note = parseNote(text);
    if (!peer || !note) return;
    if (note.k === "table") this.takeTable(peer, note);
    else if (note.k === "bye") this.hearFarewell(from);
    else if (note.k === "no") this.hearRefusal(note);
    else if (typeof note.id === "string" && isCount(note.hops, MOST_HOPS + 1)) {
      if (this.isHost) this.answerAsHost(note);
      else if (this.me) this.sendTowardHost(note, from);
    }
  }

  private answerAsHost(note: NoteForHost): void {
    if (note.k === "hello") this.admitOrRefuse(note);
    else if (note.k === "wish") this.grantRequests(note);
    else if (note.k === "claim" && isSuccession(note.claim)) this.followIfStronger(note.claim);
  }

  private hearFarewell(from: string): void {
    this.farewells.add(from);
    if (this.memberWithId(from)?.no === this.host) this.hostHeardAt = Number.NEGATIVE_INFINITY;
  }

  private openRoom(): void {
    const { name, hands, random } = this.options;
    this.table = newTable(this.transport.me, name, hands);
    this.succession = firstSuccession(this.no, Math.floor(this.transport.siteTime() / 1000), Math.floor(random() * 2 ** 32));
    this.isHost = true;
    this.applyTable();
  }

  private peerConnected(id: string): void {
    const link = new Link();
    link.heardAt = this.options.now();
    this.farewells.delete(id);
    this.peers.set(id, { id, link, reign: 0, revision: 0, tableSentAt: Number.NEGATIVE_INFINITY, beatSentAt: Number.NEGATIVE_INFINITY });
    if (!this.me) this.askToJoin(id);
  }

  private askToJoin(to: string): void {
    const { rev, name, hands } = this.options;
    this.send(to, { k: "hello", id: this.transport.me, hops: 0, rev, name, hands });
  }

  private admitOrRefuse(note: HelloNote): void {
    const peer = this.peers.get(note.id);
    if (note.rev !== this.options.rev) return this.refuse(note.id, { rev: this.options.rev });
    if (this.memberWithId(note.id)) return peer && this.sendTable(peer);
    if (this.table!.members.length >= MOST_MEMBERS) return this.refuse(note.id, "full");
    admit(this.table!, note.id, note.name, note.hands);
    this.publishTable();
  }

  private refuse(id: string, why: Refusal): void {
    const via = this.peers.has(id) ? [id] : [...this.peers.keys()];
    for (const to of via) this.send(to, { k: "no", id, hops: 0, why });
  }

  private hearRefusal(note: RefusalNote): void {
    if (note.id !== this.transport.me) {
      if (this.peers.has(note.id)) this.send(note.id, note);
      return;
    }
    if (!this.me) this.refused = note.why === "full" ? "full" : { rev: Number(note.why?.rev) };
  }

  private meetOtherVersion(rev: number, theirMembers: number): void {
    const ownMembers = this.table?.members.length ?? 0;
    const theyComeToUs = ownMembers > 1 || (ownMembers === 1 && theirMembers < 2 && rev > this.options.rev);
    if (theyComeToUs) return;
    this.refused = { rev };
    this.isHost = false;
    this.table = this.succession = this.bout = null;
  }

  private publishTable(): void {
    const { bout } = this.table!;
    if (bout && bout.id !== this.calledBout) {
      this.calledBout = bout.id;
      this.boutCalledAt = this.options.now();
    }
    this.table!.revision++;
    for (const peer of this.peers.values()) this.sendTable(peer);
    this.applyTable();
  }

  private sendTable(peer: Peer): void {
    const sentAt = this.options.now();
    const t = this.table!;
    peer.tableSentAt = sentAt;
    const startsAt = t.startsAt !== null && this.bout?.plan.id === t.bout?.id ? this.bout!.startsAt : t.startsAt;
    this.send(peer.id, { k: "table", rev: this.options.rev, succession: this.succession!, sentAt, table: { ...t, startsAt } });
  }

  private sendTableWhereItIsMissing(now: number): void {
    if (this.lacksTable) return;
    const reign = currentReign(this.succession!).id;
    for (const peer of this.peers.values()) {
      const wasJustSent = now - Math.max(peer.tableSentAt, this.tableChangedAt) < RESEND_AFTER_MS;
      const isBehind = peer.reign === reign && peer.revision < this.table!.revision;
      const isBackFromReload = peer.reign === 0 && !!this.memberWithId(peer.id);
      if (!wasJustSent && (isBehind || isBackFromReload)) this.sendTable(peer);
    }
  }

  private takeTable(from: Peer, { rev, succession, sentAt, table }: TableNote): void {
    if (rev !== this.options.rev || !isTable(table) || !isSuccession(succession) || !Number.isFinite(sentAt)) return;
    this.followIfStronger(succession, from.id);
    const isMyHostsTable = !this.isHost && currentReign(succession).id === currentReign(this.succession!).id;
    const isNews = this.lacksTable || !this.table || table.revision > this.table.revision;
    if (!isMyHostsTable || !isNews) return;
    const now = this.options.now();
    if (table.startsAt !== null) table.startsAt -= Number.isNaN(from.link.clockOffset) ? sentAt - now : from.link.clockOffset;
    const isStillReady = this.lacksTable && !table.bout && this.readyForNthBout === table.boutCount + 1;
    this.table = table;
    this.lacksTable = false;
    this.hostHeardAt = now;
    const grantedUntil = this.me?.grantedUntil ?? 0;
    this.requestCount = Math.max(this.requestCount, grantedUntil);
    this.openRequests = this.openRequests.filter((r) => r.n > grantedUntil);
    this.applyTable();
    const isChangingMind = this.openRequests.some(({ request }) => request.do === "ready");
    if (isStillReady && !isChangingMind) this.request({ do: "ready", ready: true });
  }

  private applyTable(): void {
    const { bout: plan, startsAt, lastResult } = this.table!;
    const now = this.options.now();
    this.tableChangedAt = now;
    this.pulses.listenTo(this.others, now);
    if (this.bout && ![plan?.id, lastResult?.bout].includes(this.bout.plan.id)) this.bout = null;
    const isInIt = !!this.bout && this.bout.plan.id === plan?.id && this.bout.me === this.no;
    if (!plan || startsAt === null || this.no < 0 || isInIt) return;
    this.bout = new Bout(plan, this.no, this.isHost, startsAt, () => this.options.inputDelay(this));
    this.boutOverAt = 0;
  }

  private followIfStronger(claim: Succession, from = ""): void {
    if (!this.succession || (outranks(claim, this.succession) && this.agreesToFollow(claim, from))) this.follow(claim);
  }

  private agreesToFollow(claim: Succession, from: string): boolean {
    const hasNothingToLose = !this.me || !this.member(this.host);
    if (hasNothingToLose) return true;
    const now = this.options.now();
    const rewind = this.undecidedFrom - frameOfSplit(this.succession!, claim, this.table!.boutCount);
    if (this.isHost) return this.canJoinAtOnce(claim, rewind) || this.isOutnumberedBy(claim, now);
    const hostIsHeard = this.host !== this.no && now - this.hostHeardAt < LOST_AFTER_MS[this.mode];
    if (!hostIsHeard) return rewind <= CHEAP_REWIND_FRAMES;
    const hostMovedItself = [currentReign(claim).host, this.memberWithId(from)?.no].includes(this.host);
    if (!hostMovedItself) this.letHostDecide(claim, now);
    return hostMovedItself;
  }

  private letHostDecide(claim: Succession, now: number): void {
    if (now - this.claimForwardedAt <= RESEND_AFTER_MS) return;
    this.claimForwardedAt = now;
    this.sendTowardHost({ k: "claim", id: this.transport.me, hops: 0, claim });
  }

  private canJoinAtOnce(claim: Succession, rewind: number): boolean {
    const theyAreProven = bestSupportSinceSplit(claim, this.succession!) >= PLAYER_SUPPORT.proven;
    return !!this.table!.bout && rewind <= LATE_INPUT_LIMIT_FRAMES && (!this.ownLine.workedWhileOthersWereAway || theyAreProven);
  }

  private isOutnumberedBy(claim: Succession, now: number): boolean {
    const answerWithin = LOST_AFTER_MS[this.mode];
    const isUnderway = now - this.rollCall.startedAt < answerWithin * 2;
    if (!isUnderway) this.rollCall = { startedAt: now, hostBeat: this.hostBeat + 1 };
    const { startedAt, hostBeat } = this.rollCall;
    const unknownOrMine = [0, ...this.succession!.reigns.map((r) => r.id)];
    const mayFollowMe = this.others.filter((m) => !this.isGone(m.no) && unknownOrMine.includes(this.peers.get(m.id)?.reign ?? 0));
    const answered = mayFollowMe.filter((m) => this.pulses.hasHeardHostBeat(m.id, hostBeat));
    const renewed = this.claimWith(answered);
    if (outranks(renewed, claim)) {
      this.beginReign(renewed);
      return false;
    }
    const cannotWinAnymore = !outranks(this.claimWith(mayFollowMe), claim);
    return cannotWinAnymore || now - startedAt >= answerWithin;
  }

  private follow(succession: Succession): void {
    if (this.succession) this.bout?.rewindTo(Math.max(0, frameOfSplit(this.succession, succession, this.bout.plan.nthBout)), false);
    this.lacksTable ||= !this.succession || !onlyRenewsReign(succession, this.succession);
    this.succession = succession;
    this.isHost = false;
    this.hostBeat = this.hostBeatsCountFrom = 0;
    this.hostHeardAt = this.options.now();
    this.ownLine.forget();
    this.rollCall.startedAt = Number.NaN;
    this.pulses.forgetWhoHearsHost();
  }

  private beginReign(succession: Succession): void {
    this.succession = succession;
    this.rollCall.startedAt = Number.NaN;
    this.pulses.forgetWhoHearsHost();
    this.followers = [];
  }

  private claimWith(followers: readonly Member[]): Succession {
    return succeededBy(this.succession!, { host: this.no, support: this.supportFrom(followers), nthBout: this.table!.boutCount, fromFrame: this.undecidedFrom });
  }

  private get undecidedFrom(): number {
    const { boutCount, bout } = this.table!;
    if (this.bout?.plan.nthBout === boutCount) return this.bout.decidedUntil;
    return bout ? 0 : AFTER_LAST_FRAME;
  }

  private supportFrom(followers: readonly Member[]): number {
    const proof = this.ownLine.workedWhileOthersWereAway ?? followers.length > 0 ? "proven" : "unproven";
    const supportOf = (no: number): number => (this.plays(no) ? PLAYER_SUPPORT : SPECTATOR_SUPPORT)[proof];
    const missedTheEnd = !!this.bout && !this.bout.over && this.bout.plan.id !== this.table!.bout?.id;
    const justWoke = !Number.isNaN(this.wokeAt);
    return followers.reduce((sum, { no }) => sum + supportOf(no), missedTheEnd || justWoke ? 0 : supportOf(this.no));
  }

  private takeOverWhenHostIsLost(now: number): void {
    const isNext = this.isNextHost(now);
    if (isNext && !this.aboutToTakeOver) this.ownLine.askAgain(now);
    this.aboutToTakeOver = isNext;
    const ownLineIsCut = this.hearsNobody && !this.siteReached;
    if (isNext && !this.ownLine.awaitsAnswer(now) && !ownLineIsCut) this.becomeHost(now);
  }

  private isNextHost(now: number): boolean {
    const { bout, heardOthers } = this;
    const lostAfter = LOST_AFTER_MS[this.mode];
    const comesBeforeMe = (m: Member): boolean => m.no !== this.host && (this.plays(m.no) === this.plays(this.no) ? m.no < this.no : this.plays(m.no));
    const hasMoreDecided = (m: Member): boolean => !!bout && now - (this.link(m.no)?.heardAt ?? Number.NEGATIVE_INFINITY) < lostAfter && bout.decidedUntil < bout.decidedUntilOf(m.no);
    const waitMs = lostAfter + (this.lacksTable ? WAIT_FOR_TABLE_MS : 0) + heardOthers.filter(comesBeforeMe).length * NEXT_IN_LINE_WAITS_MS;
    return now - this.hostHeardAt >= waitMs && !heardOthers.some(hasMoreDecided);
  }

  private becomeHost(now: number): void {
    this.aboutToTakeOver = false;
    this.beginReign(this.claimWith([]));
    this.followedAt = this.heardOthers.length ? now : this.hostHeardAt;
    this.isHost = true;
    this.lacksTable = false;
    this.hostBeat = this.hostBeatsCountFrom = 0;
    this.boutCalledAt = now;
    this.bout?.rewindTo(this.bout.decidedUntil, true);
    this.publishTable();
    this.sendRequests();
  }

  private hostRoom(now: number): void {
    const t = this.table!;
    this.hostHeardAt = now;
    this.beatWhileFollowed(now);
    this.startBoutWhenLoaded(now);
    this.closeBoutWhenAgreed(now);
    if (this.msUntilReady === 0) {
      readyEveryone(t);
      this.publishTable();
    }
    const mayReturn = ({ no }: Member): boolean => !this.hasLeft(no) && this.silentFor(no) < SEAT_IS_HELD_FOR_MS;
    const removed = this.others.filter((m) => !mayReturn(m) && removeMember(t, m.no));
    if (removed.length) this.publishTable();
    const everyoneSeatedIsHere = t.seats.every(({ no }) => no === null || this.silentFor(no) < LOST_AFTER_MS.bout);
    if (everyoneSeatedIsHere && callBoutWhenReady(t, this.options.random)) this.publishTable();
  }

  private beatWhileFollowed(now: number): void {
    const near = this.others.filter((m) => this.silentFor(m.no) < MEMBER_HEARD_WITHIN_MS[this.mode]);
    this.keepsBeating = near.length > 0 || now - this.followedAt < LOST_AFTER_MS[this.mode] || this.nobodyIsLeftToDisagree;
    if (this.keepsBeating) this.hostBeat++;
    this.followers = near.filter((m) => this.pulses.hearsHost(m.id));
    if (!this.followers.length) return;
    this.followedAt = Math.max(...this.followers.map((m) => this.pulses.heardAt(m.id)));
    this.wokeAt = Number.NaN;
  }

  private get nobodyIsLeftToDisagree(): boolean {
    const remaining = this.others.filter((m) => !this.isGone(m.no)).length;
    return remaining === 0 || (remaining === 1 && !!this.siteReached);
  }

  get msUntilReady(): number {
    return this.table && notReadyYet(this.table).length ? Math.max(0, this.tableChangedAt + GET_READY_WITHIN_MS - this.options.now()) : Number.NaN;
  }

  private startBoutWhenLoaded(now: number): void {
    const t = this.table!;
    if (!t.bout || t.startsAt !== null || !t.loaded.length) return;
    if (this.isWaitingForPlayers(t.loaded) && now - this.boutCalledAt < LOADING_AT_MOST_MS) return;
    t.startsAt = now + this.options.leadTime(t.bout);
    this.publishTable();
  }

  private closeBoutWhenAgreed(now: number): void {
    const t = this.table!;
    if (!t.bout) return;
    const everyoneWantsToStop = t.wantToStop.length > 0 && t.bout.seats.every((no) => no === null || t.wantToStop.includes(no) || this.isGone(no));
    if (everyoneWantsToStop) {
      closeBout(t, null, this.options.random);
      return this.publishTable();
    }
    if (!this.bout?.over || this.bout.plan.id !== t.bout.id) return;
    this.boutOverAt ||= now;
    const result = this.bout.result();
    const agreed = t.results.filter((r) => sameResult(r.result, result)).map((r) => r.no);
    if (this.isWaitingForPlayers(agreed) && now - this.boutOverAt < AGREE_ON_RESULT_WITHIN_MS) return;
    closeBout(t, result, this.options.random);
    this.publishTable();
  }

  private isWaitingForPlayers(answered: readonly number[]): boolean {
    return this.table!.bout!.seats.some((no) => no !== null && this.isHeard(no) && !answered.includes(no));
  }

  get hasOpenRequests(): boolean {
    return this.openRequests.length > 0;
  }

  request(request: Request): void {
    this.openRequests.push({ n: ++this.requestCount, request });
    this.sendRequests();
  }

  private sendRequests(): void {
    if (!this.openRequests.length || !this.me) return;
    this.requestsSentAt = this.options.now();
    const note: RequestNote = { k: "wish", id: this.transport.me, hops: 0, asked: this.openRequests };
    if (!this.isHost) return this.sendTowardHost(note);
    this.openRequests = [];
    this.grantRequests(note);
  }

  private grantRequests({ id, asked }: RequestNote): void {
    const m = this.memberWithId(id);
    if (!m || !Array.isArray(asked)) return;
    const grantedBefore = m.grantedUntil;
    for (const { n, request } of asked.filter(isNumberedRequest)) {
      if (n <= m.grantedUntil) continue;
      m.grantedUntil = n;
      const isFromOtherReign = request.do === "finish" && request.reign !== currentReign(this.succession!).id;
      if (!isFromOtherReign) applyRequest(this.table!, m, request, this.host);
    }
    if (m.grantedUntil > grantedBefore) this.publishTable();
  }

  reportLoaded(bout: number): void {
    this.loadedBout = bout;
    this.reportOwnProgress();
  }

  private reportOwnProgress(): void {
    const { no, table } = this;
    if (!table?.bout || no < 0) return;
    const { id } = table.bout;
    if (this.loadedBout === id && !table.loaded.includes(no)) this.insist({ do: "loaded", bout: id });
    const result = this.bout?.over && this.bout.plan.id === id ? this.bout.result() : null;
    if (!result) this.openRequests = this.openRequests.filter((r) => r.request.do !== "finish");
    else if (!this.table!.results.some((r) => r.no === no && sameResult(r.result, result))) this.insist({ do: "finish", result, reign: currentReign(this.succession!).id });
  }

  private insist(request: Request): void {
    const asked = this.openRequests.find((r) => r.request.do === request.do);
    if (asked && JSON.stringify(asked.request) === JSON.stringify(request)) return;
    this.openRequests = this.openRequests.filter((r) => r !== asked);
    this.request(request);
  }

  get boutIsRunning(): boolean {
    return !!this.bout && !this.bout.over && this.bout.plan.id === this.table?.bout?.id;
  }

  advanceBout(to: number, read: (slot: number) => number): Advance {
    const now = this.options.now();
    const playersFollow = this.followers.some((m) => this.plays(m.no));
    if (this.isHost && this.siteReached && !playersFollow) this.bout!.countOwnInputs(now);
    return this.bout!.advance(now, to, read, this.jury(now));
  }

  settleBout(): void {
    const now = this.options.now();
    this.bout!.settle(now, this.jury(now));
  }

  private jury(now: number): Jury | null {
    const judgesThisBout = this.isHost && this.bout!.plan.nthBout === this.table!.boutCount;
    if (!judgesThisBout) return null;
    const reign = currentReign(this.succession!).id;
    const witnesses = new Set([this.no]);
    let isFollowed = false;
    for (const peer of this.peers.values()) {
      const no = this.memberWithId(peer.id)?.no;
      const silence = now - peer.link.heardAt;
      if (no === undefined || silence > LOST_AFTER_MS.bout) continue;
      witnesses.add(no);
      isFollowed ||= silence < HOST_HEARD_WITHIN_MS.bout && peer.reign === reign && this.pulses.hearsHost(peer.id);
    }
    if (isFollowed) return { witnesses, hostIsAlone: false };
    const hostIsAlone = this.nobodyIsLeftToDisagree && now - this.followedAt > LOST_AFTER_MS.bout;
    return hostIsAlone ? { witnesses, hostIsAlone } : null;
  }

  private tellBoutWhoIsHere(now: number): void {
    if (!this.bout) return;
    const otherPlayers = this.bout.plan.seats.filter((no): no is number => no !== null && no !== this.no);
    this.bout.goneMembers = new Set(otherPlayers.filter((no) => this.isGone(no)));
    this.bout.heardMembers = new Set(this.ownLine.isInDoubt ? [] : otherPlayers.filter((no) => this.isHeard(no)));
    if (this.ownLine.isInDoubt && this.hearsNobody) this.bout.hearNothingSince(now - Math.min(...this.others.map((m) => this.silentFor(m.no))), now);
  }

  private noticeSleep(): void {
    const now = this.options.now();
    const wallClockLead = this.options.wallClock() - now;
    const stoodStillFor = now - this.activeAt;
    const pageWasFrozen = stoodStillFor > LOST_AFTER_MS[this.mode];
    const clockStoppedInSleep = wallClockLead - this.wallClockLead > LOST_AFTER_MS.bout;
    this.wallClockLead = wallClockLead;
    if (pageWasFrozen) {
      this.activeAt = now;
      this.pulses.skipTime(stoodStillFor, now);
    }
    if (pageWasFrozen || clockStoppedInSleep) this.forgetWhoFollowed(now);
  }

  private forgetWhoFollowed(now: number): void {
    this.wokeAt = now;
    this.hostBeatsCountFrom = this.hostBeat + 1;
    this.followers = [];
    this.pulses.forgetWhoHearsHost();
    if (!this.isHost) this.hostHeardAt = now;
  }

  private sendBeat(peer: Peer, now: number): void {
    const to = this.memberWithId(peer.id)?.no;
    if (now - peer.beatSentAt < this.beatEveryMs(to)) return;
    peer.beatSentAt = now;
    const w = new Writer();
    peer.link.write(w, now);
    if (!this.me) w.byte(BEAT_FROM.newcomer);
    else {
      this.writeReign(w, peer);
      w.count(this.hostBeat);
      const iHearHost = this.isHost ? this.keepsBeating : this.host !== this.no && now - this.hostHeardAt < HOST_HEARD_WITHIN_MS[this.mode];
      this.pulses.write(w, now, iHearHost, this.others.filter((m) => this.silentFor(m.no) < RELAY_PULSES_WITHIN_MS));
      if (this.bout && to !== undefined) this.bout.write(w, to);
    }
    this.transport.sendLossy(peer.id, w.done());
  }

  private beatEveryMs(to: number | undefined): number {
    const { bout } = this;
    if (!bout) return BEAT_EVERY_MS.lobby;
    const { id, seats } = bout.plan;
    const isUnderway = this.table?.bout?.id === id;
    if (isUnderway) return seats.includes(this.no) && seats.includes(to!) ? BEAT_EVERY_MS.player : BEAT_EVERY_MS.spectator;
    const theirs = bout.decidedUntilOf(to!);
    const catchesUp = theirs > 0 && theirs < bout.decidedUntil;
    return catchesUp ? BEAT_EVERY_MS.spectator : BEAT_EVERY_MS.lobby;
  }

  private writeReign(w: Writer, peer: Peer): void {
    const { id } = currentReign(this.succession!);
    if (peer.reign === id) w.byte(BEAT_FROM.sameReign);
    else {
      w.byte(BEAT_FROM.otherReign);
      w.hash(this.options.rev);
      w.byte(this.table!.members.length);
      writeSuccession(w, this.succession!);
    }
    w.hash(id);
    w.count(this.lacksTable ? 0 : this.table!.revision);
  }

  private receiveBeat(from: string, bytes: Uint8Array): void {
    const peer = this.peers.get(from);
    if (!peer) return;
    try {
      this.readBeat(peer, new Reader(bytes));
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
    }
  }

  private readBeat(peer: Peer, r: Reader): void {
    this.noticeSleep();
    const now = this.options.now();
    const isNewest = peer.link.read(r, now);
    const beatFrom = r.byte();
    let claim: Succession | null = null;
    if (beatFrom === BEAT_FROM.otherReign) {
      const rev = r.hash();
      const theirMembers = r.byte();
      if (rev !== this.options.rev) return this.meetOtherVersion(rev, theirMembers);
      claim = readSuccession(r);
    }
    const isMember = beatFrom !== BEAT_FROM.newcomer;
    const reign = isMember ? r.hash() : 0;
    const revision = isMember ? r.count() : 0;
    if (isNewest) Object.assign(peer, { reign, revision });
    if (!isMember || !this.me) return;
    if (isNewest && claim) this.followIfStronger(claim, peer.id);
    const sameReign = reign === currentReign(this.succession!).id;
    const hostBeat = r.count();
    if (sameReign && !this.isHost && hostBeat > this.hostBeat) this.hearHostBeat(hostBeat, now);
    this.pulses.read(r, now, { sender: peer.id, isNewest, knownByNumber: sameReign ? this.others : [], hostBeat, hostBeatCounts: sameReign && hostBeat >= this.hostBeatsCountFrom });
    const sender = this.memberWithId(peer.id)?.no;
    if (sender !== undefined && this.bout && r.left && r.hash() === this.bout.plan.id) this.bout.read(r, sender, sameReign, peer.link.clockOffset, now);
  }

  private hearHostBeat(hostBeat: number, now: number): void {
    this.hostBeat = hostBeat;
    this.hostHeardAt = now;
    if (now - this.wokeAt > LOST_AFTER_MS.bout) this.wokeAt = Number.NaN;
  }
}

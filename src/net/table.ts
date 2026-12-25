import { STAGES } from "../sim/stage.ts";
import type { Slot } from "../sim/state.ts";
import { type BurstId, BURSTS, CPU, MACHINES } from "../tuning.ts";
import type { BoutPlan } from "./bout.ts";
import { SEATS } from "./timeline.ts";

export const MOST_MEMBERS = 8;
export const ANY = -1;
const NAME_LENGTH = 10;
const DEPARTED_REMEMBERED = 8;
const WEAKEST_PARTNER_LEVEL = 2;
const ONE_PER_SIDE_THEN_THE_REST = [0, 2, 1, 3];
const MEMBER_NO_BELOW = 1e6;
const UINT31 = 2 ** 31;
const UINT32 = 2 ** 32;

export interface Hand extends Slot {
  watches: boolean;
}

export interface Member {
  no: number;
  id: string;
  name: string;
  hands: Hand[];
  wins: number;
  losses: number;
  grantedUntil: number;
}

interface Seat {
  no: number | null;
  hand: number;
  ready: boolean;
}

export interface Rule {
  stage: number;
  duel: boolean;
  cpuLevel: number;
  shuffle: boolean;
  cpuMachines: number[];
}

export interface BoutResult {
  bout: number;
  winner: number;
  hash: number;
}

interface Reports {
  loaded: number[];
  startsAt: number | null;
  results: { no: number; result: BoutResult }[];
  wantToStop: number[];
}

export interface Table extends Reports {
  revision: number;
  nextNo: number;
  members: Member[];
  departed: Member[];
  seats: Seat[];
  rule: Rule;
  boutCount: number;
  bout: BoutPlan | null;
  lastResult: (BoutResult & { disputed: boolean }) | null;
}

type HandRequest =
  | { do: "sit"; hand: number; seat: number }
  | { do: "watch"; hand: number }
  | { do: "pick"; hand: number; pick: Slot };

export type Request =
  | HandRequest
  | { do: "ready"; ready: boolean }
  | { do: "rule"; rule: Partial<Rule> }
  | { do: "loaded"; bout: number }
  | { do: "finish"; result: BoutResult; reign: number }
  | { do: "stop"; bout: number; on: boolean };

export const isCount = (v: unknown, below: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < below;
const isAnyOr = (v: unknown, below: number): v is number => v === ANY || isCount(v, below);
const isList = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const isFour = (v: unknown): v is unknown[] => isList(v, 4) && v.length === 4;
const isSlot = (v: unknown): v is Slot => !!v && typeof v === "object" && isCount((v as Slot).machine, MACHINES.length) && isCount((v as Slot).burst, BURSTS.length);
const isCpuMachines = (v: unknown): v is number[] => isFour(v) && v.every((m) => isAnyOr(m, MACHINES.length));
const isResult = (v: BoutResult): boolean => !!v && isCount(v.bout, UINT32) && isCount(v.winner, 4) && isCount(v.hash, UINT32);

export const sameResult = (a: BoutResult, b: BoutResult): boolean => a.hash === b.hash && a.winner === b.winner;
export const cleanName = (v: unknown): string => (typeof v === "string" ? Array.from(v.trim()).slice(0, NAME_LENGTH).join("") : "");

export const isInUse = (t: Table, seat: number): boolean => !(t.rule.duel && seat % 2);
export const vacantSeats = (t: Table): number[] => ONE_PER_SIDE_THEN_THE_REST.filter((n) => isInUse(t, n) && t.seats[n]!.no === null);
export const seatOf = (t: Table, no: number, hand: number): number => t.seats.findIndex((q) => q.no === no && q.hand === hand);

const emptySeat = (): Seat => ({ no: null, hand: 0, ready: false });
const nothingReported = (): Reports => ({ loaded: [], startsAt: null, results: [], wantToStop: [] });

export function newTable(id: string, name: string, hands: readonly Slot[]): Table {
  const t: Table = {
    revision: 1, nextNo: 1, members: [], departed: [], seats: SEATS.map(emptySeat), boutCount: 0, bout: null, ...nothingReported(), lastResult: null,
    rule: { stage: ANY, duel: false, cpuLevel: WEAKEST_PARTNER_LEVEL, shuffle: false, cpuMachines: SEATS.map(() => ANY) },
  };
  admit(t, id, name, hands);
  return t;
}

export function admit(t: Table, id: string, name: string, hands: unknown): Member {
  const picks = isList(hands, 2) && hands.length && hands.every(isSlot) ? hands : [{ machine: 0, burst: 0 as BurstId }];
  const before = t.departed.find((m) => m.id === id);
  const m: Member = {
    no: t.nextNo++, id, name: cleanName(name), wins: before?.wins ?? 0, losses: before?.losses ?? 0, grantedUntil: 0,
    hands: picks.map(({ machine, burst }, hand) => ({ machine, burst, watches: before?.hands[hand]?.watches ?? false })),
  };
  t.members.push(m);
  t.departed = t.departed.filter((d) => d !== before);
  seatEveryoneWaiting(t);
  return m;
}

export function removeMember(t: Table, no: number): boolean {
  const member = t.members.find((m) => m.no === no);
  if (!member || t.bout?.seats.includes(no)) return false;
  t.members = t.members.filter((m) => m !== member);
  t.departed = [...t.departed, member].slice(-DEPARTED_REMEMBERED);
  for (const seat of t.seats) if (seat.no === no) Object.assign(seat, emptySeat());
  refillSeats(t);
  return true;
}

function seatEveryoneWaiting(t: Table): void {
  t.seats.forEach((seat, n) => isInUse(t, n) || Object.assign(seat, emptySeat()));
  for (const m of t.members) m.hands.forEach((h, hand) => {
    if (h.watches || seatOf(t, m.no, hand) >= 0) return;
    const vacant = vacantSeats(t);
    const besideOtherHand = seatOf(t, m.no, 1 - hand) ^ 1;
    const seat = vacant.find((n) => n === besideOtherHand) ?? vacant[0];
    if (seat !== undefined) Object.assign(t.seats[seat]!, { no: m.no, hand, ready: false });
  });
}

function refillSeats(t: Table): void {
  seatEveryoneWaiting(t);
  const peopleSeated = new Set(t.seats.flatMap((seat) => (seat.no === null ? [] : [seat.no])));
  if (!t.bout && peopleSeated.size < 2) unready(t);
}

function unready(t: Table): void {
  for (const seat of t.seats) seat.ready = false;
}

export function applyRequest(t: Table, m: Member, request: Request, host: number): boolean {
  switch (request.do) {
    case "loaded": return addLoaded(t, m, request.bout);
    case "finish": return addResult(t, m, request.result);
    case "stop": return setWantToStop(t, m, request.bout, request.on === true);
    case "ready": return setReady(t, m, request.ready === true);
    case "rule": return m.no === host && changeRule(t, request.rule);
    default: return changeHand(t, m, request);
  }
}

function addLoaded(t: Table, m: Member, bout: number): boolean {
  if (t.bout?.id !== bout || t.loaded.includes(m.no)) return false;
  t.loaded.push(m.no);
  return true;
}

function addResult(t: Table, m: Member, result: BoutResult): boolean {
  if (!isResult(result) || t.bout?.id !== result.bout || t.results.some((r) => r.no === m.no && sameResult(r.result, result))) return false;
  const { bout, winner, hash } = result;
  t.results = [...t.results.filter((r) => r.no !== m.no), { no: m.no, result: { bout, winner, hash } }];
  return true;
}

function setWantToStop(t: Table, m: Member, bout: number, on: boolean): boolean {
  if (t.bout?.id !== bout || !t.bout.seats.includes(m.no) || t.wantToStop.includes(m.no) === on) return false;
  t.wantToStop = on ? [...t.wantToStop, m.no] : t.wantToStop.filter((no) => no !== m.no);
  return true;
}

function setReady(t: Table, m: Member, ready: boolean): boolean {
  const own = t.seats.filter((seat) => seat.no === m.no);
  if (t.bout || !own.length) return false;
  for (const seat of own) seat.ready = ready;
  return true;
}

function changeRule(t: Table, change: Partial<Rule> | undefined): boolean {
  const before = JSON.stringify(t.rule);
  const { stage, duel, cpuLevel, shuffle, cpuMachines } = change ?? {};
  if (isAnyOr(stage, STAGES.length)) t.rule.stage = stage;
  if (isCount(cpuLevel, CPU.levels.length)) t.rule.cpuLevel = cpuLevel;
  if (typeof shuffle === "boolean") t.rule.shuffle = shuffle;
  if (typeof duel === "boolean") t.rule.duel = duel;
  if (isCpuMachines(cpuMachines)) t.rule.cpuMachines = [...cpuMachines];
  if (JSON.stringify(t.rule) === before) return false;
  unready(t);
  seatEveryoneWaiting(t);
  return true;
}

function changeHand(t: Table, m: Member, request: HandRequest): boolean {
  if (!isCount(request.hand, m.hands.length)) return false;
  const hand = m.hands[request.hand]!;
  const at = seatOf(t, m.no, request.hand);
  if (t.seats[at]?.ready) return false;
  switch (request.do) {
    case "pick": return pickMachine(hand, request.pick);
    case "watch": return leaveSeat(t, hand, at);
    case "sit": return takeSeat(t, m, request.hand, at, request.seat);
    default: return false;
  }
}

function pickMachine(hand: Hand, pick: Slot): boolean {
  if (!isSlot(pick)) return false;
  hand.machine = pick.machine;
  hand.burst = pick.burst;
  return true;
}

function leaveSeat(t: Table, hand: Hand, at: number): boolean {
  if (hand.watches) return false;
  hand.watches = true;
  if (at >= 0) Object.assign(t.seats[at]!, emptySeat());
  refillSeats(t);
  return true;
}

function takeSeat(t: Table, m: Member, handNo: number, at: number, to: number): boolean {
  if (!isCount(to, SEATS.length) || !isInUse(t, to) || to === at) return false;
  const hand = m.hands[handNo]!;
  const target = t.seats[to]!;
  const canSwap = at >= 0;
  if (target.no !== null && !canSwap) {
    if (!hand.watches) return false;
    hand.watches = false;
    seatEveryoneWaiting(t);
    return true;
  }
  if (target.ready) return false;
  if (canSwap) Object.assign(t.seats[at]!, target);
  Object.assign(target, { no: m.no, hand: handNo });
  hand.watches = false;
  return true;
}

export function notReadyYet(t: Table): Seat[] {
  const seated = t.seats.filter((seat) => seat.no !== null);
  return !t.bout && seated.some((seat) => seat.ready) ? seated.filter((seat) => !seat.ready) : [];
}

export function readyEveryone(t: Table): void {
  for (const seat of notReadyYet(t)) seat.ready = true;
}

export function callBoutWhenReady(t: Table, random: () => number): boolean {
  const seated = t.seats.filter((seat) => seat.no !== null);
  if (t.bout || !seated.length || !seated.every((seat) => seat.ready)) return false;
  t.boutCount++;
  t.bout = planBout(t, random);
  Object.assign(t, nothingReported());
  return true;
}

function planBout(t: Table, random: () => number): BoutPlan {
  const draw = (n: number): number => Math.floor(random() * n);
  const { stage, cpuLevel, cpuMachines } = t.rule;
  const slots = SEATS.map((n): Slot | null => {
    if (!isInUse(t, n)) return null;
    const { no, hand } = t.seats[n]!;
    const own = t.members.find((m) => m.no === no)?.hands[hand];
    return own ? { machine: own.machine, burst: own.burst } : { machine: cpuMachines[n]!, burst: draw(BURSTS.length) as BurstId };
  });
  for (const slot of slots) if (slot?.machine === ANY) {
    const unused = MACHINES.flatMap((m, i) => (m.draft || slots.some((s) => s?.machine === i) ? [] : [i]));
    slot.machine = unused[draw(unused.length)]!;
  }
  const hasPeople = (side: number): boolean => t.seats.some((seat, n) => n >> 1 === side && seat.no !== null);
  const helpsPeopleAgainstCpus = (n: number): boolean => hasPeople(n >> 1) && !hasPeople(1 - (n >> 1));
  return {
    id: draw(UINT32), nthBout: t.boutCount, setup: { stage: stage === ANY ? draw(STAGES.length) : stage, seed: draw(UINT31), slots },
    seats: t.seats.map((seat) => seat.no), hands: t.seats.map((seat) => seat.hand),
    cpuLevels: t.seats.map((seat, n) => (seat.no !== null || helpsPeopleAgainstCpus(n) ? Math.max(WEAKEST_PARTNER_LEVEL, cpuLevel) : cpuLevel)),
  };
}

export function closeBout(t: Table, result: BoutResult | null, random: () => number): void {
  if (result) {
    countWinsAndLosses(t, result.winner);
    t.lastResult = { ...result, disputed: t.results.some((r) => !sameResult(r.result, result)) };
  }
  t.bout = null;
  Object.assign(t, nothingReported());
  unready(t);
  if (result && t.rule.shuffle) shuffleSeats(t, random);
  seatEveryoneWaiting(t);
}

function countWinsAndLosses(t: Table, winner: number): void {
  const isDraw = winner > 1;
  if (isDraw) return;
  for (const m of t.members) {
    const sides = new Set(t.bout!.seats.flatMap((no, n) => (no === m.no ? [n >> 1] : [])));
    if (sides.size !== 1) continue;
    if (sides.has(winner)) m.wins++;
    else m.losses++;
  }
}

function shuffleSeats(t: Table, random: () => number): void {
  const whoSatOutGoesFirst = t.members.flatMap((m) => m.hands.flatMap((h, hand) => (h.watches ? [] : [{ no: m.no, hand, turn: Number(seatOf(t, m.no, hand) >= 0) + random() }]))).sort((a, b) => a.turn - b.turn);
  const places = SEATS.filter((n) => isInUse(t, n)).map((n) => ({ n, lot: random() })).sort((a, b) => a.lot - b.lot);
  for (const seat of t.seats) Object.assign(seat, emptySeat());
  places.forEach(({ n }, i) => {
    const next = whoSatOutGoesFirst[i];
    if (next) Object.assign(t.seats[n]!, { no: next.no, hand: next.hand });
  });
}

const isMemberNo = (v: unknown): boolean => isCount(v, MEMBER_NO_BELOW);
const isNobodyOrMemberNo = (v: unknown): boolean => v === null || isMemberNo(v);
const isHand = (h: Hand): boolean => isSlot(h) && typeof h.watches === "boolean";
const isMember = (m: Member): boolean => !!m && isMemberNo(m.no) && typeof m.id === "string" && typeof m.name === "string" && isList(m.hands, 2) && m.hands.length > 0 && m.hands.every(isHand)
  && isCount(m.wins, 1e6) && isCount(m.losses, 1e6) && isCount(m.grantedUntil, UINT31);
const isSeat = (seat: Seat): boolean => !!seat && isNobodyOrMemberNo(seat.no) && isCount(seat.hand, 2) && typeof seat.ready === "boolean";
const isRule = (rule: Rule): boolean => !!rule && isAnyOr(rule.stage, STAGES.length) && isCount(rule.cpuLevel, CPU.levels.length) && isCpuMachines(rule.cpuMachines);
const isPlan = (b: BoutPlan): boolean => isCount(b.id, UINT32) && isCount(b.nthBout, UINT31)
  && !!b.setup && isCount(b.setup.stage, STAGES.length) && isCount(b.setup.seed, UINT31) && isFour(b.setup.slots) && b.setup.slots.every((s) => s === null || isSlot(s))
  && isFour(b.seats) && b.seats.every(isNobodyOrMemberNo) && isFour(b.hands) && b.hands.every((h) => isCount(h, 2)) && isFour(b.cpuLevels) && b.cpuLevels.every((l) => isCount(l, CPU.levels.length));
const areReports = (r: Reports): boolean => isList(r.loaded, 64) && (r.startsAt === null || Number.isFinite(r.startsAt)) && isList(r.wantToStop, MOST_MEMBERS)
  && isList(r.results, MOST_MEMBERS) && r.results.every((x) => x && isMemberNo(x.no) && isResult(x.result));

export function isTable(v: unknown): v is Table {
  const t = v as Table;
  return !!t && typeof t === "object" && isCount(t.revision, UINT31) && isCount(t.nextNo, MEMBER_NO_BELOW) && isList(t.members, MOST_MEMBERS) && t.members.every(isMember) && isList(t.departed, DEPARTED_REMEMBERED) && t.departed.every(isMember) && isFour(t.seats) && t.seats.every(isSeat) && isRule(t.rule)
    && isCount(t.boutCount, UINT31) && (!t.bout || isPlan(t.bout)) && areReports(t) && (!t.lastResult || isResult(t.lastResult));
}

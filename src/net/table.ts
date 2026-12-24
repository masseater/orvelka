import { STAGES } from "../sim/stage.ts";
import type { Slot } from "../sim/state.ts";
import { type BurstId, BURSTS, CPU, MACHINES } from "../tuning.ts";
import type { BoutPlan } from "./bout.ts";
import { SEATS } from "./timeline.ts";

export const CREW = 8;
export const ANY = -1;
const HELPER = 2;
const NAME = 10;

export interface Hand extends Slot {
  rests: boolean;
}

export interface Member {
  no: number;
  id: string;
  name: string;
  hands: Hand[];
  wins: number;
  losses: number;
  heard: number;
}

interface Seat {
  no: number | null;
  hand: number;
  ready: boolean;
}

export interface Rule {
  stage: number;
  duel: boolean;
  level: number;
  shuffle: boolean;
  crew: number[];
}

export interface Verdict {
  bout: number;
  winner: number;
  hash: number;
}

export interface Table {
  turn: number;
  next: number;
  members: Member[];
  seats: Seat[];
  rule: Rule;
  serial: number;
  bout: BoutPlan | null;
  loaded: number[];
  start: number | null;
  done: { no: number; verdict: Verdict }[];
  dropped: number[];
  last: (Verdict & { split: boolean }) | null;
}

export type Wish =
  | { do: "sit"; hand: number; seat: number }
  | { do: "stand"; hand: number }
  | { do: "pick"; hand: number; pick: Slot }
  | { do: "ready"; ready: boolean }
  | { do: "loaded"; bout: number }
  | { do: "done"; verdict: Verdict; seal: number }
  | { do: "drop"; bout: number; on: boolean }
  | { do: "rule"; rule: Partial<Rule> };

export const agree = (a: Verdict, b: Verdict): boolean => a.hash === b.hash && a.winner === b.winner;
export const whole = (v: unknown, below: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < below;
export const clean = (v: unknown): string => (typeof v === "string" ? [...v.trim()].slice(0, NAME).join("") : "");
const orAny = (v: unknown, below: number): v is number => v === ANY || whole(v, below);
const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const four = (v: unknown): v is unknown[] => list(v, 4) && v.length === 4;
const slotOk = (v: unknown): v is Slot => !!v && typeof v === "object" && whole((v as Slot).machine, MACHINES.length) && whole((v as Slot).burst, BURSTS.length);
const crewOk = (v: unknown): v is number[] => four(v) && v.every((m) => orAny(m, MACHINES.length));

const open = (t: Table, seat: number): boolean => !(t.rule.duel && seat % 2);
const vacate = (q: Seat): Seat => Object.assign(q, { no: null, hand: 0, ready: false });
export const seatIn = (t: Table, no: number, hand: number): number => t.seats.findIndex((q) => q.no === no && q.hand === hand);

export function openTable(id: string, name: string, hands: readonly Slot[]): Table {
  const t: Table = {
    turn: 1, next: 1, members: [], seats: SEATS.map(() => ({ no: null, hand: 0, ready: false })), rule: { stage: ANY, duel: false, level: HELPER, shuffle: false, crew: SEATS.map(() => ANY) },
    serial: 0, bout: null, loaded: [], start: null, done: [], dropped: [], last: null,
  };
  admit(t, id, name, hands);
  return t;
}

function arrange(t: Table): void {
  t.seats.forEach((q, n) => open(t, n) || vacate(q));
  for (const m of t.members) m.hands.forEach((h, hand) => {
    if (h.rests || seatIn(t, m.no, hand) >= 0) return;
    const mate = seatIn(t, m.no, 1 - hand);
    const free = [...(mate < 0 ? [] : [mate ^ 1]), 0, 2, 1, 3].find((n) => open(t, n) && t.seats[n]!.no === null);
    if (free !== undefined) Object.assign(t.seats[free]!, { no: m.no, hand, ready: false });
  });
}

export function admit(t: Table, id: string, name: string, hands: unknown): Member {
  const own = list(hands, 2) && hands.length && hands.every(slotOk) ? hands : [{ machine: 0, burst: 0 as BurstId }];
  const m: Member = { no: t.next++, id, name: clean(name), hands: own.map(({ machine, burst }) => ({ machine, burst, rests: false })), wins: 0, losses: 0, heard: 0 };
  t.members.push(m);
  arrange(t);
  return m;
}

function refill(t: Table): void {
  arrange(t);
  const seated = new Set(t.seats.flatMap((q) => (q.no === null ? [] : [q.no])));
  if (!t.bout && seated.size < 2) for (const q of t.seats) q.ready = false;
}

export function dismiss(t: Table, no: number, random: () => number): boolean {
  if (t.bout?.seats.includes(no) || !t.members.some((m) => m.no === no)) return false;
  t.members = t.members.filter((m) => m.no !== no);
  for (const q of t.seats) if (q.no === no) vacate(q);
  refill(t);
  muster(t, random);
  return true;
}

export function closeBout(t: Table, verdict: Verdict | null, random: () => number): void {
  const { seats } = t.bout!;
  for (const m of verdict ? t.members : []) {
    const sides = new Set(seats.flatMap((no, n) => (no === m.no ? [n >> 1] : [])));
    if (sides.size !== 1 || verdict!.winner > 1) continue;
    if (sides.has(verdict!.winner)) m.wins++;
    else m.losses++;
  }
  if (verdict) t.last = { ...verdict, split: t.done.some((d) => !agree(d.verdict, verdict)) };
  Object.assign(t, { bout: null, start: null, loaded: [], done: [], dropped: [] });
  for (const q of t.seats) q.ready = false;
  if (verdict && t.rule.shuffle) deal(t, random);
  arrange(t);
}

function deal(t: Table, random: () => number): void {
  const due = t.members.flatMap((m) => m.hands.flatMap((h, hand) => (h.rests ? [] : [{ no: m.no, hand, turn: Number(seatIn(t, m.no, hand) >= 0) + random() }]))).sort((a, b) => a.turn - b.turn);
  const places = SEATS.filter((n) => open(t, n)).map((n) => ({ n, lot: random() })).sort((a, b) => a.lot - b.lot);
  t.seats.forEach(vacate);
  places.forEach(({ n }, i) => due[i] && Object.assign(t.seats[n]!, { no: due[i].no, hand: due[i].hand }));
}

export function grant(t: Table, m: Member, wish: Wish, host: number, random: () => number): boolean {
  const heard = obey(t, m, wish, host);
  if (heard) muster(t, random);
  return heard;
}

function obey(t: Table, m: Member, wish: Wish, host: number): boolean {
  if (wish.do === "loaded") {
    if (t.bout?.id !== wish.bout || t.loaded.includes(m.no)) return false;
    t.loaded.push(m.no);
    return true;
  }
  if (wish.do === "done") {
    const v = wish.verdict;
    if (!v || t.bout?.id !== v.bout || t.done.some((d) => d.no === m.no && agree(d.verdict, v)) || !whole(v.winner, 4) || !whole(v.hash, 2 ** 32)) return false;
    t.done = [...t.done.filter((d) => d.no !== m.no), { no: m.no, verdict: { bout: v.bout, winner: v.winner, hash: v.hash } }];
    return true;
  }
  if (wish.do === "drop") {
    if (t.bout?.id !== wish.bout || !t.bout.seats.includes(m.no) || t.dropped.includes(m.no) === (wish.on === true)) return false;
    t.dropped = wish.on ? [...t.dropped, m.no] : t.dropped.filter((n) => n !== m.no);
    return true;
  }
  if (wish.do === "ready") {
    const mine = t.seats.filter((q) => q.no === m.no);
    if (t.bout || !mine.length) return false;
    for (const q of mine) q.ready = wish.ready === true;
    return true;
  }
  if (wish.do === "rule") return m.no === host && revise(t, wish.rule);
  const hand = whole(wish.hand, m.hands.length) ? m.hands[wish.hand]! : null;
  const at = hand ? seatIn(t, m.no, wish.hand) : -1;
  if (!hand || t.seats[at]?.ready) return false;
  if (wish.do === "pick") {
    if (!slotOk(wish.pick)) return false;
    Object.assign(hand, { machine: wish.pick.machine, burst: wish.pick.burst });
    return true;
  }
  if (wish.do === "stand") {
    if (hand.rests) return false;
    hand.rests = true;
    if (at >= 0) vacate(t.seats[at]!);
    refill(t);
    return true;
  }
  if (wish.do !== "sit" || !whole(wish.seat, 4) || !open(t, wish.seat) || wish.seat === at) return false;
  const to = t.seats[wish.seat]!;
  if (at < 0 && to.no !== null) {
    if (!hand.rests) return false;
    hand.rests = false;
    arrange(t);
    return true;
  }
  if (to.ready) return false;
  if (at >= 0) Object.assign(t.seats[at]!, to);
  Object.assign(to, { no: m.no, hand: wish.hand });
  hand.rests = false;
  return true;
}

function revise(t: Table, rule: Partial<Rule> | undefined): boolean {
  const was = JSON.stringify(t.rule);
  const { stage, duel, level, shuffle, crew } = rule ?? {};
  if (orAny(stage, STAGES.length)) t.rule.stage = stage;
  if (whole(level, CPU.levels.length)) t.rule.level = level;
  if (typeof shuffle === "boolean") t.rule.shuffle = shuffle;
  if (typeof duel === "boolean") t.rule.duel = duel;
  if (crewOk(crew)) t.rule.crew = [...crew];
  if (JSON.stringify(t.rule) === was) return false;
  for (const q of t.seats) q.ready = false;
  arrange(t);
  return true;
}

export function tardy(t: Table): Seat[] {
  const seated = t.seats.filter((q) => q.no !== null);
  return !t.bout && seated.some((q) => q.ready) ? seated.filter((q) => !q.ready) : [];
}

export function hurry(t: Table, random: () => number): void {
  for (const q of tardy(t)) q.ready = true;
  muster(t, random);
}

function muster(t: Table, random: () => number): void {
  const seated = t.seats.filter((q) => q.no !== null);
  if (t.bout || !seated.length || !seated.every((q) => q.ready)) return;
  const draw = (n: number): number => Math.floor(random() * n);
  const manned = SEATS.map((n) => t.seats[n]!.no !== null);
  const slots = SEATS.map((n): Slot | null => {
    if (!open(t, n)) return null;
    const { no, hand } = t.seats[n]!;
    const own = t.members.find((m) => m.no === no)?.hands[hand];
    return own ? { machine: own.machine, burst: own.burst } : { machine: t.rule.crew[n]!, burst: draw(BURSTS.length) as BurstId };
  });
  for (const s of slots) if (s?.machine === ANY) {
    const rest = MACHINES.flatMap((m, i) => (m.draft || slots.some((x) => x?.machine === i) ? [] : [i]));
    s.machine = rest[draw(rest.length)]!;
  }
  const crewed = (side: number): boolean => manned[side * 2]! || manned[side * 2 + 1]!;
  const { level, stage } = t.rule;
  t.serial++;
  t.bout = {
    id: draw(2 ** 32), serial: t.serial, setup: { stage: stage === ANY ? draw(STAGES.length) : stage, seed: draw(2 ** 31), slots },
    seats: t.seats.map((q) => q.no), hands: t.seats.map((q) => q.hand), levels: SEATS.map((n) => (manned[n] || (crewed(n >> 1) && !crewed(1 - (n >> 1))) ? Math.max(HELPER, level) : level)),
  };
  Object.assign(t, { loaded: [], start: null, done: [], dropped: [] });
}

const noOk = (v: unknown): boolean => v === null || whole(v, 1e6);
const verdictOk = (v: Verdict): boolean => !!v && whole(v.bout, 2 ** 32) && whole(v.winner, 4) && whole(v.hash, 2 ** 32);
const memberOk = (m: Member): boolean => !!m && whole(m.no, 1e6) && typeof m.id === "string" && typeof m.name === "string" && whole(m.heard, 2 ** 31) && whole(m.wins, 1e6) && whole(m.losses, 1e6)
  && list(m.hands, 2) && m.hands.length > 0 && m.hands.every((h) => slotOk(h) && typeof h.rests === "boolean");

export function sound(v: unknown): v is Table {
  const t = v as Table;
  if (!t || typeof t !== "object" || !whole(t.turn, 2 ** 31) || !whole(t.next, 1e6) || !list(t.members, CREW) || !t.members.every(memberOk)) return false;
  if (!four(t.seats) || !t.seats.every((q) => q && noOk(q.no) && whole(q.hand, 2) && typeof q.ready === "boolean")) return false;
  if (!t.rule || !orAny(t.rule.stage, STAGES.length) || !whole(t.rule.level, CPU.levels.length) || !crewOk(t.rule.crew)) return false;
  if (!whole(t.serial, 2 ** 31) || !list(t.loaded, 64) || !list(t.dropped, CREW) || (t.start !== null && !Number.isFinite(t.start))) return false;
  if (!list(t.done, CREW) || !t.done.every((d) => d && whole(d.no, 1e6) && verdictOk(d.verdict)) || (t.last && !verdictOk(t.last))) return false;
  const b = t.bout;
  if (!b) return true;
  return whole(b.id, 2 ** 32) && whole(b.serial, 2 ** 31) && !!b.setup && whole(b.setup.stage, STAGES.length) && whole(b.setup.seed, 2 ** 31) && four(b.setup.slots) && b.setup.slots.every((s) => s === null || slotOk(s))
    && four(b.seats) && b.seats.every(noOk) && four(b.hands) && b.hands.every((h) => whole(h, 2)) && four(b.levels) && b.levels.every((l) => whole(l, CPU.levels.length));
}

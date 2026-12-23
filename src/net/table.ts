import { STAGES } from "../sim/stage.ts";
import type { Slot } from "../sim/state.ts";
import { type BurstId, MACHINES } from "../tuning.ts";
import type { BoutPlan } from "./bout.ts";
import { SEATS } from "./timeline.ts";

export const CREW = 8;

export interface Member {
  no: number;
  id: string;
  name: string;
  hands: number;
  heard: number;
}

export interface Seat extends Slot {
  no: number | null;
  hand: number;
  ready: boolean;
}

export interface Rule {
  stage: number;
  duel: boolean;
  level: number;
  shuffle: boolean;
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
  wins: number[];
  last: (Verdict & { split: boolean }) | null;
}

export type Wish =
  | { do: "name"; name: string; hands: number }
  | { do: "sit"; seat: number; hand: number }
  | { do: "stand"; hand: number }
  | { do: "pick"; seat: number; machine: number; burst: BurstId }
  | { do: "ready"; ready: boolean }
  | { do: "loaded"; bout: number }
  | { do: "done"; verdict: Verdict }
  | { do: "rule"; rule: Partial<Rule> };

export const whole = (v: unknown, below: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < below;
export const clean = (v: unknown): string => (typeof v === "string" ? [...v.trim()].slice(0, 10).join("") : "");
const open = (t: Table, seat: number): boolean => !(t.rule.duel && seat % 2);
const leaveSeat = (q: Seat): void => {
  q.no = null;
  q.hand = 0;
  q.ready = false;
};

export function openTable(id: string, name: string, hands: number): Table {
  const t: Table = {
    turn: 1, next: 1, members: [], seats: SEATS.map((s) => ({ machine: s, burst: 0, no: null, hand: 0, ready: false })),
    rule: { stage: 0, duel: false, level: 2, shuffle: false }, serial: 0, bout: null, loaded: [], start: null, done: [], wins: [0, 0], last: null,
  };
  admit(t, id, name, hands);
  return t;
}

export function admit(t: Table, id: string, name: string, hands: number): Member {
  const no = t.next++;
  const m: Member = { no, id, name: clean(name), hands: hands === 2 ? 2 : 1, heard: 0 };
  t.members.push(m);
  if (t.bout) return m;
  for (let hand = 0; hand < m.hands; hand++) {
    const seat = (hand ? [t.seats.findIndex((q) => q.no === no) ^ 1, 0, 2, 1, 3] : [0, 2, 1, 3]).find((n) => t.seats[n]?.no === null && open(t, n));
    if (seat !== undefined) Object.assign(t.seats[seat]!, { no, hand, ready: false });
  }
  return m;
}

export function dismiss(t: Table, no: number): boolean {
  if (t.bout?.seats.includes(no) || !t.members.some((m) => m.no === no)) return false;
  t.members = t.members.filter((m) => m.no !== no);
  for (const q of t.seats) if (q.no === no) leaveSeat(q);
  return true;
}

export function closeBout(t: Table, verdict: Verdict, random: () => number): void {
  if (verdict.winner < 2) t.wins[verdict.winner]!++;
  t.last = { ...verdict, split: t.done.some((d) => d.verdict.hash !== verdict.hash || d.verdict.winner !== verdict.winner) };
  t.bout = null;
  t.start = null;
  t.loaded = [];
  t.done = [];
  for (const q of t.seats) q.ready = false;
  if (t.rule.shuffle) deal(t, random);
}

function deal(t: Table, random: () => number): void {
  const places = SEATS.filter((n) => open(t, n));
  const order = places.map((n) => ({ n, r: random() })).sort((a, b) => a.r - b.r).map((o) => ({ ...t.seats[o.n]! }));
  places.forEach((n, i) => Object.assign(t.seats[n]!, order[i]));
}

export function grant(t: Table, m: Member, wish: Wish, host: number, random: () => number): boolean {
  const mine = t.seats.filter((q) => q.no === m.no);
  if (wish.do === "loaded") {
    if (t.bout?.id !== wish.bout || t.loaded.includes(m.no)) return false;
    t.loaded.push(m.no);
    return true;
  }
  if (wish.do === "done") {
    const v = wish.verdict;
    if (!v || t.bout?.id !== v.bout || t.done.some((d) => d.no === m.no) || !whole(v.winner, 4) || !whole(v.hash, 2 ** 32)) return false;
    t.done.push({ no: m.no, verdict: { bout: v.bout, winner: v.winner, hash: v.hash } });
    return true;
  }
  if (t.bout) return false;
  if (wish.do === "name") {
    Object.assign(m, { name: clean(wish.name), hands: wish.hands === 2 ? 2 : 1 });
    for (const q of mine) if (q.hand >= m.hands) leaveSeat(q);
    return true;
  }
  if (wish.do === "sit") {
    const q = whole(wish.seat, 4) && open(t, wish.seat) ? t.seats[wish.seat]! : null;
    if (!q || q.no !== null || !whole(wish.hand, m.hands)) return false;
    const old = mine.find((x) => x.hand === wish.hand);
    if (old) {
      const { machine, burst } = old;
      Object.assign(old, { machine: q.machine, burst: q.burst });
      Object.assign(q, { machine, burst });
      leaveSeat(old);
    }
    Object.assign(q, { no: m.no, hand: wish.hand, ready: false });
    return true;
  }
  if (wish.do === "stand") {
    const old = mine.find((x) => x.hand === wish.hand);
    if (old) leaveSeat(old);
    return !!old;
  }
  if (wish.do === "pick") {
    const q = whole(wish.seat, 4) ? t.seats[wish.seat]! : null;
    if (!q || !whole(wish.machine, MACHINES.length) || !whole(wish.burst, 4)) return false;
    if (q.no !== m.no && !(q.no === null && m.no === host)) return false;
    Object.assign(q, { machine: wish.machine, burst: wish.burst });
    return true;
  }
  if (wish.do === "ready") {
    if (!mine.length) return false;
    for (const q of mine) q.ready = wish.ready === true;
    if (t.seats.every((q) => q.no === null || q.ready)) call(t, random);
    return true;
  }
  if (wish.do === "rule" && m.no === host && wish.rule) {
    const { stage, duel, level, shuffle } = wish.rule;
    if (whole(stage, STAGES.length)) t.rule.stage = stage;
    if (whole(level, 5)) t.rule.level = level;
    if (typeof shuffle === "boolean") t.rule.shuffle = shuffle;
    if (typeof duel === "boolean") t.rule.duel = duel;
    t.seats.forEach((q, n) => open(t, n) || leaveSeat(q));
    return true;
  }
  return false;
}

function call(t: Table, random: () => number): void {
  t.serial++;
  t.bout = {
    id: Math.floor(random() * 2 ** 32),
    serial: t.serial,
    setup: { stage: t.rule.stage, seed: Math.floor(random() * 2 ** 31), slots: t.seats.map((q, n) => (open(t, n) ? { machine: q.machine, burst: q.burst } : null)) },
    seats: t.seats.map((q, n) => (open(t, n) ? q.no : null)),
    levels: t.seats.map(() => t.rule.level),
  };
  t.loaded = [];
  t.start = null;
  t.done = [];
}

const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const slotOk = (v: unknown): boolean => v === null || (typeof v === "object" && whole((v as Slot).machine, MACHINES.length) && whole((v as Slot).burst, 4));
const noOk = (v: unknown): boolean => v === null || whole(v, 1e6);
const verdictOk = (v: Verdict): boolean => !!v && whole(v.bout, 2 ** 32) && whole(v.winner, 4) && whole(v.hash, 2 ** 32);

export function sound(v: unknown): v is Table {
  const t = v as Table;
  if (!t || typeof t !== "object" || !whole(t.turn, 2 ** 31) || !whole(t.next, 1e6) || !list(t.members, CREW) || !list(t.seats, 4) || t.seats.length !== 4) return false;
  if (!t.members.every((m) => m && whole(m.no, 1e6) && typeof m.id === "string" && typeof m.name === "string" && (m.hands === 1 || m.hands === 2) && whole(m.heard, 2 ** 31))) return false;
  if (!t.seats.every((q) => q && slotOk(q) && noOk(q.no) && whole(q.hand, 2) && typeof q.ready === "boolean")) return false;
  if (!t.rule || !whole(t.rule.stage, STAGES.length) || !whole(t.rule.level, 5)) return false;
  if (!whole(t.serial, 2 ** 31) || !list(t.loaded, 64) || !list(t.wins, 2) || (t.start !== null && !Number.isFinite(t.start))) return false;
  if (!list(t.done, CREW) || !t.done.every((d) => d && whole(d.no, 1e6) && verdictOk(d.verdict)) || (t.last && !verdictOk(t.last))) return false;
  const b = t.bout;
  if (!b) return true;
  return whole(b.id, 2 ** 32) && whole(b.serial, 2 ** 31) && !!b.setup && whole(b.setup.stage, STAGES.length) && whole(b.setup.seed, 2 ** 31) && list(b.setup.slots, 4) && b.setup.slots.length === 4
    && b.setup.slots.every(slotOk) && list(b.seats, 4) && b.seats.length === 4 && b.seats.every(noOk) && list(b.levels, 4) && b.levels.length === 4 && b.levels.every((l) => whole(l, 5));
}

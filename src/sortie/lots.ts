import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import type { Kind } from "./config.ts";
import { PLAYERS, WATCHED, type Cast, type Form, type Seat } from "./form.ts";

export interface Past {
  own: number[];
  rest: number[];
}

interface Draw {
  machine: number;
  from: number | null;
}

const PLAYING: Record<Kind, readonly Seat[]> = {
  tag: PLAYERS,
  pair: PLAYERS,
  solo: ["me", "foeA"],
  training: ["me", "foeA"],
  course: ["me", "mate"],
  watch: WATCHED,
  endless: [],
};
const KEEP: Record<keyof Past, number> = { own: 3, rest: 5 };
const HOPS: readonly number[] = [50, 100, 155, 215, 285, 365, 460, 575];
const STAGGER = 130;
const SLOWEST = 50;

export const stride = (n: number): number => [5, 7, 11].find((k) => n % k)!;

export class Lots {
  private past: () => Past;
  private random: () => number;
  hands: Partial<Record<Seat, Draw>> = {};
  private clock = 0;
  private last = 0;
  beat = 0;

  constructor(past: () => Past, random: () => number) {
    this.past = past;
    this.random = random;
  }

  of(seat: Seat, not: readonly number[] = [], keep = false): number {
    const held = this.hands[seat];
    return held && (keep || !not.includes(held.machine)) ? held.machine : this.draw(seat, not);
  }

  draw(seat: Seat, not: readonly number[] = []): number {
    const which = seat === "me" ? "own" : "rest";
    const past = this.past()[which];
    const fresh = (): number[] => ROSTER.filter((i) => !past.includes(i) && !not.includes(i));
    if (!fresh().length) past.splice(0, past.length - KEEP[which]);
    const pool = fresh();
    const machine = pool[Math.floor(this.random() * pool.length)]!;
    past.push(machine);
    this.hands[seat] = { machine, from: null };
    return machine;
  }

  cast(kind: Kind, f: Form, keep = false): Cast {
    const seats = PLAYING[kind];
    const out = { ...f, lots: seats.some((k) => f[k] === ANY) };
    for (const k of seats)
      if (f[k] === ANY)
        out[k] = this.of(
          k,
          k === "me" ? [] : seats.flatMap((x) => (x === k || out[x] === ANY ? [] : [out[x]])),
          keep,
        );
    return out;
  }

  get gone(): readonly number[] {
    const { me } = this.hands;
    return this.past().own.filter((i) => me?.from !== null || i !== me.machine);
  }

  get drawn(): number[] {
    return Object.values(this.hands).map((d) => d.machine);
  }

  choose(seat: Seat, v: number): void {
    if (v !== ANY) delete this.hands[seat];
    else if (this.hands[seat]?.from !== null) delete this.hands[seat];
  }

  spend(): void {
    this.hands = {};
  }

  private hop(d: Draw): number {
    if (d.from === null) return 0;
    const n = HOPS.findIndex((t) => this.clock - d.from! < t);
    return n < 0 ? HOPS.length : n;
  }

  face(seat: Seat): number {
    const d = this.hands[seat]!;
    if (d.from === null)
      d.from =
        this.clock +
        Object.values(this.hands).filter((x) => x.from !== null && x.from >= this.clock).length *
          STAGGER;
    return ROSTER[
      (ROSTER.indexOf(d.machine) + (HOPS.length - this.hop(d)) * stride(ROSTER.length)) %
        ROSTER.length
    ]!;
  }

  still(seat: Seat): boolean {
    const d = this.hands[seat];
    return !d || (d.from !== null && this.hop(d) === HOPS.length);
  }

  get rolling(): boolean {
    return Object.values(this.hands).some((d) => d.from !== null && this.hop(d) < HOPS.length);
  }

  land(): void {
    for (const d of Object.values(this.hands)) if (d.from !== null) d.from = -Infinity;
    this.beat++;
  }

  tick(now: number): "hop" | "land" | null {
    const shown = Object.values(this.hands).filter((d) => d.from !== null);
    const was = shown.map((d) => this.hop(d));
    this.clock += Math.min(SLOWEST, Math.max(0, now - this.last));
    this.last = now;
    const is = shown.map((d) => this.hop(d));
    if (is.every((n, i) => n === was[i])) return null;
    this.beat++;
    if (is.some((n, i) => n === HOPS.length && was[i] !== n)) return "land";
    const next = shown.reduce(
      (best, d, i) =>
        was[i]! < HOPS.length && (best < 0 || d.from! < shown[best]!.from!) ? i : best,
      -1,
    );
    return is[next] === was[next] ? null : "hop";
  }
}

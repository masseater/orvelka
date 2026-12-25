import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import type { Kind } from "./config.ts";
import { PLAYERS, WATCHED, type Cast, type Form, type Seat } from "./form.ts";

export interface Past {
  own: number[];
  rest: number[];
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

export class Lots {
  private past: () => Past;
  private random: () => number;
  private hands: Partial<Record<Seat, number>> = {};

  constructor(past: () => Past, random: () => number) {
    this.past = past;
    this.random = random;
  }

  of(seat: Seat, not: readonly number[] = []): number {
    const held = this.hands[seat];
    return held === undefined || not.includes(held) ? this.draw(seat, not) : held;
  }

  draw(seat: Seat, not: readonly number[] = []): number {
    const which = seat === "me" ? "own" : "rest";
    const past = this.past()[which];
    const fresh = (): number[] => ROSTER.filter((i) => !past.includes(i) && !not.includes(i));
    if (!fresh().length) past.splice(0, past.length - KEEP[which]);
    const pool = fresh();
    const machine = pool[Math.floor(this.random() * pool.length)]!;
    past.push(machine);
    this.hands[seat] = machine;
    return machine;
  }

  cast(kind: Kind, f: Form): Cast {
    const seats = PLAYING[kind];
    const out = { ...f, lots: seats.some((k) => f[k] === ANY) };
    for (const k of seats)
      if (f[k] === ANY)
        out[k] = this.of(
          k,
          k === "me" ? [] : seats.flatMap((x) => (x === k || out[x] === ANY ? [] : [out[x]])),
        );
    return out;
  }

  get drawn(): number[] {
    return Object.values(this.hands);
  }

  drop(seat: Seat): void {
    delete this.hands[seat];
  }

  spend(): void {
    this.hands = {};
  }
}

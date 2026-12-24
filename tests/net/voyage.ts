import { expect } from "vitest";
import { AUTO } from "../../src/net/timeline.ts";
import { type Habit, Sailor, plain } from "./sailor.ts";
import { Sea, type Weather } from "./sea.ts";

export const fibre: Weather = { delay: 10, sway: 2, loss: 0.002, twice: 0 };
export const wifi: Weather = { delay: 20, sway: 12, loss: 0.01, twice: 0.001 };
export const phone: Weather = { delay: 35, sway: 25, loss: 0.02, twice: 0.001, burst: { every: 4000, last: 150, delay: 120 } };
export const abroad: Weather = { delay: 90, sway: 10, loss: 0.01, twice: 0 };
export const awful: Weather = { delay: 60, sway: 40, loss: 0.1, twice: 0.01, burst: { every: 3000, last: 250, delay: 250 } };

export interface Voyage {
  sea: Sea;
  crew: Sailor[];
  underway: (after: number, run: () => void) => void;
}

export function voyage(seed: number, weather: Weather, n: number, habit: Habit = {}): Voyage {
  const sea = new Sea(seed, weather);
  const crew = ["a", "b", "c", "d", "e", "f"].slice(0, n).map((id, i) => new Sailor(sea, id, { opens: i === 0, skew: i * 5000 * (i % 2 ? 1 : -0.1), drift: 1 + (i - 1.5) * 4e-5, ready: false, ...habit }));
  for (const [i, a] of crew.entries()) for (const b of crew.slice(i + 1)) sea.at(i * 300 + 100, () => sea.connect(a.id, b.id));
  sea.at(2500, () => crew.forEach((c) => c.room.table?.seats.some((q) => q.no === c.room.no) && c.wish({ do: "ready", ready: true })));
  return { sea, crew, underway: (after, run) => sea.at(6000 + after, run) };
}

export function finish({ sea, crew }: Voyage, who = crew): void {
  const ended = sea.sail(400000, () => who.every((c) => c.dead || c.endings.length));
  expect(ended).toBe(true);
  sea.sail(sea.now + 8000);
}

export function alike(crew: Sailor[], mends = false): void {
  const ends = crew.map((c) => c.endings.at(-1));
  expect(ends.map((e) => e?.hash)).toEqual(crew.map(() => ends[0]?.hash));
  expect(ends.map((e) => e?.winner)).toEqual(crew.map(() => ends[0]?.winner));
  expect(ends[0]?.hash).toBeDefined();
  for (const c of crew) {
    expect(plain(c.bouts.at(-1)!)).toBe(ends[0]!.hash);
    if (!mends) expect(c.bouts.at(-1)!.mended).toBe(0);
    expect(c.room.table!.last).toMatchObject({ winner: ends[0]!.winner, hash: ends[0]!.hash, split: false });
    expect(c.room.table!.bout).toBeNull();
  }
  for (const c of crew) expect({ turn: c.room.table!.turn, host: c.room.host, members: c.room.table!.members }).toEqual({ turn: crew[0]!.room.table!.turn, host: crew[0]!.room.host, members: crew[0]!.room.table!.members });
}

const tally = (c: Sailor, slot: number, counts: (said: number, run: number) => boolean): number => {
  const b = c.bouts.at(-1)!;
  let n = 0;
  for (let f = 0; f < b.final; f++) if (counts(b.said[slot]!.at(f), b.tape[slot]!.at(f))) n++;
  return n;
};

export const autos = (c: Sailor, slot: number): number => tally(c, slot, (_, run) => run >= AUTO);

export const dropped = (c: Sailor, slot: number): number => tally(c, slot, (said, run) => said >= 0 && said !== run);

export const united = (crew: Sailor[]): boolean => {
  const [host, ...rest] = crew.filter((c) => c.room.hosting);
  return !!host && !rest.length && crew.every((c) => c.room.host === host.room.no);
};

export const seatOf = (c: Sailor): number => c.bouts.at(-1)!.plan.seats.indexOf(c.room.no);

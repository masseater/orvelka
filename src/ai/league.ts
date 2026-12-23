import { Cpu } from "./cpu.ts";
import { ST, type MatchSetup, type SimEvent, type World, createWorld } from "../sim/state.ts";
import { hashWorld, stepWorld } from "../sim/world.ts";

const STATE_NAMES: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

export type Deed = "land" | "splice" | "haul" | "snap" | "trip" | "taut" | "route" | "chop" | "hop" | "call" | "burst" | "super" | "guard" | "counter" | "kill";
const DEEDS: Partial<Record<SimEvent["t"], (v: number) => Deed | undefined>> = {
  land: () => "land", splice: () => "splice", haul: () => "haul", snap: () => "snap", trip: () => "trip", taut: () => "taut", cancel: (v) => (v ? "chop" : "route"),
  jump: (v) => (v ? "hop" : undefined), call: () => "call", burst: () => "burst", super: () => "super", guard: () => "guard", counter: () => "counter", kill: () => "kill",
};

export interface Tally {
  winner: number;
  frames: number;
  gauge: [number, number];
  dealt: number[];
  byAction: Record<string, { uses: number; hits: number; damage: number }>;
  deeds: Partial<Record<Deed, number>>;
  opens: Record<string, number>;
  caught: number;
  hash: number;
}

export function playMatch(setup: MatchSetup, level: number | number[], watch?: (w: World) => void): Tally {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, Array.isArray(level) ? level[f.slot]! : level, setup.seed));
  const t: Tally = { winner: 2, frames: 0, gauge: [0, 0], dealt: [0, 0, 0, 0], byAction: {}, deeds: {}, opens: {}, caught: 0, hash: 0 };
  const row = (id: string) => (t.byAction[id] ??= { uses: 0, hits: 0, damage: 0 });
  while (!w.over && w.frame < 60 * 60 * 6) {
    const before = w.fighters.map((f) => ({ st: f.st, corr: f.corr, act: f.mk ? "melee" : (f.act?.id ?? "") }));
    stepWorld(w, [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? 5));
    for (const e of w.events) {
      const deed = DEEDS[e.t]?.(e.v);
      if (deed) t.deeds[deed] = (t.deeds[deed] ?? 0) + 1;
      if (e.t === "charge" || e.t === "super") row(e.s).uses++;
      if (e.t !== "hit") continue;
      const prior = before[w.fighters.findIndex((f) => f.slot === e.a)]!;
      if (prior.corr === 0) {
        const k = prior.st === ST.act ? prior.act : STATE_NAMES[prior.st]!;
        t.opens[k] = (t.opens[k] ?? 0) + 1;
      }
      const r = row(e.s);
      r.hits++;
      r.damage += e.v;
      t.dealt[e.b]! += e.v;
    }
    watch?.(w);
  }
  t.caught = w.fighters.reduce((n, f) => n + f.caught, 0);
  t.winner = w.winner;
  t.frames = w.frame;
  t.gauge = [w.gauge[0], w.gauge[1]];
  t.hash = hashWorld(w);
  return t;
}

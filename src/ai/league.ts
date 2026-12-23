import { Cpu } from "./cpu.ts";
import { ST, type MatchSetup, type World, bySlot, createWorld } from "../sim/state.ts";
import { hashWorld, stepWorld } from "../sim/world.ts";

const STATE_NAMES: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

export interface Tally {
  winner: number;
  frames: number;
  gauge: [number, number];
  dealt: number[];
  byAction: Record<string, { uses: number; hits: number; damage: number }>;
  landHits: number;
  hits: number;
  splices: number;
  hauls: number;
  snaps: number;
  trips: number;
  tauts: number;
  lands: number;
  caught: number;
  opens: Record<string, number>;
  hash: number;
}

export function playMatch(setup: MatchSetup, level: number | number[], watch?: (w: World) => void): Tally {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, Array.isArray(level) ? level[f.slot]! : level, setup.seed));
  const t: Tally = { winner: 2, frames: 0, gauge: [0, 0], dealt: [0, 0, 0, 0], byAction: {}, landHits: 0, hits: 0, splices: 0, hauls: 0, snaps: 0, trips: 0, tauts: 0, lands: 0, caught: 0, opens: {}, hash: 0 };
  const row = (id: string) => (t.byAction[id] ??= { uses: 0, hits: 0, damage: 0 });
  const landed = [-99, -99, -99, -99];
  while (!w.over && w.frame < 60 * 60 * 6) {
    const before = w.fighters.map((f) => ({ st: f.st, corr: f.corr, act: f.mk ? "mk" : (f.act?.id ?? "") }));
    const pads = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? 5);
    stepWorld(w, pads);
    for (const e of w.events) {
      if (e.t === "charge" || e.t === "super") row(e.s).uses++;
      if (e.t === "swing" && e.v === 0) row(e.s).uses++;
      if (e.t === "land") landed[e.a] = w.frame;
      if (e.t === "splice") t.splices++;
      if (e.t === "haul") t.hauls++;
      if (e.t === "snap") t.snaps++;
      if (e.t === "trip") t.trips++;
      if (e.t === "taut") t.tauts++;
      if (e.t === "land") t.lands++;
      if (e.t === "hit") {
        const prior = before[w.fighters.findIndex((f) => f.slot === e.a)]!;
        if (prior.corr === 0) {
          const k = prior.st === ST.act && prior.act === "mk" ? "melee" : prior.st === ST.act ? prior.act : STATE_NAMES[prior.st]!;
          t.opens[k] = (t.opens[k] ?? 0) + 1;
        }
        const r = row(e.s);
        r.hits++;
        r.damage += e.v;
        t.hits++;
        t.dealt[e.b]! += e.v;
        const v = bySlot(w, e.a)!;
        if (w.frame - landed[e.a]! < 42 && v.corr <= 0.5) t.landHits++;
      }
    }
    watch?.(w);
  }
  t.caught = w.fighters.reduce((s, f) => s + f.caught, 0);
  t.winner = w.winner;
  t.frames = w.frame;
  t.gauge = [w.gauge[0], w.gauge[1]];
  t.hash = hashWorld(w);
  return t;
}

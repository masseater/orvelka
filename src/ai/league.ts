import { Cpu } from "./cpu.ts";
import { type MatchSetup, type World, bySlot, createWorld } from "../sim/state.ts";
import { hashWorld, stepWorld } from "../sim/world.ts";

export interface Tally {
  winner: number;
  frames: number;
  gauge: [number, number];
  dealt: number[];
  byAction: Record<string, { uses: number; hits: number; damage: number }>;
  landHits: number;
  hits: number;
  splices: number;
  hash: number;
}

export function playMatch(setup: MatchSetup, level: number | number[], watch?: (w: World) => void): Tally {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, Array.isArray(level) ? level[f.slot]! : level, setup.seed));
  const t: Tally = { winner: 2, frames: 0, gauge: [0, 0], dealt: [0, 0, 0, 0], byAction: {}, landHits: 0, hits: 0, splices: 0, hash: 0 };
  const row = (id: string) => (t.byAction[id] ??= { uses: 0, hits: 0, damage: 0 });
  const landed = [-99, -99, -99, -99];
  while (!w.over && w.frame < 60 * 60 * 6) {
    const pads = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? 5);
    stepWorld(w, pads);
    for (const e of w.events) {
      if (e.t === "charge" || e.t === "super") row(e.s).uses++;
      if (e.t === "swing" && e.v === 0) row(e.s).uses++;
      if (e.t === "land") landed[e.a] = w.frame;
      if (e.t === "splice") t.splices++;
      if (e.t === "hit") {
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
  t.winner = w.winner;
  t.frames = w.frame;
  t.gauge = [w.gauge[0], w.gauge[1]];
  t.hash = hashWorld(w);
  return t;
}

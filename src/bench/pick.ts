import { parse, ready, rig } from "../../tests/drive.ts";
import { NEUTRAL } from "../sim/input.ts";
import { type Fighter, spec, stageOf } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { CARDS, isMelee } from "../tuning.ts";

export const MASH = Array.from({ length: 9 }, () => "5B 5*9").join(" ");

export function scriptOf(f: Fighter, move: string, air: boolean): string {
  const up = air ? "5C*30 5*6" : "5*12";
  const c = [...CARDS.values()].find((q) => q.machine === f.machine && (q.id === `${spec(f).id}.${move}` || q.key === move));
  if (!c) throw new Error(`${spec(f).id} に ${move} はない`);
  const start = ready(f, c);
  if (c.weapon === "chargeShot") return `${up} 5A*${spec(f).charge.shot} 5*140`;
  return `${up} ${start} ${isMelee(c.def) ? `5*7 ${MASH} 5*60` : "5*160"}`;
}

export function pick(machine: number, script: (f: Fighter) => string, o: { dist: number }): number[] {
  const { w } = rig([machine, null, machine === 1 ? 0 : 1], { dist: o.dist });
  const f = w.fighters[0]!;
  const words = parse(script(f));
  const out: number[] = [];
  for (let t = 0; t < words.length; t++) {
    if (f.stop > 0) {
      stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
      continue;
    }
    if (f.mk && f.mPhase === 0 && f.af === 5) out.push(t);
    const s = stageOf(f);
    if (s) {
      const list = [Math.round(s.start * 0.6), s.start - 3, s.start - 1, s.start, s.start + 3, ...(s.active > 8 ? [s.start + 9, s.start + 15] : []), s.start + 12, s.total - 6];
      if (list.includes(f.af)) out.push(t);
    } else if (f.act) {
      const a = f.act;
      const last = Math.max(a.start, ...(a.spawns ?? []).map((q) => q.at));
      const list = [Math.round(a.start * 0.5), a.start - 1, a.start + 1, a.start + 4, a.start + 9, Math.round((last + a.total) / 2), a.total - 4, ...(last > a.start + 12 ? [Math.round((a.start + last) / 2), last] : [])];
      if (list.includes(f.af)) out.push(t);
    }
    stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
  }
  return [...new Set(out)];
}

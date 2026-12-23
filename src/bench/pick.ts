import { parse, rig } from "../../tests/drive.ts";
import { NEUTRAL } from "../sim/input.ts";
import { spec } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";

const LEVER: Record<string, string> = { n: "5", f: "8", s: "6", b: "2", d: "5" };
const KEYS: Record<string, string> = { main: "A", sub: "S", spshot: "X", spmelee: "Z", cs: "A", super: "E" };

export function scriptOf(move: string, air: boolean): string {
  const [name, lever] = move.split(".");
  const up = air ? "5C*30 5*6 " : "5*12 ";
  if (name && LEVER[name]) {
    const dir = LEVER[name]!;
    const begin = name === "d" ? "5C 5*2 5C*14 " : "";
    return `${up}${begin}${dir}B ${dir}*7 ${Array.from({ length: 9 }, () => "5B 5*9").join(" ")} 5*60`;
  }
  const dir = lever === "side" ? "6" : lever === "back" ? "2" : lever === "fore" ? "8" : "5";
  if (name === "cs") return `${up}5A*90 5*140`;
  return `${up}${dir}${KEYS[name!] ?? "A"} 5*160`;
}

export function pick(machine: number, script: string, o: { dist: number }): number[] {
  const { w } = rig([machine, null, machine === 1 ? 0 : 1], { dist: o.dist });
  const f = w.fighters[0]!;
  const words = parse(script);
  const out: number[] = [];
  for (let t = 0; t < words.length; t++) {
    if (f.stop > 0) {
      stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
      continue;
    }
    if (f.mk && f.mPhase === 0 && f.af === 5) out.push(t);
    if (f.mk && f.mPhase === 1) {
      const s = spec(f).melee[f.mk].stages[f.mStage]!;
      const list = [Math.round(s.start * 0.6), s.start - 3, s.start - 1, s.start, s.start + 3, ...(s.active > 8 ? [s.start + 9, s.start + 15] : []), s.start + 12, s.total - 6];
      if (list.includes(f.af)) out.push(t);
    } else if (f.act) {
      const a = f.act;
      const last = Math.max(a.start, ...(a.spawns ?? []).map((s) => s.at));
      const list = [Math.round(a.start * 0.5), a.start - 1, a.start + 1, a.start + 4, a.start + 9, Math.round((last + a.total) / 2), a.total - 4, ...(last > a.start + 12 ? [Math.round((a.start + last) / 2), last] : [])];
      if (list.includes(f.af)) out.push(t);
    }
    stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
  }
  return [...new Set(out)];
}

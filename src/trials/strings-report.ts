import { MACHINES, machineIndex } from "#/tuning/index.ts";
import { SCENES, faultsOf, perform, plansOf } from "./strings.ts";

export function reportStrings(only: string): void {
  const [id] = only.split(".");
  const list = id ? [machineIndex(id)] : MACHINES.map((_, i) => i);
  const cell = (v: number | string, n: number): string => String(v).padStart(n);
  console.log(`${"技".padEnd(27)} 全体(F) 威力 動いた距離(m) 最速(m/F)  抜けられる場面`);
  for (const m of list) {
    for (const p of plansOf(m).filter((q) => q.name.startsWith(only))) {
      const r = perform(p, SCENES[0]!, false);
      console.log(
        `${p.name.padEnd(28)} ${cell(r.frames, 6)} ${cell(Math.round(r.dmg), 5)} ${cell(Math.round(r.walked), 10)} ${cell(r.top.toFixed(1), 10)}  ${faultsOf(p).join(" / ")}`,
      );
    }
  }
}

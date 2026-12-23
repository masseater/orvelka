import { BTN, packPad } from "../src/sim/input.ts";
import { ST, type SimEvent, type World, createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import type { BurstId } from "../src/tuning.ts";

const DIRS: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
  "1": [-1, -1], "2": [0, -1], "3": [1, -1], "4": [-1, 0], "5": [0, 0], "6": [1, 0], "7": [-1, 1], "8": [0, 1], "9": [1, 1],
};
const KEYS: Record<string, number> = { A: BTN.shot, B: BTN.melee, C: BTN.jump, D: BTN.search, S: BTN.sub, X: BTN.spShot, Z: BTN.spMelee, E: BTN.burst, L: BTN.line };

export function parse(script: string): number[] {
  const out: number[] = [];
  for (const token of script.trim().split(/\s+/)) {
    const [head, count] = token.split("*");
    let dir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];
    let btn = 0;
    for (const c of head!) {
      if (DIRS[c]) dir = DIRS[c]!;
      else btn |= KEYS[c] ?? 0;
    }
    const word = packPad({ x: dir[0], y: dir[1], btn });
    for (let i = 0; i < Number(count ?? 1); i++) out.push(word);
  }
  return out;
}

export interface Rig {
  w: World;
  log: (SimEvent & { f: number })[];
  play: (scripts: (string | undefined)[], extra?: number, watch?: (w: World) => void) => void;
}

export function rig(machines: (number | null)[], o: { stage?: number; dist?: number; burst?: BurstId; training?: boolean } = {}): Rig {
  const w = createWorld({
    stage: o.stage ?? 0, seed: 1, training: o.training ?? false,
    slots: machines.map((m) => (m === null ? null : { machine: m, burst: o.burst ?? 0 })),
  });
  w.stage = { ...w.stage, solids: [], half: 900 };
  const d = o.dist ?? 100;
  for (const f of w.fighters) {
    f.x = f.slot % 2 ? 60 : 0;
    f.z = f.team === 0 ? d / 2 : -d / 2;
    f.y = 0;
    f.yaw = f.team === 0 ? Math.PI : 0;
  }
  const log: Rig["log"] = [];
  return {
    w, log,
    play(scripts, extra = 0, watch) {
      const words = scripts.map((s) => (s ? parse(s) : []));
      const n = Math.max(0, ...words.map((x) => x.length)) + extra;
      for (let i = 0; i < n; i++) {
        stepWorld(w, words.map((x) => x[i] ?? packPad({ x: 0, y: 0, btn: 0 })));
        for (const e of w.events) log.push({ ...e, f: w.frame });
        watch?.(w);
      }
    },
  };
}
export { ST };

import { describe, expect, test } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { playMatch } from "../src/ai/league.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { type SimEvent, aimedAt, bySlot, createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { type BurstId, machineIndex } from "../src/tuning.ts";
import { setupOf } from "./drive.ts";

describe("CPU", () => {
  test("入力を読まない。見えるのは反応の遅れの分だけ前の場面", () => {
    const run = (late: boolean) => {
      const w = createWorld({ stage: 0, seed: 5, slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null] });
      const mind = new Cpu(2, 4, 5);
      const out: number[] = [];
      for (let i = 0; i < 260; i++) {
        const human = i >= 240 && late ? 5 | (1 << 4) : NEUTRAL;
        const foe = mind.think(w);
        out.push(foe);
        stepWorld(w, [human, NEUTRAL, foe, NEUTRAL]);
      }
      return out;
    };
    expect(run(true).slice(0, 253)).toEqual(run(false).slice(0, 253));
  });
  test("変形して飛び、押し続けて撃ち、巻き切ってから撃ち、水面を跳ねる", { timeout: 60000 }, () => {
    const crew = ["ballast", "skipjack", "outrigger", "capstan"];
    const log: SimEvent[] = [];
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 41 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        log.push(...w.events);
      });
    }
    const count = (t: SimEvent["t"], slot: number, s = "", v = -1): number => log.filter((e) => e.t === t && e.a === slot && e.s.startsWith(s) && (v < 0 || e.v === v)).length;
    crew.forEach((id, slot) => expect(count("morph", slot, "", 1), id).toBeGreaterThan(6));
    expect(count("shoot", 0, "ballast.main") / count("charge", 0, "ballast.main")).toBeGreaterThan(3);
    expect(count("skip", 1)).toBeGreaterThan(2);
    expect(count("charge", 3, "capstan.main.three")).toBeGreaterThan(2);
  });
  test("ブーストが減ると、離れていても、ぴょん格で早く地面へ降りる", { timeout: 60000 }, () => {
    const crew = ["halyard", "cutwater", "harpoon", "ballast"];
    const used = [0, 0, 0, 0];
    let away = 0;
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 61 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        for (const e of w.events) {
          if (e.t !== "charge" || e.s !== `${crew[e.a]}.b`) continue;
          used[e.a]!++;
          const [f, t] = [bySlot(w, e.a)!, bySlot(w, aimedAt(bySlot(w, e.a)!))!];
          if (Math.hypot(f.x - t.x, f.z - t.z) > 60) away++;
        }
      });
    }
    crew.forEach((id, slot) => expect(used[slot], id).toBeGreaterThan(0));
    expect(away).toBeGreaterThan(2);
  });
  test("強いほど勝つ", { timeout: 60000 }, () => {
    let won = 0;
    for (let s = 0; s < 24; s++) {
      const side = s % 2;
      const t = playMatch(setupOf(300 + s), [0, 1, 2, 3].map((i) => (i >> 1 === side ? 4 : 1)));
      if (t.winner === side) won++;
    }
    expect(won).toBeGreaterThan(17);
  });
});

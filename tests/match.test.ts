import { describe, expect, test } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { playMatch } from "../src/ai/league.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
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

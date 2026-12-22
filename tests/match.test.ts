import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { playMatch } from "../src/ai/league.ts";
import { packWords, unpackWords } from "../src/app/save.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { type MatchSetup, type World, createWorld } from "../src/sim/state.ts";
import { hashWorld, stepWorld } from "../src/sim/world.ts";
import { MACHINES, type BurstId } from "../src/tuning.ts";

const setupOf = (seed: number): MatchSetup => ({
  stage: seed % 3, seed, slots: [0, 1, 2, 3].map((i) => ({ machine: (seed * 7 + i * 3 + (seed >> i)) % MACHINES.length, burst: ((seed + i) % 4) as BurstId })),
});
function record(setup: MatchSetup, level = 4): { tracks: number[][]; hashes: number[]; end: World } {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, level, setup.seed));
  const tracks: number[][] = [[], [], [], []];
  const hashes: number[] = [];
  while (!w.over) {
    const words = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? NEUTRAL);
    words.forEach((v, i) => tracks[i]!.push(v));
    stepWorld(w, words);
    hashes.push(hashWorld(w));
  }
  return { tracks, hashes, end: w };
}

describe("決定性", () => {
  test.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])("試合%iは、保存した入力の再生で毎フレーム最後まで一致する", (seed) => {
    const a = record(setupOf(seed));
    const words = unpackWords(packWords(a.tracks));
    const w = createWorld(setupOf(seed));
    const wrong: number[] = [];
    a.hashes.forEach((h, i) => {
      stepWorld(w, words.map((t) => t[i]!));
      if (hashWorld(w) !== h) wrong.push(i);
    });
    expect(wrong).toEqual([]);
    expect(w.over).toBeGreaterThan(0);
    expect(w.winner).toBe(a.end.winner);
  });
  test("途中の状態を写して巻き戻しても、同じ結果になる", () => {
    const a = record(setupOf(21));
    const w = createWorld(setupOf(21));
    const at = 1800;
    for (let i = 0; i < at; i++) stepWorld(w, a.tracks.map((t) => t[i]!));
    const copy = structuredClone(w);
    for (let i = 0; i < 12; i++) stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    for (let i = at; i < a.hashes.length; i++) stepWorld(copy, a.tracks.map((t) => t[i]!));
    expect(hashWorld(copy)).toBe(a.hashes.at(-1));
    expect(hashWorld(w)).not.toBe(a.hashes[at + 11]);
  });
  test("試合の計算は、環境で値が変わる関数と時計を使わない", () => {
    for (const dir of ["src/sim", "src/ai"]) {
      for (const f of readdirSync(dir)) expect(readFileSync(`${dir}/${f}`, "utf8"), f).not.toMatch(/Math\.(sin|cos|tan|atan2?|asin|acos|pow|exp|log|hypot|random)\b|Date\.|performance\./);
    }
  });
});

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

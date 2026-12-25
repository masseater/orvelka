import { describe, expect, test } from "vite-plus/test";
import { len2 } from "#/math.ts";
import { NEUTRAL, bySlot, cloneWorld, createWorld, stepWorld, type World } from "#/sim/index.ts";
import { CPU, MACHINES, SYSTEM } from "#/tuning/index.ts";
import { Cpu } from "./cpu.ts";

const FOE = 0;
const ME = 2;
const { frames } = SYSTEM.stand;
const SEEDS = Array.from({ length: 48 }, (_, seed) => seed);
const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));

const duel = (seed: number): World =>
  createWorld({
    stage: 0,
    seed,
    training: true,
    slots: [{ machine: 0, burst: 0 }, null, { machine: CREW[seed % CREW.length]!, burst: 0 }, null],
  });
const step = (w: World, mind: Cpu): number => {
  const word = mind.think(w);
  stepWorld(w, [NEUTRAL, NEUTRAL, word, NEUTRAL]);
  return word;
};
const stand = (w: World, slot: number): World => {
  bySlot(w, slot)!.standLeft = frames;
  return w;
};

describe("CPUから見た背水", () => {
  test.each([
    ["相手", FOE],
    ["自分", ME],
  ])("%sの背水に気づいて動きを変えるCPUは、レベルが高いほど多い", (_, standing) => {
    const noticed = CPU.levels.map(
      (__, level) =>
        SEEDS.filter((seed) => {
          const w = duel(seed);
          const mind = new Cpu(ME, level, seed);
          for (let f = 0; f < 90; f++) step(w, mind);
          const told = mind.clone();
          return Array.from({ length: 180 }).some(() => {
            const word = told.think(stand(cloneWorld(w), standing));
            return step(w, mind) !== word;
          });
        }).length,
    );
    expect(noticed, String(noticed)).toEqual(noticed.toSorted((a, b) => a - b));
    expect(noticed[0]).toBeLessThan(SEEDS.length / 3);
    expect(noticed.at(-1)).toBeGreaterThan(SEEDS.length * 0.8);
  });

  test("相手が背水のあいだは離れ、自分が背水のあいだは詰める", () => {
    const seeds = SEEDS.slice(0, CREW.length * 2);
    const distance = (standing?: number): number => {
      let sum = 0;
      for (const seed of seeds) {
        const w = duel(seed);
        const mind = new Cpu(ME, CPU.levels.length - 1, seed);
        for (let f = 0; f < frames; f++) {
          if (standing !== undefined) stand(w, standing);
          step(w, mind);
          const [foe, me] = [bySlot(w, FOE)!, bySlot(w, ME)!];
          sum += len2(foe.x - me.x, foe.z - me.z);
        }
      }
      return sum;
    };
    const usual = distance();
    expect(distance(FOE) / usual).toBeGreaterThan(1.1);
    expect(distance(ME) / usual).toBeLessThan(0.95);
  });
});

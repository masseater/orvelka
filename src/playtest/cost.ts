import { Cpu } from "#/ai/index.ts";
import { cloneWorld, createWorld, hashWorld, stepWorld } from "#/sim/index.ts";
import { MACHINES, type BurstId } from "#/tuning/index.ts";

const now = () => Number(process.hrtime.bigint()) / 1000;
const times = {
  step: [] as number[],
  clone: [] as number[],
  hash: [] as number[],
  think: [] as number[],
};
const timed = <T>(key: keyof typeof times, run: () => T): T => {
  const t = now();
  const v = run();
  times[key].push(now() - t);
  return v;
};
export function measureCost(matches: number): void {
  let shots = 0;
  for (let s = 0; s < matches + 1; s++) {
    const setup = {
      stage: s % 3,
      seed: 900 + s,
      slots: [0, 1, 2, 3].map((i) => ({
        machine: (s * 5 + i * 7 + (s >> i)) % MACHINES.length,
        burst: ((s + i) % 4) as BurstId,
      })),
    };
    const w = createWorld(setup);
    const minds = w.fighters.map((f) => new Cpu(f.slot, 4, setup.seed));
    while (!w.over && w.frame < 9000) {
      const words = minds.map((m) => timed("think", () => m.think(w)));
      timed("clone", () => cloneWorld(w));
      timed("step", () => stepWorld(w, words));
      timed("hash", () => hashWorld(w));
      shots = Math.max(shots, w.shots.length);
    }
    if (s === 0) for (const list of Object.values(times)) list.length = 0;
  }
  const at = (list: readonly number[], p: number): string =>
    list[Math.min(list.length - 1, Math.floor(list.length * p))]!.toFixed(1);
  const meanOf = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
  console.table(
    Object.fromEntries(
      Object.entries(times).map(([k, list]) => {
        list.sort((a, b) => a - b);
        return [
          k,
          {
            mean: meanOf(list).toFixed(1),
            median: at(list, 0.5),
            p99: at(list, 0.99),
            p999: at(list, 0.999),
          },
        ];
      }),
    ),
  );
  console.log(
    JSON.stringify({
      unit: "µs",
      frames: times.step.length,
      mostShots: shots,
      rewind8: `${(((meanOf(times.step) + meanOf(times.clone)) * 8) / 1000).toFixed(2)}ms`,
    }),
  );
}

import { Cpu } from "../src/ai/cpu.ts";
import { createWorld } from "../src/sim/state.ts";
import { cloneWorld, hashWorld, stepWorld } from "../src/sim/world.ts";
import { MACHINES } from "../src/tuning.ts";

const matches = Number(process.argv[2] ?? 9);
const now = () => Number(process.hrtime.bigint()) / 1000;
const times = { step: [], clone: [], hash: [], think: [] };
const timed = (key, run) => {
  const t = now();
  const v = run();
  times[key].push(now() - t);
  return v;
};
let shots = 0;
for (let s = 0; s < matches + 1; s++) {
  const setup = { stage: s % 3, seed: 900 + s, slots: [0, 1, 2, 3].map((i) => ({ machine: (s * 5 + i * 7 + (s >> i)) % MACHINES.length, burst: (s + i) % 4 })) };
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, 4, setup.seed));
  while (!w.over && w.frame < 9000) {
    const words = minds.map((m) => timed("think", () => m.think(w)));
    timed("clone", () => cloneWorld(w));
    timed("step", () => stepWorld(w, words));
    timed("hash", () => hashWorld(w));
    shots = Math.max(shots, w.shots.length);
  }
  if (s === 0) for (const k in times) times[k].length = 0;
}
const at = (list, p) => list[Math.min(list.length - 1, Math.floor(list.length * p))].toFixed(1);
const rows = Object.entries(times).map(([k, list]) => {
  list.sort((a, b) => a - b);
  return [k, { mean: (list.reduce((a, b) => a + b, 0) / list.length).toFixed(1), median: at(list, 0.5), p99: at(list, 0.99), p999: at(list, 0.999) }];
});
console.table(Object.fromEntries(rows));
console.log(JSON.stringify({ unit: "µs", frames: times.step.length, mostShots: shots, rewind8: ((Number(rows[0][1].mean) + Number(rows[1][1].mean)) * 8 / 1000).toFixed(2) + "ms" }));

import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { PLAYS, playMatch } from "#/ai/index.ts";
import { flagsOf } from "#/flags.ts";
import { weightsOf, type Tried } from "#/playtest/index.ts";
import { CPU, MACHINES, type BurstId } from "#/tuning/index.ts";

interface Trait {
  id: string;
  now: number;
  factor: number;
  group?: string;
  key?: string;
  first?: number;
}

type Sum = [pull: number, spread: number, n: number];

const flags = flagsOf(process.argv.slice(2));
const matches = Number(flags.get("matches") ?? 24000);
const now = weightsOf(flags.get("from"));
const groupsOf = (weights: object): Record<string, Record<string, number>> =>
  weights as Record<string, Record<string, number>>;
const seed = Number(flags.get("seed") ?? 1);
const PART = 50;
const TRAITS = Object.entries(CPU.weights).flatMap(([group, o]) =>
  Object.keys(o).map((key): Trait => ({
    id: `${group}.${key}`,
    group,
    key,
    now: groupsOf(now)[group]![key]!,
    factor: 1.35,
  })),
);
const MOVES = MACHINES.map((m) =>
  [...PLAYS.values()]
    .filter((p) => p.id.startsWith(`${m.id}.`) && p.weight > 0)
    .map((p): Trait => ({
      id: p.id,
      now: now.use[p.id] ?? p.weight,
      first: p.weight,
      factor: 2.5,
    })),
);
const ALL = [...TRAITS, ...MOVES.flat()];

const dice = (n: number): (() => number) => {
  let s = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
};

if (!isMainThread) {
  parentPort!.on("message", (from: number) => {
    const sum = new Map(ALL.map((q) => [q.id, [0, 0, 0] as Sum]));
    for (let k = from; k < from + PART; k++) {
      const r = dice(seed * 1e6 + k);
      const pool = MACHINES.map((_, i) => i);
      const crew = [0, 1, 2, 3].map(() => {
        const machine = pool.splice(Math.floor(r() * pool.length), 1)[0]!;
        const weights: Tried = { ...structuredClone(CPU.weights), use: {} };
        const signs = [...TRAITS, ...MOVES[machine]!].map((q) => {
          const sign = r() < 0.5 ? -1 : 1;
          const value = q.now * q.factor ** sign;
          if (q.group && q.key) groupsOf(weights)[q.group]![q.key] = value;
          else weights.use[q.id] = value;
          return [q.id, sign] as const;
        });
        return { machine, burst: Math.floor(r() * 4) as BurstId, weights, signs };
      });
      const t = playMatch(
        {
          stage: k % 3,
          seed: seed * 1e6 + k * 7919,
          slots: crew.map(({ machine, burst }) => ({ machine, burst })),
        },
        4,
        undefined,
        crew.map((q) => q.weights),
      );
      crew.forEach(({ signs }, slot) => {
        const won = t.winner === 2 ? 0 : t.winner === slot >> 1 ? 0.5 : -0.5;
        for (const [id, sign] of signs) {
          const s = sum.get(id)!;
          s[0] += sign * won;
          s[1] += won * won;
          s[2]++;
        }
      });
    }
    parentPort!.postMessage([...sum]);
  });
} else {
  const total = new Map(ALL.map((q) => [q.id, [0, 0, 0] as Sum]));
  let next = 0;
  await Promise.all(
    Array.from(
      { length: Math.max(1, cpus().length) },
      () =>
        new Promise<unknown>((ok, no) => {
          const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) });
          const go = (): void => {
            if (next >= matches) return void w.terminate().then(ok);
            w.postMessage(next);
            next += PART;
          };
          w.on("error", no);
          w.on("message", (rows: [string, Sum][]) => {
            for (const [id, row] of rows) row.forEach((v, i) => (total.get(id)![i]! += v));
            go();
          });
          go();
        }),
    ),
  );
  const rows = ALL.map((q) => {
    const [pull, spread, n] = total.get(q.id)!;
    return { ...q, swing: (200 * pull) / n, sure: pull / Math.sqrt(spread) };
  }).sort((a, b) => b.sure - a.sure);
  for (const q of rows)
    if (Math.abs(q.sure) > 2)
      console.log(
        `${q.id} ${Number(q.now.toPrecision(3))} ${q.swing > 0 ? "+" : ""}${q.swing.toFixed(1)}% (${Math.abs(q.sure).toFixed(1)}σ)`,
      );
  const out = flags.get("out");
  if (out) {
    const clip = (v: number): number => Math.max(-1, Math.min(1, v));
    const moved = (q: (typeof rows)[number]): number =>
      q.first === undefined
        ? q.now * q.factor ** clip(q.sure / 6)
        : Math.min(q.first * 4, Math.max(q.first / 4, q.now * q.factor ** clip(q.sure / 4)));
    const firstOf = (q: Trait): number => q.first ?? groupsOf(CPU.weights)[q.group!]![q.key!]!;
    const next = rows.flatMap((q) =>
      Math.abs(q.sure) > 2
        ? [[q.id, Number(moved(q).toPrecision(3))]]
        : q.now === firstOf(q)
          ? []
          : [[q.id, q.now]],
    );
    writeFileSync(out, JSON.stringify(Object.fromEntries(next), null, 1));
  }
}

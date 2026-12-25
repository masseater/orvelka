import { writeFileSync } from "node:fs";
import { PLAYS } from "#/ai/index.ts";
import { CPU, MACHINES, type BurstId } from "#/tuning/index.ts";
import { playAll, type Bout } from "./bouts.ts";
import { weightsOf, type Tried } from "./weights.ts";

interface Trait {
  id: string;
  now: number;
  factor: number;
  group?: string;
  key?: string;
  first?: number;
}

interface Pull {
  trait: Trait;
  swing: number;
  sure: number;
}

type Signs = readonly (readonly [id: string, sign: number])[];

interface Swaying {
  matches: number;
  seed: number;
  from?: string;
  out?: string;
}

const SURE = 2;
const ROUND = 2000;

const groupsOf = (weights: object): Record<string, Record<string, number>> =>
  weights as Record<string, Record<string, number>>;

function traitsOf(from?: string): { shared: Trait[]; own: Trait[][] } {
  const now = weightsOf(from);
  return {
    shared: Object.entries(CPU.weights).flatMap(([group, o]) =>
      Object.keys(o).map((key) => ({
        id: `${group}.${key}`,
        group,
        key,
        now: groupsOf(now)[group]![key]!,
        factor: 1.35,
      })),
    ),
    own: MACHINES.map((m) =>
      [...PLAYS.values()]
        .filter((p) => p.id.startsWith(`${m.id}.`) && p.weight > 0)
        .map((p) => ({ id: p.id, now: now.use[p.id] ?? p.weight, first: p.weight, factor: 2.5 })),
    ),
  };
}

const dice = (n: number): (() => number) => {
  let s = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
};

function draw(
  k: number,
  seed: number,
  { shared, own }: ReturnType<typeof traitsOf>,
): { bout: Bout; signs: Signs[] } {
  const r = dice(seed * 1e6 + k);
  const pool = MACHINES.map((_, i) => i);
  const crew = [0, 1, 2, 3].map(() => {
    const machine = pool.splice(Math.floor(r() * pool.length), 1)[0]!;
    const weights: Tried = { ...structuredClone(CPU.weights), use: {} };
    const signs = [...shared, ...own[machine]!].map((q) => {
      const sign = r() < 0.5 ? -1 : 1;
      const value = q.now * q.factor ** sign;
      if (q.group && q.key) groupsOf(weights)[q.group]![q.key] = value;
      else weights.use[q.id] = value;
      return [q.id, sign] as const;
    });
    return { machine, burst: Math.floor(r() * 4) as BurstId, weights, signs };
  });
  return {
    bout: {
      setup: {
        stage: k % 3,
        seed: seed * 1e6 + k * 7919,
        slots: crew.map(({ machine, burst }) => ({ machine, burst })),
      },
      levels: 4,
      weights: crew.map((q) => q.weights),
    },
    signs: crew.map((q) => q.signs),
  };
}

async function measure(traits: readonly Trait[], o: Swaying): Promise<Pull[]> {
  const kinds = traitsOf(o.from);
  const sums = new Map(traits.map((q) => [q.id, { pull: 0, spread: 0, n: 0 }]));
  for (let from = 0; from < o.matches; from += ROUND) {
    const drawn = Array.from({ length: Math.min(ROUND, o.matches - from) }, (_, i) =>
      draw(from + i, o.seed, kinds),
    );
    const tallies = await playAll(drawn.map((d) => d.bout));
    tallies.forEach(({ winner }, i) =>
      drawn[i]!.signs.forEach((signs, slot) => {
        const won = winner === 2 ? 0 : winner === slot >> 1 ? 0.5 : -0.5;
        for (const [id, sign] of signs) {
          const sum = sums.get(id)!;
          sum.pull += sign * won;
          sum.spread += won * won;
          sum.n++;
        }
      }),
    );
  }
  return traits
    .map((trait) => {
      const { pull, spread, n } = sums.get(trait.id)!;
      return { trait, swing: (200 * pull) / n, sure: pull / Math.sqrt(spread) };
    })
    .sort((a, b) => b.sure - a.sure);
}

function moved({ trait: { now, factor, first }, sure }: Pull): number {
  const clip = (v: number): number => Math.max(-1, Math.min(1, v));
  return first === undefined
    ? now * factor ** clip(sure / 6)
    : Math.min(first * 4, Math.max(first / 4, now * factor ** clip(sure / 4)));
}

function nextWeights(pulls: readonly Pull[]): Record<string, number> {
  const firstOf = ({ first, group, key }: Trait): number =>
    first ?? groupsOf(CPU.weights)[group!]![key!]!;
  return Object.fromEntries(
    pulls.flatMap((p): [string, number][] => {
      if (Math.abs(p.sure) > SURE) return [[p.trait.id, Number(moved(p).toPrecision(3))]];
      return p.trait.now === firstOf(p.trait) ? [] : [[p.trait.id, p.trait.now]];
    }),
  );
}

export async function sway(o: Swaying): Promise<void> {
  const { shared, own } = traitsOf(o.from);
  const pulls = await measure([...shared, ...own.flat()], o);
  for (const { trait, swing, sure } of pulls)
    if (Math.abs(sure) > SURE)
      console.log(
        `${trait.id} ${Number(trait.now.toPrecision(3))} ${swing > 0 ? "+" : ""}${swing.toFixed(1)}% (${Math.abs(sure).toFixed(1)}σ)`,
      );
  if (o.out) writeFileSync(o.out, JSON.stringify(nextWeights(pulls), null, 1));
}

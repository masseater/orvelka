import type { Tally } from "#/ai/index.ts";
import { MACHINES, machineIndex, type BurstId } from "#/tuning/index.ts";
import { playAll, type Bout } from "./bouts.ts";
import { weightsOf, type Tried } from "./weights.ts";

type Pair = readonly [number, number];

interface Card {
  pair: Pair;
  side: number;
  seed: number;
  stage: number;
}

interface Sparring {
  tries: readonly string[];
  reps: number;
  level: number;
  against: number;
  teams?: readonly string[];
  each: boolean;
}

function pairsAmong(teams?: readonly string[]): Pair[] {
  const wanted = teams?.map((team) => team.split("+").map(machineIndex));
  const listed = ([a, b]: Pair): boolean =>
    !wanted ||
    wanted.some(([p, q]) =>
      q === undefined ? a === p || b === p : (a === p && b === q) || (a === q && b === p),
    );
  return MACHINES.flatMap((_, a) =>
    MACHINES.map((__, b): Pair => [a, b]).filter((pair) => pair[0] <= pair[1] && listed(pair)),
  );
}

const wonBy = ({ winner }: Tally, side: number): number =>
  winner === 2 ? 0.5 : winner === side ? 1 : 0;

export async function spar(o: Sparring): Promise<void> {
  const pairs = pairsAmong(o.teams);
  const cards = Array.from({ length: o.reps }, () => pairs)
    .flat()
    .flatMap((pair) => [0, 1].map((side) => ({ pair, side })))
    .map((c, i): Card => ({ ...c, stage: i % 3, seed: 100 + 7919 * (i + 1) }));
  const boutOf = ({ pair, side, seed, stage }: Card, mine: Tried): Bout => ({
    setup: {
      stage,
      seed,
      slots: [...pair, ...pair].map((machine, i) => ({
        machine,
        burst: ((seed + (i & 1)) % 4) as BurstId,
      })),
    },
    levels: [0, 1, 2, 3].map((s) => (s >> 1 === side ? o.level : o.against)),
    weights: side ? [undefined, undefined, mine, mine] : [mine, mine],
  });
  for (const text of o.tries.length ? o.tries : [""]) {
    const mine = weightsOf(text);
    const tallies = await playAll(cards.map((c) => boutOf(c, mine)));
    const rate = (among: (c: Card) => boolean): number => {
      const list = tallies.flatMap((t, i) => (among(cards[i]!) ? [wonBy(t, cards[i]!.side)] : []));
      return (100 * list.reduce((n, won) => n + won, 0)) / list.length;
    };
    const seconds = tallies.reduce((n, t) => n + t.frames, 0) / tallies.length / 60;
    const byMachine = MACHINES.map(
      (m, i) => `${m.name} ${rate((c) => c.pair.includes(i)).toFixed(0)}`,
    ).join(" ");
    console.log(
      `${text || "同じ"} ${rate(() => true).toFixed(1)}% ±${(50 / Math.sqrt(tallies.length)).toFixed(1)} ${seconds.toFixed(1)}秒${o.each ? ` ${byMachine}` : ""}`,
    );
  }
}

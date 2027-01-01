import { DRAW, UNFINISHED, type Bout, type Series } from "#/records/index.server.ts";
import { BURSTS, CPU, MACHINES, STAGES } from "#/tuning/index.ts";
import { num, pct, sum, table } from "./report.ts";

interface Mark {
  n: number;
  wins: number;
}

interface Flight {
  machine: number;
  mate: number;
  stage: number;
  burst: number;
  score: number;
}

const SURE = 1.96;
const PAIRED = 30;

const flights = ([stage, , machines, bursts, , winner]: Bout): Flight[] =>
  machines.map((machine, slot) => ({
    machine,
    mate: machines[slot ^ 1]!,
    stage,
    burst: bursts[slot]!,
    score: winner === DRAW ? 0.5 : Number(winner === slot >> 1),
  }));
const mark = (list: readonly Flight[]): Mark => ({
  n: list.length,
  wins: sum(list, (f) => f.score),
});
const slack = ({ n }: Mark): number => 100 * SURE * Math.sqrt(0.25 / n);
const rate = (m: Mark): string =>
  m.n ? `${num((100 * m.wins) / m.n, 1)}% ±${num(slack(m), 1)}` : "—";
const apart = (
  own: readonly Flight[],
  key: "stage" | "burst",
  names: readonly { name?: string; kana?: string }[],
): string[] => names.map((_, i) => rate(mark(own.filter((f) => f[key] === i))));

function best(own: readonly Flight[], sign: 1 | -1): string {
  const mates = [...Map.groupBy(own, (f) => f.mate)]
    .map(([mate, list]) => ({ mate, ...mark(list) }))
    .filter((m) => m.n >= PAIRED);
  const top = mates.sort((a, b) => sign * (b.wins / b.n - a.wins / a.n))[0];
  return top ? `${MACHINES[top.mate]!.kana} ${rate(top)}` : "—";
}

export function standings(runs: readonly Series[], commits: ReadonlyMap<number, string>): string {
  const name = (level: number): string => CPU.levels[level]!.name;
  return [...Map.groupBy(runs, (r) => `${r.rev} ${r.levels.join()}`).values()]
    .map((same) => {
      const { rev, levels } = same[0]!;
      const bouts = same.flatMap((r) => r.bouts).filter((b) => b[5] !== UNFINISHED);
      const all = Map.groupBy(bouts.flatMap(flights), (f) => f.machine);
      const rows = [...all]
        .map(([machine, own]) => ({ machine, own, ...mark(own) }))
        .sort((a, b) => b.wins / b.n - a.wins / a.n);
      const won = (side: number): string =>
        pct(bouts.filter((b) => b[5] === side).length, bouts.length);
      return `## 無限CPU戦 ${commits.get(rev) ?? `版 ${rev}`} ${name(levels[0]!)} 対 ${name(levels[2]!)}

${bouts.length}試合。1試合の平均は${num(sum(bouts, (b) => b[4]) / bouts.length / 60)}秒。1組の勝ち ${won(0)}、2組の勝ち ${won(1)}、引き分け ${won(DRAW)}。

${table(
  [
    "機体",
    "コスト",
    "試合",
    "勝率",
    ...STAGES.map((s) => s.kana),
    ...BURSTS.map((b) => b.name),
    `いちばん勝った相方(${PAIRED}試合以上)`,
    "いちばん負けた相方",
  ],
  rows.map(({ machine, own, n, wins }) => [
    MACHINES[machine]!.kana,
    `${MACHINES[machine]!.cost}`,
    `${n}`,
    rate({ n, wins }),
    ...apart(own, "stage", STAGES),
    ...apart(own, "burst", BURSTS),
    best(own, 1),
    best(own, -1),
  ]),
)}
`;
    })
    .join("\n");
}

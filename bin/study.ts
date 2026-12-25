import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { unpacked, type Drawing, type PackedTable } from "#/frames/index.server.ts";
import { Pool } from "#/pool.ts";
import { UNFINISHED, boutSetup, type Log, type Series } from "#/records/index.server.ts";
import {
  KNOBS,
  ROOT,
  bend,
  commitsOf,
  drawings,
  furnish,
  report,
  revOf,
  standings,
  type CpuBout,
  type Edit,
  type Job,
  type Sheet,
  type Shown,
} from "#/study/index.ts";
import { MACHINES } from "#/tuning/index.ts";

type Page = Log | Series | Drawing<PackedTable>;

const BATCH = 6;
const STRONG = 4;

const args = process.argv.slice(2);
const flags = (name: string): string[] =>
  args.filter((a) => a.startsWith(`--${name}=`)).map((a) => a.slice(name.length + 3));
const files = args.filter((a) => !a.startsWith("--"));
const set = flags("set").map((s): Edit => ({
  path: s.slice(0, s.lastIndexOf("=")),
  to: Number(s.slice(s.lastIndexOf("=") + 1)),
}));
for (const e of set)
  if (!bend([{ ...e, to: undefined }])) throw new Error(`${e.path} という値は無い`);
const trials: Edit[][] = args.includes("--sweep")
  ? KNOBS.map((path) => [{ path, times: 0.5 }])
  : set.length
    ? [set]
    : [];
const bouts = Number(flags("cpu")[0] ?? 0);
const only = {
  mode: flags("mode")[0]?.split(","),
  machine: flags("machine")[0]?.split(","),
  since: Date.parse(flags("since")[0] ?? "1970-01-01"),
};
if (!files.length && !bouts)
  throw new Error(
    "node bin/study.ts <書き出した対戦ログ> [--set=inertia.lose.air=0.002 | --sweep] [--mode=tag,online] [--machine=halyard] [--since=2026-12-24T18:00+09:00] [--cpu=<動きまで調べる CPU 同士の試合の数>] [--json=<出力先>]",
  );

const here = await revOf(ROOT);
const pool = new Pool(new URL("../src/study/worker.ts", import.meta.url), availableParallelism());
const run = <T>(job: Job): Promise<T> => pool.run<T>(job);

const isRun = (e: Page): e is Series => "bouts" in e;
const isDrawing = (e: Page): e is Drawing<PackedTable> => "table" in e;
const read = files
  .flatMap((f) => [JSON.parse(readFileSync(f, "utf8")) as Page | Page[]].flat())
  .filter((e) => e.at >= only.since);
const longest = <T extends Page>(
  list: readonly T[],
  length: (e: T) => number,
  key = (e: T): unknown => e.at,
): T[] =>
  [...Map.groupBy(list, key).values()].map((same) =>
    same.reduce((a, b) => (length(b) > length(a) ? b : a)),
  );
const runs = longest(read.filter(isRun), (r) => r.bouts.length);
const drawn = longest(
  read.filter(isDrawing),
  (d) => d.rows,
  (d) => `${d.at} ${d.from}`,
);
const mine = longest(
  read.filter((e): e is Log => !isRun(e) && !isDrawing(e)),
  (l) => l.frames,
).filter((l) => !only.mode || only.mode.includes(l.mode ?? ""));
const flown = [
  ...new Set(mine.flatMap((l) => (l.own ?? [l.seat]).map((s) => l.setup.slots[s]!.machine))),
].filter((m) => m < MACHINES.length && (!only.machine || only.machine.includes(MACHINES[m]!.id)));
const dealt = (i: number): CpuBout => ({
  setup: {
    stage: i % 3,
    seed: 7919 * (i + 1),
    slots: [0, 1, 2, 3].map((k) => ({
      machine: k || !flown.length ? (i * 4 + k * 5) % MACHINES.length : flown[i % flown.length]!,
      burst: ((i + k) % 4) as 0,
    })),
  },
  levels: Array(4).fill(STRONG),
  rev: here,
});

const commits = await commitsOf(
  new Set([...mine, ...runs].map((l) => l.rev).filter((r) => r !== here)),
);
const roots = new Map<number, string>([
  [here, ROOT],
  ...[...commits].map(([rev, commit]) => [rev, furnish(commit)] as const),
]);
const fought = runs
  .filter((r) => roots.has(r.rev))
  .flatMap(({ bouts: list, levels, rev }) =>
    list
      .filter((b) => b[5] !== UNFINISHED)
      .map((b): CpuBout => ({ setup: boutSetup(b), levels, rev, ends: [b[4], b[5]] })),
  );
const many = fought.length ? Math.min(bouts, fought.length) : bouts;
const chosen = Array.from(
  { length: many },
  (_, i) => fought[Math.floor((i * fought.length) / many)] ?? dealt(i),
);
const played = await Promise.all(
  chosen.map((bout) => run<Log>({ root: roots.get(bout.rev)!, bout })),
);
const logs = [...mine, ...played];
async function draw(drawing: Drawing<PackedTable>): Promise<Shown[]> {
  const series = runs.find((r) => r.at === drawing.at);
  const bout = series?.bouts[drawing.from];
  if (!bout) return [];
  const root = roots.get(series!.rev);
  const [sheet] = root
    ? await run<Sheet[]>({
        root,
        logs: [await run<Log>({ root, bout: { ...series!, setup: boutSetup(bout) } })],
        trials: [],
      })
    : [];
  return [
    { drawing: await unpacked(drawing), bout, uses: sheet?.seats.flatMap((s) => s.uses) ?? [] },
  ];
}
const unread: string[] = [];
const sheets: Sheet[] = [];
await Promise.all(
  [...roots].flatMap(([rev, root]) => {
    const list = logs.filter((l) => l.rev === rev);
    return Array.from({ length: Math.ceil(list.length / BATCH) }, (_, i) =>
      list.slice(i * BATCH, (i + 1) * BATCH),
    ).map((part) =>
      run<Sheet[]>({ root, logs: part, trials }).then(
        (got) => sheets.push(...got),
        (e: Error) =>
          unread.push(
            `${commits.get(rev) ?? "作業中"} の ${part.length} 試合: ${e.message.split("\n")[0]}`,
          ),
      ),
    );
  }),
);
const shown = (await Promise.all(drawn.map(draw))).flat();
await pool.close();

const lost = logs.filter((l) => !roots.has(l.rev));
if (lost.length)
  unread.push(
    `どのコミットにも当たらない版 ${[...new Set(lost.map((l) => l.rev))].join("、")} の ${lost.length} 試合(git fetch の後にもう一度)`,
  );
const bad =
  sheets.filter((s) => !s.ok).length +
  played.filter(
    ({ frames, winner }, i) =>
      chosen[i]!.ends && [frames, winner].join() !== chosen[i]!.ends!.join(),
  ).length;
if (bad) unread.push(`再計算の結果が記録と違う ${bad} 試合`);
if (unread.length) console.log(`読めなかった分: ${unread.join("。")}\n`);
const good = sheets
  .filter(
    (s) =>
      s.ok &&
      s.seats.every((q) => q.who !== "me" || !only.machine || only.machine.includes(q.machine)),
  )
  .sort((a, b) => a.at - b.at);
const [json] = flags("json");
if (json) writeFileSync(json, JSON.stringify(good));
const names = new Map([[here, "作業中"], ...commits]);
if (runs.length) console.log(standings(runs, names));
if (shown.length) console.log(drawings(shown));
if (good.length) console.log(report(good, trials, names));

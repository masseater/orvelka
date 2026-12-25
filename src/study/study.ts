import { readFileSync, writeFileSync } from "node:fs";
import { unpacked, type Drawing, type PackedTable } from "#/frames/index.server.ts";
import { Pool } from "#/pool.ts";
import { UNFINISHED, boutSetup, type Log, type Series } from "#/records/index.server.ts";
import { MACHINES } from "#/tuning/index.ts";
import { KNOBS, bend, type Edit } from "./bend.ts";
import { drawings, type Shown } from "./drawn.ts";
import { fight, read, type CpuBout } from "./replays.ts";
import { report } from "./report.ts";
import type { Sheet } from "./sheet.ts";
import { ROOT, commitsOf, furnish, revOf } from "./shelf.ts";
import { standings } from "./standings.ts";

type Page = Log | Series | Drawing<PackedTable>;

interface Question {
  files: readonly string[];
  since: number;
  modes?: readonly string[];
  machines?: readonly string[];
  bouts: number;
  edits: readonly Edit[];
  sweep: boolean;
  out?: string;
}

const REPLAYS = new URL("./replays.ts", import.meta.url).href;
const BATCH = 6;
const STRONG = 4;

const isRun = (e: Page): e is Series => "bouts" in e;
const isDrawing = (e: Page): e is Drawing<PackedTable> => "table" in e;
const longest = <T extends Page>(
  list: readonly T[],
  length: (e: T) => number,
  key = (e: T): unknown => e.at,
): T[] =>
  [...Map.groupBy(list, key).values()].map((same) =>
    same.reduce((a, b) => (length(b) > length(a) ? b : a)),
  );

function pagesOf({ files, since, modes }: Question) {
  const pages = files
    .flatMap((f) => [JSON.parse(readFileSync(f, "utf8")) as Page | Page[]].flat())
    .filter((e) => e.at >= since);
  return {
    runs: longest(pages.filter(isRun), (r) => r.bouts.length),
    drawn: longest(
      pages.filter(isDrawing),
      (d) => d.rows,
      (d) => `${d.at} ${d.from}`,
    ),
    mine: longest(
      pages.filter((e): e is Log => !isRun(e) && !isDrawing(e)),
      (l) => l.frames,
    ).filter((l) => !modes || modes.includes(l.mode ?? "")),
  };
}

const flownIn = (logs: readonly Log[], machines?: readonly string[]): number[] =>
  [
    ...new Set(logs.flatMap((l) => (l.own ?? [l.seat]).map((s) => l.setup.slots[s]!.machine))),
  ].filter((m) => m < MACHINES.length && (!machines || machines.includes(MACHINES[m]!.id)));

const dealt = (i: number, rev: number, flown: readonly number[]): CpuBout => ({
  setup: {
    stage: i % 3,
    seed: 7919 * (i + 1),
    slots: [0, 1, 2, 3].map((k) => ({
      machine: k || !flown.length ? (i * 4 + k * 5) % MACHINES.length : flown[i % flown.length]!,
      burst: ((i + k) % 4) as 0,
    })),
  },
  levels: Array(4).fill(STRONG),
  rev,
});

const foughtIn = (runs: readonly Series[]): CpuBout[] =>
  runs.flatMap(({ bouts, levels, rev }) =>
    bouts
      .filter((b) => b[5] !== UNFINISHED)
      .map((b) => ({ setup: boutSetup(b), levels, rev, ends: [b[4], b[5]] })),
  );

export async function studyLogs(question: Question): Promise<void> {
  const { bouts, edits, machines, sweep, out } = question;
  for (const e of edits)
    if (!bend([{ ...e, to: undefined }])) throw new Error(`${e.path} という値は無い`);
  const trials: (readonly Edit[])[] = sweep
    ? KNOBS.map((path) => [{ path, times: 0.5 }])
    : edits.length
      ? [edits]
      : [];
  const { runs, drawn, mine } = pagesOf(question);
  const here = await revOf(ROOT);
  const commits = await commitsOf(
    new Set([...mine, ...runs].map((l) => l.rev).filter((r) => r !== here)),
  );
  const roots = new Map<number, string>([
    [here, ROOT],
    ...[...commits].map(([rev, commit]) => [rev, furnish(commit)] as const),
  ]);
  const fought = foughtIn(runs.filter((r) => roots.has(r.rev)));
  const flown = flownIn(mine, machines);
  const many = fought.length ? Math.min(bouts, fought.length) : bouts;
  const chosen = Array.from(
    { length: many },
    (_, i) => fought[Math.floor((i * fought.length) / many)] ?? dealt(i, here, flown),
  );

  await using pool = new Pool();
  const fightAgain = (root: string, bout: CpuBout): Promise<Log> =>
    pool.run(REPLAYS, fight, { root, bout });
  const played = await Promise.all(chosen.map((bout) => fightAgain(roots.get(bout.rev)!, bout)));
  const logs = [...mine, ...played];
  const draw = async (drawing: Drawing<PackedTable>): Promise<Shown[]> => {
    const series = runs.find((r) => r.at === drawing.at);
    const bout = series?.bouts[drawing.from];
    if (!bout) return [];
    const root = roots.get(series!.rev);
    const [sheet] = root
      ? await pool.run(REPLAYS, read, {
          root,
          logs: [await fightAgain(root, { ...series!, setup: boutSetup(bout) })],
          trials: [],
        })
      : [];
    return [
      { drawing: await unpacked(drawing), bout, uses: sheet?.seats.flatMap((s) => s.uses) ?? [] },
    ];
  };
  const unread: string[] = [];
  const sheets: Sheet[] = [];
  await Promise.all(
    [...roots].flatMap(([rev, root]) => {
      const list = logs.filter((l) => l.rev === rev);
      return Array.from({ length: Math.ceil(list.length / BATCH) }, (_, i) =>
        list.slice(i * BATCH, (i + 1) * BATCH),
      ).map((part) =>
        pool.run(REPLAYS, read, { root, logs: part, trials }).then(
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
        s.ok && s.seats.every((q) => q.who !== "me" || !machines || machines.includes(q.machine)),
    )
    .sort((a, b) => a.at - b.at);
  if (out) writeFileSync(out, JSON.stringify(good));
  const names = new Map([[here, "作業中"], ...commits]);
  if (runs.length) console.log(standings(runs, names));
  if (shown.length) console.log(drawings(shown));
  if (good.length) console.log(report(good, trials, names));
}

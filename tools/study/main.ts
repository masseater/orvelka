import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { loadConfigFromFile } from "vite";
import type { Log } from "../../src/app/rerun.ts";
import { MACHINES } from "../../src/tuning.ts";
import { Pool } from "../forge/pool.ts";
import { type Edit, KNOBS, bend } from "./bend.ts";
import { report } from "./report.ts";
import type { Sheet } from "./sheet.ts";
import type { Job } from "./worker.ts";

const ROOT = new URL("../..", import.meta.url).pathname;
const SHELF = `${ROOT}/.cache/study`;
const REVS = `${SHELF}/revs.json`;
const PUBLISHED = "元のコミット: ";
const RULES = ["src/ai", "src/sim", "src/tuning"];
const TOOLS = ["bend", "sheet"].map((f) => `tools/study/${f}.ts`);
const LENT = ["words", "rerun", "ledger"].map((f) => `src/app/${f}.ts`);
const BATCH = 6;

const args = process.argv.slice(2);
const flags = (name: string): string[] => args.filter((a) => a.startsWith(`--${name}=`)).map((a) => a.slice(name.length + 3));
const files = args.filter((a) => !a.startsWith("--"));
const set = flags("set").map((s): Edit => ({ path: s.slice(0, s.lastIndexOf("=")), to: Number(s.slice(s.lastIndexOf("=") + 1)) }));
for (const e of set) if (!bend([{ ...e, to: undefined }])) throw new Error(`${e.path} という値は無い`);
const trials: Edit[][] = args.includes("--sweep") ? KNOBS.map((path) => [{ path, times: 0.5 }]) : set.length ? [set] : [];
const bouts = Number(flags("cpu")[0] ?? 0);
const only = { mode: flags("mode")[0]?.split(","), machine: flags("machine")[0]?.split(","), since: Date.parse(flags("since")[0] ?? "1970-01-01") };
if (!files.length && !bouts) throw new Error("node tools/study/main.ts <書き出した対戦ログ> [--set=inertia.lose.air=0.002 | --sweep] [--mode=tag,online] [--machine=halyard] [--since=2026-12-24T18:00+09:00] [--cpu=<足す CPU 同士の試合の数>] [--json=<出力先>]");

mkdirSync(SHELF, { recursive: true });
const git = (...list: string[]): Buffer => execFileSync("git", ["-C", ROOT, ...list], { maxBuffer: 1 << 28 });
const lines = (...list: string[]): string[] => git(...list).toString().split("\n").filter(Boolean);
const revOf = async (root: string): Promise<number> => Number((await loadConfigFromFile({ command: "build", mode: "production" }, `${root}/vite.config.ts`, root))!.config.define!.__REV__);

function unfold(commit: string): string {
  const root = `${SHELF}/${commit}`;
  if (existsSync(root)) return root;
  const tape = git("archive", commit, "src", "vite.config.ts");
  mkdirSync(root);
  execFileSync("tar", ["-x", "-C", root], { input: tape });
  return root;
}

const dated = async (commit: string): Promise<number> => revOf(unfold(commit));

async function commitsOf(wanted: ReadonlySet<number>): Promise<Map<number, string>> {
  const known = new Map<string, number>(existsSync(REVS) ? (JSON.parse(readFileSync(REVS, "utf8")) as [string, number][]) : []);
  const found = new Map<number, string>();
  const published = lines("log", "--format=%b", "origin/gh-pages").filter((l) => l.startsWith(PUBLISHED)).map((l) => l.slice(PUBLISHED.length).split(" ")[0]!);
  for (const commit of [...published, ...lines("log", "--format=%h", "origin/main", "--", ...RULES)]) {
    if (found.size === wanted.size) break;
    if (!known.has(commit)) known.set(commit, await dated(commit).catch(() => Number.NaN));
    const rev = known.get(commit)!;
    if (wanted.has(rev) && !found.has(rev)) found.set(rev, commit);
  }
  writeFileSync(REVS, JSON.stringify([...known]));
  return found;
}

function furnish(commit: string): string {
  const root = unfold(commit);
  for (const f of TOOLS) cpSync(`${ROOT}/${f}`, `${root}/${f}`);
  for (const f of LENT) if (!existsSync(`${root}/${f}`)) cpSync(`${ROOT}/${f}`, `${root}/${f}`);
  return root;
}

const here = await revOf(ROOT);
const pool = new Pool(new URL("./worker.ts", import.meta.url), availableParallelism());
const run = <T>(job: Job): Promise<T> => pool.run<T>(job);

const kept = new Map<number, Log>();
for (const log of files.flatMap((f) => [JSON.parse(readFileSync(f, "utf8")) as Log | Log[]].flat())) if ((kept.get(log.at)?.frames ?? 0) < log.frames) kept.set(log.at, log);
const mine = [...kept.values()].filter((l) => l.at >= only.since && (!only.mode || only.mode.includes(l.mode ?? "")));
const flown = [...new Set(mine.flatMap((l) => (l.own ?? [l.seat]).map((s) => l.setup.slots[s]!.machine)))].filter((m) => m < MACHINES.length && (!only.machine || only.machine.includes(MACHINES[m]!.id)));
const played = await Promise.all(Array.from({ length: bouts }, (_, i) => run<Log>({
  bout: { stage: i % 3, seed: 7919 * (i + 1), slots: [0, 1, 2, 3].map((k) => ({ machine: k || !flown.length ? (i * 4 + k * 5) % MACHINES.length : flown[i % flown.length]!, burst: ((i + k) % 4) as 0 })) }, rev: here,
})));
const logs = [...mine, ...played];

const commits = await commitsOf(new Set(logs.map((l) => l.rev).filter((r) => r !== here)));
const roots = new Map<number, string>([[here, ROOT], ...[...commits].map(([rev, commit]) => [rev, furnish(commit)] as const)]);
const unread: string[] = [];
const sheets: Sheet[] = [];
await Promise.all([...roots].flatMap(([rev, root]) => {
  const list = logs.filter((l) => l.rev === rev);
  return Array.from({ length: Math.ceil(list.length / BATCH) }, (_, i) => list.slice(i * BATCH, (i + 1) * BATCH)).map((part) =>
    run<Sheet[]>({ root, logs: part, trials }).then((got) => sheets.push(...got), (e: Error) => unread.push(`${commits.get(rev) ?? "作業中"} の ${part.length} 試合: ${e.message.split("\n")[0]}`)));
}));
await pool.close();

const lost = logs.filter((l) => !roots.has(l.rev));
if (lost.length) unread.push(`どのコミットにも当たらない版 ${[...new Set(lost.map((l) => l.rev))].join("、")} の ${lost.length} 試合(git fetch の後にもう一度)`);
const bad = sheets.filter((s) => !s.ok);
if (bad.length) unread.push(`再計算の結果が記録と違う ${bad.length} 試合`);
if (unread.length) console.log(`読めなかった分: ${unread.join("。")}\n`);
const good = sheets.filter((s) => s.ok && s.seats.every((q) => q.who !== "me" || !only.machine || only.machine.includes(q.machine))).sort((a, b) => a.at - b.at);
const [json] = flags("json");
if (json) writeFileSync(json, JSON.stringify(good));
if (good.length) console.log(report(good, trials, new Map([[here, "作業中"], ...commits])));

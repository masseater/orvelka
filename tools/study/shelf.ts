import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { loadConfigFromFile } from "vite-plus";

export const ROOT = new URL("../..", import.meta.url).pathname;
const SHELF = `${ROOT}/.cache/study`;
const REVS = `${SHELF}/revs.json`;
const PUBLISHED = "元のコミット: ";
const BEFORE_VITE_PLUS = '"vitest/config"';
const RULES = ["src/ai", "src/sim", "src/tuning"];
const TAKEN = ["src", "tools", "vite.config.ts"];
const TOOLS = ["bend", "sheet"].map((f) => `tools/study/${f}.ts`);
const LENT = ["words", "rerun", "ledger"].map((f) => `src/app/${f}.ts`);

const git = (...list: string[]): Buffer => execFileSync("git", ["-C", ROOT, ...list], { maxBuffer: 1 << 28 });
const lines = (...list: string[]): string[] => git(...list).toString().split("\n").filter(Boolean);
function unfold(commit: string, root: string): void {
  execFileSync("tar", ["-x", "-C", root], { input: git("archive", commit, ...TAKEN) });
  const config = `${root}/vite.config.ts`;
  writeFileSync(config, readFileSync(config, "utf8").replace(BEFORE_VITE_PLUS, '"vite-plus"'));
}

export const revOf = async (root: string): Promise<number> => Number((await loadConfigFromFile({ command: "build", mode: "production" }, `${root}/vite.config.ts`, root))!.config.define?.__REV__);

export async function dated(commit: string): Promise<number> {
  mkdirSync(SHELF, { recursive: true });
  const root = mkdtempSync(`${SHELF}/`);
  try {
    unfold(commit, root);
    return await revOf(root);
  } finally {
    rmSync(root, { recursive: true });
  }
}

export async function commitsOf(wanted: ReadonlySet<number>): Promise<Map<number, string>> {
  const known = new Map<string, number>(existsSync(REVS) ? (JSON.parse(readFileSync(REVS, "utf8")) as [string, number][]) : []);
  const found = new Map<number, string>();
  const published = lines("log", "--format=%b", "origin/gh-pages").filter((l) => l.startsWith(PUBLISHED)).map((l) => l.slice(PUBLISHED.length).split(" ")[0]!);
  for (const list of [published, lines("log", "--format=%h", "origin/main", "--", ...RULES)]) for (const commit of list) {
    if (found.size === wanted.size) break;
    const rev = known.get(commit) ?? (await dated(commit));
    if (Number.isNaN(rev)) break;
    known.set(commit, rev);
    if (wanted.has(rev) && !found.has(rev)) found.set(rev, commit);
  }
  if (known.size) writeFileSync(REVS, JSON.stringify([...known]));
  return found;
}

export function furnish(commit: string): string {
  const root = `${SHELF}/${commit}`;
  if (!existsSync(root)) {
    mkdirSync(root, { recursive: true });
    unfold(commit, root);
  }
  for (const f of TOOLS) cpSync(`${ROOT}/${f}`, `${root}/${f}`);
  for (const f of LENT) if (!existsSync(`${root}/${f}`)) cpSync(`${ROOT}/${f}`, `${root}/${f}`);
  return root;
}

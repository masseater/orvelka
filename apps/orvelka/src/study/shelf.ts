import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { loadConfigFromFile } from "vite-plus";

export const ROOT = new URL("../..", import.meta.url).pathname;
const REPOSITORY = new URL("../../../..", import.meta.url).pathname;
const WORKSPACE = "apps/orvelka";
const SHELF = `${ROOT}/.cache/study`;
const REVS = `${SHELF}/revs.json`;
const PUBLISHED = "元のコミット: ";
const BEFORE_VITE_PLUS = '"vitest/config"';
const RULES = ["src/ai", "src/sim", "src/tuning"];
const TAKEN = ["src", "tools", "vite.config.ts", "package.json"];
const TOOLS = ["bend", "sheet"].map((f) => `src/study/${f}.ts`);
const BEFORE_MODULES = "fc39dad";
const TOOLS_THEN = ["bend", "sheet"].map((f) => `tools/study/${f}.ts`);
const LENT_THEN = ["words", "rerun", "ledger"].map((f) => `src/app/${f}.ts`);

const git = (...list: string[]): Buffer =>
  execFileSync("git", ["-C", REPOSITORY, ...list], { maxBuffer: 1 << 28 });
const lines = (...list: string[]): string[] =>
  git(...list)
    .toString()
    .split("\n")
    .filter(Boolean);
const treeOf = (commit: string): string =>
  lines("ls-tree", "--name-only", commit, `${WORKSPACE}/package.json`).length
    ? `${commit}:${WORKSPACE}`
    : commit;
const take = (tree: string, root: string, files: readonly string[]): Buffer =>
  execFileSync("tar", ["-x", "-C", root], { input: git("archive", tree, ...files) });
function unfold(commit: string, root: string): void {
  const tree = treeOf(commit);
  const there = lines("ls-tree", "--name-only", tree);
  take(
    tree,
    root,
    TAKEN.filter((f) => there.includes(f)),
  );
  const config = `${root}/vite.config.ts`;
  writeFileSync(config, readFileSync(config, "utf8").replace(BEFORE_VITE_PLUS, '"vite-plus"'));
}

export const sheetIn = (root: string): string =>
  (existsSync(`${root}/src/study`) ? TOOLS : TOOLS_THEN)[1]!;
export const revOf = async (root: string): Promise<number> =>
  Number(
    (await loadConfigFromFile(
      { command: "build", mode: "production" },
      `${root}/vite.config.ts`,
      root,
    ))!.config.define?.__REV__,
  );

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
  const known = new Map<string, number>(
    existsSync(REVS) ? (JSON.parse(readFileSync(REVS, "utf8")) as [string, number][]) : [],
  );
  const found = new Map<number, string>();
  const published = lines("log", "--format=%b", "origin/gh-pages")
    .filter((l) => l.startsWith(PUBLISHED))
    .map((l) => l.slice(PUBLISHED.length).split(" ")[0]!);
  for (const list of [
    published,
    lines(
      "log",
      "--format=%h",
      "origin/main",
      "--",
      ...RULES,
      ...RULES.map((f) => `${WORKSPACE}/${f}`),
    ),
  ])
    for (const commit of list) {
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
  if (sheetIn(root) === TOOLS[1]) for (const f of TOOLS) cpSync(`${ROOT}/${f}`, `${root}/${f}`);
  else
    take(BEFORE_MODULES, root, [
      ...TOOLS_THEN,
      ...LENT_THEN.filter((f) => !existsSync(`${root}/${f}`)),
    ]);
  return root;
}

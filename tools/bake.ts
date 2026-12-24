import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { type Rolldown, build } from "vite";

const ROOT = `${import.meta.dirname}/..`;
const CACHE = `${ROOT}/node_modules/.cache/orvelka`;
const HAND = `const { parentPort, workerData } = require("node:worker_threads");
import(workerData).then(({ searchFollows }) => {
  parentPort.on("message", (i) => parentPort.postMessage([i, searchFollows(i)]));
  parentPort.postMessage(null);
});`;

async function pack(entry: string): Promise<string> {
  const done = await build({ configFile: false, logLevel: "warn", publicDir: false, root: ROOT, build: { ssr: `${ROOT}/${entry}`, write: false, minify: false } }) as Rolldown.RolldownOutput;
  return done.output[0].code;
}

function share(url: string, jobs: readonly number[]): Promise<Map<number, unknown>> {
  const left = [...jobs];
  const found = new Map<number, unknown>();
  const hands = Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Worker(HAND, { eval: true, workerData: url }));
  return new Promise<Map<number, unknown>>((resolve, reject) => {
    for (const hand of hands) {
      hand.on("error", reject).on("message", (got: [number, unknown] | null) => {
        if (got) found.set(...got);
        if (found.size === jobs.length) resolve(found);
        const next = left.shift();
        if (next !== undefined) hand.postMessage(next);
      });
    }
  }).finally(() => Promise.all(hands.map((h) => h.terminate())));
}

async function bake(): Promise<string> {
  const code = await pack("src/ui/combos.ts");
  const name = `combos-${createHash("sha256").update(code).digest("hex").slice(0, 16)}.json`;
  const file = `${CACHE}/${name}`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  mkdirSync(CACHE, { recursive: true });
  const draft = `${CACHE}/${process.pid}.mjs`;
  writeFileSync(draft, code);
  try {
    const url = pathToFileURL(draft).href;
    const { CREW } = await import(`${url}?${name}`) as { CREW: number[] };
    const found = await share(url, CREW);
    writeFileSync(draft, JSON.stringify(Array.from({ length: Math.max(...CREW) + 1 }, (_, i) => found.get(i) ?? [])));
    renameSync(draft, file);
  } finally {
    rmSync(draft, { force: true });
  }
  for (const old of readdirSync(CACHE)) if (old.endsWith(".json") && old !== name) rmSync(`${CACHE}/${old}`, { force: true });
  return readFileSync(file, "utf8");
}

let baking: Promise<string> | null = null;
export const bakeFollows = (): Promise<string> => (baking ??= bake().finally(() => {
  baking = null;
}));

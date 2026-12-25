import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { build, type Rolldown } from "vite-plus";

const ROOT = new URL("../../", import.meta.url).pathname;
const CACHE = `${ROOT}node_modules/.cache/orvelka`;
const KEEP = 60 * 60 * 1000;
const HAND = `const { parentPort, workerData: { url, work } } = require("node:worker_threads");
import(url).then((code) => {
  parentPort.on("message", async (i) => parentPort.postMessage([i, await code[work](i)]));
  parentPort.postMessage(null);
});`;

async function pack(entry: string): Promise<string> {
  const done = (await build({
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    root: ROOT,
    build: { ssr: `${ROOT}${entry}`, write: false, minify: false },
  })) as Rolldown.RolldownOutput;
  return done.output[0].code;
}

function share<Made>(
  url: string,
  work: string,
  jobs: readonly number[],
): Promise<Map<number, Made>> {
  const left = [...jobs];
  const found = new Map<number, Made>();
  const hands = Array.from(
    { length: Math.min(availableParallelism(), jobs.length) },
    () => new Worker(HAND, { eval: true, workerData: { url, work } }),
  );
  return new Promise<Map<number, Made>>((resolve, reject) => {
    for (const hand of hands) {
      hand.on("error", reject).on("message", (got: [number, Made] | null) => {
        if (got) found.set(...got);
        if (found.size === jobs.length) resolve(found);
        const next = left.shift();
        if (next !== undefined) hand.postMessage(next);
      });
    }
  }).finally(() => Promise.all(hands.map((h) => h.terminate())));
}

async function bake(
  kind: string,
  entry: string,
  make: (url: string) => Promise<Record<string, string | Uint8Array>>,
): Promise<string> {
  const code = await pack(entry);
  const name = `${kind}-${createHash("sha256").update(code).digest("hex").slice(0, 16)}`;
  const shelf = `${CACHE}/${name}`;
  if (existsSync(shelf)) return shelf;
  const draft = `${CACHE}/${process.pid}-${name}`;
  mkdirSync(draft, { recursive: true });
  try {
    writeFileSync(`${draft}.js`, code);
    for (const [file, what] of Object.entries(await make(pathToFileURL(`${draft}.js`).href)))
      writeFileSync(`${draft}/${file}`, what);
    if (!existsSync(shelf)) renameSync(draft, shelf);
  } finally {
    for (const left of [draft, `${draft}.js`]) rmSync(left, { recursive: true, force: true });
  }
  for (const old of readdirSync(CACHE).filter((n) => n.startsWith(`${kind}-`)))
    if (statSync(`${CACHE}/${old}`).mtimeMs < Date.now() - KEEP)
      rmSync(`${CACHE}/${old}`, { recursive: true, force: true });
  return shelf;
}

function shared(run: () => Promise<string>): () => Promise<string> {
  let running: Promise<string> | null = null;
  return () =>
    (running ??= run().finally(() => {
      running = null;
    }));
}

export const bakeFollows = shared(async () => {
  const shelf = await bake("combos", "src/dossier/combos.ts", async (url) => {
    const { CREW } = (await import(url)) as { CREW: number[] };
    const found = await share(url, "searchFollows", CREW);
    return {
      "all.json": JSON.stringify(
        Array.from({ length: Math.max(...CREW) + 1 }, (_, i) => found.get(i) ?? []),
      ),
    };
  });
  return readFileSync(`${shelf}/all.json`, "utf8");
});

export const bakeRocks = shared(async () => {
  const shelf = await bake("rocks", "src/stage/rock.ts", async (url) => {
    const { ROCKS } = (await import(url)) as { ROCKS: string[] };
    const saved = await share<Uint8Array>(url, "saveRock", [...ROCKS.keys()]);
    return Object.fromEntries([...saved].map(([i, file]) => [`${ROCKS[i]!}.rock.bin`, file]));
  });
  const names = readdirSync(shelf);
  return `${names.map((n, i) => `import url${i} from ${JSON.stringify(`${shelf}/${n}?url`)};`).join("\n")}\nexport const rocks = { ${names.map((n, i) => `${JSON.stringify(n.split(".")[0])}: url${i}`).join(", ")} };`;
});

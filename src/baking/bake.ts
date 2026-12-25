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
import { pathToFileURL } from "node:url";
import { build, type Rolldown } from "vite-plus";
import { share } from "#/pool.ts";

const ROOT = new URL("../../", import.meta.url).pathname;
const CACHE = `${ROOT}node_modules/.cache/orvelka`;
const KEEP = 60 * 60 * 1000;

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
  const shelf = await bake("combos", "src/dossier/index.server.ts", async (url) => {
    const { CREW, searchFollows } = (await import(
      url
    )) as typeof import("#/dossier/index.server.ts");
    const found = await share(url, searchFollows, CREW);
    return {
      "all.json": JSON.stringify(
        Array.from({ length: Math.max(...CREW) + 1 }, (_, i) => found[CREW.indexOf(i)] ?? []),
      ),
    };
  });
  return readFileSync(`${shelf}/all.json`, "utf8");
});

export const bakeRocks = shared(async () => {
  const shelf = await bake("rocks", "src/stage/index.server.ts", async (url) => {
    const { ROCKS, saveRock } = (await import(url)) as typeof import("#/stage/index.server.ts");
    const saved = await share(url, saveRock, [...ROCKS.keys()]);
    return Object.fromEntries(saved.map((file, i) => [`${ROCKS[i]!}.rock.bin`, file]));
  });
  const names = readdirSync(shelf);
  return `${names.map((n, i) => `import url${i} from ${JSON.stringify(`${shelf}/${n}?url`)};`).join("\n")}\nexport const rocks = { ${names.map((n, i) => `${JSON.stringify(n.split(".")[0])}: url${i}`).join(", ")} };`;
});

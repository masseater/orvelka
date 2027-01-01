import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as rest } from "node:timers/promises";
import { parseArgs, promisify } from "node:util";
import type { Browser } from "playwright-core";
import { launch, serve } from "#/playtest/index.ts";
import { pinned } from "#/trailer/index.server.ts";

interface Run {
  status: string;
  conclusion: string | null;
  run_attempt: number;
  html_url: string;
}

const TRIES = 6;
const NATIVE = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
const text = { type: "string" } as const;
const flag = { type: "boolean" } as const;
const {
  values: { out = "film", cloud, commit, run: left, ...asked },
  positionals: machines,
} = parseArgs({
  allowPositionals: true,
  options: {
    out: text,
    cloud: flag,
    commit: text,
    run: text,
    only: text,
    again: text,
    size: text,
    foe: text,
    stage: text,
    tune: text,
    fps: text,
    lang: text,
    sheet: text,
    game: flag,
    gl: flag,
  },
});
if (!machines.length && !left)
  throw new Error(
    "機体の ID か pv を書く。例：node bin/film.ts cutwater kedge --out film、node bin/film.ts pv",
  );
mkdirSync(out, { recursive: true });

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const api = async (path: string, ...more: string[]): Promise<Buffer> =>
  (
    await promisify(execFile)(
      "gh",
      [
        "api",
        "-H",
        "X-GitHub-Api-Version: 2026-03-10",
        `repos/masseater/orvelka/actions/${path}`,
        ...more,
      ],
      { encoding: "buffer", maxBuffer: 2 ** 30 },
    )
  ).stdout;
async function get(path: string): Promise<Buffer> {
  for (const pause of [5, 20, 60]) {
    try {
      return await api(path);
    } catch (e) {
      console.warn(messageOf(e));
      await rest(pause * 1000);
    }
  }
  return api(path);
}
const read = async <T>(path: string): Promise<T> => JSON.parse(String(await get(path))) as T;

const dropped = async (id: string): Promise<boolean> =>
  (
    await read<{ jobs: { conclusion: string | null; steps: unknown[] }[] }>(
      `runs/${id}/jobs?per_page=100`,
    )
  ).jobs.some((j) => j.conclusion === "cancelled" && !j.steps.length);

async function order(): Promise<string> {
  const options = Object.entries(asked)
    .map(([k, v]) => (v === true ? `--${k}` : `--${k}=${v}`))
    .join(" ");
  const inputs = { machines: machines.join(" "), options, ...(commit ? { commit } : {}) };
  const { workflow_run_id: id } = JSON.parse(
    String(
      await api(
        "workflows/film.yml/dispatches",
        "-f",
        "ref=main",
        ...Object.entries(inputs).flatMap(([k, v]) => ["-f", `inputs[${k}]=${v}`]),
      ),
    ),
  ) as { workflow_run_id: number };
  return String(id);
}

async function far(id: string): Promise<void> {
  console.log(`https://github.com/masseater/orvelka/actions/runs/${id}`);
  const had = new Set<number>();
  let run: Run;
  do {
    await rest(15000);
    run = await read<Run>(`runs/${id}`);
    for (const a of (
      await read<{ artifacts: { id: number; name: string }[] }>(`runs/${id}/artifacts?per_page=100`)
    ).artifacts.filter((q) => !had.has(q.id))) {
      writeFileSync(`${out}/${a.name}`, await get(`artifacts/${a.id}/zip`));
      had.add(a.id);
      console.log(`${out}/${a.name}`);
    }
    if (run.conclusion === "failure" && run.run_attempt < TRIES && (await dropped(id))) {
      await api(`runs/${id}/rerun-failed-jobs`, "-X", "POST");
      run.status = "queued";
    }
  } while (run.status !== "completed");
  if (run.conclusion !== "success") throw new Error(`${run.html_url} ${run.conclusion}`);
}

async function shoot(browser: Browser, url: string, machine: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(0);
  page.on(
    "console",
    (m) => ["error", "warning"].includes(m.type()) && console.error(m.text().slice(0, 400)),
  );
  const failed = new Promise<never>((_, fail) => page.on("pageerror", fail));
  if (machine === "pv")
    await page.addInitScript(
      (takes) => Object.assign(window, { takes }),
      await pinned(asked.again?.split(",") ?? []),
    );
  const saved = Promise.all(
    Array.from({ length: asked.sheet ? 1 : 2 }, (_, i) =>
      page
        .waitForEvent("download", () => i-- === 0)
        .then((d) => d.saveAs(`${out}/${d.suggestedFilename()}`)),
    ),
  );
  const query = new URLSearchParams({
    film: machine,
    strip: "",
    ...Object.fromEntries(Object.entries(asked).map(([k, v]) => [k, String(v)])),
  });
  try {
    await page.goto(`${url}?${query}`);
    await Promise.race([failed, saved]);
  } finally {
    await page.close();
  }
}

async function near(): Promise<void> {
  const [browser, server] = await Promise.all([
    launch([], process.platform === "darwin" ? { args: NATIVE } : {}),
    serve(),
  ]);
  for (const machine of machines) {
    const from = Date.now();
    try {
      await shoot(browser, server.url, machine);
      console.log(`${machine} ${Math.round((Date.now() - from) / 1000)}秒`);
    } catch (e) {
      console.error(`${machine} ${messageOf(e)}`);
      process.exitCode = 1;
    }
  }
  await browser.close();
  await server.close();
}

await (cloud || left ? far(left ?? (await order())) : near());
process.exit();

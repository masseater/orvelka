import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs, promisify } from "node:util";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";

const TRIES = 6;
const NATIVE = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
const text = { type: "string" };
const flag = { type: "boolean" };
const { values: { out, cloud, commit, run: left, ...asked }, positionals: machines } = parseArgs({
  allowPositionals: true,
  options: { out: { ...text, default: "film" }, cloud: flag, commit: text, run: text, only: text, foe: text, stage: text, tune: text, fps: text, sheet: text, game: flag, gl: flag },
});
if (!machines.length && !left) throw new Error("機体の ID を書く。例：node tools/film.mjs fid kedge --out film");
mkdirSync(out, { recursive: true });

const rest = (seconds) => new Promise((go) => setTimeout(go, seconds * 1000));
const api = async (path, ...more) => (await promisify(execFile)("gh", ["api", "-H", "X-GitHub-Api-Version: 2026-03-10", `repos/masseater/orvelka/actions/${path}`, ...more], { encoding: "buffer", maxBuffer: 2 ** 30 })).stdout;
async function get(path) {
  for (const pause of [5, 20, 60]) {
    try {
      return await api(path);
    } catch (e) {
      console.warn(e.message);
      await rest(pause);
    }
  }
  return api(path);
}

const dropped = async (id) => JSON.parse(await get(`runs/${id}/jobs?per_page=100`)).jobs.some((j) => j.conclusion === "cancelled" && !j.steps.length);

async function order() {
  const options = Object.entries(asked).map(([k, v]) => (v === true ? `--${k}` : `--${k}=${v}`)).join(" ");
  const inputs = { machines: machines.join(" "), options, ...(commit ? { commit } : {}) };
  return JSON.parse(await api("workflows/film.yml/dispatches", "-f", "ref=main", ...Object.entries(inputs).flatMap(([k, v]) => ["-f", `inputs[${k}]=${v}`]))).workflow_run_id;
}

async function far(id) {
  console.log(`https://github.com/masseater/orvelka/actions/runs/${id}`);
  const had = new Set();
  let run;
  do {
    await rest(15);
    run = JSON.parse(await get(`runs/${id}`));
    for (const a of JSON.parse(await get(`runs/${id}/artifacts?per_page=100`)).artifacts.filter((q) => !had.has(q.id))) {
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

async function shoot(browser, url, machine) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(0);
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.error(m.text().slice(0, 400)));
  const failed = new Promise((_, fail) => page.on("pageerror", fail));
  const saved = Promise.all(Array.from({ length: asked.sheet ? 1 : 2 }, (_, i) => page.waitForEvent("download", () => i-- === 0).then((d) => d.saveAs(`${out}/${d.suggestedFilename()}`))));
  try {
    await page.goto(`${url}?${new URLSearchParams({ film: machine, strip: "", ...asked })}`);
    await Promise.race([failed, saved]);
  } finally {
    await page.close();
  }
}

async function near() {
  const [browser, server] = await Promise.all([launch([], process.platform === "darwin" ? { args: NATIVE } : {}), serve()]);
  for (const machine of machines) {
    const from = Date.now();
    try {
      await shoot(browser, server.url, machine);
      console.log(`${machine} ${Math.round((Date.now() - from) / 1000)}秒`);
    } catch (e) {
      console.error(`${machine} ${e.message}`);
      process.exitCode = 1;
    }
  }
  await browser.close();
  await server.close();
}

await (cloud || left ? far(left ?? await order()) : near());
process.exit();

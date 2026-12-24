import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";

const NATIVE = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
const text = { type: "string" };
const flag = { type: "boolean" };
const { values: { out, cloud, commit, ...asked }, positionals: machines } = parseArgs({
  allowPositionals: true,
  options: { out: { ...text, default: "film" }, cloud: flag, commit: text, only: text, foe: text, stage: text, tune: text, fps: text, sheet: text, game: flag, gl: flag },
});
if (!machines.length) throw new Error("機体の ID を書く。例：node tools/film.mjs fid kedge --out film");
mkdirSync(out, { recursive: true });

const api = (path, ...more) => execFileSync("gh", ["api", "-H", "X-GitHub-Api-Version: 2026-03-10", `repos/masseater/orvelka/actions/${path}`, ...more], { maxBuffer: 2 ** 30 });
const ask = (...a) => JSON.parse(api(...a));

async function far() {
  const options = Object.entries(asked).map(([k, v]) => (v === true ? `--${k}` : `--${k}=${v}`)).join(" ");
  const inputs = { machines: machines.join(" "), options, ...(commit ? { commit } : {}) };
  const { workflow_run_id: id, html_url } = ask("workflows/film.yml/dispatches", "-f", "ref=main", ...Object.entries(inputs).flatMap(([k, v]) => ["-f", `inputs[${k}]=${v}`]));
  console.log(html_url);
  let run;
  do {
    await new Promise((go) => setTimeout(go, 15000));
    run = ask(`runs/${id}`);
  } while (run.status !== "completed");
  for (const a of ask(`runs/${id}/artifacts?per_page=100`).artifacts) {
    writeFileSync(`${out}/${a.name}`, api(`artifacts/${a.id}/zip`));
    console.log(`${out}/${a.name}`);
  }
  if (run.conclusion !== "success") throw new Error(`${html_url} ${run.conclusion}`);
}

async function near() {
  const [browser, server] = await Promise.all([launch([], process.platform === "darwin" ? { args: NATIVE } : {}), serve()]);
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(0);
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.error(m.text().slice(0, 400)));
  const failed = new Promise((_, fail) => page.on("pageerror", fail));
  for (const machine of machines) {
    const from = Date.now();
    const saved = Promise.all(Array.from({ length: asked.sheet ? 1 : 2 }, (_, i) => page.waitForEvent("download", () => i-- === 0).then((d) => d.saveAs(`${out}/${d.suggestedFilename()}`))));
    await page.goto(`${server.url}film.html?${new URLSearchParams({ machine, ...asked })}`);
    await Promise.race([failed, saved]);
    console.log(`${machine} ${Math.round((Date.now() - from) / 1000)}秒`);
  }
  await browser.close();
  await server.close();
}

await (cloud ? far() : near());
process.exit(0);

import { mkdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";

const NATIVE = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
const OWN = { foe: "string", stage: "string", tune: "string", fps: "string", only: "string", sheet: "string", game: "boolean", gl: "boolean" };

const { values: { out, ...asked }, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string", default: "film" }, ...Object.fromEntries(Object.entries(OWN).map(([k, type]) => [k, { type }])) } });
if (!positionals.length) throw new Error("機体の ID を書く。例：node tools/film.mjs fid kedge --out film");
mkdirSync(out, { recursive: true });
const [browser, server] = await Promise.all([launch([], process.platform === "darwin" ? { args: NATIVE } : {}), serve()]);
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.setDefaultTimeout(0);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.error(m.text().slice(0, 400)));
const failed = new Promise((_, fail) => page.on("pageerror", fail));
const files = asked.sheet ? 1 : 2;
for (const machine of positionals) {
  const from = Date.now();
  const saved = Promise.all(Array.from({ length: files }, (_, i) => page.waitForEvent("download", () => i-- === 0).then((d) => d.saveAs(`${out}/${d.suggestedFilename()}`))));
  await page.goto(`${server.url}film.html?${new URLSearchParams({ machine, ...asked })}`);
  await Promise.race([failed, saved]);
  console.log(`${machine} ${Math.round((Date.now() - from) / 1000)}秒`);
}
await browser.close();
await server.close();
process.exit(0);

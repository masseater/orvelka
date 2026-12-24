import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const { values: o } = parseArgs({ options: { plan: { type: "string" }, part: { type: "string", default: "0" }, out: { type: "string", default: "out" }, ffmpeg: { type: "string", default: "ffmpeg" } } });
const plan = JSON.parse(readFileSync(o.plan, "utf8"));
const root = new URL("..", import.meta.url).pathname;
mkdirSync(o.out, { recursive: true });
const { chromium } = createRequire("/")("playwright");
const server = await createServer({ root, configFile: false, logLevel: "error", server: { port: 0, fs: { allow: [root, `${root}../`] } }, publicDir: `${root}public`, optimizeDeps: { include: ["three", "meshoptimizer/decoder"] } });
await server.listen();
const native = process.platform === "darwin";
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: native ? ["--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.setDefaultTimeout(0);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && !m.text().includes("GL Driver") && console.error(m.text().slice(0, 2000)));
let broken;
page.on("pageerror", (e) => { broken = e; console.error("PAGE", e.message, e.stack?.slice(0, 800)); });
await page.goto(`${server.resolvedUrls.local[0]}index.html?w=${plan.w}&h=${plan.h}&ss=${plan.ss}&crowd=${plan.crowd ?? 1}`);
await page.waitForFunction(() => window.film);
await page.evaluate(() => window.film.ready);
console.log(await page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); }));
const all = await page.evaluate(() => window.film.cuts());
const want = plan.cuts === "all" ? all : all.filter((c) => plan.cuts.includes(c.id));
const bins = Array.from({ length: plan.parts }, () => ({ n: 0, cuts: [] }));
for (const c of [...want].sort((a, b) => b.frames - a.frames)) {
  const bin = bins.reduce((a, b) => (b.n < a.n ? b : a));
  bin.n += c.frames;
  bin.cuts.push(c);
}
const mine = bins[Number(o.part)].cuts.filter((c) => !existsSync(`${o.out}/${c.id}.mkv`)).sort((a, b) => a.from - b.from);
console.log(`part ${o.part}: ${mine.length} cuts, ${mine.reduce((n, c) => n + c.frames, 0)} frames`);
const book = [];
for (const c of mine) {
  const list = Array.from({ length: c.frames }, (_, i) => i).filter((i) => i % (plan.step ?? 1) === 0);
  const ff = spawn(o.ffmpeg, ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "png", "-r", String(24 / (plan.step ?? 1)), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", String(plan.crf ?? 12), "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", `${o.out}/.${c.id}.mkv`], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, no) => ff.on("close", (code) => (code ? no(new Error(`ffmpeg ${code}`)) : ok())));
  const t = Date.now();
  for (const i of list) {
    const url = await page.evaluate((k) => { window.film.draw(k); return document.querySelector("canvas").toDataURL("image/png"); }, c.from + i);
    if (broken) throw broken;
    if (!ff.stdin.write(Buffer.from(url.split(",")[1], "base64"))) await new Promise((ok) => ff.stdin.once("drain", ok));
  }
  ff.stdin.end();
  await done;
  renameSync(`${o.out}/.${c.id}.mkv`, `${o.out}/${c.id}.mkv`);
  book.push({ id: c.id, from: c.from, frames: c.frames });
  console.log(c.id, list.length, "frames", Math.round((Date.now() - t) / list.length), "ms each");
}
writeFileSync(`${o.out}/part${o.part}.json`, JSON.stringify(book));
await browser.close();
await server.close();
process.exit(0);

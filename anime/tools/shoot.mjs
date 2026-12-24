import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const { values: o } = parseArgs({ options: { page: { type: "string", default: "index.html" }, frames: { type: "string" }, cuts: { type: "string" }, n: { type: "string", default: "6" }, step: { type: "string" }, w: { type: "string", default: "960" }, h: { type: "string", default: "540" }, ss: { type: "string", default: "1" }, out: { type: "string", default: "/tmp/shoot" }, q: { type: "string", default: "" }, score: { type: "string" }, ext: { type: "string", default: "jpg" } } });
const root = new URL("..", import.meta.url).pathname;
mkdirSync(o.out, { recursive: true });
const { chromium } = createRequire("/")("playwright");
const server = await createServer({ root, configFile: false, logLevel: "error", server: { port: 0, fs: { allow: [root, `${root}../`] } }, publicDir: `${root}public`, optimizeDeps: { include: ["three", "meshoptimizer/decoder"] } });
await server.listen();
const base = server.resolvedUrls.local[0];
const args = process.env.CHANNEL ? ["--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ channel: process.env.CHANNEL, args });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.setDefaultTimeout(0);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && !m.text().includes("GL Driver") && console.error(m.text().slice(0, 3000)));
page.on("pageerror", (e) => console.error("PAGE", e.message, e.stack?.slice(0, 800)));
await page.goto(`${base}${o.page}?w=${o.w}&h=${o.h}&ss=${o.ss}&${o.q}`);
await page.waitForFunction(() => window.film);
const t0 = Date.now();
await page.evaluate(() => window.film.ready);
console.log("ready", Date.now() - t0);
if (o.score) writeFileSync(o.score, JSON.stringify(await page.evaluate(() => window.film.score()), null, 1));
const span = (s) => s.split(",").flatMap((q) => { const [a, b, c] = q.split(":").map(Number); return b === undefined ? [a] : Array.from({ length: Math.floor((b - a) / (c || 1)) + 1 }, (_, i) => a + i * (c || 1)); });
let list = [];
if (o.cuts) {
  const all = await page.evaluate(() => window.film.cuts());
  for (const want of o.cuts.split(",")) {
    const [id, a, b] = want.split("@");
    for (const c of all.filter((x) => x.id === id || (id.endsWith("*") && x.id.startsWith(id.slice(0, -1))))) {
      const lo = Math.round(Number(a ?? 0) * 24), hi = b === undefined ? c.frames - 1 : Math.min(c.frames - 1, Math.round(Number(b) * 24));
      if (o.step) for (let f = lo; f <= hi; f += Number(o.step)) list.push([c.from + f, `${c.id}_${String(f).padStart(4, "0")}`]);
      else for (let i = 0; i < Number(o.n); i++) { const f = Math.round(lo + ((hi - lo) * i) / Math.max(1, Number(o.n) - 1)); list.push([c.from + f, `${c.id}_${String(f).padStart(4, "0")}`]); }
    }
  }
} else if (o.frames) list = span(o.frames).map((i) => [i, String(i).padStart(5, "0")]);
const mime = o.ext === "png" ? "image/png" : "image/jpeg";
const t1 = Date.now();
for (const [i, name] of list) {
  const url = await page.evaluate(([k, m]) => { window.film.draw(k); return document.querySelector("canvas").toDataURL(m, 0.93); }, [i, mime]);
  writeFileSync(`${o.out}/${name}.${o.ext}`, Buffer.from(url.split(",")[1], "base64"));
}
console.log(list.length, "frames", Math.round((Date.now() - t1) / Math.max(1, list.length)), "ms each");
await browser.close();
await server.close();
process.exit(0);

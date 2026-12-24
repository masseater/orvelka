import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const { values: o } = parseArgs({ options: { page: { type: "string", default: "index.html" }, frames: { type: "string", default: "0" }, w: { type: "string", default: "960" }, h: { type: "string", default: "540" }, ss: { type: "string", default: "1" }, out: { type: "string", default: "/tmp/shoot" }, q: { type: "string", default: "" }, at: { type: "string" } } });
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
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.error(m.text().slice(0, 3000)));
page.on("pageerror", (e) => console.error("PAGE", e.message, e.stack?.slice(0, 800)));
await page.goto(`${base}${o.page}?w=${o.w}&h=${o.h}&ss=${o.ss}&${o.q}`);
await page.waitForFunction(() => window.film);
const t0 = Date.now();
await page.evaluate(() => window.film.ready);
console.log("ready", Date.now() - t0);
const list = o.frames.split(",").flatMap((s) => { const [a, b, c] = s.split(":").map(Number); return b === undefined ? [a] : Array.from({ length: Math.floor((b - a) / (c || 1)) + 1 }, (_, i) => a + i * (c || 1)); });
for (const i of list) {
  const t = Date.now();
  const url = await page.evaluate((k) => { window.film.draw(k); return document.querySelector("canvas").toDataURL("image/jpeg", 0.93); }, i);
  writeFileSync(`${o.out}/${String(i).padStart(5, "0")}.jpg`, Buffer.from(url.split(",")[1], "base64"));
  if (list.length < 20) console.log(i, Date.now() - t, "ms");
}
await browser.close();
await server.close();
process.exit(0);

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, query = ""] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist" } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    const [, a, b] = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? "") ?? [];
    const [from, to] = [a ? +a : 0, b ? +b : size - 1];
    r.writeHead(a ? 206 : 200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": to - from + 1, "accept-ranges": "bytes", ...(a ? { "content-range": `bytes ${from}-${to}/${size}` } : {}) });
    createReadStream(path, { start: from, end: to }).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const page = await browser.newPage({ viewport: { width: 2560, height: 1440 } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(180_000);
const began = Date.now();
await page.goto(`http://127.0.0.1:${server.address().port}/${query}`);
const row = page.getByText("ケイソク", { exact: true }).first();
for (let k = 0; k < 90 && !(await row.isVisible()); k++) {
  await page.waitForTimeout(2000);
  if (!(await row.isVisible())) await page.keyboard.press("Enter", { delay: 120 });
  await page.waitForTimeout(1500);
}
await row.click();
const report = await page.waitForFunction(() => window.orvelkaBench, null, { timeout: 1_200_000, polling: 1000 }).then((h) => h.jsonValue());
console.log(JSON.stringify({ 秒: Math.round((Date.now() - began) / 1000), canvas: await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`).slice(0, 3)), ...report }));
await browser.close();
server.close();
process.exit(0);

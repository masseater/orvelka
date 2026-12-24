import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, secs = "70"] = process.argv.slice(2);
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
const ctx = await browser.newContext({ viewport: { width: 2560, height: 1440 } });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("■ 例外", String(e).slice(0, 300)));
page.setDefaultTimeout(180_000);
const run = async (name, scale) => {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem("set") === String(s)) return;
    sessionStorage.setItem("set", String(s));
    const key = "orvelka.save.v1";
    const old = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...old, fits: old.fits ?? { battle: 0, room: 0 }, settings: { quality: "mid", scale: s } }));
  }, scale);
  await page.goto(`http://127.0.0.1:${server.address().port}/?auto=tag&seed=7&cpu=1`);
  await page.waitForFunction(() => window.orvelka?.match);
  await page.evaluate(() => {
    window.gaps = [];
    let last = performance.now();
    const look = (now) => {
      window.gaps.push([now - last, window.orvelka.shell.scale]);
      last = now;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.waitForTimeout(+secs * 1000);
  const { gaps, canvas, fits } = await page.evaluate(() => ({ gaps: window.gaps.slice(2), canvas: [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`).slice(0, 3), fits: JSON.parse(localStorage.getItem("orvelka.save.v1")).fits }));
  const parts = [];
  let [t, bag] = [0, []];
  for (const [g, s] of gaps) {
    t += g;
    bag.push([g, s]);
    if (t < 5000) continue;
    const sum = bag.reduce((n, [x]) => n + x, 0);
    parts.push(`${((bag.length * 1000) / sum).toFixed(0)}(${Math.round(bag.at(-1)[1] * 100)}%)`);
    [t, bag] = [0, []];
  }
  console.log(`■ ${name} 5秒ごとのfps(細かさ): ${parts.join(" ")} ${JSON.stringify({ canvas, fits })}`);
};
await run("おまかせ1回目", 0);
await run("おまかせ2回目", 0);
await run("100%", 1);
await browser.close();
server.close();
process.exit(0);

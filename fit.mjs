import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, scale = "0", secs = "60", size = "2560x1440"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required" } = process.env;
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
const [width, height] = size.split("x").map(Number);
const page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(240_000);
await page.goto(`http://127.0.0.1:${server.address().port}/?auto=tag&seed=7&cpu=1`);
await page.waitForFunction(() => window.orvelka);
await page.evaluate((v) => (window.orvelka.save.settings.scale = v), +scale);
await page.waitForFunction(() => window.orvelka.match && !document.querySelector(".load"));
const got = await page.evaluate(async (secs) => {
  const { shell } = window.orvelka;
  const fit = shell.fits.battle;
  const rows = [];
  let paints = [];
  const old = fit.paint.bind(fit);
  fit.paint = (ms) => (paints.push(ms), old(ms));
  const { match } = window.orvelka;
  let n = 0;
  let mark = performance.now();
  const from = mark;
  const w0 = match.world.frame ?? match.world.t;
  await new Promise((go) => {
    const tick = (now) => {
      n++;
      if (now - mark >= 1000) {
        const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
        const p = paints.sort((a, b) => a - b)[paints.length >> 1];
        rows.push([Math.round((now - from) / 1000), shell.scale, `${c.width}x${c.height}`, Math.round((n * 10000) / (now - mark)) / 10, fit.timed ? "測" : "", p ? Math.round(p * 10) / 10 : null]);
        n = 0;
        paints = [];
        mark = now;
      }
      if (now - from > secs * 1000 || window.orvelka.match !== match) go();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return { rows, 盲: fit.blind, 測れる: shell.stopwatch.able, 進んだコマ: (match.world.frame ?? match.world.t) - w0, 秒: Math.round((performance.now() - from) / 1000) };
}, +secs);
const { rows, ...rest } = got;
const late = rows.slice(-20);
const mean = (list, k) => Math.round((list.reduce((s, r) => s + r[k], 0) / Math.max(1, list.length)) * 10) / 10;
console.log(JSON.stringify({ 設定: +scale ? `${+scale * 100}%` : "おまかせ", 全体fps: mean(rows, 3), 終わり20秒fps: mean(late, 3), 終わりの細かさ: late.at(-1)?.[1], ...rest }));
console.log(rows.map((r) => r.join("/")).join(" "));
await browser.close();
server.close();
process.exit(0);

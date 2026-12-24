import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, W = "2560", H = "1440", secs = "8"] = process.argv.slice(2);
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
const browser = await chromium.launch({ channel: CHANNEL || undefined, args: ARGS.split(",") });
const ctx = await browser.newContext({ viewport: { width: +W, height: +H } });
const base = `http://127.0.0.1:${server.address().port}/`;
const open = async (query) => {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("■ 例外", String(e).slice(0, 300)));
  page.setDefaultTimeout(240_000);
  await page.addInitScript(() => {
    const key = "orvelka.save.v1";
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ fits: { battle: 0, room: 0 }, settings: { quality: "mid", scale: 1 } }));
  });
  await page.goto(base + query);
  await page.waitForFunction(() => window.orvelka?.match && !document.querySelector(".load, .veil"));
  return page;
};
const still = await open("?manual&auto=tag&seed=7&cpu=1");
await still.evaluate(() => {
  const { shell } = window.orvelka;
  const { renderer } = shell;
  const { device, gl } = renderer.backend;
  const px = new Uint8Array(4);
  const done = async () => {
    if (device) await device.queue.onSubmittedWorkDone();
    else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  };
  const round = (a) => a.map((v) => +v.toFixed(1)).join(" ");
  window.gauge = async (scales, times, each) => {
    const single = {};
    const bulk = {};
    const js = {};
    const { match } = window.orvelka;
    for (let k = 0; k < times; k++) for (const s of scales) {
      shell.save.settings.scale = s;
      match.draw(1);
      await done();
      let t = performance.now();
      match.draw(1);
      const sent = performance.now();
      await done();
      (single[s] ??= []).push(performance.now() - sent);
      (js[s] ??= []).push(sent - t);
      t = performance.now();
      for (let i = 0; i < each; i++) match.draw(1);
      await done();
      (bulk[s] ??= []).push((performance.now() - t) / each);
    }
    return scales.map((s) => `${s * 100}%: 1コマ [${round(single[s])}] JS [${round(js[s])}] ${each}コマまとめて [${round(bulk[s])}]`);
  };
});
console.log("■ 種類", await still.evaluate(() => (window.orvelka.shell.renderer.backend.device ? "WebGPU" : "WebGL")));
for (const at of [0, 240, 900]) {
  await still.evaluate((n) => window.orvelka.drive(n, false), at);
  for (const line of await still.evaluate(() => window.gauge([1, 0.5], 6, 3))) console.log(`■ ${at}コマ進めて ${line}`);
}
await still.close();
const live = await open("?auto=tag&seed=7&cpu=1");
await live.evaluate(() => {
  window.gaps = [];
  let last = performance.now();
  const look = (now) => {
    window.gaps.push(now - last);
    last = now;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});
await live.waitForTimeout(6000);
const seen = { 1: [], 0.5: [] };
for (let k = 0; k < 5; k++) for (const s of [1, 0.5]) {
  await live.evaluate((v) => (window.orvelka.shell.save.settings.scale = v), s);
  await live.waitForTimeout(600);
  await live.evaluate(() => (window.gaps.length = 0));
  await live.waitForTimeout(+secs * 1000);
  const g = await live.evaluate(() => window.gaps.slice());
  seen[s].push((g.length * 1000 / g.reduce((a, b) => a + b, 0)).toFixed(1));
}
for (const s of [1, 0.5]) console.log(`■ 交互に${secs}秒ずつ ${s * 100}%: ${seen[s].join(" ")} fps`);
await browser.close();
server.close();
process.exit(0);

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
console.log("■ 種類", await still.evaluate(() => {
  const { backend } = window.orvelka.shell.renderer;
  return `${backend.device ? "WebGPU" : "WebGL"} 時間の計測${backend.hasTimestamp ? "できる" : "できない"} ${[...(backend.device?.features ?? [])].slice(0, 40).join(" ")}`;
}));
await still.evaluate(() => {
  const { shell } = window.orvelka;
  const { device, gl } = shell.renderer.backend;
  const px = new Uint8Array(4);
  const done = async () => {
    if (device) await device.queue.onSubmittedWorkDone();
    else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  };
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  window.gauge = async (scales, times) => {
    const got = {};
    const { match } = window.orvelka;
    for (let k = 0; k < times; k++) for (const s of scales) {
      shell.save.settings.scale = s;
      for (let i = 0; i < 4; i++) {
        await frame();
        await frame();
        match.draw(1);
        const sent = performance.now();
        await done();
        if (i) (got[s] ??= []).push(performance.now() - sent);
      }
    }
    return scales.map((s) => `${s * 100}%: ${got[s].map((v) => v.toFixed(0)).join(" ")}`);
  };
});
for (const at of [0, 240, 900]) {
  await still.evaluate((n) => window.orvelka.drive(n, false), at);
  for (const line of await still.evaluate(() => window.gauge([1, 0.5], 5))) console.log(`■ ${at}コマ進めて 描き終わるまで ${line}`);
}
await still.close();
const live = await open("?auto=tag&seed=7&cpu=1");
await live.evaluate(() => {
  window.log = [];
  const { shell } = window.orvelka;
  const { pace } = shell;
  shell.pace = function (gap, work, mute) {
    window.log.push([gap, work]);
    return pace.call(this, gap, work, mute);
  };
});
await live.waitForTimeout(3000);
for (let k = 0; k < 3; k++) for (const s of [1, 0.5]) {
  await live.evaluate((v) => (window.orvelka.shell.save.settings.scale = v), s);
  await live.waitForTimeout(500);
  await live.evaluate(() => (window.log.length = 0));
  await live.waitForTimeout(+secs * 1000);
  const log = await live.evaluate(() => window.log.slice());
  const sum = log.reduce((n, [g]) => n + g, 0);
  console.log(`■ ${s * 100}% ${((log.length * 1000) / sum).toFixed(1)}fps JS ${(log.reduce((n, [, w]) => n + w, 0) / log.length).toFixed(1)}ms`);
  console.log(`■ 列 ${s * 100} ${log.map(([g, w]) => `${g.toFixed(0)}/${w.toFixed(0)}`).join(",")}`);
}
await browser.close();
server.close();
process.exit(0);

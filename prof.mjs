import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const [site, size = "1920x1080", quality = "mid", scale = "0.7", stage = "1", from = "420", many = "300", out = "out"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", QUERY = "" } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size });
    createReadStream(path).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const root = `http://127.0.0.1:${server.address().port}/`;
const [width, height] = size.split("x").map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(600_000);
await page.addInitScript(([quality, scale]) => {
  const k = "orvelka.save.v1";
  const v = JSON.parse(localStorage.getItem(k) ?? "{}");
  localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality, scale } }));
}, [quality, +scale]);
await page.goto(`${root}?auto=tag&seed=7&cpu=1&manual&short&stage=${stage}${QUERY && `&${QUERY}`}`);
await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
await page.evaluate(async (n) => {
  window.orvelka.drive(n - 60, false);
  for (let i = 0; i < 60; i++) { window.orvelka.drive(1, true); await new Promise(requestAnimationFrame); }
}, +from);
const loop = (k) => page.evaluate(async (k) => {
  const { match: m } = window.orvelka;
  const [step, draw, gap] = [[], [], []];
  let last = await new Promise(requestAnimationFrame);
  for (let i = 0; i < k; i++) {
    const a = performance.now();
    m.step(true);
    const b = performance.now();
    m.draw(1);
    draw.push(performance.now() - b);
    step.push(b - a);
    const now = await new Promise(requestAnimationFrame);
    gap.push(now - last);
    last = now;
  }
  const mid = (x) => x.toSorted((p, q) => p - q)[x.length >> 1];
  return { 進める: +mid(step).toFixed(2), 描く: +mid(draw).toFixed(2), 間隔: +mid(gap).toFixed(2), calls: m.renderer.info.render.drawCalls, 画面: [m.renderer.domElement.width, m.renderer.domElement.height] };
}, k);
console.log("ならし", JSON.stringify(await loop(60)));
const cdp = await page.context().newCDPSession(page);
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 100 });
await cdp.send("Profiler.start");
console.log("本番", JSON.stringify(await loop(+many)));
const { profile } = await cdp.send("Profiler.stop");
writeFileSync(`${out}/js.cpuprofile`, JSON.stringify(profile));
await cdp.send("Profiler.disable");
const trace = await browser.newBrowserCDPSession();
const events = [];
trace.on("Tracing.dataCollected", (e) => events.push(...e.value));
await trace.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["gpu", "gpu.dawn", "disabled-by-default-gpu.dawn", "viz", "cc", "toplevel", "blink", "gpu.service", "skia"], recordMode: "recordUntilFull", traceBufferSizeInKb: 400000 } });
console.log("記録", JSON.stringify(await loop(120)));
const ended = new Promise((go) => trace.once("Tracing.tracingComplete", go));
await trace.send("Tracing.end");
await ended;
writeFileSync(`${out}/trace.json`, JSON.stringify(events));
await browser.close();
server.close();
process.exit(0);

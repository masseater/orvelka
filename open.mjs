import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const [site, out = "out", slow = "1", prof = "", size = "1920x1080", query = ""] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required" } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, "cache-control": "max-age=600" });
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
const context = await browser.newContext({ viewport: { width, height } });
const page = await context.newPage();
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(600_000);
await page.addInitScript(() => {
  const at = (window.at = {});
  const first = (k) => (at[k] ??= Math.round(performance.now()));
  const look = () => {
    if (document.querySelector("#boot")) first("字");
    if (document.querySelector(".load")) first("幕");
    const s = window.orvelka?.shell;
    if (s && !document.querySelector(".load") && s.menu.page === "title") return first("題名");
    requestAnimationFrame(look);
  };
  look();
});
const cdp = await context.newCDPSession(page);
if (+slow > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: +slow });
const profile = async (name, run) => {
  if (!prof) return run();
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  await cdp.send("Profiler.start");
  const got = await run();
  const { profile } = await cdp.send("Profiler.stop");
  writeFileSync(`${out}/${name}.cpuprofile`, JSON.stringify(profile));
  return got;
};
const titled = () => page.waitForFunction(() => window.at?.題名, null, { polling: 30 }).then(() => page.evaluate(() => window.at));
console.log("開く", JSON.stringify(await profile("open", async () => {
  await page.goto(`${root}${query && `?${query}`}`);
  return titled();
})));
await page.keyboard.press("KeyZ");
await page.waitForTimeout(+(process.env.WAIT ?? 15000));
const play = (stage, who, me) => page.evaluate(async ([stage, who, me]) => {
  const s = window.orvelka.shell;
  const from = performance.now();
  let calls = 0;
  const { createRenderPipelineAsync, createRenderPipeline } = GPUDevice.prototype;
  GPUDevice.prototype.createRenderPipeline = function (...a) { calls++; return createRenderPipeline.apply(this, a); };
  GPUDevice.prototype.createRenderPipelineAsync = function (...a) { calls++; return createRenderPipelineAsync.apply(this, a); };
  s.play({ setup: { stage, seed: 7, slots: who.map((machine, burst) => ({ machine, burst: burst % 4 })) }, humans: me ? [{ slot: 0, seat: 0 }] : [], levels: [3, 3, 3, 3], mode: "battle" });
  await new Promise((go) => { const look = () => (window.orvelka.match && !s.loading && !document.querySelector(".load") ? go() : setTimeout(look, 4)); setTimeout(look, 4); });
  const ms = Math.round(performance.now() - from);
  Object.assign(GPUDevice.prototype, { createRenderPipelineAsync, createRenderPipeline });
  return { ms, 組み立て: calls };
}, [stage, who, me]);
console.log("初めての試合", JSON.stringify(await profile("first", () => play(1, [0, 1, 2, 6]))));
await page.waitForTimeout(6000);
console.log("同じ機体でもう1度", JSON.stringify(await profile("again", () => play(1, [0, 1, 2, 6]))));
await page.waitForTimeout(6000);
console.log("機体とステージを変える", JSON.stringify(await profile("other", () => play(0, [4, 9, 13, 15]))));
await page.waitForTimeout(4000);
await browser.close();
server.close();
process.exit(0);

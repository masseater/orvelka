import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const [base, out = "out"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist" } = process.env;
const { chromium } = createRequire("/")("playwright");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: CHANNEL, headless: false, args: [...ARGS.split(","), "--window-size=1440,900"] });
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(180_000);
await page.addInitScript(() => {
  const log = (globalThis.gpuLog = []);
  const wrap = (proto, name, note) => {
    const old = proto?.[name];
    if (!old) return;
    proto[name] = function (...a) {
      const t = performance.now();
      const r = old.apply(this, a);
      const spent = performance.now() - t;
      const row = [name, Math.round(t * 10) / 10, Math.round(spent * 10) / 10, note?.(a) ?? 0];
      log.push(row);
      if (r?.then) r.then(() => row.push(Math.round((performance.now() - t) * 10) / 10));
      return r;
    };
  };
  const label = (a) => a[0].label ?? "";
  for (const k of ["createRenderPipeline", "createRenderPipelineAsync", "createComputePipeline", "createComputePipelineAsync"]) wrap(globalThis.GPUDevice?.prototype, k, label);
  wrap(globalThis.GPUDevice?.prototype, "createShaderModule", (a) => a[0].code?.length ?? 0);
  wrap(globalThis.GPUDevice?.prototype, "createTexture", (a) => { const s = a[0].size; return `${s.width ?? s[0]}x${s.height ?? s[1]}x${s.depthOrArrayLayers ?? s[2] ?? 1} ${a[0].format} ${a[0].label ?? ""}`; });
  wrap(globalThis.GPUDevice?.prototype, "createBuffer", (a) => a[0].size);
  wrap(globalThis.GPUQueue?.prototype, "writeBuffer", (a) => a[4] ?? a[2]?.byteLength ?? 0);
  wrap(globalThis.GPUQueue?.prototype, "writeTexture", (a) => a[1]?.byteLength ?? 0);
  wrap(globalThis.GPUQueue?.prototype, "copyExternalImageToTexture", () => 1);
  const send = globalThis.GPUQueue?.prototype.submit;
  if (send) {
    let k = 0;
    GPUQueue.prototype.submit = function (...a) {
      const t = performance.now();
      const r = send.apply(this, a);
      if (k++ % 3 === 0) {
        const row = ["submit", Math.round(t * 10) / 10, Math.round((performance.now() - t) * 10) / 10, 0];
        log.push(row);
        this.onSubmittedWorkDone().then(() => row.push(Math.round((performance.now() - t) * 10) / 10));
      }
      return r;
    };
  }
  const frames = (globalThis.frameLog = []);
  let last = 0;
  const raf = globalThis.requestAnimationFrame.bind(globalThis);
  globalThis.requestAnimationFrame = (f) => raf((now) => {
    const a = performance.now();
    f(now);
    frames.push([Math.round(now * 10) / 10, Math.round((now - last) * 10) / 10, Math.round((performance.now() - a) * 10) / 10]);
    last = now;
  });
});
const cdp = await context.newCDPSession(page);
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
const sync = () => page.evaluate(() => {
  const at = performance.now();
  (function syncMark() {
    while (performance.now() - at < 12);
  })();
  return at;
});
const watch = async (name, url, done, after) => {
  await page.goto("about:blank");
  await cdp.send("Profiler.start");
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(done, null, { polling: 50 });
  const open = await page.evaluate(() => performance.now());
  if (after) await page.waitForTimeout(after);
  const at = await sync();
  const { profile } = await cdp.send("Profiler.stop");
  const got = await page.evaluate(() => ({ gpu: gpuLog, frames: frameLog, files: performance.getEntriesByType("resource").map((e) => [e.name.split("/").at(-1), Math.round(e.startTime), Math.round(e.responseEnd), e.transferSize]), paint: performance.getEntriesByType("paint").map((e) => [e.name, Math.round(e.startTime)]), canvas: [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`) }));
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ open, at, profile, ...got }));
  const late = got.frames.filter((f) => f[1] > 45);
  console.log(`■ ${name} 開いたのは ${Math.round(open)}ms`, "コマ", got.frames.length, "45ms を超えた", late.length, "最長", Math.max(...late.map((f) => f[1]), 0), got.canvas.join(" "));
};
await watch("title", base, () => !!window.orvelka?.sheet || !!window.orvelka?.shell?.menu, 3000);
await watch("title-again", base, () => !!window.orvelka?.shell?.menu, 3000);
await watch("match", `${base}?auto=tag&seed=7&cpu=1&me=0&mate=1&foeA=2&foeB=3&stage=0&level=3`, () => !!window.orvelka?.match && !document.querySelector(".load"), 24000);
await watch("match-again", `${base}?auto=tag&seed=7&cpu=1&me=0&mate=1&foeA=2&foeB=3&stage=0&level=3`, () => !!window.orvelka?.match && !document.querySelector(".load"), 24000);
await browser.close();
process.exit(0);

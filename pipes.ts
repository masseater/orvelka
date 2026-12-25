import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { normalize } from "node:path/posix";

interface Row { kind: string; label: string; at: number; end: number; cost: number }

const [site, out = "out", trace = ""] = process.argv.slice(2);
const { CHANNEL, SIZE = "1920x1080", QUERY = "", SLOW = "1", REST = "9000", MORE = "1", ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required" } = process.env;
const { chromium } = createRequire("/")("playwright");
setTimeout(() => { console.log("打ち切り"); process.exit(1); }, +(process.env.LIMIT ?? "170") * 1000);
const KIND: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = createServer((q, r) => {
  const path = join(site!, normalize(decodeURIComponent(new URL(q.url!, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try { const { size } = statSync(path); r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, "cache-control": "max-age=600" }); createReadStream(path).pipe(r); } catch { r.writeHead(404).end(); }
});
await new Promise<void>((go) => server.listen(0, "127.0.0.1", () => go()));
const [width, height] = SIZE.split("x").map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const context = await browser.newContext({ viewport: { width, height } });
const page = await context.newPage();
page.on("pageerror", (e: Error) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(120_000);
await page.addInitScript(() => {
  const w = window as any;
  const t = (): number => performance.now();
  const log: Row[] = (w.pipes = []);
  const wrap = (P: any, k: string, name: string): void => {
    const was = P?.[k];
    if (!was) return;
    P[k] = function (d: any, ...a: any[]) {
      const row = { kind: name, label: d?.label ?? "", at: t(), end: 0, cost: 0 };
      log.push(row);
      const got = was.call(this, d, ...a);
      row.cost = t() - row.at;
      if (got?.then) got.then(() => (row.end = t())); else row.end = t();
      return got;
    };
  };
  if (w.GPUDevice) {
    wrap(GPUDevice.prototype, "createRenderPipelineAsync", "待描画");
    wrap(GPUDevice.prototype, "createRenderPipeline", "描画");
    wrap(GPUDevice.prototype, "createComputePipeline", "計算");
    wrap(GPUDevice.prototype, "createComputePipelineAsync", "待計算");
    wrap(GPUDevice.prototype, "createShaderModule", "文");
    wrap(GPUQueue.prototype, "writeTexture", "絵");
    wrap(GPUQueue.prototype, "writeBuffer", "頂点");
    wrap(GPUQueue.prototype, "submit", "送信");
    wrap(GPUQueue.prototype, "copyExternalImageToTexture", "写し");
    wrap(GPUQueue.prototype, "onSubmittedWorkDone", "描き終わり");
  }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) log.push({ kind: "計算中", label: "", at: e.startTime, end: e.startTime + e.duration, cost: e.duration }); }).observe({ type: "longtask", buffered: true });
  const at: Record<string, number> = (w.at = {});
  const gaps: [number, number][] = (w.gaps = []);
  const first = (k: string): number => (at[k] ??= Math.round(t()));
  let last = t();
  const look = (): void => {
    const now = t();
    if (now - last > 34) gaps.push([Math.round(last), Math.round(now - last)]);
    last = now;
    if (document.querySelector(".load")) first("幕");
    const s = w.orvelka?.shell;
    if (s && !document.querySelector(".load") && s.menu.page === "title") first("題名");
    requestAnimationFrame(look);
  };
  look();
});
if (+SLOW > 1) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: +SLOW });
const tell = (name: string, rows: Row[], from: number, to: number): void => {
  const mine = rows.filter((r) => r.at >= from - 1 && r.at <= to + 1).sort((a, b) => a.at - b.at);
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ from, to, rows: mine }));
  const wait = mine.filter((r) => r.kind.startsWith("待"));
  const busy = mine.filter((r) => r.kind === "計算中").reduce((a, r) => a + r.cost, 0);
  const span = (list: Row[]): number => { let sum = 0, till = -1; for (const r of [...list].sort((a, b) => a.at - b.at)) { const e = r.end || to; if (e <= till) continue; sum += e - Math.max(r.at, till); till = e; } return Math.round(sum); };
  const done = mine.filter((r) => r.kind === "描き終わり");
  console.log(name, JSON.stringify({ 全部: Math.round(to - from), 計算中: Math.round(busy), 組み立て待ち: span(wait), 描き終わり待ち: span(done), 待描画: wait.length, 描画: mine.filter((r) => r.kind === "描画").length, 計算の組み立て: mine.filter((r) => r.kind === "計算").length, 絵: mine.filter((r) => r.kind === "絵").length, 絵の手間: Math.round(mine.filter((r) => ["絵", "写し"].includes(r.kind)).reduce((a, r) => a + r.cost, 0)) }));
};
if (trace) await browser.startTracing(page, { path: `${out}/open.trace.json`, categories: ["gpu", "gpu.dawn", "disabled-by-default-gpu.dawn", "disabled-by-default-gpu.device", "viz"] });
await page.goto(`http://127.0.0.1:${server.address().port}/${QUERY && `?${QUERY}`}`);
await page.waitForFunction(() => (window as any).at?.題名, null, { polling: 30 });
const got = await page.evaluate(() => ({ at: (window as any).at, pipes: (window as any).pipes, nets: (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map((e) => [e.name.split("/").pop(), Math.round(e.startTime), Math.round(e.responseEnd), e.transferSize]) }));
if (trace) await browser.stopTracing();
writeFileSync(`${out}/nets.json`, JSON.stringify(got.nets));
console.log(JSON.stringify(got.at));
tell("open", got.pipes, 0, got.at.題名);
await page.evaluate((at: number) => { const g = (window as any).gaps; g.splice(0, g.filter((x: [number, number]) => x[0] < at).length); }, got.at.題名);
await page.waitForTimeout(4000);
await page.keyboard.press("KeyZ");
await page.waitForTimeout(+REST);
const hitches = async (name: string): Promise<void> => {
  const g: [number, number][] = await page.evaluate(() => (window as any).gaps.splice(0));
  console.log(`${name}の引っかかり`, g.length, "回 長い順", JSON.stringify([...g].sort((a, b) => b[1] - a[1]).slice(0, 8)));
};
await hitches("題名のあと");
const play = async (name: string, stage: number, who: number[], traced: boolean): Promise<void> => {
  if (traced) await browser.startTracing(page, { path: `${out}/${name}.trace.json`, categories: ["gpu", "gpu.dawn", "disabled-by-default-gpu.dawn", "disabled-by-default-gpu.device", "viz"] });
  const r = await page.evaluate(async ([stage, who]: [number, number[]]) => {
    const w = window as any;
    const s = w.orvelka.shell;
    w.pipes.length = 0;
    const from = performance.now();
    s.play({ setup: { stage, seed: 7, slots: who.map((machine, burst) => ({ machine, burst: burst % 4 })) }, humans: [], levels: [3, 3, 3, 3], mode: "battle" });
    await new Promise<void>((go) => { const look = (): unknown => (w.orvelka.match && !s.loading && !document.querySelector(".load") ? go() : setTimeout(look, 4)); setTimeout(look, 4); });
    return { from, to: performance.now(), rows: w.pipes };
  }, [stage, who] as [number, number[]]);
  if (traced) await browser.stopTracing();
  tell(name, r.rows, r.from, r.to);
  await page.evaluate(() => (window as any).gaps.splice(0));
  await page.waitForTimeout(5000);
  await hitches(`${name} の幕のあと`);
};
if (+MORE) {
  await play("first", 1, [0, 1, 2, 6], !!trace);
  await play("again", 1, [0, 1, 2, 6], false);
  await play("other", 0, [4, 9, 13, 15], false);
}
await browser.close();
server.close();
process.exit(0);

import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { normalize } from "node:path/posix";

interface Pass { kind: string; label: string; w: number; h: number; n: number; form: string }
interface Sent { at: number; done: number; passes: Pass[] }

const [site, out = "out", mode = "gpu"] = process.argv.slice(2);
const { CHANNEL, SIZE = "1920x1080", SLOW = "1", REST = "6000", ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required" } = process.env;
const { chromium } = createRequire("/")("playwright");
setTimeout(() => { console.log("打ち切り"); process.exit(1); }, +(process.env.LIMIT ?? "170") * 1000);
const KIND: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = createServer((q, r) => {
  if (q.url === "/blank") return void r.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>.</title>");
  const path = join(site!, normalize(decodeURIComponent(new URL(q.url!, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try { const { size } = statSync(path); r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, "cache-control": "max-age=600" }); createReadStream(path).pipe(r); } catch { r.writeHead(404).end(); }
});
await new Promise<void>((go) => server.listen(0, "127.0.0.1", () => go()));
const root = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
const [width, height] = SIZE.split("x").map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const context = await browser.newContext({ viewport: { width, height } });
const page = await context.newPage();
page.on("pageerror", (e: Error) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(120_000);
await page.addInitScript(([deep, stamps]: [boolean, boolean]) => {
  const w = window as any;
  const t = (): number => performance.now();
  const at: Record<string, number> = (w.at = {});
  w.gaps = [];
  w.long = [];
  w.sent = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
  if (deep && w.GPUDevice) {
    const textures = new WeakMap<object, GPUTexture>();
    const passes = new WeakMap<object, Pass[]>();
    const ended = new WeakMap<object, Pass[]>();
    const { createView } = GPUTexture.prototype;
    GPUTexture.prototype.createView = function (d) { const v = createView.call(this, d); textures.set(v, this); return v; };
    const sizeOf = (v: any): [number, number, string] => {
      const g = v instanceof GPUTexture ? v : textures.get(v);
      return g ? [g.width, g.height, g.format] : [0, 0, "?"];
    };
    const { createCommandEncoder } = GPUDevice.prototype;
    GPUDevice.prototype.createCommandEncoder = function (d) { const e = createCommandEncoder.call(this, d); passes.set(e, []); return e; };
    const { beginRenderPass, beginComputePass, finish } = GPUCommandEncoder.prototype;
    GPUCommandEncoder.prototype.beginRenderPass = function (d) {
      const list = [...(d.colorAttachments as any[])].filter(Boolean);
      const [w1, h1, form] = sizeOf(list[0]?.view ?? d.depthStencilAttachment?.view);
      passes.get(this)?.push({ kind: "描く", label: d.label ?? "", w: w1, h: h1, n: list.length, form });
      return beginRenderPass.call(this, d);
    };
    GPUCommandEncoder.prototype.beginComputePass = function (d) {
      passes.get(this)?.push({ kind: "計算", label: d?.label ?? "", w: 0, h: 0, n: 0, form: "" });
      return beginComputePass.call(this, d);
    };
    GPUCommandEncoder.prototype.finish = function (d) { const b = finish.call(this, d); ended.set(b, passes.get(this) ?? []); return b; };
    if (stamps) {
      const COUNT = 2048;
      interface Pool { device: GPUDevice; set: GPUQuerySet; next: number; rows: object[] }
      let pool: Pool | undefined;
      const owner = new WeakMap<object, GPUDevice>();
      const { createCommandEncoder: make } = GPUDevice.prototype;
      GPUDevice.prototype.createCommandEncoder = function (d) { const e = make.call(this, d); owner.set(e, this); return e; };
      const marked = (enc: object, kind: string, d: any): any => {
        const device = owner.get(enc);
        if (!device?.features.has("timestamp-query")) { w.unstamped = (w.unstamped ?? 0) + 1; return d; }
        if (!pool || pool.device !== device || pool.next >= COUNT) { if (w.full) return d; if (pool) { w.full = true; return d; } pool = { device, set: device.createQuerySet({ type: "timestamp", count: COUNT }), next: 0, rows: [] }; }
        const i = pool.next;
        pool.next += 2;
        const [w1, h1, form] = kind === "計算" ? [0, 0, ""] : sizeOf([...(d.colorAttachments as any[])].filter(Boolean)[0]?.view ?? d.depthStencilAttachment?.view);
        pool.rows.push({ i, at: t(), kind, label: d?.label ?? "", w: w1, h: h1, n: kind === "計算" ? 0 : [...(d.colorAttachments as any[])].filter(Boolean).length, form });
        return { ...d, timestampWrites: { querySet: pool.set, beginningOfPassWriteIndex: i, endOfPassWriteIndex: i + 1 } };
      };
      const { beginRenderPass: draw, beginComputePass: reckon } = GPUCommandEncoder.prototype;
      GPUCommandEncoder.prototype.beginRenderPass = function (d) { return draw.call(this, marked(this, "描く", d)); };
      GPUCommandEncoder.prototype.beginComputePass = function (d) { return reckon.call(this, marked(this, "計算", d)); };
      w.readStamps = async (): Promise<object[]> => {
        const p = pool;
        pool = undefined;
        w.full = false;
        if (!p) return [];
        const size = p.next * 8;
        const { device } = p;
        const mid = device.createBuffer({ size, usage: 0x200 | 0x4 });
        const out = device.createBuffer({ size, usage: 0x1 | 0x8 });
        const e = device.createCommandEncoder();
        e.resolveQuerySet(p.set, 0, p.next, mid, 0);
        e.copyBufferToBuffer(mid, 0, out, 0, size);
        device.queue.submit([e.finish()]);
        await out.mapAsync(1);
        const v = new BigUint64Array(out.getMappedRange());
        const base = v.reduce((a, b) => (b && (!a || b < a) ? b : a), 0n);
        const rows = p.rows.map((r: any) => ({ ...r, from: Number(v[r.i]! - base) / 1e6, to: Number(v[r.i + 1]! - base) / 1e6 }));
        out.unmap();
        p.set.destroy();
        return rows;
      };
    }
    const { submit } = GPUQueue.prototype;
    GPUQueue.prototype.submit = function (list) {
      const all = [...list];
      const row: Sent = { at: t(), done: 0, passes: all.flatMap((b) => ended.get(b) ?? []) };
      const got = submit.call(this, all);
      w.sent.push(row);
      void this.onSubmittedWorkDone().then(() => (row.done = t()));
      return got;
    };
  }
  let last = t();
  const look = (): void => {
    const now = t();
    if (now - last > 34) w.gaps.push([Math.round(last), Math.round(now - last)]);
    last = now;
    const s = w.orvelka?.shell;
    if (s && !document.querySelector(".load") && s.menu.page === "title") at.title ??= Math.round(t());
    requestAnimationFrame(look);
  };
  look();
}, [mode === "gpu" || mode === "stamp", mode === "stamp"] as [boolean, boolean]);
if (+SLOW > 1) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: +SLOW });
await page.goto(`${root}blank`);
const client = await context.newCDPSession(page);
if (mode === "prof") {
  await client.send("Profiler.enable");
  await client.send("Profiler.setSamplingInterval", { interval: 250 });
  await client.send("Profiler.start");
}
const keep = async (name: string): Promise<void> => {
  if (mode !== "prof") return;
  const { profile } = await client.send("Profiler.stop");
  writeFileSync(`${out}/${name}.cpuprofile`, JSON.stringify(profile));
  await client.send("Profiler.start");
};
const stamped = async (name: string): Promise<void> => {
  if (mode !== "stamp") return;
  await page.waitForTimeout(400);
  const rows = (await page.evaluate(() => (window as any).readStamps())) as { from: number; to: number; at: number; kind: string; label: string; w: number; h: number; n: number; form: string }[];
  writeFileSync(`${out}/${name}.stamps.json`, JSON.stringify(rows));
  const sum = rows.reduce((a, r) => a + r.to - r.from, 0);
  console.log(name, "段", rows.length, "GPU の合計", sum.toFixed(1), "時刻の無い段", await page.evaluate(() => (window as any).unstamped ?? 0));
  for (const r of rows.filter((r) => r.to - r.from > 4).slice(0, 40)) console.log("  ", r.from.toFixed(1).padStart(9), (r.to - r.from).toFixed(1).padStart(7), r.kind, r.label, `${r.w}x${r.h}x${r.n}`, r.form);
};
const sentSince = async (from: number, to: number): Promise<Sent[]> => (await page.evaluate(() => (window as any).sent) as Sent[]).filter((r) => r.at >= from && r.at <= to);
const tell = (name: string, all: Sent[]): void => {
  const rows = all.filter((r) => r.done);
  writeFileSync(`${out}/${name}.sent.json`, JSON.stringify(rows));
  let free = 0;
  const costs = rows.map((r) => { const cost = r.done - Math.max(r.at, free); free = Math.max(free, r.done); return { cost, r }; });
  console.log(name, "提出", rows.length, "GPU の合計", Math.round(costs.reduce((a, c) => a + c.cost, 0)));
  for (const { cost, r } of costs.filter((c) => c.cost > 12).sort((a, b) => b.cost - a.cost).slice(0, 14)) console.log("  ", cost.toFixed(0).padStart(5), Math.round(r.at), r.passes.map((p) => `${p.kind}${p.label ? ` ${p.label}` : ""} ${p.w}x${p.h}x${p.n} ${p.form}`).join(" + ").slice(0, 260));
};
await page.goto(root);
await page.waitForFunction(() => (window as any).at?.title, null, { polling: 30 });
const titled = (await page.evaluate(() => (window as any).at.title)) as number;
console.log("題名", titled);
await keep("open");
if (mode === "gpu") { await page.waitForTimeout(300); tell("open", await sentSince(0, titled)); }
await stamped("open");
await page.waitForTimeout(4000);
if (mode === "trace") await browser.startTracing(page, { path: `${out}/key.trace.json`, categories: ["toplevel", "devtools.timeline", "disabled-by-default-devtools.timeline", "v8", "blink", "audio", "media", "gpu", "gpu.dawn", "viz", "cc", "disabled-by-default-v8.cpu_profiler"] });
await keep("rest");
const pressed = (await page.evaluate(() => performance.now())) as number;
await page.keyboard.press("KeyZ");
await page.waitForTimeout(3000);
if (mode === "trace") await browser.stopTracing();
await keep("key");
const near = (await page.evaluate(() => ({ gaps: (window as any).gaps, long: (window as any).long }))) as { gaps: [number, number][]; long: [number, number][] };
const after = (list: [number, number][]): string => JSON.stringify(list.filter((x) => x[0] >= pressed - 400 && x[0] < pressed + 1500).map((x) => [x[0] - Math.round(pressed), x[1]]).sort((a, b) => b[1]! - a[1]!).slice(0, 8));
console.log("押したあと 止まり", after(near.gaps), "長い仕事", after(near.long));
if (mode === "gpu") tell("key", await sentSince(pressed - 100, pressed + 1500));
for (const name of ["first", "again"]) {
  if (mode === "stamp") await page.evaluate(() => (window as any).readStamps());
  const from = (await page.evaluate(() => { const s = (window as any).orvelka.shell; const now = performance.now(); s.play({ setup: { stage: 1, seed: 7, slots: [0, 1, 2, 6].map((machine, burst) => ({ machine, burst })) }, humans: [], levels: [3, 3, 3, 3], mode: "battle" }); return now; })) as number;
  await page.waitForFunction(() => (window as any).orvelka.match && !(window as any).orvelka.shell.loading && !document.querySelector(".load"), null, { polling: 30 });
  const to = (await page.evaluate(() => performance.now())) as number;
  console.log(name, Math.round(to - from));
  await keep(name);
  if (mode === "gpu") { await page.waitForTimeout(300); tell(name, await sentSince(from, to)); }
  await stamped(name);
  await page.waitForTimeout(+REST);
}
await browser.close();
process.exit(0);

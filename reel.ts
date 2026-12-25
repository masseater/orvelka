import { execFileSync, spawn } from "node:child_process";
import { createReadStream, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import type { BrowserType, Page } from "playwright-core";
import { Cpu } from "#/ai/index.ts";
import { packWords } from "#/replay/index.server.ts";
import { createWorld, hashWorld, stepWorld } from "#/sim/index.ts";

const GPU = ["--use-webgpu-adapter=swiftshader", "--use-angle=swiftshader", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--disable-vulkan-surface"];

const [what, out] = process.argv.slice(2) as [string, string];
mkdirSync(out, { recursive: true });
const blank = what === "blank";
const FRAMES = Number(process.env.FRAMES) || { whole: undefined, away: 1500, blank: 60 }[what];
const setup = { stage: 0, seed: 5, slots: [{ machine: 0, burst: 0 }, { machine: 1, burst: 1 }, { machine: 2, burst: 0 }, { machine: 16, burst: 1 }], ...(FRAMES ? { frames: FRAMES } : {}) };
const world = createWorld({ ...setup, slots: [...setup.slots] } as never);
const minds = world.fighters.map((f) => new Cpu(f.slot, 4, setup.seed));
const tracks: number[][] = [[], [], [], []];
while (!world.over) {
  const words = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)!.think(world));
  words.forEach((v, i) => tracks[i]!.push(v));
  stepWorld(world, words);
}
const SITE = process.env.SITE ?? "site";
const rev = JSON.parse(String(readFileSync(join(SITE, "rev.json")))) as number;
const replay = { name: "試し", at: Date.UTC(2026, 11, 25, 3, 4), setup, words: packWords(tracks), frames: world.frame, hash: hashWorld(world), winner: world.winner, seat: 0, rev, kept: false };
writeFileSync(join(out, "replay.json"), JSON.stringify(replay));
console.log("試合", world.frame, "コマ 勝ち", world.winner);

const KIND: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(SITE, normalize(decodeURIComponent(new URL(q.url!, "http://x").pathname)).replace(/[\\/]$/, "/index.html"));
  try {
    const { size } = statSync(path);
    r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size });
    createReadStream(path).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
const { port } = server.address() as { port: number };
const site = `http://127.0.0.1:${port}/`;
const save = { settings: { quality: "high", scale: 1, sfx: 0.8, music: 0.55 } };
const init = ([kept, still]: readonly [string, boolean]): void => {
  if (!localStorage.getItem("orvelka.save.v1")) localStorage.setItem("orvelka.save.v1", kept);
  if (!still || !("GPUQueue" in window)) return;
  const { submit } = GPUQueue.prototype;
  GPUQueue.prototype.submit = function (this: GPUQueue, list) { return submit.call(this, window.top !== window || window.orvelka ? [] : list); } as typeof submit;
};
const memory = (): string => {
  try {
    const mac = process.platform === "darwin";
    const table = process.platform === "win32"
      ? execFileSync("powershell", ["-NoProfile", "-Command", "Get-Process chrome | ForEach-Object { \"$([int]($_.WorkingSet64/1024)) Chrome\" }"]).toString()
      : execFileSync("ps", [mac ? "-axo" : "-eo", "rss,command"]).toString();
    const sizes = table.split("\n").filter((l) => /chrome/i.test(l)).map((l) => Math.round(parseInt(l) / 1024)).sort((a, b) => b - a);
    return `${sizes.reduce((n, v) => n + v, 0)}MB（${sizes.slice(0, 4).join("、")}）`;
  } catch (e) {
    return String(e).slice(0, 80);
  }
};
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

if (what === "away") {
  const DOOR = 9555;
  const at = `http://127.0.0.1:${DOOR}`;
  const keep = resolve(out);
  const child = spawn(process.env.CHROME!, [`--remote-debugging-port=${DOOR}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "tab-"))}`, "--no-first-run", "--no-default-browser-check", "--disable-search-engine-choice-screen", "--window-size=1600,1000", "--window-position=0,0", "--autoplay-policy=no-user-gesture-required", ...(process.env.GPU ? ["--no-sandbox", "--enable-unsafe-webgpu", ...GPU] : []), "about:blank"], { stdio: "ignore" });
  const get = async (path: string, method = "GET") => (await fetch(`${at}${path}`, { method })).text();
  for (let i = 0; i < 120; i++) if (await get("/json/version").then(() => true, () => false)) break; else await pause(500);
  const { webSocketDebuggerUrl, Browser } = JSON.parse(await get("/json/version")) as Record<string, string>;
  console.log("素の", Browser);
  const connect = async (url: string) => {
    const socket = new WebSocket(url);
    await new Promise((r) => (socket.onopen = r));
    let n = 0;
    const waits = new Map<number, (v: any) => void>();
    const ears: ((method: string, params: any) => void)[] = [];
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(String(data));
      if (m.id) waits.get(m.id)?.(m);
      else for (const ear of ears) ear(m.method, m.params);
    };
    const send = async (method: string, params: object = {}): Promise<any> => {
      const id = ++n;
      const answer = new Promise<any>((done) => waits.set(id, done));
      socket.send(JSON.stringify({ id, method, params }));
      const m = await answer;
      if (m.error) throw new Error(`${method} ${JSON.stringify(m.error)}`);
      return m.result;
    };
    const run = async <A, T>(fn: (arg: A) => T | Promise<T>, arg?: A): Promise<T> => {
      const r = await send("Runtime.evaluate", { expression: `(${fn})(${JSON.stringify(arg)})`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600));
      return r.result.value as T;
    };
    return { send, run, ears };
  };
  const all = await connect(webSocketDebuggerUrl!);
  let saved = "";
  all.ears.push((method, params) => {
    if (method === "Browser.downloadProgress" && params.state !== "inProgress") saved = params.state;
    if (method === "Browser.downloadWillBegin") console.log("保存が始まった", params.suggestedFilename);
  });
  await all.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: keep, eventsEnabled: true });
  const plain = (JSON.parse(await get("/json/list")) as { id: string; type: string }[]).find((x) => x.type === "page")!;
  const tab = JSON.parse(await get("/json/new?about:blank", "PUT")) as { id: string; webSocketDebuggerUrl: string };
  const page = await connect(tab.webSocketDebuggerUrl);
  page.ears.push((method, params) => {
    if (method === "Runtime.exceptionThrown") console.log("例外", JSON.stringify(params.exceptionDetails).slice(0, 600));
    if (method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(params.type)) console.log(params.type, JSON.stringify(params.args).slice(0, 400));
  });
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${init})(${JSON.stringify([JSON.stringify(save), !!process.env.STILL])})` });
  await get(`/json/activate/${tab.id}`);
  await page.send("Page.navigate", { url: `${site}?short&seed=11` });
  const until = async <A>(fn: (arg: A) => unknown, arg?: A): Promise<void> => {
    for (let i = 0; i < 2400; i++) if (await page.run(fn as (a: A) => boolean, arg).then(Boolean, () => false)) return; else await pause(250);
    throw new Error(`待ちきれない ${fn}`);
  };
  const frames = (k: number) => page.run((n) => new Promise<void>((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(n);
  }), k);
  const CODES: Record<string, number> = { Enter: 13, ArrowUp: 38, ArrowDown: 40 };
  const tap = async (key: string): Promise<void> => {
    const one = { key, code: key, windowsVirtualKeyCode: CODES[key] };
    await page.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...one });
    await frames(3);
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...one });
    await frames(4);
  };
  const choose = async (label: string): Promise<void> => {
    for (let i = 0; i < 60; i++) {
      const step = await page.run((l) => {
        const { spec, at: here } = window.orvelka.sheet!;
        return spec!.rows.findIndex((r) => r.label.startsWith(l)) - here;
      }, label);
      if (!step) break;
      await tap(step > 0 ? "ArrowDown" : "ArrowUp");
    }
    await tap("Enter");
  };
  await until(() => !!window.orvelka);
  await frames(30);
  await tap("Enter");
  await until(() => window.orvelka.sheet?.spec?.title === "メニュー");
  await page.run((r) => void window.orvelka.save.replays.unshift(r as never), replay);
  await choose("リプレイ");
  await until(() => window.orvelka.sheet?.spec?.title === "リプレイ");
  await page.run(() => { const { menu } = window.orvelka.shell; menu.refresh(menu.spec!.rows.find((r) => /勝ち|負け|引き分け/.test(r.label))!.id); });
  await tap("Enter");
  await until(() => window.orvelka.sheet?.spec?.rows.some((r) => r.id === "film"));
  await choose("動画で保存");
  await until(() => window.orvelka.sheet?.spec?.title === "ドウガ");
  const from = Date.now();
  await choose("保存する");
  let away = 0;
  let most = 0;
  let last = { part: 0, at: Date.now() };
  for (;;) {
    await pause(3000);
    const s = await page.run(() => {
      const { studio } = window.orvelka.shell;
      return { busy: studio.busy, part: studio.part, left: Math.round(studio.left), title: document.title, hidden: document.hidden };
    });
    const now = Date.now();
    const used = memory();
    most = Math.max(most, parseInt(used));
    console.log(((now - from) / 1000).toFixed(0), JSON.stringify(s), `1秒に ${(((s.part - last.part) * (150 + replay.frames + 390)) / ((now - last.at) / 1000)).toFixed(1)}コマ`, used);
    last = { part: s.part, at: now };
    if (!s.busy) break;
    if (s.part > 0.12 && !away) {
      away = now;
      await get(`/json/activate/${plain.id}`);
      console.log("ほかのタブを前に出した");
    }
  }
  console.log(`録るのに ${((Date.now() - from) / 1000).toFixed(1)}秒 記憶の最大 ${most}MB`);
  for (let i = 0; i < 40 && !saved; i++) await pause(500);
  console.log("保存", saved, readdirSync(keep).filter((n) => n.endsWith(".mp4")).map((n) => `${n} ${statSync(join(keep, n)).size}`).join(" "), JSON.stringify(await page.run(() => ({ hidden: document.hidden, title: document.title, said: document.querySelector(".say, .said, [role=status]")?.textContent }))));
  child.kill();
  server.close();
  process.exit(saved === "completed" ? 0 : 1);
}

const { chromium } = createRequire(process.env.DRIVER!)("playwright") as { chromium: BrowserType };
const browser = await chromium.launch({
  channel: process.env.CHANNEL,
  headless: !process.env.CHANNEL,
  args: [...(process.env.CHANNEL ? [] : GPU), "--enable-unsafe-webgpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--window-size=1600,1000", "--window-position=0,0"],
});
console.log("Chrome", browser.version());
const context = await browser.newContext({ viewport: null, acceptDownloads: true });
context.setDefaultTimeout(1_200_000);
await context.addInitScript(init, [JSON.stringify(save), blank] as const);
const listen = (page: Page): void => {
  page.on("pageerror", (e) => console.log("例外", String(e.stack ?? e).slice(0, 600)));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 400)));
};
const page = await context.newPage();
listen(page);
const shot = async (name: string): Promise<void> => void (await page.screenshot({ path: join(out, `${name}.png`) }).catch((e) => console.log("写せない", name, String(e).slice(0, 200))));
const frames = (n: number) => page.evaluate((k) => new Promise<void>((done) => {
  const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
  next(k);
}), n);
const tap = async (key: string): Promise<void> => {
  await page.keyboard.down(key);
  await frames(3);
  await page.keyboard.up(key);
  await frames(4);
};
const choose = async (label: string): Promise<void> => {
  for (let i = 0; i < 60; i++) {
    const step = await page.evaluate((l) => {
      const { spec, at } = window.orvelka.sheet!;
      return spec!.rows.findIndex((r) => r.label.startsWith(l)) - at;
    }, label);
    if (!step) break;
    await tap(step > 0 ? "ArrowDown" : "ArrowUp");
  }
  await tap("Enter");
};
const arrive = (title: string) => page.waitForFunction((n) => window.orvelka.sheet?.spec?.title === n, title);

await page.goto(`${site}?short&seed=11`);
await page.waitForFunction(() => window.orvelka);
console.log("調べ", await page.evaluate(async () => {
  const video = await VideoEncoder.isConfigSupported({ codec: "avc1.64002a", width: 1920, height: 1080, framerate: 60, bitrate: 14e6 });
  const hard = await VideoEncoder.isConfigSupported({ codec: "avc1.64002a", width: 1920, height: 1080, framerate: 60, bitrate: 14e6, hardwareAcceleration: "prefer-hardware" });
  const aac = await AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 192e3 });
  const a = await navigator.gpu?.requestAdapter();
  return JSON.stringify({ video: video.supported, hard: hard.supported, aac: aac.supported, gpu: [a?.info.vendor, a?.info.architecture, a?.info.description], dpr: devicePixelRatio, size: [innerWidth, innerHeight] });
}));
await frames(30);
await tap("Enter");
await page.waitForFunction(() => window.orvelka.sheet?.spec?.title === "メニュー");
console.log("記憶", memory());
await page.evaluate((r) => void window.orvelka.save.replays.unshift(r as never), replay);
await choose("リプレイ");
await arrive("リプレイ");
await page.evaluate(() => { const { menu } = window.orvelka.shell; menu.refresh(menu.spec!.rows.find((r) => /勝ち|負け|引き分け/.test(r.label))!.id); });
await tap("Enter");
await page.waitForFunction(() => window.orvelka.sheet?.spec?.rows.some((r) => r.id === "film"));
await choose("動画で保存");
await arrive("ドウガ");
const was = await page.evaluate(() => localStorage.getItem("orvelka.save.v1"));
const saving = page.waitForEvent("download", { timeout: 2_400_000 });
const from = Date.now();
await choose("保存する");
let most = 0;
const state = () => page.evaluate(() => {
  const { studio, scale } = window.orvelka.shell;
  return { busy: studio.busy, part: studio.part, left: Math.round(studio.left), title: document.title, hidden: document.hidden, focus: document.hasFocus(), scale };
});
const sees = new Set<string>();
for (;;) {
  await pause(3000);
  const s = await state();
  const used = memory();
  most = Math.max(most, parseInt(used));
  console.log(((Date.now() - from) / 1000).toFixed(0), JSON.stringify(s), used);
  if (!s.busy) break;
  for (const at of [0.06, 0.5, 0.97]) if (s.part >= at && !sees.has(`shoot-${at}`)) {
    sees.add(`shoot-${at}`);
    await shot(`shoot-${at}`);
  }
}
console.log(`録るのに ${((Date.now() - from) / 1000).toFixed(1)}秒 記憶の最大 ${most}MB`);
const film = await saving;
await film.saveAs(join(out, film.suggestedFilename()));
console.log(film.suggestedFilename(), statSync(join(out, film.suggestedFilename())).size);
await page.bringToFront();
await page.waitForTimeout(1500);
await shot("done");
console.log("保存した設定は", (await page.evaluate(() => localStorage.getItem("orvelka.save.v1"))) === was ? "同じ" : "変わった");
await context.close();

if (what === "whole") {
  const plain = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  plain.setDefaultTimeout(1_200_000);
  await plain.addInitScript((s) => localStorage.setItem("orvelka.save.v1", s), JSON.stringify(save));
  const seen = await plain.newPage();
  listen(seen);
  await seen.goto(`${site}?manual&short&seed=11`);
  await seen.waitForFunction(() => window.orvelka);
  const drive = (n: number, show = false) => seen.evaluate(([k, s]) => window.orvelka.drive(k, s), [n, show] as const);
  const press = async (key: string): Promise<void> => {
    await seen.keyboard.down(key);
    await drive(2);
    await seen.keyboard.up(key);
    await drive(2);
  };
  const go = async (label: string): Promise<void> => {
    for (let i = 0; i < 60; i++) {
      const step = await seen.evaluate((l) => {
        const { spec, at } = window.orvelka.sheet!;
        return spec!.rows.findIndex((r) => r.label.startsWith(l)) - at;
      }, label);
      if (!step) break;
      await press(step > 0 ? "ArrowDown" : "ArrowUp");
    }
    await press("Enter");
  };
  await press("Enter");
  await drive(4);
  await seen.evaluate((r) => void window.orvelka.save.replays.unshift(r as never), replay);
  await go("リプレイ");
  await seen.waitForFunction(() => window.orvelka.sheet?.spec?.title === "リプレイ");
  await seen.evaluate(() => { const { menu } = window.orvelka.shell; menu.refresh(menu.spec!.rows.find((r) => /勝ち|負け|引き分け/.test(r.label))!.id); });
  await press("Enter");
  await drive(2);
  await go("見る");
  await seen.waitForFunction(() => window.orvelka.match && !document.querySelector(".load"));
  const where = () => seen.evaluate(() => {
    const { match } = window.orvelka;
    const { staging } = match!.view;
    return { frame: match!.world.frame, phase: staging.phase, t: staging.t, ended: !!match!.ended };
  });
  const marks: unknown[] = [];
  const stops = [60, 120, 150 + 120, 150 + 700, 150 + 1500, 150 + 2600, 150 + replay.frames - 200, 150 + replay.frames - 1, 150 + replay.frames + 40, 150 + replay.frames + 120, 150 + replay.frames + 220, 150 + replay.frames + 290];
  let i = await seen.evaluate(() => window.orvelka.match!.view.staging.t + 1);
  for (const stop of stops) {
    while (i < stop) {
      const n = Math.min(stop - i, 30);
      await drive(n, true);
      i += n;
    }
    const at = await where();
    marks.push({ stop, i, ...at });
    console.log("見る", JSON.stringify(marks.at(-1)));
    await seen.screenshot({ path: join(out, `seen-${stop}.png`) });
  }
  writeFileSync(join(out, "marks.json"), JSON.stringify(marks));
}
await browser.close();
server.close();
process.exit();

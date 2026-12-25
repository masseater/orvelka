import { spawn } from "node:child_process";
import { createReadStream, createWriteStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import type { BrowserType } from "playwright-core";

const [root, out, loads = "3", each = "200"] = process.argv.slice(2) as [string, string, string?, string?];
const { chromium } = createRequire("/")("playwright") as { chromium: BrowserType };
mkdirSync(out, { recursive: true });
const KIND: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(root, normalize(decodeURIComponent(new URL(q.url!, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, "cache-control": "max-age=600" });
    createReadStream(path).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
const { port } = server.address() as { port: number };
const top = process.platform === "darwin" ? spawn("top", ["-l", "0", "-s", "1", "-n", "16", "-o", "cpu", "-stats", "pid,command,cpu,threads"]) : undefined;
top?.stdout.pipe(createWriteStream(`${out}/top.txt`));
const channel = process.env.CHANNEL;
const browser = await chromium.launch({ ...(channel ? { channel } : {}), headless: !channel, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--window-size=1920,1080", "--window-position=0,0", ...(process.env.ARGS?.split(",") ?? [])] });
const page = await (await browser.newContext({ viewport: null })).newPage();
page.on("pageerror", (e) => console.log("例外", String(e.stack ?? e).slice(0, 600)));
page.setDefaultTimeout(600_000);
await page.addInitScript(() => {
  if (!localStorage.getItem("orvelka.save.v1")) localStorage.setItem("orvelka.save.v1", JSON.stringify({ settings: { quality: "mid", scale: 0 } }));
});
const starts: { load: number; at: number }[] = [];
for (let k = 0; k < Number(loads); k++) {
  const from = Date.now();
  await page.goto(`http://127.0.0.1:${port}/?auto=endless&short&seed=11`);
  await page.waitForFunction(() => window.orvelka?.match && !document.querySelector(".load"));
  console.log(new Date().toISOString(), k + 1, "回目 幕まで", Date.now() - from);
  await page.evaluate(() => {
    const w = window as unknown as { begun: number[]; orvelka: { match: object | null } };
    w.begun = [];
    let was: object | null = null;
    setInterval(() => {
      const { match } = w.orvelka;
      if (match && match !== was) w.begun.push(Date.now());
      was = match;
    }, 100);
  });
  await page.waitForTimeout(Number(each) * 1000);
  for (const at of await page.evaluate(() => (window as unknown as { begun: number[] }).begun)) starts.push({ load: k + 1, at });
}
await page.keyboard.press("Escape");
await page.waitForTimeout(2000);
writeFileSync(`${out}/pages.json`, await page.evaluate(async () => JSON.stringify(await window.orvelka.shell.logbook.pages())));
writeFileSync(`${out}/starts.json`, JSON.stringify(starts));
top?.kill();
await browser.close();
server.close();
process.exit(0);

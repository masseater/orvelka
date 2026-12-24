import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, names, size, quality, scale, stage, rounds = "3", shot = ""] = process.argv.slice(2);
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
const mid = (l) => l.toSorted((a, b) => a - b)[l.length >> 1];
const all = new Map(names.split(",").map((n) => [n, []]));
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
for (let k = 0; k < +rounds; k++) for (const name of k % 2 ? [...all.keys()].reverse() : all.keys()) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log("記録", m.text().slice(0, 400)));
  page.setDefaultTimeout(600_000);
  await page.addInitScript(([quality, scale]) => {
    const k = "orvelka.save.v1";
    const v = JSON.parse(localStorage.getItem(k) ?? "{}");
    localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality, scale } }));
    if (typeof GPUAdapter === "undefined") return;
    const old = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...a) {
      return (window.gpu = await old.apply(this, a));
    };
  }, [quality, +scale]);
  const t = Date.now();
  await page.goto(`${root}${name}.html?auto=tag&seed=7&cpu=1&manual&short&stage=${stage}${QUERY && `&${QUERY}`}`);
  await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
  const loaded = Date.now() - t;
  const got = await page.evaluate(async () => {
    const o = window.orvelka;
    const rest = () => new Promise((go) => requestAnimationFrame(go));
    const px = new Uint8Array(4);
    const gl = window.gpu ? null : o.match.renderer.backend.gl;
    const done = () => (gl ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) : window.gpu.queue.onSubmittedWorkDone());
    o.drive(70, false);
    for (let i = 0; i < 20; i++) {
      o.drive(1);
      await done();
      await rest();
    }
    await new Promise((go) => setTimeout(go, 2500));
    const list = [];
    for (let i = 0; i < 90; i++) {
      const t = performance.now();
      o.match.draw(1);
      const c = performance.now();
      await done();
      if (i >= 10) list.push([performance.now() - t, c - t]);
      await rest();
    }
    const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
    return { all: mid(list.map((x) => x[0])), cpu: mid(list.map((x) => x[1])), view: [o.match.renderer.domElement.width, o.match.renderer.domElement.height], gl: !!gl };
  });
  all.get(name).push(got);
  console.log(k + 1, name, "全体", got.all.toFixed(2), "うち JS", got.cpu.toFixed(2), got.view.join("x"), got.gl ? "WebGL" : "WebGPU", `準備 ${(loaded / 1000).toFixed(1)}秒`);
  if (shot && !k) await page.screenshot({ path: `${shot}-${name}.png` });
  await context.close();
}
const first = [...all.keys()][0];
for (const [name, l] of all) console.log("==", size, quality, scale, `ステージ${stage}`, name, "全体の中央", mid(l.map((x) => x.all)).toFixed(2), "ms、JS", mid(l.map((x) => x.cpu)).toFixed(2), "ms、比", (mid(l.map((x) => x.all)) / mid(all.get(first).map((x) => x.all))).toFixed(2));
await browser.close();
server.close();

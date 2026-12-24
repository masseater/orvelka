import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, names, size, quality, scale, stage, rounds = "3", shot = ""] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", QUERY = "", MOMENTS = "90,420,900" } = process.env;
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
  if (name === "one") await page.addInitScript(() => {
    const sub = GPUQueue.prototype.submit;
    let held = [];
    window.lump = false;
    GPUQueue.prototype.submit = function (l) { if (window.lump) held.push(...l); else sub.call(this, l); };
    window.flush = () => { if (held.length) sub.call(window.gpu.queue, held); held = []; };
  });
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
  const got = await page.evaluate(async (moments) => {
    const o = window.orvelka;
    const rest = () => new Promise((go) => requestAnimationFrame(go));
    const px = new Uint8Array(4);
    const { renderer } = o.match;
    const gl = window.gpu ? null : renderer.backend.gl;
    const done = () => (gl ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) : window.gpu.queue.onSubmittedWorkDone());
    const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
    const low = (l) => l.sort((a, b) => a - b)[l.length >> 2];
    let seen = [];
    const time = async (n) => {
      const t = performance.now();
      for (let i = 0; i < n; i++) {
        if (i) renderer._nodes.nodeFrame.update();
        window.lump = true;
        o.match.draw(1);
        window.lump = false;
        window.flush?.();
      }
      const c = performance.now();
      const { drawCalls, calls, triangles } = renderer.info.render;
      seen = [drawCalls ?? calls, triangles];
      await done();
      const all = performance.now() - t;
      await rest();
      return [all, c - t];
    };
    const rows = [];
    let at = 0;
    for (const to of moments) {
      o.drive(to - at - 12, false);
      for (let i = 0; i < 12; i++) {
        o.drive(1);
        await done();
        await rest();
      }
      at = to;
      if (!rows.length) await new Promise((go) => setTimeout(go, 2500));
      for (let i = 0; i < 6; i++) await time(1);
      const [one, many] = [[], []];
      for (let i = 0; i < 30; i++) {
        one.push(await time(1));
        if (i % 3 === 0) many.push(await time(9));
      }
      rows.push({ to, one: mid(one.map((x) => x[0])), js: mid(one.map((x) => x[1])), each: low(many.map((x) => x[0])) / 9, busy: low(many.map((x) => x[1])) / 9, calls: seen[0], tri: seen[1] });
    }
    return { rows, view: [renderer.domElement.width, renderer.domElement.height], gl: !!gl };
  }, MOMENTS.split(",").map(Number));
  all.get(name).push(got);
  for (const r of got.rows) console.log(k + 1, name.padEnd(5), String(r.to).padStart(5), "1枚", r.one.toFixed(2), "JS", r.js.toFixed(2), "| 続けて9枚の1枚あたり", r.each.toFixed(2), "JS", r.busy.toFixed(2), "| 描画", r.calls, "三角形", r.tri, got.view.join("x"), got.gl ? "WebGL" : "WebGPU", `準備 ${(loaded / 1000).toFixed(1)}秒`);
  if (shot && !k) await page.screenshot({ path: `${shot}-${name}.png` });
  await context.close();
}
const first = [...all.keys()][0];
MOMENTS.split(",").forEach((to, i) => {
  const base = all.get(first).map((x) => x.rows[i]);
  for (const [name, l] of all) {
    const r = l.map((x) => x.rows[i]);
    const least = (k, q = r) => Math.min(...q.map((x) => x[k]));
    console.log("==", size, quality, scale, `ステージ${stage}`, `${to}コマ`, name.padEnd(5), "1枚", mid(r.map((x) => x.one)).toFixed(2), "続けて", least("each").toFixed(2), "JS", least("busy").toFixed(2), "比", (least("each") / least("each", base)).toFixed(2), "描画", r[0].calls, "三角形", r[0].tri);
  }
});
await browser.close();
server.close();

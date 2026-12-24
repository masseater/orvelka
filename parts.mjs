import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [name, site, size = "2560x1440", at = "600", turns = "24"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required" } = process.env;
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
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const [width, height] = size.split("x").map(Number);
const page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(900_000);
await page.addInitScript(() => {
  const k = "orvelka.save.v1";
  const v = JSON.parse(localStorage.getItem(k) ?? "{}");
  localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality: "high", scale: 1 } }));
  const old = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) {
    return (window.gpu = await old.apply(this, a));
  };
});
await page.goto(`http://127.0.0.1:${server.address().port}/?auto=tag&seed=7&cpu=1&manual&short`);
await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
const rows = await page.evaluate(async ([at, turns]) => {
  const o = window.orvelka;
  const m = o.match;
  const rest = () => new Promise((go) => requestAnimationFrame(go));
  o.drive(at - 2, false);
  for (let i = 0; i < 6; i++) {
    o.drive(1);
    await window.gpu.queue.onSubmittedWorkDone();
    await rest();
  }
  await new Promise((go) => setTimeout(go, 4000));
  const time = async () => {
    for (let i = 0; i < 6; i++) {
      m.draw(1);
      await window.gpu.queue.onSubmittedWorkDone();
      await rest();
    }
    const list = [];
    for (let i = 0; i < turns; i++) {
      const t = performance.now();
      m.draw(1);
      const c = performance.now();
      await window.gpu.queue.onSubmittedWorkDone();
      list.push([performance.now() - t, c - t]);
      await rest();
    }
    const mid = (k) => list.map((x) => x[k]).sort((a, b) => a - b)[list.length >> 1];
    return [Math.round(mid(0) * 10) / 10, Math.round(mid(1) * 10) / 10];
  };
  const scene = m.view.arena?.scene ?? m.view.scene;
  const out = [];
  const about = (x) => {
    let tris = 0;
    let n = 0;
    x.traverse((c) => {
      if (!c.isMesh || !c.geometry) return;
      n++;
      const g = c.geometry;
      tris += ((g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (c.isInstancedMesh ? c.count : 1);
    });
    return `${x.name || x.type}(${n}個 ${Math.round(tris / 1000)}千)`;
  };
  out.push(["全部", ...(await time())]);
  const lights = [];
  scene.traverse((x) => x.isLight && x.castShadow && lights.push(x));
  for (const l of lights) l.castShadow = false;
  out.push([`影なし(${lights.length})`, ...(await time())]);
  for (const l of lights) l.castShadow = true;
  out.push(["全部", ...(await time())]);
  for (const x of [...scene.children]) {
    if (!x.visible || x.isLight || x.isCamera) continue;
    x.visible = false;
    out.push([`− ${about(x)}`, ...(await time())]);
    x.visible = true;
  }
  out.push(["全部", ...(await time())]);
  const all = scene.children.filter((x) => x.visible && !x.isLight && !x.isCamera);
  for (const x of all) x.visible = false;
  out.push(["空っぽ", ...(await time())]);
  for (const x of all) x.visible = true;
  out.push(["全部", ...(await time())]);
  return out;
}, [+at, +turns]);
console.log(`■ ${name} ${size} ${rows.map((r) => `${r[0]} ${r[1]}(${r[2]})`).join(" | ")}`);
await browser.close();
server.close();
process.exit(0);

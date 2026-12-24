import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const [site, rounds = "3", many = "240", size = "1920x1080", quality = "mid", scale = "0.7", scenes = "1:420,0:900,2:1300"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", SIDES = "was,now", LONG } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const wall = { "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp" };
const server = createServer((q, r) => {
  const { pathname } = new URL(q.url, "http://x");
  if (pathname === "/blank") return r.writeHead(200, { "content-type": "text/html", ...wall }).end("<!doctype html><title>x</title>");
  const path = join(site, normalize(decodeURIComponent(pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, ...wall });
    createReadStream(path).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const root = `http://127.0.0.1:${server.address().port}/`;
const [width, height] = size.split("x").map(Number);
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const mid = (x) => x.toSorted((p, q) => p - q)[x.length >> 1];
{
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.goto(`${root}blank`);
  const gaps = await page.evaluate(async () => { const out = []; let last = await new Promise(requestAnimationFrame); for (let i = 0; i < 180; i++) { const now = await new Promise(requestAnimationFrame); out.push(now - last); last = now; } return out; });
  console.log(`何も描かないページの間隔 真ん中 ${mid(gaps).toFixed(2)}ms 最大 ${Math.max(...gaps).toFixed(1)}ms`);
  await page.context().close();
}
const kept = {};
for (let r = 0; r < +rounds; r++) for (const scene of scenes.split(",")) {
  const [stage, from] = scene.split(":");
  const sides = SIDES.split(",");
  for (const side of r % 2 ? sides.toReversed() : sides) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
    page.setDefaultTimeout(600_000);
    await page.addInitScript(([quality, scale]) => {
      const k = "orvelka.save.v1";
      const v = JSON.parse(localStorage.getItem(k) ?? "{}");
      localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality, scale } }));
    }, [quality, +scale]);
    const [folder, more = ""] = side.split("+");
    await page.goto(`${root}${folder}/?auto=tag&seed=7&cpu=1&manual&short&stage=${stage}&${more}`);
    if (!r) console.log(side, await page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); const i = g?.getExtension("WEBGL_debug_renderer_info"); return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ""; }));
    await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
    if (LONG) {
      const spikes = await page.evaluate(async (many) => {
        const m = window.orvelka.match;
        const spent = [];
        for (let i = 0; i < many && !m.ended; i++) {
          const a = performance.now();
          m.step(true);
          m.draw(1);
          spent.push(performance.now() - a);
          await new Promise(requestAnimationFrame);
        }
        return spent;
      }, +LONG);
      const base = spikes.map((_, i) => mid(spikes.slice(Math.max(0, i - 15), i + 16)));
      const over = spikes.map((v, i) => [v - base[i], i]).filter(([d]) => d > 1.5).sort((p, q) => q[0] - p[0]);
      const row = { 真ん中: mid(spikes), 突出の数: over.length, 突出の合計: over.reduce((t, [d]) => t + d, 0), 最大: over[0]?.[0] ?? 0 };
      ((kept[scene] ??= {})[side] ??= []).push(row);
      console.log(r, scene, side, Object.entries(row).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" / "), over.slice(0, 12).map(([d, i]) => `${i}:+${d.toFixed(1)}`).join(" "));
      await page.context().close();
      continue;
    }
    const got = await page.evaluate(async ([from, many]) => {
      const o = window.orvelka, m = o.match;
      o.drive(from - 100, false);
      const both = m.present.length > 0 ? () => { m.advance(true, false); m.advance(true, true); } : () => { m.step(true); m.step(true); };
      const loop = async (k, go) => {
        const [step, draw, gap] = [[], [], []];
        let last = await new Promise(requestAnimationFrame);
        for (let i = 0; i < k; i++) {
          const a = performance.now();
          go();
          const b = performance.now();
          m.draw(1);
          draw.push(performance.now() - b);
          step.push(b - a);
          const now = await new Promise(requestAnimationFrame);
          gap.push(now - last);
          last = now;
        }
        return { step, draw, gap };
      };
      await loop(100, () => { o.drive(1, true); });
      const one = await loop(many, () => m.step(true));
      const two = await loop(many >> 1, both);
      return { one, two };
    }, [+from, +many]);
    const mean = (x) => { const s = x.toSorted((p, q) => p - q).slice(0, Math.ceil(x.length * 0.95)); return s.reduce((p, q) => p + q, 0) / s.length; };
    const row = { 進める: mean(got.one.step), 描く: mean(got.one.draw), 合計: mean(got.one.step.map((v, i) => v + got.one.draw[i])), "2コマ進める": mean(got.two.step), "2コマの合計": mean(got.two.step.map((v, i) => v + got.two.draw[i])), 間隔: mid(got.one.gap) };
    ((kept[scene] ??= {})[side] ??= []).push(row);
    console.log(r, scene, side, Object.entries(row).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" / "));
    await page.context().close();
  }
}
for (const [scene, by] of Object.entries(kept)) {
  const best = Object.fromEntries(Object.entries(by).map(([side, rows]) => [side, Object.fromEntries(Object.keys(rows[0]).map((k) => [k, mid(rows.map((x) => x[k]))]))]));
  for (const [side, row] of Object.entries(best)) console.log("==", scene, side, Object.entries(row).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" / "));
  const [a, b] = SIDES.split(",").map((s) => best[s]);
  if (a && b) console.log("==", scene, "比", Object.keys(a).map((k) => `${k} ${(b[k] / a[k]).toFixed(2)}`).join(" / "));
}
await browser.close();
server.close();
process.exit(0);

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
const [site, name = "now", size = "1280x720"] = process.argv.slice(2);
const { chromium } = createRequire(pathToFileURL(`${process.env.RUNNER_TEMP}/driver/`))("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/[\\/]$/, "/index.html"));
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
const base = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
const SETS = [base, [...base, "--use-webgpu-adapter=default"], [...base, "--enable-features=WebGPUService"], [...base, "--use-angle=d3d11-warp"], [...base, "--use-gl=angle", "--use-angle=d3d11", "--disable-software-rasterizer"]];
let good;
for (const args of SETS) {
  const browser = await chromium.launch({ channel: "chrome", args });
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${root}card.jpg`);
  const info = await page.evaluate(async () => {
    const out = [];
    for (const o of [{}, { forceFallbackAdapter: true }]) {
      const a = await navigator.gpu?.requestAdapter(o).catch((e) => ({ info: { description: String(e) } }));
      out.push(a ? { ...o, vendor: a.info.vendor, architecture: a.info.architecture, device: a.info.device, description: a.info.description, fallback: a.info.isFallbackAdapter } : null);
    }
    return out;
  });
  console.log(browser.version(), args.slice(2).join(" ") || "(基本)", JSON.stringify(info));
  if (!good && info[0]) good = args;
  if (args === SETS[0]) {
    const g = await browser.newPage();
    await g.goto("chrome://gpu").catch(() => undefined);
    await g.waitForTimeout(4000);
    const text = await g.evaluate(() => { const all = (n) => (n.shadowRoot ? all(n.shadowRoot) : "") + [...n.childNodes].map((c) => (c.nodeType === 3 ? c.textContent : c.nodeType === 1 && c.tagName !== "STYLE" ? all(c) : "")).join(""); return document.body.innerText + "\n" + all(document.body); });
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const [i, l] of lines.entries()) if (/WebGPU|Dawn|backend|Basic Render|DXC|Shader Model/i.test(l) && l.length < 200) console.log("   gpu:", l, "|", lines[i + 1]?.slice(0, 80));
  }
  await browser.close();
}
if (!good) { console.log("Chrome では WebGPU のアダプターが無い"); process.exit(0); }
const browser = await chromium.launch({ channel: "chrome", args: good });
const page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && !/404/.test(m.text()) && console.log("記録", m.text().slice(0, 600)));
page.setDefaultTimeout(900_000);
await page.addInitScript(() => {
  const k = "orvelka.save.v1";
  const v = JSON.parse(localStorage.getItem(k) ?? "{}");
  localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality: "mid", scale: 0.7 } }));
  const D = GPUDevice.prototype;
  window.built = [];
  for (const n of ["createRenderPipelineAsync", "createComputePipelineAsync"]) {
    const old = D[n];
    D[n] = async function (d) { const t = performance.now(); const p = await old.call(this, d); window.built.push([d.label, Math.round(performance.now() - t)]); return p; };
  }
});
const t = Date.now();
await page.goto(`${root}${name}.html?auto=tag&seed=7&cpu=1&manual&short&stage=1`);
await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
console.log("幕が開くまで", ((Date.now() - t) / 1000).toFixed(1), "秒");
console.log("組み立て", JSON.stringify((await page.evaluate(() => window.built)).toSorted((a, b) => b[1] - a[1]).slice(0, 20)));
await page.evaluate(() => { window.orvelka.drive(419, false); window.orvelka.drive(1, true); });
await page.waitForTimeout(3000);
await page.screenshot({ path: "me/shot.png", timeout: 300_000 });
await browser.close();
server.close();
process.exit(0);

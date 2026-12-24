import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [site, size, quality, scale, stage, rounds = "14"] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", MOMENTS = "420,900", MODES = "base,nobloom,noplots,oneplot,onesubmit,nomachines,noao", EACH = "9" } = process.env;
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
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log("記録", m.text().slice(0, 400)));
page.setDefaultTimeout(900_000);
await page.addInitScript(([quality, scale]) => {
  localStorage.setItem("orvelka.save.v1", JSON.stringify({ settings: { quality, scale } }));
  const old = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) {
    window.who = [this.info?.vendor, this.info?.architecture, this.info?.device, this.info?.description, [...this.features].join(" ")].join(" / ");
    return (window.gpu = await old.apply(this, a));
  };
  const D = GPUDevice.prototype, E = GPUCommandEncoder.prototype, Q = GPUQueue.prototype;
  const size = new WeakMap(), of = new WeakMap();
  const ct = D.createTexture;
  D.createTexture = function (d) { const t = ct.call(this, d); size.set(t, d.size.width ?? d.size[0]); return t; };
  const cv = GPUTexture.prototype.createView;
  GPUTexture.prototype.createView = function (d) { const v = cv.call(this, d); of.set(v, this); return v; };
  const hole = new Proxy(function () {}, { get: () => () => undefined });
  const br = E.beginRenderPass;
  window.count = null;
  E.beginRenderPass = function (d) {
    const t = of.get([...d.colorAttachments][0]?.view);
    const [w, f] = t ? [size.get(t), t.format] : [0, ""];
    const kind = t && !d.depthStencilAttachment ? (f === "rgba16float" ? "bloom" : f === "r8unorm" ? "ao" : "") : "";
    if (window.count) window.count[kind || "other"] = (window.count[kind || "other"] ?? 0) + 1;
    if ((window.mode === "nobloom" && kind === "bloom") || (window.mode === "noao" && kind === "ao")) return hole;
    return br.call(this, d);
  };
  const sub = Q.submit;
  let held = [];
  Q.submit = function (l) { if (window.mode === "onesubmit") held.push(...l); else sub.call(this, l); };
  window.flush = () => { if (held.length) sub.call(window.gpu.queue, held); held = []; };
}, [quality, +scale]);
await page.goto(`${root}?auto=tag&seed=7&cpu=1&manual&short&stage=${stage}`);
await page.waitForFunction(() => window.orvelka?.match && !document.querySelector(".load"));
console.log(await page.evaluate(() => window.who));
let at = 0;
for (const to of MOMENTS.split(",").map(Number)) {
  const rows = await page.evaluate(async ([n, modes, rounds, each]) => {
    const o = window.orvelka;
    const { renderer, view } = o.match;
    const { queue } = window.gpu;
    const rest = () => new Promise((go) => requestAnimationFrame(go));
    o.drive(n - 12, false);
    for (let i = 0; i < 12; i++) { o.drive(1); await queue.onSubmittedWorkDone(); await rest(); }
    const scene = view.scene ?? view.arena?.scene;
    let plots = null;
    const skinned = [];
    scene.traverse((x) => { if (x.isLOD && x.children.length > 10 && !plots) plots = x; if (x.isSkinnedMesh) skinned.push(x); });
    const { constructor: Mesh, material } = plots?.children[0] ?? {};
    const groups = new Map((plots?.children ?? []).map((c) => [c.geometry.index, c]));
    const whole = [...groups.values()].filter((_, i) => i !== 1).map((c) => {
      const G = c.geometry.constructor;
      const g = new G().setIndex(c.geometry.index);
      for (const [k, a] of Object.entries(c.geometry.attributes)) g.setAttribute(k, a);
      const m = new Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.visible = false;
      scene.add(m);
      return m;
    });
    const seen = new Map();
    const draw = () => {
      renderer._nodes.nodeFrame.update();
      o.match.draw(1);
    };
    const set = (mode) => {
      window.mode = mode;
      if (plots) plots.visible = mode !== "noplots" && mode !== "oneplot";
      for (const m of whole) m.visible = mode === "oneplot";
      for (const m of skinned) m.layers.mask = mode === "nomachines" ? 0 : (seen.get(m) ?? (seen.set(m, m.layers.mask), m.layers.mask));
    };
    const out = Object.fromEntries(modes.map((m) => [m, { each: [], js: [] }]));
    const time = async (mode, k) => {
      set(mode);
      const t = performance.now();
      for (let i = 0; i < k; i++) { draw(); window.flush(); }
      const c = performance.now();
      const { drawCalls, calls, triangles } = renderer.info.render;
      await queue.onSubmittedWorkDone();
      const e = performance.now();
      Object.assign(out[mode], { calls: drawCalls ?? calls, tri: triangles });
      await rest();
      return [(e - t) / k, (c - t) / k];
    };
    for (const m of modes) for (let i = 0; i < 4; i++) await time(m, 2);
    set("base");
    window.count = {};
    draw();
    const passes = JSON.stringify(window.count);
    window.count = null;
    await queue.onSubmittedWorkDone();
    for (let r = 0; r < rounds; r++) for (const m of r % 2 ? modes.toReversed() : modes) {
      const [e, j] = await time(m, each);
      out[m].each.push(e);
      out[m].js.push(j);
    }
    set("base");
    return { passes, out };
  }, [to - at, MODES.split(","), +rounds, +EACH]);
  at = to;
  const pick = (l, q) => l.toSorted((a, b) => a - b)[Math.floor(l.length * q)];
  console.log(`-- ${to}コマ 段 ${rows.passes}`);
  const base = rows.out.base;
  for (const [m, r] of Object.entries(rows.out)) console.log(`== ${size} ${quality} ${scale} ステージ${stage} ${to}コマ ${m.padEnd(11)} 1枚 ${pick(r.each, 0.25).toFixed(2)} (真ん中 ${pick(r.each, 0.5).toFixed(2)}) JS ${pick(r.js, 0.25).toFixed(2)} 差 ${(pick(r.each, 0.25) - pick(base.each, 0.25)).toFixed(2)} 描画 ${r.calls} 三角形 ${Math.round(r.tri)}`);
}
if (process.env.TRACE) {
  await browser.startTracing(page, { categories: ["-*", "gpu", "gpu.dawn", "toplevel", "blink.user_timing", "disabled-by-default-gpu.dawn", "disabled-by-default-gpu.service"] });
  const [N, TIMES] = [9, 8];
  await page.evaluate(async ([N, TIMES]) => {
    const { match } = window.orvelka;
    for (let k = 0; k < TIMES; k++) {
      performance.mark("始め" + k);
      for (let i = 0; i < N; i++) { match.renderer._nodes.nodeFrame.update(); match.draw(1); }
      await window.gpu.queue.onSubmittedWorkDone();
      performance.mark("終わり" + k);
      await new Promise((go) => setTimeout(go, 50));
    }
  }, [N, TIMES]);
  const { traceEvents: ev } = JSON.parse(await browser.stopTracing());
  const names = new Map(ev.filter((e) => e.name === "thread_name").map((e) => [`${e.pid}/${e.tid}`, e.args.name]));
  const mark = (n) => ev.find((e) => e.name === n && /user_timing/.test(e.cat)).ts;
  const spans = Array.from({ length: TIMES }, (_, k) => [mark("始め" + k), mark("終わり" + k)]);
  const total = N * TIMES;
  console.log("記録のあいだの1枚", (spans.reduce((s, [a, b]) => s + b - a, 0) / total / 1000).toFixed(2), "ms");
  const by = new Map();
  for (const e of ev) if (e.ph === "X" && spans.some(([a, b]) => e.ts >= a && e.ts < b)) {
    const n = names.get(`${e.pid}/${e.tid}`) ?? "?";
    (by.get(n) ?? by.set(n, []).get(n)).push(e);
  }
  for (const [n, list] of by) {
    list.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const stack = [], self = new Map(), times = new Map();
    let busy = 0;
    for (const e of list) {
      while (stack.length && stack.at(-1).ts + stack.at(-1).dur <= e.ts) stack.pop();
      if (stack.length) self.set(stack.at(-1).name, (self.get(stack.at(-1).name) ?? 0) - (e.dur ?? 0));
      else busy += e.dur ?? 0;
      self.set(e.name, (self.get(e.name) ?? 0) + (e.dur ?? 0));
      times.set(e.name, (times.get(e.name) ?? 0) + 1);
      stack.push(e);
    }
    if (busy / total < 100) continue;
    console.log(`## ${n}: 1枚あたり ${(busy / total / 1000).toFixed(2)}ms`);
    for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log(`   ${(v / total / 1000).toFixed(3)}ms ${k} ×${(times.get(k) / total).toFixed(1)}`);
  }
}
await browser.close();
server.close();

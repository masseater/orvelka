import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [name, site, size = "2560x1440", quality = "high", at = "900", turns = "24", only = ""] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", STAGE = "0" } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
let root = site;
if (!/^http/.test(site)) {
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
  root = `http://127.0.0.1:${server.address().port}/`;
}
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const [width, height] = size.split("x").map(Number);
const page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.on("console", (m) => m.type() === "error" && console.log("記録", m.text().slice(0, 400)));
page.setDefaultTimeout(900_000);
await page.addInitScript((quality) => {
  const k = "orvelka.save.v1";
  const v = JSON.parse(localStorage.getItem(k) ?? "{}");
  localStorage.setItem(k, JSON.stringify({ ...v, settings: { ...v.settings, quality, scale: 1 } }));
  const old = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) {
    return (window.gpu = await old.apply(this, a));
  };
}, quality);
await page.goto(`${root}?auto=tag&seed=7&cpu=1&manual&short&stage=${STAGE}`);
await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell?.loading && !document.querySelector(".load"));
const out = await page.evaluate(async ([at, turns, only, quality]) => {
  const o = window.orvelka;
  const m = o.match;
  const { gpu, lab } = window;
  const { THREE } = lab;
  const rest = () => new Promise((go) => requestAnimationFrame(go));
  const done = () => gpu.queue.onSubmittedWorkDone();
  o.drive(at - 2, false);
  for (let i = 0; i < 6; i++) {
    o.drive(1);
    await done();
    await rest();
  }
  await new Promise((go) => setTimeout(go, 3000));
  const { view } = m;
  const { scene } = view.arena;
  const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  const time = async (n = turns) => {
    for (let i = 0; i < 5; i++) {
      m.draw(1);
      await done();
      await rest();
    }
    const list = [];
    for (let i = 0; i < n; i++) {
      const t = performance.now();
      m.draw(1);
      const c = performance.now();
      await done();
      list.push([performance.now() - t, c - t]);
      await rest();
    }
    return [mid(list.map((x) => x[0])), mid(list.map((x) => x[1]))];
  };
  const rows = [];
  const knob = async (set) => {
    window.knob = set;
    await view.grade(quality);
  };
  const meshes = [];
  scene.traverse((x) => x.isMesh && meshes.push(x));
  const label = (x) => x.name || x.material?.name || x.constructor.name;
  const verts = (x) => (x.geometry.index?.count ?? x.geometry.attributes.position?.count ?? 0) * (x.isInstancedMesh ? x.count : x.geometry.isInstancedBufferGeometry ? x.geometry.instanceCount : 1);
  const flat = new THREE.MeshBasicNodeMaterial({ color: 0x887766 });
  const swap = (list) => {
    const old = list.map((x) => x.material);
    for (const x of list) {
      const f = flat.clone();
      f.side = x.material.side;
      f.depthWrite = x.material.depthWrite;
      x.material = f;
    }
    return () => list.forEach((x, i) => (x.material = old[i]));
  };
  const hide = (list) => {
    const old = list.map((x) => x.visible);
    for (const x of list) x.visible = false;
    return () => list.forEach((x, i) => (x.visible = old[i]));
  };
  const [dome] = meshes.filter((x) => x.renderOrder === -10);
  const physical = meshes.filter((x) => x.isSkinnedMesh && x.material.isMeshPhysicalNodeMaterial);
  const standard = scene.children.filter((x) => x.isMesh && x.material.isMeshStandardNodeMaterial && !x.isSkinnedMesh);
  const ground = standard.find((x) => !x.castShadow && x.receiveShadow);
  const props = standard.filter((x) => x !== ground);
  const lights = [];
  scene.traverse((x) => x.castShadow && x.shadow && lights.push(x));
  const others = scene.children.filter((x) => x.visible && !x.isLight && !lights.includes(x) && x !== dome && x !== ground && !props.includes(x) && !physical.includes(x) && !x.isObject3D === false).filter((x) => ![dome, ground, ...props].includes(x) && !physical.some((q) => q === x || q.parent === x));
  const env = scene.environment;
  const cases = {
    "全部": () => () => {},
    "AOなし": async () => (await knob({ ao: true }), () => knob({})),
    "ブルームなし": async () => (await knob({ bloom: true }), () => knob({})),
    "FXAAなし": async () => (await knob({ fxaa: true }), () => knob({})),
    "縁取りなし": async () => (await knob({ marks: true }), () => knob({})),
    "後処理ぜんぶなし": async () => (await knob({ ao: true, bloom: true, fxaa: true, marks: true }), () => knob({})),
    "空を無地": () => swap([dome]),
    "空を隠す": () => hide([dome]),
    "地面を無地": () => swap([ground]),
    "建物を無地": () => swap(props),
    "機体を無地": () => swap(physical),
    "機体を隠す": () => hide(physical),
    "ほかを隠す": () => hide(others),
    "映り込みなし": () => {
      scene.environment = null;
      return () => (scene.environment = env);
    },
    "影の描き直しなし": () => {
      const old = lights.map((l) => l.shadow.autoUpdate);
      for (const l of lights) l.shadow.autoUpdate = false;
      return () => lights.forEach((l, i) => (l.shadow.autoUpdate = old[i]));
    },
    "全部無地": () => swap([dome, ground, ...props, ...physical]),
    "場面を空に": () => hide(scene.children.filter((x) => !x.isLight)),
    "場面も後処理も空": async () => {
      const back = hide(scene.children.filter((x) => !x.isLight));
      await knob({ ao: true, bloom: true, fxaa: true, marks: true });
      return async () => (back(), await knob({}));
    },
  };
  const wanted = only ? only.split(",") : Object.keys(cases);
  let base = await time();
  rows.push(["はじめ", base, 0]);
  for (const k of wanted) {
    if (k === "全部") continue;
    const back = await cases[k]();
    const v = await time();
    await back();
    const after = await time();
    rows.push([k, v, (base[0] + after[0]) / 2 - v[0]]);
    base = after;
  }
  const info = { timestamp: gpu.features.has("timestamp-query"), adapter: [gpu.adapterInfo?.vendor, gpu.adapterInfo?.architecture, gpu.adapterInfo?.description].join(" "), canvas: [o.shell.renderer?.domElement.width, o.shell.renderer?.domElement.height] };
  const heavy = meshes.filter((x) => x.visible).map((x) => [label(x), Math.round(verts(x) / 3000)]).sort((a, b) => b[1] - a[1]).slice(0, 14);
  return { rows, info, heavy, count: meshes.length, others: others.map((x) => label(x)).slice(0, 40) };
}, [+at, +turns, only, quality]);
console.log(`■ ${name} ${size} ${quality} ${JSON.stringify(out.info)}`);
for (const [k, [ms, cpu], win] of out.rows) console.log(`${k.padEnd(12, "　")} ${ms.toFixed(1).padStart(6)}ms (JS ${cpu.toFixed(1)}) ${win ? `減る ${win.toFixed(1)}ms` : ""}`);
if (process.env.LIST) console.log(JSON.stringify(out.heavy), out.count, JSON.stringify(out.others));
await browser.close();
process.exit(0);

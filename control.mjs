import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const GAME = process.env.GAME ?? "https://masseater.github.io/orvelka/";
const out = "shots";
mkdirSync(out, { recursive: true });
const PORT = 4455;
const nap = (ms) => new Promise((go) => setTimeout(go, ms));
const page = (body, css = "", script = "") => `<!doctype html><html lang="ja"><meta charset="utf-8"><style>html,body{margin:0;height:100%}body{background:#2b1a2e;color:#f1e9da;font:600 40px/1.6 sans-serif}${css}</style>${body}<script>${script}</script></html>`;
const PAINT2D = `const c=document.querySelector("canvas");c.width=innerWidth;c.height=innerHeight;const p=c.getContext("2d");let n=0;const f=()=>{n++;p.fillStyle="hsl("+(n%360)+" 80% 50%)";p.fillRect(100,150,c.width-200,c.height-300);p.fillStyle="#fff";p.font="60px sans-serif";p.fillText("2D "+n,200,300);requestAnimationFrame(f)};f();`;
const PAINTGL = `const c=document.querySelector("canvas");c.width=innerWidth;c.height=innerHeight;const g=c.getContext("webgl2",{antialias:false,alpha:true});let n=0;const f=()=>{n++;g.clearColor(0.1,0.6+0.4*Math.sin(n/20),0.9,1);g.clear(g.COLOR_BUFFER_BIT);requestAnimationFrame(f)};f();`;
const FIX = "canvas,p{position:fixed;left:0;top:0;margin:0}p{left:120px;top:200px;z-index:2}";
const PAGES = {
  "/plain": page("<p>PLAIN 文字だけ</p>"),
  "/fixed": page("<p>FIXED 固定した文字</p>", FIX),
  "/paint2d": page("<canvas></canvas><p>PAINT2D</p>", FIX, PAINT2D),
  "/paintgl": page("<canvas></canvas><p>PAINTGL</p>", FIX, PAINTGL),
};
const server = createServer((q, r) => {
  const { pathname } = new URL(q.url, "http://x");
  r.writeHead(PAGES[pathname] ? 200 : 404, { "content-type": "text/html; charset=utf-8" }).end(PAGES[pathname] ?? "");
}).listen(8123);
const driver = spawn("safaridriver", ["-p", String(PORT)], { stdio: ["ignore", "inherit", "inherit"] });
const call = async (method, path, body) => {
  const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, headers: { "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${path} ${value.error} ${String(value.message).slice(0, 400)}`);
  return value;
};
for (let k = 0; ; k++) {
  try {
    await call("GET", "/status");
    break;
  } catch (e) {
    if (k > 40) throw e;
    await nap(500);
  }
}
const { sessionId, capabilities } = await call("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } });
const at = `/session/${sessionId}`;
await call("POST", `${at}/timeouts`, { script: 120_000, pageLoad: 180_000 });
await call("POST", `${at}/window/rect`, { width: 1000, height: 660 }).catch((e) => console.log("窓", e.message));
const run = async (f, ...args) => {
  const r = await call("POST", `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1]; Promise.resolve((${f})(...[...arguments].slice(0, -1))).then((ok) => done({ ok }), (e) => done({ bad: String(e && e.stack || e) }));`, args });
  if (r?.bad) throw new Error(r.bad.slice(0, 600));
  return r?.ok;
};
const say = (what, v) => console.log(`■ ${what} ${JSON.stringify(v)}`);
const shot = async (file) => {
  writeFileSync(`${out}/${file}-driver.png`, Buffer.from(await call("GET", `${at}/screenshot`), "base64"));
  execFileSync("screencapture", ["-x", `${out}/${file}-desk.png`], { timeout: 20_000 });
};
const step = async (what, f) => {
  try {
    const v = await f();
    if (v !== undefined) say(what, v);
  } catch (e) {
    say(`${what} 失敗`, String(e.message ?? e).slice(0, 700));
  }
};
say("版", [capabilities.browserName, capabilities.browserVersion, capabilities.platformName]);
for (const path of Object.keys(PAGES)) await step(path, async () => {
  await call("POST", `${at}/url`, { url: `http://127.0.0.1:8123${path}` });
  await nap(2500);
  await shot(path.slice(1));
  return run(() => ({ 窓: [innerWidth, innerHeight, devicePixelRatio], 見える: document.visibilityState }));
});
await step("ゲーム", async () => {
  await call("POST", `${at}/url`, { url: GAME });
  for (let k = 0; k < 120; k++) {
    if (await run(() => !!window.orvelka && !document.querySelector("#boot"))) break;
    await nap(1000);
  }
  await nap(6000);
  await shot("game-0");
  return run(() => {
    const seen = (e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return [e.tagName, e.id || e.className?.baseVal || e.className, [r.left, r.top, r.width, r.height].map(Math.round).join(","), s.display, s.visibility, s.opacity, s.position, s.zIndex, s.transform, s.clipPath?.slice(0, 60)].join(" ");
    };
    const hit = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).map((e) => `${e.tagName}.${e.id || e.className}`);
    return { 窓: [innerWidth, innerHeight, devicePixelRatio], 真ん中: hit, 並び: [...document.querySelectorAll("body, #stage, #stage *, #ui, #ui > *, #ui > * > *")].slice(0, 24).map(seen) };
  });
});
const TRY = {
  "world を消す": () => { for (const c of document.querySelectorAll("canvas.world")) c.style.display = "none"; },
  "hud も消す": () => { for (const c of document.querySelectorAll("canvas")) c.style.display = "none"; },
  "背景を赤に": () => { document.body.style.background = "red"; },
  "固定した札": () => {
    const p = document.createElement("p");
    p.id = "tag";
    p.textContent = "TAG 札";
    p.style.cssText = "position:fixed;left:100px;top:300px;z-index:99;color:#000;background:#fff;font:700 50px sans-serif";
    document.body.append(p);
  },
  "ui を外す": () => { document.querySelector("#ui").remove(); },
  "stage を外す": () => { document.querySelector("#stage").remove(); },
};
let n = 1;
for (const [what, f] of Object.entries(TRY)) await step(what, async () => {
  await run(f);
  await nap(1500);
  await shot(`game-${n++}`);
});
await call("DELETE", at).catch(() => undefined);
driver.kill();
server.close();
process.exit(0);

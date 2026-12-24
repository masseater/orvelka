import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist,--autoplay-policy=no-user-gesture-required", LOCAL_RELAYS } = process.env;
const [rounds, ...sites] = process.argv.slice(2);
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const serve = async (site) => {
  const server = createServer((q, r) => {
    const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
    try {
      const { size } = statSync(path);
      r.writeHead(200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": size, "cache-control": "max-age=600" });
      createReadStream(path).pipe(r);
    } catch {
      r.writeHead(404).end();
    }
  });
  await new Promise((go) => server.listen(0, "127.0.0.1", go));
  return `http://localhost:${server.address().port}/`;
};
const RECORD = () => {
  const marks = (window.marks = []);
  const seen = new Set();
  const mark = (what) => {
    if (seen.has(what)) return;
    seen.add(what);
    marks.push([what, Math.round(performance.now())]);
  };
  const RealSocket = window.WebSocket;
  window.WebSocket = class extends RealSocket {
    constructor(...a) {
      super(...a);
      mark("中継を呼ぶ");
      this.addEventListener("open", () => mark("中継が開く"));
    }
  };
  const RealPeer = window.RTCPeerConnection;
  window.RTCPeerConnection = class extends RealPeer {
    constructor(...a) {
      super(...a);
      this.addEventListener("connectionstatechange", () => this.connectionState === "connected" && mark("相手とつながる"));
    }
  };
  let hadBoot = false;
  new MutationObserver(() => {
    const boot = document.querySelector("#boot");
    hadBoot ||= !!boot;
    if (hadBoot && !boot) mark("描画の用意");
    const veil = document.querySelector(".load");
    if (veil) mark(`幕 ${veil.querySelector("b")?.textContent}`);
    else for (const [w] of [...marks]) if (w.startsWith("幕 ") && !w.endsWith("済")) mark(`${w} 済`);
    const v = veil?.querySelector("i")?.style.getPropertyValue("--v");
    if (v) mark(`  ${veil.querySelector("b")?.textContent} ${Math.round(parseFloat(v))}%`);
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
  setInterval(() => {
    const o = window.orvelka;
    if (!o) return;
    mark("開く");
    const { party } = o.shell;
    if (party?.room?.me) mark("部屋に入る");
    if (party?.playback?.bout && o.match && !o.shell.loading) mark("試合に戻る");
  }, 5);
};
const args = ARGS.split(",");
const browser = await chromium.launch({ channel: CHANNEL, args });
const urls = await Promise.all(sites.map(serve));
const middle = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];
const all = sites.map(() => new Map());
for (let round = 0; round < Number(rounds); round++) for (const [i, url] of urls.entries()) {
  const code = Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
  const pages = [];
  const relays = LOCAL_RELAYS ? new (await import(LOCAL_RELAYS)).LocalRelays() : null;
  for (const name of ["ミナミ", "カワセミ"]) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await relays?.standInForPublicRelays(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(300_000);
    page.on("pageerror", (e) => console.log(name, "例外", String(e).slice(0, 300)));
    await page.addInitScript(RECORD);
    await page.addInitScript((n) => localStorage.getItem("orvelka.save.v1") ?? localStorage.setItem("orvelka.save.v1", JSON.stringify({ online: { name: n }, last: { me: n === "ミナミ" ? 2 : 5 } })), name);
    await page.goto(url);
    await page.waitForFunction(() => window.orvelka);
    pages.push(page);
  }
  const [a, b] = pages;
  await a.evaluate((c) => window.orvelka.shell.enterRoom(c, true), code);
  await b.evaluate((c) => window.orvelka.shell.enterRoom(c, false), code);
  const both = (f) => Promise.all(pages.map((p) => p.waitForFunction(f)));
  await both(() => window.orvelka.shell.party?.room?.table?.members.length === 2);
  for (const p of pages) await p.evaluate(() => window.orvelka.shell.party.request({ do: "ready", ready: true }));
  await both(() => window.orvelka.match?.world.frame > 240);
  await b.reload();
  await b.waitForFunction(() => window.marks.some(([w]) => w === "試合に戻る"));
  const marks = await b.evaluate(() => window.marks);
  console.log(sites[i], "試合中", marks.map(([w, t]) => `${w} ${t}`).join(" / "));
  for (const [w, t] of marks) all[i].set(`試合中 ${w}`, [...(all[i].get(`試合中 ${w}`) ?? []), t]);
  for (const p of pages) await p.evaluate(() => {
    const { party } = window.orvelka.shell;
    party.request({ do: "stop", bout: party.room.table.bout.id, on: true });
  });
  await both(() => !window.orvelka.shell.party.room.table.bout && window.orvelka.shell.menu.page === "room");
  await b.waitForTimeout(1500);
  await b.reload();
  await b.waitForFunction(() => window.marks.some(([w]) => w === "部屋に入る") && window.marks.some(([w]) => w === "幕 ORVELKA 済"));
  const lobby = await b.evaluate(() => window.marks);
  console.log(sites[i], "部屋で", lobby.map(([w, t]) => `${w} ${t}`).join(" / "));
  for (const [w, t] of lobby) all[i].set(`部屋で ${w}`, [...(all[i].get(`部屋で ${w}`) ?? []), t]);
  for (const p of pages) await p.context().close();
  relays?.close();
}
for (const [i, site] of sites.entries()) console.log(`\n${site}\n${[...all[i]].map(([w, list]) => `  ${w}: ${middle(list)} (${list})`).join("\n")}`);
await browser.close();
process.exit(0);

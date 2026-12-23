import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";
const [out, w, h, query, from, to, every = "2"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sounding = from === "sound";
const [sfx = 0.8, music = 0.55] = (process.env.MIX ?? "").split(",").filter(Boolean).map(Number);
const browser = await launch(["--autoplay-policy=no-user-gesture-required"]);
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on("pageerror", (e) => console.log("pageerror", String(e.stack ?? e).slice(0, 500)));
page.on("console", (m) => m.type() === "error" && console.log("error", m.text().slice(0, 300)));
await page.addInitScript(([frames, sounding]) => {
  let s = 0x2f6e2b1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  if (!sounding) return;
  window.AudioContext = class extends OfflineAudioContext {
    constructor() {
      super(2, Math.ceil((frames / 60) * 48000), 48000);
      window.tape = this;
    }
    get state() { return "running"; }
    resume() { return window.rolling ? super.resume() : Promise.resolve(); }
  };
}, [+to, sounding]);
await page.goto(`${process.env.URL ?? "http://localhost:5199/"}?manual&${query}`);
await page.waitForFunction(() => window.orvelka?.match, null, { timeout: 100000 });
if (sounding) {
  const bytes = await page.evaluate(async ([frames, sfx, music]) => {
    const o = window.orvelka;
    o.sound.volume = { sfx, music };
    o.sound.start();
    const mood = `battle${o.match.world.setup.stage}`;
    await o.sound.opened;
    await o.sound.music.prepare(mood);
    o.sound.music.play(mood);
    await new Promise((r) => setTimeout(r, 200));
    window.rolling = true;
    for (let i = 0; i < frames; i++) void window.tape.suspend(i / 60 + 1e-4).then(() => {
      if (o.match) o.drive(1, false);
      return OfflineAudioContext.prototype.resume.call(window.tape);
    });
    const b = await window.tape.startRendering();
    const [l, r] = [b.getChannelData(0), b.getChannelData(1)];
    const pcm = new Int16Array(l.length * 2);
    for (let i = 0; i < l.length; i++) {
      pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767;
      pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767;
    }
    const u = new Uint8Array(pcm.buffer);
    let s = "";
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  }, [+to, sfx, music]);
  writeFileSync(`${out}/sound.pcm`, Buffer.from(bytes, "base64"));
} else {
  const warm = Math.min(+from, 60);
  await page.evaluate((n) => window.orvelka.drive(n, false), +from - warm);
  for (let f = 0; f < warm; f += +every) await page.evaluate((n) => window.orvelka.drive(n), +every);
  for (let f = +from; f < +to; f += +every) {
    await page.evaluate((n) => window.orvelka.drive(n), +every);
    await page.screenshot({ path: `${out}/${String(f / +every).padStart(5, "0")}.jpg`, type: "jpeg", quality: 90, timeout: 100000 });
  }
}
await browser.close();

import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";

const [out, machines, stage = "0", seed = "7", frames = "5400"] = process.argv.slice(2);
const { URL: base = "http://localhost:5199/", DROP = "", MIX = "0.8,0.55" } = process.env;
if (!machines) throw new Error("node tools/bout.mjs <出力先> <機体の番号4つ> <ステージ> <種> <コマ数>。DROP=land,stomp で音を抜き、MIX=0.8,0 で曲を消す。開発サーバーを URL に書く");
mkdirSync(out, { recursive: true });
const browser = await launch(["--autoplay-policy=no-user-gesture-required"]);
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
page.on("pageerror", (e) => console.log(e.stack ?? String(e)));
await page.route("**/bout.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>bout</title>" }));
await page.addInitScript((length) => {
  let s = 0x2f6e2b1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.AudioContext = class extends OfflineAudioContext {
    constructor() {
      super(2, Math.ceil((length / 60) * 48000), 48000);
      window.tape = this;
    }
    get state() { return "running"; }
    resume() { return window.rolling ? super.resume() : Promise.resolve(); }
  };
}, +frames);
await page.goto(`${base}bout.html`);
const got = await page.evaluate(async ({ crew, stage, seed, frames, sfx, music, drop }) => {
  const [{ Sound }, { ST, createWorld }, { stepWorld }, { Cpu }, { threatsTo }] = await Promise.all(["audio/sound", "sim/state", "sim/world", "ai/cpu", "ui/threats"].map((k) => import(`/src/${k}.ts`)));
  const w = createWorld({ stage, seed, slots: crew.map((machine, i) => ({ machine, burst: i % 3 })) });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 4, seed + f.slot));
  const sound = new Sound();
  sound.volume = { sfx, music };
  sound.start();
  await sound.opened;
  await sound.music.prepare(`battle${stage}`);
  sound.music.play(`battle${stage}`);
  const heard = [];
  const { bank } = sound;
  const play = bank.play.bind(bank);
  const bus = sound.bus.bind(sound);
  sound.bus = (p, to, wet) => Object.assign(bus(p, to, wet), { near: to !== sound.field });
  bank.play = (c, name, lane, cue) => {
    const mute = drop.includes(name);
    const v = play(c, name, lane, mute ? { ...cue, gain: 0 } : cue);
    if (v) heard.push([c.currentTime, name, lane.near ?? true]);
    if (v && mute) v.gain.gain.setTargetAtTime = () => v.gain.gain;
    return v;
  };
  const heat = (f) => f.st === ST.dash || f.st === ST.morph || f.act?.glide ? 1 : f.st === ST.jump ? 0.9 : f.st === ST.step ? 0.7 : f.st === ST.ground && Math.hypot(f.vx, f.vz) > 0.3 ? 0.25 : 0;
  await new Promise((r) => setTimeout(r, 200));
  window.rolling = true;
  let now = 0;
  performance.now = () => now;
  for (let i = 0; i < frames; i++) void window.tape.suspend(i / 60 + 1e-4).then(() => {
    now += 1000 / 60;
    stepWorld(w, minds.map((m) => m.think(w)));
    const [me] = w.fighters;
    const foe = w.fighters.find((q) => q.slot === me.target) ?? w.fighters[2];
    sound.battle(w, [{ slot: 0, heading: Math.atan2(foe.x - me.x, foe.z - me.z), bias: 0 }], [threatsTo(w, me)], w.fighters.map((f) => ({ slot: f.slot, heat: heat(f), plant: false, x: f.x, y: f.y, z: f.z })));
    return OfflineAudioContext.prototype.resume.call(window.tape);
  });
  const tape = await window.tape.startRendering();
  const [l, r] = [tape.getChannelData(0), tape.getChannelData(1)];
  const bytes = new Uint8Array(Int16Array.from({ length: l.length * 2 }, (_, i) => Math.max(-1, Math.min(1, (i % 2 ? r : l)[i >> 1])) * 32767).buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { sound: btoa(text), heard };
}, { crew: machines.split(",").map(Number), stage: +stage, seed: +seed, frames: +frames, sfx: +MIX.split(",")[0], music: +MIX.split(",")[1], drop: DROP.split(",").filter(Boolean) });
writeFileSync(`${out}/sound.pcm`, Buffer.from(got.sound, "base64"));
writeFileSync(`${out}/heard.json`, JSON.stringify(got.heard));
console.log(`${out}/sound.pcm ${got.heard.length}音`);
await browser.close();

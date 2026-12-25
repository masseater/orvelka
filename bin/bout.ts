import { mkdirSync, writeFileSync } from "node:fs";
import type { Lane } from "#/audio/index.ts";
import { glowing, launch, steady, taped } from "#/playtest/index.ts";
import type { BurstId } from "#/tuning/index.ts";

const [out, machines, stage = "0", seed = "7", frames = "5400"] = process.argv.slice(2);
const { URL: base = "http://localhost:5199/", DROP = "", MIX = "0.8,0.55" } = process.env;
if (!out || !machines)
  throw new Error(
    "node bin/bout.ts <出力先> <機体の番号4つ> <ステージ> <種> <コマ数>。DROP=land,stomp で音を抜き、MIX=0.8,0 で曲を消す。開発サーバーを URL に書く",
  );
mkdirSync(out, { recursive: true });
const browser = await launch(["--autoplay-policy=no-user-gesture-required"]);
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
page.on("pageerror", (e) => console.log(e.stack ?? String(e)));
await page.route("**/bout.html", (r) =>
  r.fulfill({ contentType: "text/html", body: "<!doctype html><title>bout</title>" }),
);
await page.addInitScript(steady);
await page.addInitScript(glowing);
await page.addInitScript(taped, +frames);
await page.goto(`${base}bout.html`);
const got = await page.evaluate(
  async ({ crew, stage, seed, frames, sfx, music, drop }) => {
    const load = <T>(file: string): Promise<T> => import(`/src/${file}.ts`);
    const [{ Sound }, { ST, createWorld, stepTime }, { stepWorld }, { Cpu }, { Lookout }] =
      await Promise.all([
        load<typeof import("#/audio/index.ts")>("audio/index"),
        load<typeof import("#/sim/index.ts")>("sim/index"),
        load<typeof import("#/sim/index.ts")>("sim/index"),
        load<typeof import("#/ai/index.ts")>("ai/index"),
        load<typeof import("#/threats/index.ts")>("threats/index"),
      ]);
    const w = createWorld({
      stage,
      seed,
      slots: crew.map((machine, i) => ({ machine, burst: (i % 3) as BurstId })),
    });
    const minds = w.fighters.map((f) => new Cpu(f.slot, 4, seed + f.slot));
    const eye = new Lookout();
    const sound = new Sound();
    sound.volume = { sfx, music };
    sound.start();
    await sound.opened;
    const mood = `battle${stage as 0 | 1 | 2}` as const;
    await sound.music.prepare(mood);
    sound.music.play(mood);
    const heard: [at: number, name: string, near: boolean][] = [];
    const { bank } = sound;
    const play = bank.play.bind(bank);
    const bus = sound.bus.bind(sound);
    const far = new WeakSet<AudioNode | Lane>();
    sound.bus = (p, to, wet) => {
      const lane = bus(p, to, wet);
      if (to === sound.field) far.add(lane);
      return lane;
    };
    bank.play = (c, name, lane, cue) => {
      const mute = drop.includes(name);
      const v = play(c, name, lane, mute ? { ...cue, gain: 0 } : cue);
      if (v) heard.push([c.currentTime, name, !far.has(lane)]);
      if (v && mute) v.gain.gain.setTargetAtTime = () => v.gain.gain;
      return v;
    };
    await new Promise((r) => setTimeout(r, 200));
    window.rolling = true;
    let now = 0;
    performance.now = () => now;
    for (let i = 0; i < frames; i++)
      void window.tape.suspend(i / 60 + 1e-4).then(() => {
        now += 1000 / 60;
        stepWorld(
          w,
          minds.map((m) => m.think(w)),
        );
        const me = w.fighters[0]!;
        const foe = w.fighters.find((q) => q.slot === me.target) ?? w.fighters[2]!;
        if (i % 24 === 0 && me.stateFrame >= 6 && (me.state === ST.dash || me.state === ST.rise))
          heard.push([i / 60, "ride", true]);
        sound.battle(
          w,
          [{ slot: 0, heading: Math.atan2(foe.x - me.x, foe.z - me.z), bias: 0 }],
          [eye.list(w, me)],
          w.fighters.map((f) => ({
            slot: f.slot,
            heat: window.heatOf(f, ST, stepTime(f)),
            plant: false,
            shove: 0,
            dock: null,
            x: f.x,
            y: f.y,
            z: f.z,
          })),
        );
        return OfflineAudioContext.prototype.resume.call(window.tape);
      });
    const tape = await window.tape.startRendering();
    const [l, r] = [tape.getChannelData(0), tape.getChannelData(1)];
    const bytes = new Uint8Array(
      Int16Array.from(
        { length: l.length * 2 },
        (_, i) => Math.max(-1, Math.min(1, (i % 2 ? r : l)[i >> 1]!)) * 32767,
      ).buffer,
    );
    let text = "";
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { sound: btoa(text), heard };
  },
  {
    crew: machines.split(",").map(Number),
    stage: +stage,
    seed: +seed,
    frames: +frames,
    sfx: +MIX.split(",")[0]!,
    music: +MIX.split(",")[1]!,
    drop: DROP.split(",").filter(Boolean),
  },
);
writeFileSync(`${out}/sound.pcm`, Buffer.from(got.sound, "base64"));
writeFileSync(`${out}/heard.json`, JSON.stringify(got.heard));
console.log(`${out}/sound.pcm ${got.heard.length}音`);
await browser.close();

import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.ts";
import { steady, taped } from "./tape.ts";

interface Reel {
  out: string;
  size: readonly [width: number, height: number];
  base: string;
  query: string;
  from: number | "sound";
  to: number;
  every: number;
  mix: readonly [sfx: number, music: number];
}

export async function shootReel({
  out,
  size: [width, height],
  base,
  query,
  from,
  to,
  every,
  mix: [sfx, music],
}: Reel): Promise<void> {
  mkdirSync(out, { recursive: true });
  const browser = await launch(["--autoplay-policy=no-user-gesture-required"]);
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.log("pageerror", String(e.stack ?? e).slice(0, 500)));
  page.on("console", (m) => m.type() === "error" && console.log("error", m.text().slice(0, 300)));
  await page.addInitScript(steady);
  if (from === "sound") await page.addInitScript(taped, to);
  await page.goto(`${base}?manual&${query}`);
  await page.waitForFunction(() => window.orvelka?.match, null, { timeout: 100000 });
  if (from === "sound") {
    const bytes = await page.evaluate(
      async ({ frames, sfx, music }) => {
        const o = window.orvelka;
        o.sound.volume = { sfx, music };
        o.sound.start();
        const mood = `battle${o.match!.world.setup.stage as 0 | 1 | 2}` as const;
        await o.sound.opened;
        await o.sound.music.prepare(mood);
        o.sound.music.play(mood);
        await new Promise((r) => setTimeout(r, 200));
        window.rolling = true;
        for (let i = 0; i < frames; i++)
          void window.tape.suspend(i / 60 + 1e-4).then(() => {
            if (o.match) o.drive(1, false);
            return OfflineAudioContext.prototype.resume.call(window.tape);
          });
        const b = await window.tape.startRendering();
        const [l, r] = [b.getChannelData(0), b.getChannelData(1)];
        const pcm = new Int16Array(l.length * 2);
        for (let i = 0; i < l.length; i++) {
          pcm[i * 2] = Math.max(-1, Math.min(1, l[i]!)) * 32767;
          pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i]!)) * 32767;
        }
        const u = new Uint8Array(pcm.buffer);
        let s = "";
        for (let i = 0; i < u.length; i += 32768)
          s += String.fromCharCode(...u.subarray(i, i + 32768));
        return btoa(s);
      },
      { frames: to, sfx, music },
    );
    writeFileSync(`${out}/sound.pcm`, Buffer.from(bytes, "base64"));
  } else {
    const warm = Math.min(from, 60);
    await page.evaluate((n) => window.orvelka.drive(n, false), from - warm);
    for (let f = 0; f < warm; f += every)
      await page.evaluate((n) => window.orvelka.drive(n), every);
    for (let f = from; f < to; f += every) {
      await page.evaluate((n) => window.orvelka.drive(n), every);
      await page.screenshot({
        path: `${out}/${String(f / every).padStart(5, "0")}.jpg`,
        type: "jpeg",
        quality: 90,
        timeout: 100000,
      });
    }
  }
  await browser.close();
}

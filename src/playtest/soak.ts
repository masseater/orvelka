import type { CDPSession } from "playwright-core";
import { launch } from "./browser.ts";
import { URL } from "./driver.ts";

declare global {
  interface Window {
    live: AudioContext & { tap: AnalyserNode };
    log: [at: number, level: number, clock: number, fighting: boolean, music: number][];
  }
}

const LIMIT = { capacity: 0.5, drift: 0.12, quiet: 0.02, rest: 0.1, nodes: 400 };
export async function soak(seconds: number, query: string): Promise<boolean> {
  const browser = await launch(["--autoplay-policy=no-user-gesture-required"]);
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const faults: string[] = [];
  page.on("pageerror", (e) => faults.push(String(e.stack ?? e).slice(0, 400)));
  page.on("console", (m) => m.type() === "error" && faults.push(m.text().slice(0, 300)));
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const wires = new Map<string, Set<string>>();
  let id = "";
  cdp.on("WebAudio.contextCreated", (e) => {
    if (e.context.contextType === "realtime") id = e.context.contextId;
  });
  cdp.on("WebAudio.nodesConnected", (e) =>
    wires.set(e.sourceId, (wires.get(e.sourceId) ?? new Set()).add(e.destinationId)),
  );
  cdp.on("WebAudio.nodesDisconnected", (e) => {
    if (e.destinationId) wires.get(e.sourceId)?.delete(e.destinationId);
    if (!e.destinationId || !wires.get(e.sourceId)?.size) wires.delete(e.sourceId);
  });
  await cdp.send("WebAudio.enable");
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      readonly tap: AnalyserNode;

      constructor(o?: AudioContextOptions) {
        super(o);
        window.live = this;
        this.tap = this.createAnalyser();
        this.tap.fftSize = 2048;
      }
    };
    const link: (this: AudioNode, to: AudioNode | AudioParam, ...rest: number[]) => AudioNode =
      Object.getOwnPropertyDescriptor(AudioNode.prototype, "connect")!.value;
    AudioNode.prototype.connect = function (
      this: AudioNode,
      to: AudioNode | AudioParam,
      ...rest: number[]
    ) {
      if (window.live && to === window.live.destination) link.call(this, window.live.tap);
      return link.call(this, to, ...rest);
    } as typeof AudioNode.prototype.connect;
  });
  await page.goto(`${URL}?manual&${query}`);
  await page.waitForFunction(() => window.orvelka?.match, null, { timeout: 110000 });
  await page.evaluate(async () => {
    const o = window.orvelka;
    o.sound.start();
    await o.sound.opened;
    const mood = `battle${o.match!.world.setup.stage as 0 | 1 | 2}` as const;
    await o.sound.music.prepare(mood);
    o.sound.music.play(mood);
    await new Promise((r) => setTimeout(r, 500));
    const buf = new Float32Array(2048);
    const ear = window.live.createAnalyser();
    ear.fftSize = 2048;
    o.sound.music.master.connect(ear);
    const level = (tap: AnalyserNode): number => {
      tap.getFloatTimeDomainData(buf);
      let s = 0;
      for (const v of buf) s += v * v;
      return 10 * Math.log10(s / 2048 + 1e-12);
    };
    const from = performance.now();
    const base = window.live.currentTime;
    let ticks = 0;
    window.log = [];
    setInterval(() => {
      const now = performance.now();
      while (ticks < ((now - from) / 1000) * 60) {
        if (o.match?.ended) o.shell.play(o.match.cfg);
        else if (o.match) o.drive(1, false);
        ticks++;
        if (performance.now() - now > 60) break;
      }
    }, 16);
    setInterval(() => {
      window.log.push([
        performance.now() - from,
        level(window.live.tap),
        window.live.currentTime - base,
        o.match?.view.staging?.phase === "play" && !o.match.world.over,
        level(ear),
      ]);
    }, 40);
  });
  let failed = false;
  for (let t = 0; t < seconds; t += 10) {
    await page.waitForTimeout(10000);
    const { realtimeData: r } = await cdp.send("WebAudio.getRealtimeData", { contextId: id });
    const log = await page.evaluate(() => window.log.splice(0));
    const last = log.at(-1)!;
    const row = {
      秒: t + 10,
      負荷: +r.renderCapacity.toFixed(3),
      時計の遅れ: +(last[0] / 1000 - last[2]).toFixed(3),
      無音: +(log.filter((x) => x[1] < -60).length / log.length).toFixed(3),
      曲の無音: +(log.filter((x) => x[4] < -60 && x[3]).length / log.length).toFixed(3),
      最小dB: +Math.min(...log.map((x) => x[1])).toFixed(1),
      部品: wires.size,
      戦闘: +(log.filter((x) => x[3]).length / log.length).toFixed(2),
    };
    const bad =
      row.負荷 > LIMIT.capacity ||
      Math.abs(row.時計の遅れ) > LIMIT.drift ||
      row.無音 > LIMIT.quiet ||
      row.曲の無音 > LIMIT.rest ||
      row.部品 > LIMIT.nodes;
    failed ||= bad;
    console.log(bad ? "✕" : "○", JSON.stringify(row));
  }
  for (const f of faults) console.log("例外", f);
  await browser.close();
  return !failed && !faults.length;
}

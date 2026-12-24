import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [name, base, out = "real"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PORT = 4455;
const KINDS = {
  safari: { run: ["safaridriver", "-p", PORT], caps: { browserName: "safari" } },
  firefox: { run: ["geckodriver", "--port", PORT], caps: { browserName: "firefox", "moz:firefoxOptions": { prefs: JSON.parse(process.env.PREFS ?? "{}"), ...(process.env.BINARY ? { binary: process.env.BINARY } : {}) } } },
  chrome: { run: ["chromedriver", `--port=${PORT}`], caps: { browserName: "chrome", "goog:chromeOptions": { args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist", ...(process.env.ARGS ?? "").split(",").filter(Boolean)], ...(process.env.BINARY ? { binary: process.env.BINARY } : {}) } } },
};
const kind = KINDS[name];
const driver = spawn(process.env.DRIVER ?? kind.run[0], kind.run.slice(1).map(String), { stdio: ["ignore", "inherit", "inherit"] });
const nap = (ms) => new Promise((go) => setTimeout(go, ms));
const root = `http://127.0.0.1:${PORT}`;
const call = async (method, path, body) => {
  const r = await fetch(root + path, { method, headers: { "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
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
const { sessionId, capabilities } = await call("POST", "/session", { capabilities: { alwaysMatch: kind.caps } });
const at = `/session/${sessionId}`;
await call("POST", `${at}/timeouts`, { script: 280_000, pageLoad: 280_000 });
await call("POST", `${at}/window/rect`, { width: +(process.env.SIZE ?? "1440x900").split("x")[0], height: +(process.env.SIZE ?? "1440x900").split("x")[1] }).catch((e) => console.log("窓", e.message));
const run = async (f, ...args) => {
  const r = await call("POST", `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1]; Promise.resolve((${f})(...[...arguments].slice(0, -1))).then((ok) => done({ ok }), (e) => done({ bad: String(e && e.stack || e) }));`, args });
  if (r?.bad) throw new Error(r.bad.slice(0, 600));
  return r?.ok;
};
const shot = async (file) => {
  writeFileSync(`${out}/${name}-${file}.png`, Buffer.from(await call("GET", `${at}/screenshot`), "base64"));
  if (process.platform === "darwin") {
    try {
      execFileSync("screencapture", ["-x", `${out}/${name}-${file}-desk.png`], { timeout: 20_000 });
    } catch (e) {
      console.log("画面の写し", String(e.message).slice(0, 200));
    }
  }
  const world = await run(async () => {
    const from = [...document.querySelectorAll("canvas")].filter((c) => c.width > 300 && getComputedStyle(c).display !== "none").sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!from) return null;
    const to = document.createElement("canvas");
    to.width = 960;
    to.height = Math.round((960 * from.height) / from.width);
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(() => {
      to.getContext("2d").drawImage(from, 0, 0, to.width, to.height);
      go();
    })));
    return to.toDataURL("image/png").split(",")[1];
  }).catch((e) => console.log("canvas の写し", String(e.message).slice(0, 200)));
  if (world) writeFileSync(`${out}/${name}-${file}-world.png`, Buffer.from(world, "base64"));
};
const key = (value) => call("POST", `${at}/actions`, { actions: [{ type: "key", id: "k", actions: [{ type: "keyDown", value }, { type: "pause", duration: 120 }, { type: "keyUp", value }] }] });
const until = async (f, ms, what) => {
  const from = Date.now();
  for (;;) {
    const v = await run(f);
    if (v) return v;
    if (Date.now() - from > ms) throw new Error(`${what}: ${ms}ms 待っても来ない`);
    await nap(500);
  }
};
const listen = () => {
  if (window.faults) return;
  window.faults = [];
  addEventListener("error", (e) => faults.push(String(e.error?.stack ?? e.message).slice(0, 300)));
  addEventListener("unhandledrejection", (e) => faults.push(String(e.reason?.stack ?? e.reason).slice(0, 300)));
  for (const k of ["error", "warn"]) {
    const old = console[k];
    console[k] = (...a) => {
      faults.push(`${k} ${a.map((x) => String(x?.stack ?? x)).join(" ").slice(0, 300)}`);
      old.apply(console, a);
    };
  }
};
const say = (what, v) => console.log(`■ ${name} ${what} ${JSON.stringify(v)}`);
const step = async (what, f) => {
  try {
    const v = await f();
    if (v !== undefined) say(what, v);
  } catch (e) {
    say(`${what} 失敗`, String(e.message ?? e).slice(0, 700));
    await shot(`bad-${what}`).catch(() => undefined);
  }
};

say("版", [capabilities.browserName, capabilities.browserVersion, capabilities.platformName]);
await call("POST", `${at}/url`, { url: base });
await run(listen);
await step("機械", () => run(async () => {
  const a = await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" });
  return { gpu: !!navigator.gpu, info: a ? [a.info?.vendor, a.info?.architecture, a.info?.description] : null, limits: a ? [a.limits.maxTextureDimension2D, a.limits.maxSampledTexturesPerShaderStage, a.limits.maxVertexAttributes, a.limits.maxInterStageShaderVariables] : null, size: [innerWidth, innerHeight, devicePixelRatio] };
}));
await step("開くまで", () => run(async () => {
  const mark = async (ok) => {
    while (!ok()) await new Promise((go) => setTimeout(go, 20));
    return Math.round(performance.now());
  };
  const script = await mark(() => !!window.orvelka || !!document.querySelector(".fatal"));
  const paint = performance.getEntriesByType("paint").map((e) => [e.name, Math.round(e.startTime)]);
  const bytes = performance.getEntriesByType("resource").reduce((s, e) => s + (e.transferSize || 0), 0);
  return { 起動: script, 描いた: paint, 届いたMB: Math.round(bytes / 1e5) / 10, 数: performance.getEntriesByType("resource").length };
}));
await step("題名", async () => {
  const from = Date.now();
  await until(() => !!window.orvelka || !!document.querySelector(".fatal"), 600_000, "起動");
  await nap(4000);
  await shot("1-title");
  return { 秒: Math.round((Date.now() - from) / 1000), text: await run(() => document.querySelector("#ui").innerText.slice(0, 120)), 描画: await run(() => {
    const b = window.orvelka?.shell?.renderer?.backend;
    return b ? { WebGPU: !!b.isWebGPUBackend, WebGL: !!b.isWebGLBackend } : null;
  }) };
});
await step("メニュー", async () => {
  for (let k = 0; k < 20 && !(await run(() => !!window.orvelka.sheet)); k++) {
    await key("\uE007");
    await nap(1000);
  }
  await nap(2500);
  await shot("2-menu");
  return run(() => ({ 題: window.orvelka.sheet?.spec.title, 音: window.orvelka.sound.ctx?.state ?? null, 字: getComputedStyle(document.querySelector("#ui")).fontFamily.slice(0, 80) }));
});
await step("音の束", () => run(async () => {
  const names = performance.getEntriesByType("resource").map((e) => e.name);
  const find = (n) => names.find((u) => new RegExp(`/${n.replace(".", "(-[\\w-]+)?\\.")}$`).test(u));
  for (let k = 0; k < 120 && !(find("sfx.mp3") && find("sfx.json") && find("cues.json") && find("music.json")); k++) await new Promise((go) => setTimeout(go, 500));
  const all = performance.getEntriesByType("resource").map((e) => e.name);
  const got = (n) => all.find((u) => new RegExp(`/${n.replace(".", "(-[\\w-]+)?\\.")}$`).test(u));
  const load = async (n) => (await fetch(got(n))).arrayBuffer();
  const RATE = 48000;
  const open = async (n) => new OfflineAudioContext(2, 1, RATE).decodeAudioData(await load(n));
  const slip = (tape, mark) => {
    const d = tape.getChannelData(0);
    let top = 0;
    let at = 0;
    for (let i = 0; i < 0.2 * RATE; i++) if (Math.abs(d[i]) > top) {
      top = Math.abs(d[i]);
      at = i;
    }
    return [at - Math.round(mark * RATE), Math.round(top * 1000) / 1000];
  };
  const db = (d, a, b) => {
    let s = 0;
    for (let i = Math.max(0, a); i < b; i++) s += d[i] * d[i];
    return Math.round(100 * Math.log10(s / Math.max(1, b - a) + 1e-10)) / 10;
  };
  const report = {};
  for (const n of ["cues", "sfx"]) {
    const sheet = JSON.parse(new TextDecoder().decode(await load(`${n}.json`)));
    const from = performance.now();
    const tape = await open(`${n}.mp3`);
    const [late, top] = slip(tape, sheet.mark);
    const d = tape.getChannelData(0);
    const rows = {};
    for (const [k, list] of Object.entries(sheet.sounds)) rows[k] = list.map(([a, dur]) => {
      const s = Math.round(a * RATE) + late;
      const e = s + Math.round(dur * RATE);
      return [db(d, s - 960, s - 96), db(d, s, s + 240), db(d, s + 240, s + 960), db(d, s + 960, s + 4800), db(d, e, e + 960)];
    });
    report[n] = { late, top, 秒: tape.duration, rate: tape.sampleRate, ch: tape.numberOfChannels, ms: Math.round(performance.now() - from), rows };
  }
  const score = JSON.parse(new TextDecoder().decode(await load("music.json")));
  report.music = {};
  for (const [k, t] of Object.entries(score)) {
    if (!got(`${k}.mp3`)) continue;
    const tape = await open(`${k}.mp3`);
    const [late, top] = slip(tape, t.mark);
    const d = tape.getChannelData(0);
    const seam = t.loop ? (() => {
      const a = Math.round(t.loop[0] * RATE) + late;
      const b = Math.round(t.loop[1] * RATE) + late;
      let s = 0;
      let p = 0;
      for (let i = -1024; i < 0; i++) {
        s += (d[a + i] - d[b + i]) ** 2;
        p += d[b + i] ** 2;
      }
      return [b < d.length, Math.round(100 * Math.log10((s + 1e-9) / (p + 1e-9))) / 10, Math.round(Math.abs(d[a] - d[b - 1]) * 1e4) / 1e4];
    })() : null;
    report.music[k] = { late, top, 秒: tape.duration, seam };
  }
  return report;
}).then((r) => {
  writeFileSync(`${out}/${name}-tape.json`, JSON.stringify(r));
  return { cues: [r.cues.late, r.cues.top, r.cues.秒, r.cues.ms], sfx: [r.sfx.late, r.sfx.top, r.sfx.秒, r.sfx.ms], music: r.music };
}));
await step("手違い", () => run(() => window.faults));
await call("POST", `${at}/url`, { url: `${base}?auto=tag&seed=7&cpu=1` });
await run(listen);
await step("試合", async () => {
  await until(() => !!window.orvelka?.match || !!document.querySelector(".fatal"), 600_000, "試合");
  await run(() => {
    const log = (window.gaps = { open: 0, n: 0, long: [], sum: 0 });
    let last = performance.now();
    const tick = (now) => {
      if (!log.open && !document.querySelector(".load")) log.open = Math.round(performance.now());
      if (log.open) {
        log.n++;
        log.sum += now - last;
        if (now - last > 45) log.long.push([Math.round(now - log.open), Math.round(now - last)]);
      }
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await key("\uE00D");
  await until(() => !document.querySelector(".load"), 600_000, "幕");
  await nap(20000);
  await shot("3-match");
  const v = await run(async () => {
    const { sound, match } = window.orvelka;
    const c = sound.ctx;
    const ear = c?.createAnalyser();
    if (ear) sound.music.master.connect(ear);
    const t0 = performance.now();
    const w0 = match.world.frame ?? match.world.t ?? 0;
    const c0 = c?.currentTime ?? 0;
    let n = 0;
    let worst = 0;
    let last = t0;
    const buf = new Float32Array(2048);
    let quiet = 0;
    let probes = 0;
    await new Promise((go) => {
      const tick = (now) => {
        n++;
        worst = Math.max(worst, now - last);
        last = now;
        if (ear) {
          ear.getFloatTimeDomainData(buf);
          let s = 0;
          for (const x of buf) s += x * x;
          probes++;
          if (s / 2048 < 1e-7) quiet++;
        }
        if (now - t0 > 12000) go();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const ms = performance.now() - t0;
    return { fps: Math.round((n * 10000) / ms) / 10, 最長: Math.round(worst), 進んだコマ: (match.world.frame ?? match.world.t ?? 0) - w0, 音: c?.state ?? null, 音の時計: c ? Math.round(((c.currentTime - c0) * 1000 / ms) * 1000) / 1000 : null, 曲が無音の割合: probes ? Math.round((quiet / probes) * 1000) / 1000 : null, 大きさ: [...document.querySelectorAll("canvas")].map((x) => `${x.width}x${x.height}`).slice(0, 3) };
  });
  await nap(1500);
  await shot("4-match");
  return v;
});
await step("引っかかり", () => run(() => ({ 幕が開いたのは: gaps.open, コマ: gaps.n, 平均ms: Math.round((gaps.sum / gaps.n) * 10) / 10, 長いコマ: gaps.long.slice(0, 40) })));
await step("試合の手違い", () => run(() => window.faults));
await call("DELETE", at).catch(() => undefined);
driver.kill();
process.exit(0);

import { writeFileSync } from "node:fs";
import type { Page } from "playwright-core";
import { tellBins } from "./bins.ts";
import { tellFrames } from "./frames.ts";
import { enter } from "./house.ts";
import { tellLate } from "./late.ts";
import { tellCosts } from "./costs.ts";
import { tellStalls } from "./stalls.ts";

const [root, out, mode = "plain", loads = "2", each = "150"] = process.argv.slice(2) as [
  string,
  string,
  string?,
  string?,
  string?,
];
const { QUERY = "auto=endless&seed=11", SAVE } = process.env;
const { browser, page, home, leave } = await enter(root, out);
await page.addInitScript(
  (save: string) => {
    if (!localStorage.getItem("orvelka.save.v1")) localStorage.setItem("orvelka.save.v1", save);
  },
  SAVE ?? JSON.stringify({ settings: { quality: "mid", scale: 0 } }),
);
await page.addInitScript(() => {
  interface Made {
    at: number;
    ms: number;
    what: string;
    size: string;
    from: string;
  }
  const w = window as unknown as {
    made: Made[];
    begun: number[];
    late: [number, number][];
    armed: boolean;
    orvelka?: { match: object | null };
  };
  w.made = [];
  w.begun = [];
  w.late = [];
  const wrap = (proto: object | undefined, name: string, size: (d: never) => string): void => {
    if (!proto) return;
    const own = (proto as Record<string, (...a: unknown[]) => unknown>)[name]!;
    (proto as Record<string, unknown>)[name] = function (this: unknown, ...a: unknown[]) {
      const at = performance.now();
      const got = own.apply(this, a);
      if (w.armed)
        w.made.push({
          at,
          ms: performance.now() - at,
          what: name,
          size: size(a[0] as never),
          from: (new Error().stack ?? "")
            .split("\n")
            .slice(2)
            .map((l) => l.trim().split(" ")[1] ?? "")
            .filter((l) => l && !l.startsWith("http"))
            .slice(0, 14)
            .join("<"),
        });
      return got;
    };
  };
  const device = window.GPUDevice?.prototype;
  wrap(device, "createRenderPipeline", (d: GPURenderPipelineDescriptor) => d.label ?? "");
  wrap(device, "createRenderPipelineAsync", (d: GPURenderPipelineDescriptor) => d.label ?? "");
  wrap(device, "createComputePipeline", (d: GPUComputePipelineDescriptor) => d.label ?? "");
  wrap(device, "createShaderModule", (d: GPUShaderModuleDescriptor) => `${d.code.length}`);
  wrap(
    device,
    "createTexture",
    (d: GPUTextureDescriptor) => `${d.label ?? ""} ${JSON.stringify(d.size)} ${d.format}`,
  );
  wrap(device, "createBuffer", (d: GPUBufferDescriptor) => `${d.label ?? ""} ${d.size}`);
  const decode: (this: BaseAudioContext, bytes: ArrayBuffer) => Promise<AudioBuffer> =
    Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, "decodeAudioData")!.value;
  BaseAudioContext.prototype.decodeAudioData = function (
    this: BaseAudioContext,
    bytes: ArrayBuffer,
  ) {
    const at = performance.now();
    const size = `${bytes.byteLength}`;
    const got = decode.call(this, bytes);
    void got.then(() => {
      if (w.armed)
        w.made.push({ at, ms: performance.now() - at, what: "decodeAudioData", size, from: "" });
    });
    return got;
  };
  let last = 0;
  let was: object | null = null;
  const look = (now: number): void => {
    requestAnimationFrame(look);
    const at = performance.now();
    const { match = null } = w.orvelka ?? {};
    if (match !== was) {
      was = match;
      w.begun.push(at);
      performance.mark("orvelka-begun");
      w.armed = !!match;
    }
    if (match && now - last > 25) {
      w.late.push([at, now - last]);
      performance.mark(
        `orvelka-late ${(now - last).toFixed(1)} ${(at - w.begun.at(-1)!).toFixed(0)}`,
      );
    }
    last = now;
  };
  requestAnimationFrame(look);
});

const CATEGORIES: Record<string, string[]> = {
  trace: ["blink.user_timing", "devtools.timeline", "v8", "disabled-by-default-v8.gc"],
  stall: [
    "blink.user_timing",
    "toplevel",
    "gpu",
    "viz",
    "skia",
    "skia.gpu",
    "skia.shaders",
    "disabled-by-default-skia.gpu",
    "disabled-by-default-skia.shaders",
    "gpu.dawn",
    "disabled-by-default-gpu.dawn",
    "disabled-by-default-gpu.graphite.dawn",
    "devtools.timeline",
  ],
  late: ["blink.user_timing", "gpu.dawn"],
};

async function begin(p: Page, k: number): Promise<void> {
  const from = Date.now();
  await p.goto(`${home}?${QUERY}`);
  await p.waitForFunction(() => window.orvelka?.match && !document.querySelector(".load"));
  console.log(new Date().toISOString(), `${k + 1}回目 幕まで ${Date.now() - from}ms`);
}

for (let k = 0; k < Number(loads); k++) {
  if (mode === "late") {
    await browser.startTracing(page, {
      path: `${out}/trace${k}.json`,
      categories: CATEGORIES[mode]!,
    });
    await begin(page, k);
    await page.waitForTimeout(Number(each) * 1000);
    await browser.stopTracing();
    tellLate(`${out}/trace${k}.json`);
  } else if (mode in CATEGORIES) {
    const starting = begin(page, k);
    await page.waitForFunction(() => document.querySelector(".load"), null, { polling: 50 });
    await starting;
    await browser.startTracing(page, {
      path: `${out}/trace${k}.json`,
      categories: CATEGORIES[mode]!,
    });
    await page.waitForTimeout(Number(each) * 1000);
    await browser.stopTracing();
    (mode === "trace" ? tellCosts : tellStalls)(`${out}/trace${k}.json`);
  } else {
    await begin(page, k);
    await page.waitForTimeout(Number(each) * 1000);
  }
  const { made, begun, late } = (await page.evaluate(() => {
    const w = window as unknown as Record<"made" | "begun" | "late", never>;
    return { made: w.made, begun: w.begun, late: w.late };
  })) as {
    made: { at: number; ms: number; what: string; size: string; from: string }[];
    begun: number[];
    late: [number, number][];
  };
  writeFileSync(`${out}/made${k}.json`, JSON.stringify({ made, begun, late }));
  const since = (at: number): string => {
    const i = begun.findLastIndex((b) => b <= at);
    return `${i + 1}試合目 ${((at - (begun[i] ?? 0)) / 1000).toFixed(2)}秒`;
  };
  console.log(`== ${k + 1}回目 試合の途中で作った物 ${made.length}`);
  const rows = Map.groupBy(
    made,
    (m) => `${m.what} ${m.size.replace(/\d{3,}/g, "#")} ${m.from.slice(0, 260)}`,
  );
  for (const [key, l] of [...rows]
    .sort((a, b) => b[1].reduce((s, m) => s + m.ms, 0) - a[1].reduce((s, m) => s + m.ms, 0))
    .slice(0, 45))
    console.log(
      `${l.length}回 計${l.reduce((s, m) => s + m.ms, 0).toFixed(1)}ms 最大${Math.max(...l.map((m) => m.ms)).toFixed(1)}ms 初回 ${since(l[0]!.at)} 最後 ${since(l.at(-1)!.at)} | ${key}`,
    );
  console.log(
    `== ${k + 1}回目 25ms 超え ${late.length}: ${late.map(([at, ms]) => `${since(at)} ${ms.toFixed(0)}ms`).join("、")}`,
  );
}
if (!(mode in CATEGORIES)) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(2000);
  const pages = await page.evaluate(async () =>
    JSON.stringify(await window.orvelka.shell.logbook.pages()),
  );
  writeFileSync(`${out}/pages.json`, pages);
  await tellBins(pages);
  await tellFrames(pages);
}
await leave();

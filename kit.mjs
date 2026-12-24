import { mkdirSync } from "node:fs";
import { webkit } from "playwright";
const GAME = process.env.GAME ?? "https://masseater.github.io/orvelka/";
mkdirSync("shots", { recursive: true });
const browser = await webkit.launch();
console.log("■ 版", browser.version(), process.platform);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const faults = [];
page.on("pageerror", (e) => faults.push(`page ${String(e.stack ?? e).slice(0, 400)}`));
page.on("console", (m) => ["error", "warning"].includes(m.type()) && faults.push(`${m.type()} ${m.text().slice(0, 400)}`));
const step = async (what, f) => {
  try {
    console.log("■", what, JSON.stringify(await f()));
  } catch (e) {
    console.log("■", what, "失敗", String(e.message ?? e).slice(0, 500));
  }
  await page.screenshot({ path: `shots/kit-${process.platform}-${what}.png`, timeout: 60_000 }).catch((e) => console.log("写し", String(e.message).slice(0, 200)));
  console.log("  手違い", JSON.stringify(faults.splice(0)));
};
const drawn = () => {
  const { shell } = window.orvelka;
  const b = shell.renderer.backend;
  return { WebGPU: !!b.isWebGPUBackend, WebGL: !!b.isWebGLBackend, 題: document.querySelector("#ui h1")?.textContent };
};
await step("title", async () => {
  await page.goto(GAME, { waitUntil: "commit" });
  await page.waitForFunction(() => window.orvelka && !document.querySelector("#boot"), null, { timeout: 240_000 });
  await page.waitForTimeout(9000);
  return page.evaluate(drawn);
});
await step("menu", async () => {
  await page.keyboard.press("KeyZ", { delay: 120 });
  await page.waitForTimeout(6000);
  return page.evaluate(drawn);
});
await step("match", async () => {
  await page.goto(`${GAME}?auto=tag&seed=7&cpu=1`, { waitUntil: "commit" });
  await page.waitForFunction(() => window.orvelka?.match && !window.orvelka.shell.loading, null, { timeout: 280_000 });
  await page.waitForTimeout(15000);
  return page.evaluate(async () => {
    const w = window.orvelka.match.world;
    const [from, t] = [w.frame, performance.now()];
    let n = 0;
    while (performance.now() - t < 8000) {
      await new Promise((go) => requestAnimationFrame(go));
      n++;
    }
    return { fps: Math.round((n / (performance.now() - t)) * 10000) / 10, 進んだコマ: w.frame - from, canvas: [...document.querySelectorAll("canvas")].map((c) => `${c.className} ${c.width}x${c.height}`) };
  });
});
await browser.close();
process.exit(0);

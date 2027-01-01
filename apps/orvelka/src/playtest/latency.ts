import { writeFileSync } from "node:fs";
import { launch } from "./browser.ts";
import { URL } from "./driver.ts";

const CASES: readonly [string, string[]][] = [
  ["歩く", ["KeyD"]],
  ["ジャンプ", ["Space"]],
  ["射撃", ["KeyJ"]],
  ["格闘", ["KeyK"]],
  ["狙う敵の変更", ["KeyL"]],
  ["サブ射撃", ["KeyU"]],
];
export async function measureLatency(out?: string): Promise<void> {
  const browser = await launch(["--force-color-profile=srgb"]);
  const shots = async (keys: readonly string[]): Promise<string[]> => {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    await page.addInitScript(() => {
      let s = 7;
      Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
      performance.now = () => 1000;
    });
    await page.goto(`${URL}?manual&auto=tag&seed=4&me=0&short`);
    await page.waitForFunction(() => window.orvelka?.match, null, { timeout: 60000 });
    await page.evaluate(() => window.orvelka.drive(90));
    for (const k of keys) await page.keyboard.down(k);
    const frames: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.orvelka.drive(1));
      frames.push(
        (
          await page.screenshot({ clip: { x: 0, y: 0, width: 480, height: 270 }, timeout: 90000 })
        ).toString("base64"),
      );
    }
    await page.close();
    return frames;
  };
  const jobs = [[], [], ...CASES.map(([, k]) => k)];
  const done: string[][] = [];
  await Promise.all(
    [0, 1, 2].map(async (lane) => {
      for (let i = lane; i < jobs.length; i += 3) done[i] = await shots(jobs[i]!);
    }),
  );
  const [still, again, ...rows] = done as [string[], string[], ...string[][]];
  if (still.some((f, i) => f !== again[i]))
    throw new Error("入力なしの2回の画面が一致しないため測れない");
  const report = CASES.map(([name], i) => ({
    input: name,
    frames: rows[i]!.findIndex((f, k) => f !== still[k]) + 1,
  }));
  console.table(report);
  if (out) writeFileSync(out, JSON.stringify(report, null, 1));
  await browser.close();
}

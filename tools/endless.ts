import type { Page } from "playwright-core";
import type { Series } from "../src/app/series.ts";
import { type Tab, must } from "./driver.ts";

type Tester = Tab & { settle: () => Promise<void> };

interface Kit {
  audit: () => string[];
  sizes: readonly (readonly [number, number])[];
  broad: string;
  textOf: (page: Page, act: () => Promise<unknown>) => Promise<string>;
}

const ONE_NIGHT = 1000;
const LONG_AGO = -1e9;

export async function endless(t: Tester, { audit, sizes, broad, textOf }: Kit): Promise<string> {
  const { page } = t;
  const held = (): Promise<[number, number]> => page.evaluate((): [number, number] => {
    window.orvelka.drive(2);
    return window.gpuHeld?.() ?? [0, 0];
  });
  const logged = (): Promise<number> => page.evaluate(() => window.orvelka.shell.logbook.endless);
  const finish = (): Promise<number[]> => page.evaluate(() => {
    const { match, drive } = window.orvelka;
    while (!match!.ended) drive(1, false);
    return [match!.cfg.setup.seed, match!.ended.frames, match!.ended.winner];
  });

  await t.press("KeyZ");
  await page.evaluate(() => Object.assign(window.orvelka.shell.form, { oneA: 0, oneB: 1, twoA: 2, twoB: 3, site: 0 }));
  await t.choose("ムゲンCPUセン");
  await t.choose("ハジメル");
  const shown: number[][] = [];
  const kept: [number, number][] = [];
  for (let i = 0; i < 3; i++) {
    await t.inMatch("battle");
    kept.push(await held());
    must(/^\d+試合$/.test(await page.evaluate(() => document.querySelector(".booth output")!.textContent)), "続けた試合の数が画面に無い");
    if (i === 2) await page.evaluate((then: number) => void (window.orvelka.shell["wakeLock"]["touchedAt"] = then), LONG_AGO);
    shown.push(await finish());
  }
  must(kept[1]![0] === kept[2]![0] && Math.abs(kept[1]![1] - kept[2]![1]) < 8, `試合が替わるたびに GPU の持ち物が増える ${JSON.stringify(kept)}`);
  await t.expect("ムゲンCPUセン", "だれも触らないまま試合が終わったあと");
  await t.until((n: number) => window.orvelka.shell.logbook.endless > n, await logged());
  await t.press("Enter");
  await t.inMatch("battle");

  await t.press("Escape");
  await t.choose("編成を変える");
  await t.arrive("ムゲンCPUセン");
  const machines: number = await page.evaluate(() => {
    const { form, menu } = window.orvelka.shell;
    Object.assign(form, { oneA: -1, oneB: -1, twoA: -1, twoB: -1, site: -1 });
    return menu.spec!.rows[0]!.table!.columns.flat().filter((v) => v >= 0).length;
  });
  await t.choose("ハジメル");
  await t.inMatch("battle");
  await t.until((n: number) => window.orvelka.shell.endless!.score.flown.size === n, machines);
  await t.press("Escape");
  await page.evaluate((times: number) => {
    const { endless: run, menu } = window.orvelka.shell;
    const { score } = run!;
    score.bouts *= times;
    score.squads = [score.squads[0] * times, score.squads[1] * times];
    for (const m of score.flown.values()) Object.assign(m, { bouts: m.bouts * times, wins: m.wins * times });
    menu.refresh();
  }, ONE_NIGHT);
  const bad: string[] = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const font of [broad, ""]) {
      await page.evaluate((name: string) => document.documentElement.style.setProperty("--body", name), font);
      await t.settle();
      bad.push(...(await page.evaluate(audit)).map((b) => `${width}x${height}${font && "（全角幅の字）"}: ${b}`));
    }
  }
  must(!bad.length, bad.slice(0, 12).join("\n"));

  await t.choose("やめて");
  await t.arrive("メニュー");
  await page.waitForFunction(() => !window.orvelka.shell.endless);
  await page.reload();
  await t.until(() => window.orvelka);
  await t.press("KeyZ");
  await t.choose("リプレイ");
  const runs = JSON.parse(await textOf(page, () => t.choose("対戦ログを書き出す"))) as Series[];
  const count = runs.reduce((n, r) => n + r.bouts.length, 0);
  must(runs.length === 2 && count === (await logged()), `${await logged()}試合のはずが、書き出したのは ${runs.map((r) => r.bouts.length).join("＋")}試合`);
  const ends = new Map(runs[0]!.bouts.map(([, seed, , , frames, winner]) => [seed, [seed, frames, winner].join()]));
  for (const s of shown) must(ends.get(s[0]!) === s.join(), `画面では ${s.join()} の試合が、記録では ${ends.get(s[0]!)}`);
  return `${shown.length}試合を続けて映し、同じ番号の記録と結果が一致。だれも触らなくても進み、${count}試合を読み直しても残す`;
}

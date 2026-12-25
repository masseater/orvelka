import type { Page } from "playwright-core";
import { playMatch } from "#/ai/index.ts";
import { unpacked, type Drawing, type PackedTable } from "#/frames/index.server.ts";
import { UNFINISHED, boutSetup, type Series } from "#/records/index.server.ts";
import { must, type Tab } from "./driver.ts";

type Tester = Tab & { settle: () => Promise<void> };

interface Kit {
  audit: () => string[];
  sizes: readonly (readonly [number, number])[];
  broad: string;
  textOf: (page: Page, act: () => Promise<unknown>) => Promise<string>;
}

const NIGHT = 1000;

function lookAway(): boolean {
  document.hasFocus = () => false;
  dispatchEvent(new Event("blur"));
  for (const value of [true, false]) {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    document.dispatchEvent(new Event("visibilitychange"));
  }
  const { match, shell } = window.orvelka;
  return !match!.paused && !shell.menu.spec;
}

export async function endless(t: Tester, { audit, sizes, broad, textOf }: Kit): Promise<string> {
  const { page } = t;
  const watch = async (): Promise<[number, number]> => {
    await t.inMatch("battle");
    const held = await page.evaluate((): [number, number] => {
      window.orvelka.drive(2);
      return window.gpuHeld?.() ?? [0, 0];
    });
    await t.until(() => window.orvelka.match!.frames!.sheet().table.gpu[0]);
    return held;
  };
  const finish = (): Promise<number[]> =>
    page.evaluate(() => {
      const { match, drive } = window.orvelka;
      while (!match!.ended) drive(1, false);
      return [match!.cfg.setup.seed, match!.ended.frames, match!.ended.winner];
    });

  await t.press("KeyZ");
  await page.evaluate(() =>
    Object.assign(window.orvelka.shell.form, { oneA: 0, oneB: 1, twoA: 2, twoB: 3, site: 0 }),
  );
  await t.choose("ムゲンCPUセン");
  await t.choose("ハジメル");
  const shown: number[][] = [];
  const kept: [number, number][] = [];
  for (let i = 0; i < 3; i++) {
    kept.push(await watch());
    must(
      (await page.evaluate(() => document.querySelector(".booth output")!.textContent)).startsWith(
        `${i}試合`,
      ),
      "続けた試合の数が画面に無い",
    );
    must(await page.evaluate(lookAway), "ほかの窓を見ると止まる");
    shown.push(await finish());
  }
  must(
    kept[1]![0] === kept[2]![0] && Math.abs(kept[1]![1] - kept[2]![1]) < 8,
    `試合が替わるたびに GPU の持ち物が増える ${JSON.stringify(kept)}`,
  );
  await watch();

  await t.press("Escape");
  await t.choose("編成を変える");
  await t.arrive("ムゲンCPUセン");
  const machines: number[] = await page.evaluate(() => {
    const { form, menu } = window.orvelka.shell;
    Object.assign(form, { oneA: -1, oneB: -1, twoA: -1, twoB: -1, site: -1 });
    return menu.spec!.rows[0]!.table!.columns.flat().filter((v) => v >= 0);
  });
  await t.choose("ハジメル");
  await watch();
  await t.press("Escape");
  const real = await page.evaluateHandle(
    ([all, many]) => {
      const { endless: run, menu } = window.orvelka.shell;
      const { score, load } = run!;
      Object.assign(run!, {
        score: {
          bouts: 4 * many,
          squads: [2 * many, many],
          flown: new Map(all.map((m) => [m, { bouts: many, wins: many * 0.6 }])),
        },
      });
      for (let i = 0; i < 60; i++) {
        load.pass(400);
        load.spend("gpu", 999);
        load.spend("cpu", 999);
      }
      menu.refresh();
      return score;
    },
    [machines, NIGHT] as const,
  );
  const bad: string[] = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const font of [broad, ""]) {
      await page.evaluate(
        (name: string) => document.documentElement.style.setProperty("--body", name),
        font,
      );
      await t.settle();
      bad.push(
        ...(await page.evaluate(audit)).map(
          (b) => `${width}x${height}${font && "（全角幅の字）"}: ${b}`,
        ),
      );
    }
  }
  must(!bad.length, bad.slice(0, 12).join("\n"));
  await page.evaluate(
    (score) => void Object.assign(window.orvelka.shell.endless!, { score }),
    real,
  );

  await t.choose("やめて");
  await t.arrive("メニュー");
  await page.waitForFunction(() => !window.orvelka.shell.endless);
  await page.reload();
  await t.until(() => window.orvelka);
  await t.press("KeyZ");
  await t.choose("リプレイ");
  const pages = JSON.parse(await textOf(page, () => t.choose("対戦ログを書き出す"))) as (
    | Series
    | Drawing<PackedTable>
  )[];
  const [first, second, ...more] = pages.filter((p) => "bouts" in p);
  must(second && !more.length, `始めたのは2回なのに、${pages.length}件`);
  const ends = first!.bouts.map(([, seed, , , frames, winner]) => [seed, frames, winner]);
  must(
    ends.length === 4 &&
      ends[3]![2] === UNFINISHED &&
      ends.slice(0, 3).join(";") === shown.join(";"),
    `画面では ${shown.join(" / ")}、記録では ${ends.join(" / ")}`,
  );
  const { frames, winner } = playMatch(boutSetup(first!.bouts[0]!), first!.levels);
  must([frames, winner].join() === shown[0]!.slice(1).join(), `計算し直すと ${frames},${winner}`);
  const drawn = await Promise.all(pages.filter((p) => "table" in p).map(unpacked));
  must(
    drawn.length === 5 &&
      drawn.every((d) => d.rows > 0 && d.table.js.every((v) => v) && d.table.gpu.every((v) => v)),
    `描いたコマの記録が ${drawn.map((d) => `${d.at} ${d.from} ${d.rows}行 GPU ${d.table.gpu.join()}`).join(" / ")}`,
  );
  return `${shown.length}試合を続けて映し、だれも触らなくても次へ進んだ。記録は、結果も、計算し直した結果も画面と同じで、描いたコマの GPU の時間も残る`;
}

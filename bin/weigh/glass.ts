import { enter } from "./house.ts";

interface Glassy {
  arena: { mirror?: { pools: readonly unknown[] } };
  viewers: { pipe: { render(): void } }[];
}
interface Gpu {
  domElement: HTMLCanvasElement;
  backend: { device: { queue: { onSubmittedWorkDone(): Promise<void> } } };
}

const [root, out, stages = "0,1,2", beats = "420,900,1500,2100,2700,3300", ends = "10,60,112,220"] =
  process.argv.slice(2) as [string, string, string?, string?, string?];
const MOMENTS = [
  ...beats.split(",").map((n) => ({ at: Number(n), over: false })),
  ...ends.split(",").map((n) => ({ at: Number(n), over: true })),
];
const { page, home, leave } = await enter(root, out, true);
await page.addInitScript(() => {
  localStorage.setItem(
    "orvelka.save.v1",
    JSON.stringify({ settings: { quality: "mid", scale: 1 } }),
  );
});
console.log("場面                 全体    CPU側  鏡なし   鏡の分 | 画素");
const sums = [false, true].map((over) => ({ over, on: 0, js: 0, n: 0 }));
for (const stage of stages.split(",")) {
  await page.goto(`${home}?manual&auto=tag&seed=11&stage=${stage}&cpu=1`);
  await page.waitForFunction(() => window.orvelka?.shell);
  for (let i = 0; i < 1200; i++) {
    const ready = await page.evaluate(async () => {
      const { orvelka } = window;
      orvelka.drive(1);
      await new Promise((r) => setTimeout(r, 40));
      return !!orvelka.match && !document.querySelector(".load");
    });
    if (ready) break;
  }
  for (const { at, over } of MOMENTS) {
    const told = await page.evaluate(
      async ({ at, over }) => {
        const { orvelka } = window;
        const world = orvelka.match!.world as unknown as { frame: number; over: number };
        for (let i = 0; i < 24000 && (over ? world.over : world.frame) < at; i++) {
          orvelka.drive(1, false);
          if (i % 60 === 59) await new Promise((r) => setTimeout(r));
        }
        orvelka.drive(2);
        const { match, shell } = orvelka;
        const { renderer } = shell as unknown as { renderer: Gpu };
        const view = match!.view as unknown as Glassy;
        const { mirror } = view.arena;
        const { pipe } = view.viewers[0]!;
        const { queue } = renderer.backend.device;
        const pools = mirror?.pools ?? [];
        const tally: { on: number[]; off: number[]; js: number[] } = { on: [], off: [], js: [] };
        const once = async (on: boolean): Promise<number> => {
          if (mirror) mirror.pools = on ? pools : [];
          const from = performance.now();
          pipe.render();
          tally.js.push(performance.now() - from);
          await queue.onSubmittedWorkDone();
          return performance.now() - from;
        };
        for (let i = 0; i < 90; i++) {
          const on = i % 2 === 0;
          const ms = await once(on);
          if (i >= 20) tally[on ? "on" : "off"].push(ms);
        }
        if (mirror) mirror.pools = pools;
        const mid = (l: number[]): number => l.toSorted((a, b) => a - b)[l.length >> 1]!;
        const { width, height } = renderer.domElement;
        return {
          frame: world.frame,
          on: mid(tally.on),
          off: mid(tally.off),
          js: mid(tally.js),
          size: `${width}x${height}`,
        };
      },
      { at, over },
    );
    const { on, off, js, size, frame } = told;
    const sum = sums.find((s) => s.over === over)!;
    sum.on += on;
    sum.js += js;
    sum.n++;
    console.log(
      `${`ステージ${stage} ${over ? `決着+${at}` : ""}(${frame})`.padEnd(18)} ${on.toFixed(1).padStart(7)}ms ${js.toFixed(1).padStart(6)}ms ${off.toFixed(1).padStart(6)}ms ${(on - off).toFixed(1).padStart(5)}ms | ${size}`,
    );
    await page.screenshot({ path: `${out}/s${stage}-${over ? "over" : ""}${at}.png` });
  }
}
for (const { over, on, js, n } of sums)
  console.log(
    `平均 ${over ? "決着" : "試合"} 全体${(on / n).toFixed(2)}ms CPU側${(js / n).toFixed(2)}ms`,
  );
await leave();

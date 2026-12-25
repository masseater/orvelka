import { enter } from "./house.ts";

interface Glassy {
  arena: { mirror?: { pools: readonly unknown[] } };
  viewers: { pipe: { render(): void } }[];
}
interface Gpu {
  info: { render: { drawCalls: number; triangles: number } };
  domElement: HTMLCanvasElement;
  backend: { device: { queue: { onSubmittedWorkDone(): Promise<void> } } };
}

const [root, out, stages = "0,1,2", beats = "420,1200,2100,3000"] = process.argv.slice(2) as [
  string,
  string,
  string?,
  string?,
];
const { page, home, leave } = await enter(root, out, true);
await page.addInitScript(() => {
  localStorage.setItem(
    "orvelka.save.v1",
    JSON.stringify({ settings: { quality: "mid", scale: 1 } }),
  );
});
console.log("場面                 全体    CPU側  鏡なし   鏡の分 | 画素 描画回数 三角形");
const sums = { on: 0, js: 0, n: 0 };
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
  let was = 0;
  for (const beat of beats.split(",").map(Number)) {
    const told = await page.evaluate(async (steps) => {
      const { orvelka } = window;
      for (let i = 0; i < steps; i++) {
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
      const { drawCalls, triangles } = renderer.info.render;
      return {
        on: mid(tally.on),
        off: mid(tally.off),
        js: mid(tally.js),
        size: `${width}x${height} ${drawCalls} ${Math.round(triangles / 1000)}k`,
      };
    }, beat - was);
    was = beat;
    const { on, off, js, size } = told;
    sums.on += on;
    sums.js += js;
    sums.n++;
    console.log(
      `${`ステージ${stage} ${beat}コマ`.padEnd(18)} ${on.toFixed(1).padStart(7)}ms ${js.toFixed(1).padStart(6)}ms ${off.toFixed(1).padStart(6)}ms ${(on - off).toFixed(1).padStart(5)}ms | ${size}`,
    );
    await page.screenshot({ path: `${out}/s${stage}-${beat}.png` });
  }
}
console.log(`平均 全体${(sums.on / sums.n).toFixed(2)}ms CPU側${(sums.js / sums.n).toFixed(2)}ms`);
await leave();

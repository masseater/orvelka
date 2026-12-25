import { enter } from "./house.ts";

interface Glassy {
  arena: { mirror?: { pools: readonly unknown[] } };
  viewers: { pipe: { render(): void } }[];
}
interface Gpu {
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
console.log("場面                 映り込みあり  なし   差   | 画素");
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
      const once = async (on: boolean): Promise<number> => {
        if (mirror) mirror.pools = on ? pools : [];
        const from = performance.now();
        pipe.render();
        await queue.onSubmittedWorkDone();
        return performance.now() - from;
      };
      const tally: { on: number[]; off: number[] } = { on: [], off: [] };
      for (let i = 0; i < 90; i++) {
        const on = i % 2 === 0;
        const ms = await once(on);
        if (i >= 20) tally[on ? "on" : "off"].push(ms);
      }
      if (mirror) mirror.pools = pools;
      const mid = (l: number[]): number => l.toSorted((a, b) => a - b)[l.length >> 1]!;
      const { width, height } = renderer.domElement;
      return { on: mid(tally.on), off: mid(tally.off), size: `${width}x${height}` };
    }, beat - was);
    was = beat;
    const { on, off, size } = told;
    console.log(
      `${`ステージ${stage} ${beat}コマ`.padEnd(18)} ${on.toFixed(1).padStart(7)}ms ${off.toFixed(1).padStart(6)}ms ${(on - off).toFixed(1).padStart(5)}ms | ${size}`,
    );
    await page.screenshot({ path: `${out}/s${stage}-${beat}.png` });
  }
}
await leave();

import { enter, type House } from "./house.ts";

interface Gpu {
  domElement: HTMLCanvasElement;
  updateFrame(): void;
  info: { render: { drawCalls: number; triangles: number } };
  backend: { device: { queue: { onSubmittedWorkDone(): Promise<void> } } };
}
interface Told {
  beat: number;
  frame: number;
  over: boolean;
  play: number;
  js: number;
  still: number;
  draws: number;
  tris: number;
  size: string;
}

const [now, was, out, stages = "0,1,2", chunks = "28"] = process.argv.slice(2) as [
  string,
  string,
  string,
  string?,
  string?,
];
const [LEAP, SHOWN, STILL] = [90, 30, 12];
const SIDES = [
  ["今", now],
  ["前", was],
] as const;
const mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / l.length;
const at = (l: readonly number[], k: number): number =>
  l.toSorted((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))]!;

const houses: House[] = [];
for (const [, root] of SIDES) {
  const house = await enter(root, out, true);
  await house.page.addInitScript(() => {
    localStorage.setItem(
      "orvelka.save.v1",
      JSON.stringify({ settings: { quality: "mid", scale: 1 } }),
    );
  });
  houses.push(house);
}

async function begin({ page, home }: House, stage: string): Promise<void> {
  for (let tries = 0; ; tries++) {
    await page.goto(`${home}?manual&auto=tag&seed=11&stage=${stage}&cpu=1`);
    const up = await page
      .waitForFunction(() => window.orvelka?.shell, undefined, { timeout: 60_000 })
      .catch((e: unknown) => {
        if (tries > 2) throw e;
        return null;
      });
    if (up) break;
  }
  for (let i = 0; i < 1200; i++) {
    const ready = await page.evaluate(async () => {
      const { orvelka } = window;
      orvelka.drive(1);
      await new Promise((r) => setTimeout(r, 40));
      return !!orvelka.match && !document.querySelector(".load");
    });
    if (ready) return;
  }
}

const train = ({ page }: House): Promise<Omit<Told, "beat">> =>
  page.evaluate(
    async ([leap, shown, still]) => {
      const { orvelka } = window;
      const { match, shell } = orvelka;
      const world = match!.world as unknown as { frame: number; over: number };
      const { renderer } = shell as unknown as { renderer: Gpu };
      const { pipe } = (match!.view as unknown as { viewers: { pipe: { render(): void } }[] })
        .viewers[0]!;
      const { queue } = renderer.backend.device;
      orvelka.drive(leap!, false);
      let made = { draws: 0, tris: 0 };
      const spent = async (n: number, draw: () => void): Promise<[all: number, js: number]> => {
        draw();
        await queue.onSubmittedWorkDone();
        const from = performance.now();
        for (let i = 0; i < n; i++) {
          renderer.updateFrame();
          draw();
        }
        const js = performance.now() - from;
        const { drawCalls, triangles } = renderer.info.render;
        made = { draws: drawCalls, tris: triangles };
        await queue.onSubmittedWorkDone();
        return [(performance.now() - from) / n, js / n];
      };
      const [play, js] = await spent(shown!, () => orvelka.drive(1));
      const [same] = await spent(still!, () => pipe.render());
      const { width, height } = renderer.domElement;
      return {
        frame: world.frame,
        over: !!world.over,
        play,
        js,
        still: same,
        ...made,
        size: `${width}x${height}`,
      };
    },
    [LEAP, SHOWN, STILL],
  );

const all = SIDES.map(() => [] as (Told & { stage: string })[]);
for (const stage of stages.split(",")) {
  await Promise.all(houses.map((h) => begin(h, stage)));
  for (let n = 0; n < Number(chunks); n++)
    for (const side of n % 2 ? [1, 0] : [0, 1]) {
      const told = await train(houses[side]!);
      if (!told.over) all[side]!.push({ ...told, beat: (n + 1) * (LEAP + SHOWN), stage });
    }
  for (const [side, [name]] of SIDES.entries())
    await houses[side]!.page.screenshot({ path: `${out}/${name}-${stage}.png` });
}
const line = (name: string, l: readonly Told[]): string =>
  `${name} ${String(l.length).padStart(3)}回 | 遊ぶ 平均${mean(l.map((t) => t.play)).toFixed(2)} 中央${at(
    l.map((t) => t.play),
    0.5,
  ).toFixed(2)} 95%${at(
    l.map((t) => t.play),
    0.95,
  ).toFixed(2)} | JS ${mean(l.map((t) => t.js)).toFixed(2)} | 絵だけ 平均${mean(
    l.map((t) => t.still),
  ).toFixed(2)} 中央${at(
    l.map((t) => t.still),
    0.5,
  ).toFixed(2)} 95%${at(
    l.map((t) => t.still),
    0.95,
  ).toFixed(
    2,
  )} | 描画${mean(l.map((t) => t.draws)).toFixed(0)} 三角${(mean(l.map((t) => t.tris)) / 1000).toFixed(0)}k ${l[0]?.size}`;
for (const stage of stages.split(","))
  for (const [side, [name]] of SIDES.entries())
    console.log(
      line(
        `ステージ${stage} ${name}`,
        all[side]!.filter((t) => t.stage === stage),
      ),
    );
for (const [side, [name]] of SIDES.entries()) console.log(line(`全部 ${name}`, all[side]!));
console.log("今の版で重い所");
for (const t of all[0]!.toSorted((a, b) => b.still - a.still).slice(0, 8))
  console.log(
    `ステージ${t.stage} 始まりから${t.beat}(試合${t.frame})コマ 絵だけ${t.still.toFixed(2)} 遊ぶ${t.play.toFixed(2)} JS${t.js.toFixed(2)} 描画${t.draws} 三角${(t.tris / 1000).toFixed(0)}k`,
  );
console.log("並び(絵だけ、今/前)");
for (const stage of stages.split(",")) {
  const [a, b] = all.map((l) => l.filter((t) => t.stage === stage));
  console.log(
    `ステージ${stage} ${a!.map((t, i) => `${t.still.toFixed(1)}/${b![i]?.still.toFixed(1) ?? "-"}`).join(" ")}`,
  );
}
await houses[0]!.browser.close();
await houses[1]!.leave();

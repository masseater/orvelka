import { mkdirSync } from "node:fs";
import { launch } from "./browser.ts";
import { serve } from "./serve.ts";

interface Shooting {
  out: string;
  width: number;
  height: number;
  ratio: number;
  items: readonly string[];
  pages: number;
}

export async function shootBench({
  out,
  width,
  height,
  ratio,
  items,
  pages,
}: Shooting): Promise<void> {
  mkdirSync(out, { recursive: true });
  const [browser, server] = await Promise.all([launch(), serve()]);
  const one = async (item: string): Promise<void> => {
    const [name, q] = item.split("@") as [string, string];
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: ratio,
    });
    page.on(
      "console",
      (m) =>
        ["error", "warning"].includes(m.type()) &&
        console.log(name, m.type(), m.text().slice(0, 400)),
    );
    page.on("pageerror", (e) => console.log(name, "pageerror", String(e).slice(0, 400)));
    await page.goto(`${server.url}bench.html?${q}`);
    await page
      .waitForFunction(() => window.benchReady, null, { timeout: 150000 })
      .catch((e) => console.log(name, String(e).slice(0, 200)));
    await page.waitForTimeout(300);
    const views = await page.evaluate(() => window.benchViews ?? 0);
    if (!views)
      await (
        /mode=(strip|reel|bouts|cue|arms|sight|plant)/.test(q)
          ? page.locator("canvas").first()
          : page
      ).screenshot({ path: `${out}/${name}.png`, timeout: 110000 });
    for (let i = 0; i < views; i++) {
      await page.evaluate((k) => window.benchView!(k), i);
      await page.waitForTimeout(60);
      await page.screenshot({ path: `${out}/${name}${i}.png`, timeout: 110000 });
    }
    const info = await page.evaluate(() => window.benchInfo ?? null);
    if (info) console.log(name, JSON.stringify(info));
    await page.close();
  };
  const queue = items.slice();
  await Promise.all(
    Array.from({ length: pages }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) await one(item);
    }),
  );
  await browser.close();
  await server.close();
}

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { bytesOf } from "#/base64.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { launch } from "./browser.ts";
import { serve } from "./serve.ts";

const PAGES = 2;
const BROWS = new URL("../faces/brows.json", import.meta.url);

export async function drawFaces(asked: readonly string[], out: string): Promise<void> {
  const machines = MACHINES.map((m) => m.id);
  const known = [...machines, ...STAGES.map((_, i) => `stage${i}`)];
  const strange = asked.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const queue = (asked.length ? asked : known).flatMap((name) =>
    machines.includes(name) ? [name, `${name}.turned`, `${name}.bust`] : [name],
  );
  const brows = JSON.parse(readFileSync(BROWS, "utf8")) as Record<string, readonly number[]>;
  mkdirSync(out, { recursive: true });
  const [browser, server] = await Promise.all([launch(), serve()]);
  const sit = async (): Promise<void> => {
    const page = await browser.newPage();
    page.on("console", (m) => m.type() === "error" && console.log(m.text()));
    page.on("pageerror", (e) => console.log(String(e)));
    await page.goto(`${server.url}bench.html?mode=portrait`);
    await page.waitForFunction(() => window.benchReady, null, { timeout: 150000 });
    for (let name = queue.shift(); name; name = queue.shift()) {
      const { file, brow } = await page.evaluate((n) => window.benchPicture!(n), name);
      const picture = bytesOf(file);
      writeFileSync(`${out}${name}.webp`, picture);
      if (machines.includes(name) && brow)
        brows[name] = brow.map((part) => Math.round(part * 1000) / 1000);
      console.log(name, `${Math.round(picture.length / 1000)} KB`);
    }
  };
  await Promise.all(Array.from({ length: PAGES }, sit));
  writeFileSync(BROWS, `${JSON.stringify(brows, null, 2)}\n`);
  await browser.close();
  await server.close();
}

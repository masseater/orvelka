import { launch } from "./browser.mjs";
const [out, w, h, query, ...steps] = process.argv.slice(2);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 500)));
page.on("pageerror", (e) => console.log("pageerror", String(e.stack ?? e).slice(0, 700)));
await page.goto(`${process.env.URL ?? "http://localhost:5199/"}${query}`);
await page.waitForFunction(() => window.orvelka, null, { timeout: 60000 }).catch((e) => console.log(String(e).slice(0, 200)));
for (const s of steps) {
  const [k, v] = s.split("=");
  if (/^\d+$/.test(k)) await page.evaluate((n) => window.orvelka.drive(n), +k);
  else if (k === "shot") await page.screenshot({ path: `${out}/${v}.png` });
  else if (k === "wait") await page.waitForTimeout(+v);
  else if (k === "until") await page.waitForFunction(v, null, { timeout: 100000 }).catch((e) => console.log(v, String(e).slice(0, 150)));
  else if (k === "eval") console.log(await page.evaluate(v));
  else if (k === "down") await page.keyboard.down(v);
  else if (k === "up") await page.keyboard.up(v);
  else {
    const go = () => query.includes("manual") ? page.evaluate(() => window.orvelka.drive(3)) : page.waitForTimeout(90);
    await page.keyboard.down(k);
    await go();
    await page.keyboard.up(k);
    await go();
  }
}
await browser.close();

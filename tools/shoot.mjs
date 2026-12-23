import { launch } from "./browser.mjs";
const [out, w, h, dpr, ...qs] = process.argv.slice(2);
const browser = await launch();
const one = async (item) => {
  const [name, q] = item.split("@");
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 400)));
  page.on("pageerror", (e) => console.log(name, "pageerror", String(e).slice(0, 400)));
  await page.goto(`http://localhost:5199/bench.html?${q}`);
  await page.waitForFunction(() => window.benchReady, null, { timeout: 60000 }).catch((e) => console.log(name, String(e).slice(0, 200)));
  await page.waitForTimeout(300);
  await (q.includes("mode=strip") ? page.locator("canvas").first() : page).screenshot({ path: `${out}/${name}.png`, timeout: 110000 });
  const info = await page.evaluate(() => window.benchInfo ?? null);
  if (info) console.log(name, JSON.stringify(info));
  await page.close();
};
const queue = qs.slice();
await Promise.all([0, 1].map(async () => {
  while (queue.length) await one(queue.shift());
}));
await browser.close();

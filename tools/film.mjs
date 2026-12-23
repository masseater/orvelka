import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";
const [out, w, h, query, from, every, count, keys = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [browser, server] = await Promise.all([launch(), serve()]);
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log("pageerror", String(e.stack ?? e).slice(0, 500)));
await page.goto(`${server.url}?manual&${query}`);
await page.waitForFunction(() => window.orvelka?.match, null, { timeout: 60000 });
const plan = keys ? keys.split(";").map((k) => k.split(":")) : [];
let at = 0;
const log = [];
const go = async (to) => {
  while (at < to) {
    const next = Math.min(to, ...plan.map((k) => +k[0]).filter((t) => t > at));
    for (const [t, k, up] of plan) if (+t === at) await page.keyboard[up ? "up" : "down"](k);
    await page.evaluate((n) => window.orvelka.drive(n), next - at);
    at = next;
  }
};
await go(+from);
for (let i = 0; i < +count; i++) {
  await go(+from + i * +every);
  await page.screenshot({ path: `${out}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 88 });
  log.push(await page.evaluate(() => {
    const m = window.orvelka.match;
    return { frame: m.world.frame, words: m.words?.length, f: m.world.fighters.map((f) => ({ slot: f.slot, st: f.st, mk: f.mk, hp: f.hp, boost: Math.round(f.boost), x: Math.round(f.x), y: Math.round(f.y), z: Math.round(f.z), ex: Math.round(f.ex) })) };
  }));
  writeFileSync(`${out}/log.json`, JSON.stringify(log));
}
await browser.close();
await server.close();
process.exit(0);

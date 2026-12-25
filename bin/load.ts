import { createServer } from "vite-plus";
import { launch, portOf } from "#/playtest/index.ts";

const [dir, ...queries] = process.argv.slice(2);
const [browser, server] = await Promise.all([
  launch(),
  createServer({
    root: dir,
    logLevel: "error",
    server: { port: 0, host: "127.0.0.1", hmr: false, watch: null },
  }),
]);
await server.listen();
const base = `http://127.0.0.1:${portOf(server)}/`;
for (const query of queries) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log(String(e).slice(0, 400)));
  page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 400)));
  await page.goto(`${base}bench.html?mode=load&${query}`);
  await page.waitForFunction(() => window.benchReady, null, { timeout: 280000 });
  console.log(
    query,
    JSON.stringify(await page.evaluate(() => window.benchInfo ?? window.benchReady)),
  );
  await page.close();
}
await browser.close();
await server.close();
process.exit(0);

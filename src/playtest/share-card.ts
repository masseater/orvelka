import { launch } from "./browser.ts";
import { serve } from "./serve.ts";

export async function drawShareCard(out: string, lines: readonly string[]): Promise<void> {
  const [browser, server] = await Promise.all([launch(), serve()]);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const query = new URLSearchParams([["mode", "card"], ...lines.map((line) => ["line", line])]);
  await page.goto(`${server.url}bench.html?${query}`);
  await page.waitForFunction(() => window.benchReady, null, { timeout: 150000 });
  await page.screenshot({ path: out, type: "jpeg", quality: 88 });
  await browser.close();
  await server.close();
}

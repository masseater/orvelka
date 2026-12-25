import { launch } from "./browser.ts";
import { open } from "./driver.ts";

export async function drawShareCard(out: string, line: string): Promise<void> {
  const browser = await launch();
  const { page } = await open(browser, { size: [1200, 630], query: "?manual&seed=11" });
  await page.waitForFunction(() => window.orvelka.shell.room, null, { timeout: 240000 });
  await page.evaluate(async (text) => {
    await window.orvelka.shell.room!.ready;
    document.querySelector(".title header b")!.textContent = text;
    await document.fonts.ready;
    window.orvelka.drive(90, false);
    for (const a of document.getAnimations()) a.finish();
    window.orvelka.drive(2);
  }, line);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: out, type: "jpeg", quality: 88 });
  await browser.close();
}

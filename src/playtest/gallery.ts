import type { Page } from "playwright-core";
import { launch } from "./browser.ts";
import { serve } from "./serve.ts";

type Picture = Awaited<ReturnType<NonNullable<Window["benchPicture"]>>>;

interface GalleryOptions {
  mode: string;
  items: readonly string[];
  pages: number;
  onPicture: (name: string, picture: Picture) => void;
  after?: (page: Page) => Promise<void>;
}

export async function runGallery({
  mode,
  items,
  pages,
  onPicture,
  after,
}: GalleryOptions): Promise<void> {
  const queue = items.slice();
  const [browser, server] = await Promise.all([launch(), serve()]);
  const opened: Page[] = [];
  const open = async (): Promise<Page> => {
    const page = await browser.newPage();
    page.on("console", (m) => m.type() === "error" && console.log(m.text()));
    page.on("pageerror", (e) => console.log(String(e)));
    await page.goto(`${server.url}bench.html?mode=${mode}`);
    await page.waitForFunction(() => window.benchReady, null, { timeout: 150000 });
    return page;
  };
  try {
    const workers = Math.max(1, Math.min(pages, queue.length || 1));
    await Promise.all(
      Array.from({ length: workers }, async () => {
        const page = await open();
        opened.push(page);
        for (let name = queue.shift(); name; name = queue.shift()) {
          const picture = await page.evaluate((n) => window.benchPicture!(n), name);
          onPicture(name, picture);
        }
      }),
    );
    if (after && opened[0]) await after(opened[0]);
  } finally {
    await browser.close();
    await server.close();
  }
}

import { createReadStream, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import type { Browser, BrowserType, Page } from "playwright-core";

const { CHANNEL, SIZE = "1920x1080", ARGS } = process.env;
const { chromium } = createRequire("/")("playwright") as { chromium: BrowserType };
const KIND: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
};

export interface House {
  browser: Browser;
  page: Page;
  home: string;
  leave: () => Promise<never>;
}

export async function enter(root: string, out: string, fixed = !CHANNEL): Promise<House> {
  mkdirSync(out, { recursive: true });
  const server = createServer((q, r) => {
    const { pathname } = new URL(q.url!, "http://x");
    const path = join(root, normalize(decodeURIComponent(pathname)).replace(/\/$/, "/index.html"));
    try {
      const { size } = statSync(path);
      r.writeHead(200, {
        "content-type": KIND[extname(path)] ?? "application/octet-stream",
        "content-length": size,
        "cache-control": "max-age=600",
      });
      createReadStream(path).pipe(r);
    } catch {
      r.writeHead(404).end();
    }
  });
  await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
  const { port } = server.address() as { port: number };
  const [width, height] = SIZE.split("x").map(Number) as [number, number];
  const browser = await chromium.launch({
    ...(CHANNEL ? { channel: CHANNEL } : {}),
    headless: !CHANNEL,
    args: [
      "--enable-unsafe-webgpu",
      "--ignore-gpu-blocklist",
      "--autoplay-policy=no-user-gesture-required",
      `--window-size=${width},${height}`,
      "--window-position=0,0",
      ...(ARGS?.split(" ") ?? []),
    ],
  });
  const page = await (
    await browser.newContext({ viewport: fixed ? { width, height } : null })
  ).newPage();
  page.on("pageerror", (e) => console.log("例外", String(e.stack ?? e).slice(0, 600)));
  page.setDefaultTimeout(600_000);
  return {
    browser,
    page,
    home: `http://127.0.0.1:${port}/`,
    leave: async () => {
      await browser.close();
      server.close();
      process.exit(0);
    },
  };
}

export async function settle(root: string, out: string): Promise<House> {
  const house = await enter(root, out, true);
  await house.page.addInitScript(() => {
    localStorage.setItem(
      "orvelka.save.v1",
      JSON.stringify({ settings: { quality: "mid", scale: 1 } }),
    );
  });
  return house;
}

export async function begin({ page, home }: House, stage: string): Promise<void> {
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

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

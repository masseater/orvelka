import { cpSync, mkdtempSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { build, createServer, preview, type ViteDevServer } from "vite-plus";

const root = new URL("../../", import.meta.url).pathname;

export interface Served {
  url: string;
  close: () => Promise<void>;
}

export const portOf = (server: ViteDevServer): number =>
  (server.httpServer!.address() as AddressInfo).port;

export async function serve(host = "127.0.0.1"): Promise<Served> {
  if (process.env.URL) return { url: process.env.URL, close: async () => {} };
  const s = await createServer({
    root,
    logLevel: "error",
    server: { port: 0, host, hmr: false, watch: null },
  });
  await s.listen();
  return {
    url: `http://${host === "127.0.0.1" ? host : "localhost"}:${portOf(s)}/`,
    close: () => s.close(),
  };
}

export async function site(): Promise<Served & { publish: (rev: number) => Promise<void> }> {
  const outDir = mkdtempSync(`${tmpdir()}/site`);
  const s = await preview({
    root,
    appType: "mpa",
    logLevel: "error",
    build: { outDir },
    preview: { port: 0, host: "127.0.0.1" },
  });
  return {
    url: s.resolvedUrls!.local[0]!,
    publish: async (rev) => {
      const built = mkdtempSync(`${tmpdir()}/built`);
      process.env.NODE_ENV = "production";
      await build({
        root,
        logLevel: "error",
        define: { __ROOM_REV__: String(rev) },
        build: { outDir: built },
      });
      cpSync(built, outDir, { recursive: true });
    },
    close: () => s.close(),
  };
}

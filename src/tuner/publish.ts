import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite-plus";
import { STAGES } from "#/tuning/index.ts";

const output = {
  entryFileNames: "[name].js",
  chunkFileNames: "[name].js",
  assetFileNames: "[name][extname]",
};
export const PAGES = ["tuner", "rhythm", "bullet"] as const;
const HEARD = /^(sfx|more|cues)\b/;
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

export async function publish(page: (typeof PAGES)[number], out: string): Promise<void> {
  await build({
    base: "./",
    publicDir: false,
    build: {
      target: "esnext",
      outDir: out,
      emptyOutDir: true,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 3000,
      rollupOptions: { input: `${page}.html`, output },
    },
    worker: { format: "es", rollupOptions: { output } },
  });
  for (const f of readdirSync(out)) {
    const spare =
      ELSEWHERE.some((id) => f.startsWith(id)) ||
      (/\.(mp3|json|jpg)$/.test(f) && !(page === "rhythm" && HEARD.test(f)));
    if (f.endsWith(".bin") && !spare)
      writeFileSync(`${out}/${f}.txt`, readFileSync(`${out}/${f}`).toString("base64"));
    if (spare || f.endsWith(".bin")) rmSync(`${out}/${f}`);
  }
  renameSync(`${out}/${page}.html`, `${out}/index.html`);
}

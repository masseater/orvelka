import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite-plus";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const PAGE = "tuner.html";
const output = {
  entryFileNames: "[name].js",
  chunkFileNames: "[name].js",
  assetFileNames: "[name][extname]",
};
const HEARD = /^(sfx|more|cues)\b/;
const HEAVY = /\.(mp3|json|jpg)$/;
const UNSHOWN = [
  ...STAGES.flatMap(({ id }, i) => [`stage${i}.webp`, ...(i ? [`${id}.`] : [])]),
  ...MACHINES.flatMap(({ id }) => [`${id}.webp`, `${id}.bust.webp`]),
];

export async function publish(out: string): Promise<void> {
  if (!out) throw new Error("node bin/tuner.ts <書き出し先>");
  await build({
    base: "./",
    publicDir: false,
    build: {
      target: "esnext",
      outDir: out,
      emptyOutDir: true,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 3000,
      rollupOptions: { input: PAGE, output },
    },
    worker: { format: "es", rollupOptions: { output } },
  });
  for (const f of readdirSync(out)) {
    const spare = UNSHOWN.some((at) => f.startsWith(at)) || (HEAVY.test(f) && !HEARD.test(f));
    if (f.endsWith(".bin") && !spare)
      writeFileSync(`${out}/${f}.txt`, readFileSync(`${out}/${f}`).toString("base64"));
    if (spare || f.endsWith(".bin")) rmSync(`${out}/${f}`);
  }
  renameSync(`${out}/${PAGE}`, `${out}/index.html`);
}

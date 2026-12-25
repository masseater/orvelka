import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite-plus";

const out = process.argv[2];
if (!out) throw new Error("node bin/tuner.ts <書き出し先>");
const output = {
  entryFileNames: "[name].js",
  chunkFileNames: "[name].js",
  assetFileNames: "[name][extname]",
};
await build({
  base: "./",
  publicDir: false,
  build: {
    target: "esnext",
    outDir: out,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 3000,
    rollupOptions: { input: "tuner.html", output },
  },
  worker: { format: "es", rollupOptions: { output } },
});
for (const f of readdirSync(out)) {
  const spare = /\.(mp3|json|jpg)$/.test(f);
  if (f.endsWith(".bin") && !spare)
    writeFileSync(`${out}/${f}.txt`, readFileSync(`${out}/${f}`).toString("base64"));
  if (spare || f.endsWith(".bin")) rmSync(`${out}/${f}`);
}
renameSync(`${out}/tuner.html`, `${out}/index.html`);

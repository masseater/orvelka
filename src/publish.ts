import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite-plus";

const output = {
  entryFileNames: "[name].js",
  chunkFileNames: "[name].js",
  assetFileNames: "[name][extname]",
};

interface Publishing {
  page: string;
  out: string;
  spare: (file: string) => boolean;
  dress?: (html: string) => string;
}

export async function publishPage({ page, out, spare, dress }: Publishing): Promise<void> {
  await build({
    base: "./",
    publicDir: false,
    build: {
      target: "esnext",
      outDir: out,
      emptyOutDir: true,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 3000,
      rollupOptions: { input: page, output },
    },
    worker: { format: "es", rollupOptions: { output } },
  });
  for (const f of readdirSync(out)) {
    const unused = spare(f);
    if (f.endsWith(".bin") && !unused)
      writeFileSync(`${out}/${f}.txt`, readFileSync(`${out}/${f}`).toString("base64"));
    if (unused || f.endsWith(".bin")) rmSync(`${out}/${f}`);
  }
  if (dress) writeFileSync(`${out}/${page}`, dress(readFileSync(`${out}/${page}`, "utf8")));
  renameSync(`${out}/${page}`, `${out}/index.html`);
}

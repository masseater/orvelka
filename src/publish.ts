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
}

export async function publishPage({ page, out, spare }: Publishing): Promise<void> {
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
  renameSync(`${out}/${page}`, `${out}/index.html`);
}

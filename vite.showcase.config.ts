import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite-plus";
import { bakeRocks } from "#/baking/index.ts";

const CATALOG_ROOT = `${import.meta.dirname}/catalog`;
const CATALOG_DIRS = ["mechs", "scenes", "assets"] as const;
const ROCKS = "/src/stage/rocks.ts";

const showcaseFilesPlugin = {
  name: "showcase-files",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!id.split("?")[0]!.endsWith("/src/files.ts")) return null;
    return code.replace(
      '"/public/**/*.{bin,json,mp3,webp}"',
      '"/public/{mech,faces,fx,sky}/**/*.{bin,json,webp}"',
    );
  },
};

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    target: "esnext",
    chunkSizeWarningLimit: 3000,
    assetsInlineLimit: 0,
    outDir: "dist-showcase",
    emptyOutDir: true,
    rolldownOptions: {
      input: "showcase.html",
      output: { codeSplitting: { groups: [{ name: "style", test: /\.css$/ }] } },
    },
  },
  worker: {
    format: "es",
    plugins: () => [showcaseFilesPlugin],
  },
  plugins: [
    showcaseFilesPlugin,
    {
      name: "rocks",
      apply: "build",
      async load(id) {
        return id.endsWith(ROCKS) ? await bakeRocks() : null;
      },
    },
    {
      name: "showcase-output",
      enforce: "post",
      generateBundle(_, bundle) {
        const page = bundle["showcase.html"];
        if (page?.type === "asset") {
          this.emitFile({
            type: "asset",
            fileName: "index.html",
            source: page.source,
          });
          delete bundle["showcase.html"];
        }
        for (const sub of CATALOG_DIRS) {
          for (const name of readdirSync(`${CATALOG_ROOT}/${sub}`).sort()) {
            if (!name.endsWith(".webp")) continue;
            this.emitFile({
              type: "asset",
              fileName: `catalog/${sub}/${name}`,
              source: readFileSync(`${CATALOG_ROOT}/${sub}/${name}`),
            });
          }
        }
      },
    },
  ],
  define: { __REV__: 0, __ROOM_REV__: 0 },
});

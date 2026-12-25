import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { bakeFollows, bakeRocks } from "./tools/bake.ts";

function markOf(...dirs: string[]): number {
  const code = createHash("sha256");
  for (const dir of dirs) {
    const root = `${import.meta.dirname}/src/${dir}`;
    for (const name of readdirSync(root, { encoding: "utf8", recursive: true }).map((n) => n.replaceAll("\\", "/")).filter((n) => n.endsWith(".ts")).sort()) code.update(name).update(readFileSync(`${root}/${name}`));
  }
  return code.digest().readUInt32BE();
}
const FIGHT = ["ai", "sim", "tuning"];
const CARD = "card.jpg";
const ROOM = "__ROOM_REV__";
const FOLLOWS = "/src/ui/follows.ts";
const ROCKS = "/src/view/rocks.ts";

export default defineConfig({
  base: "./",
  publicDir: false,
  build: { target: "esnext", chunkSizeWarningLimit: 3000, assetsInlineLimit: 0 },
  worker: { format: "es" },
  plugins: [{
    name: "follows",
    apply: (_, { command, mode }) => command === "build" || mode === "test",
    configureVitest: ({ defineCacheKeyGenerator }) => defineCacheKeyGenerator(({ id }) => (id.endsWith(FOLLOWS) ? false : null)),
    async load(id) {
      return id.endsWith(FOLLOWS) ? `const all = ${await bakeFollows()};\nexport const followsOf = (machine) => all[machine];` : null;
    },
  }, {
    name: "rocks",
    apply: "build",
    async load(id) {
      return id.endsWith(ROCKS) ? await bakeRocks() : null;
    },
  }, {
    name: "card",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: CARD, source: readFileSync(`${import.meta.dirname}/public/${CARD}`) });
    },
  }, {
    name: "edition",
    enforce: "post",
    generateBundle(_, bundle) {
      const page = bundle["index.html"];
      if (page?.type === "asset") this.emitFile({ type: "asset", fileName: `assets/${this.environment.config.define![ROOM]}.html`, source: String(page.source).replaceAll('"./assets/', '"./') });
    },
  }],
  optimizeDeps: { include: ["@trystero-p2p/nostr"] },
  define: { __REV__: markOf(...FIGHT), [ROOM]: markOf(...FIGHT, "net") },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 60000 },
});

import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite-plus";
import { bakeFollows, bakeRocks } from "#/baking/index.ts";

const SRC = `${import.meta.dirname}/src`;
function markOf(...parts: string[]): number {
  const code = createHash("sha256");
  const names = readdirSync(SRC, { encoding: "utf8", recursive: true }).map((n) =>
    n.replaceAll("\\", "/"),
  );
  for (const name of names
    .filter((n) => /(?<!\.test(ing)?)\.ts$/.test(n) && parts.includes(n.split("/")[0]!))
    .sort())
    code.update(name).update(readFileSync(`${SRC}/${name}`));
  return code.digest().readUInt32BE();
}
const FIGHT = ["ai", "sim", "tuning", "math.ts"];
const CARD = "card.jpg";
const ROOM = "__ROOM_REV__";
const FOLLOWS = "/src/dossier/follows.ts";
const ROCKS = "/src/stage/rocks.ts";

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    target: "esnext",
    chunkSizeWarningLimit: 3000,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: "style", test: /\.css$/ }] } },
    },
  },
  worker: { format: "es" },
  plugins: [
    {
      name: "follows",
      apply: (_, { command, mode }) => command === "build" || mode === "test",
      configureVitest: ({ defineCacheKeyGenerator }) =>
        defineCacheKeyGenerator(({ id }) => (id.endsWith(FOLLOWS) ? false : null)),
      async load(id) {
        return id.endsWith(FOLLOWS)
          ? `const all = ${await bakeFollows()};\nexport const followsOf = (machine) => all[machine].follows;\nexport const powersOf = (machine) => all[machine].powers;`
          : null;
      },
    },
    {
      name: "rocks",
      apply: "build",
      async load(id) {
        return id.endsWith(ROCKS) ? await bakeRocks() : null;
      },
    },
    {
      name: "card",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: CARD,
          source: readFileSync(`${import.meta.dirname}/public/${CARD}`),
        });
      },
    },
    {
      name: "edition",
      enforce: "post",
      generateBundle(_, bundle) {
        const page = bundle["index.html"];
        if (page?.type === "asset")
          this.emitFile({
            type: "asset",
            fileName: `assets/${this.environment.config.define![ROOM]}.html`,
            source: String(page.source).replaceAll('"./assets/', '"./'),
          });
      },
    },
  ],
  optimizeDeps: { include: ["@trystero-p2p/nostr"] },
  define: { __REV__: markOf(...FIGHT), [ROOM]: markOf(...FIGHT, "net") },
  test: { include: ["src/**/*.test.ts"], testTimeout: 60000 },
  run: {
    tasks: {
      fallow:
        "fallow --only-analyses dead-code,architecture,duplication --quiet --fail-on-findings",
      showcase: "vp build -c vite.showcase.config.ts",
    },
  },
});

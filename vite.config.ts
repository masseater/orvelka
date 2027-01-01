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
  fmt: { ignorePatterns: ["public/**"] },
  staged: { "*": "vp fmt --no-error-on-unmatched-pattern" },
  lint: {
    options: { typeAware: true, typeCheck: true, denyWarnings: true },
    rules: { "typescript/restrict-template-expressions": ["error", { allowArray: true }] },
    overrides: [
      {
        files: ["src/{sim,ai,tuning}/**", "src/math.ts"],
        excludeFiles: ["**/*.test.ts"],
        jsPlugins: [{ name: "eslint-js", specifier: "oxlint-plugin-eslint" }],
        rules: {
          "no-restricted-globals": ["error", "Date", "performance"],
          "no-restricted-properties": [
            "error",
            {
              object: "Math",
              allowProperties: [
                "PI",
                "abs",
                "ceil",
                "floor",
                "imul",
                "max",
                "min",
                "round",
                "sqrt",
              ],
              message:
                "答えがブラウザごとに変わるので、通信対戦の結果が食い違う。src/math.ts を使う",
            },
          ],
          "eslint-js/no-restricted-syntax": [
            "error",
            {
              selector: "[operator=/^\\*\\*=?$/]",
              message:
                "べき乗の答えはブラウザごとに変わるので、通信対戦の結果が食い違う。掛け算で書く",
            },
            {
              selector:
                "CallExpression[callee.property.name=/^(sort|toSorted)$/][arguments.length=0], CallExpression[callee.property.name='localeCompare']",
              message:
                "文字の順や言語の設定で並ぶので、通信対戦の結果が食い違う。数を比べる関数を渡して並べる",
            },
          ],
        },
      },
      {
        files: ["src/{dossier,hud,match,menu,online,records,screens,shell,training}/**"],
        excludeFiles: ["**/*.test.ts"],
        jsPlugins: [{ name: "eslint-js", specifier: "oxlint-plugin-eslint" }],
        rules: {
          "eslint-js/no-restricted-syntax": [
            "error",
            {
              selector:
                "Literal[value=/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i], TemplateElement[value.raw=/#[0-9a-f]{6}/i], TemplateElement[value.raw=/\\brgba?\\(/]",
              message:
                "色を直接書くと、ほかの画面と意味がそろわない。DESIGN.md の表から選び、src/lettering の名前で書く",
            },
            {
              selector:
                "AssignmentExpression[left.property.name=/^(font|filter|shadowBlur|shadowColor|shadowOffsetX|shadowOffsetY)$/]",
              message:
                "書体と大きさは DESIGN.md の段階から選び、Brush の figure と say で書く。影とぼかしは使わない",
            },
            {
              selector:
                "CallExpression[callee.property.name=/^(roundRect|createLinearGradient|createRadialGradient|createConicGradient)$/]",
              message:
                "面は斜めに切った1色だけにする。丸い角とグラデーションは使わない（DESIGN.md）",
            },
          ],
        },
      },
    ],
  },
  run: {
    tasks: {
      verify: { command: "vp check", dependsOn: ["fallow"] },
      fallow:
        "fallow --only-analyses dead-code,architecture,duplication --quiet --fail-on-findings",
      ci: "vp test run",
      showcase: "vp build -c vite.showcase.config.ts",
    },
  },
});

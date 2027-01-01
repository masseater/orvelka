import { defineConfig } from "vite-plus";

export default defineConfig({
  test: { projects: ["apps/*"] },
  fmt: { ignorePatterns: ["apps/orvelka/public/**"] },
  staged: { "*": "vp fmt --no-error-on-unmatched-pattern" },
  lint: {
    options: { typeAware: true, typeCheck: true, denyWarnings: true },
    rules: { "typescript/restrict-template-expressions": ["error", { allowArray: true }] },
    overrides: [
      {
        files: ["apps/orvelka/src/{sim,ai,tuning}/**", "apps/orvelka/src/math.ts"],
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
        files: [
          "apps/orvelka/src/{dossier,hud,match,menu,online,records,screens,shell,training}/**",
        ],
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
      verify: { command: "vp check", dependsOn: ["orvelka#fallow"] },
      ci: "vp test run",
    },
  },
});

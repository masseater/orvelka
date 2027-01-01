import { defineConfig } from "vite-plus";

export default defineConfig({
  test: { projects: ["apps/*"] },
  fmt: { ignorePatterns: ["apps/orvelka/public/**"] },
  staged: { "*": "vp fmt --no-error-on-unmatched-pattern" },
  lint: {
    options: { typeAware: true, typeCheck: true, denyWarnings: true },
    rules: { "typescript/restrict-template-expressions": ["error", { allowArray: true }] },
  },
  run: {
    tasks: {
      verify: { command: "vp check", dependsOn: ["orvelka#fallow"] },
      ci: "vp test run",
    },
  },
});

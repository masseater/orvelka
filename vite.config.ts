import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  build: { target: "esnext", chunkSizeWarningLimit: 3000 },
  test: { include: ["tests/**/*.test.ts"] },
});

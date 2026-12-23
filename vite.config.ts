import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vitest/config";

const rules = createHash("sha256");
for (const dir of ["ai", "sim", "tuning"]) {
  const root = `${import.meta.dirname}/src/${dir}`;
  for (const name of readdirSync(root, { encoding: "utf8", recursive: true }).filter((n) => n.endsWith(".ts")).sort()) rules.update(name).update(readFileSync(`${root}/${name}`));
}

export default defineConfig({
  base: "./",
  build: { target: "esnext", chunkSizeWarningLimit: 3000 },
  worker: { format: "es" },
  optimizeDeps: { include: ["@trystero-p2p/nostr"] },
  define: { __REV__: rules.digest().readUInt32BE() },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 60000 },
});

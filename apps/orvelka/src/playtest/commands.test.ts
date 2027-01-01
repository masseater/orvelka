import { execFile } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { promisify } from "node:util";
import { expect, it } from "vite-plus/test";

const BIN = `${import.meta.dirname}/../../bin`;
const partsOf = (command: string): string[] =>
  [
    ...readFileSync(`${BIN}/${command}`, "utf8").matchAll(/^import (?!type)[^;]*"(#\/[^"]+)";$/gm),
  ].map((found) => found[1]!);

it("bin の道具が使う部品は、画面もブラウザもない Node で読み込める", async () => {
  const parts = new Set(
    readdirSync(BIN)
      .filter((name) => name.endsWith(".ts"))
      .flatMap(partsOf),
  );
  expect(parts).toContain("#/trailer/index.server.ts");
  const load = `for (const part of ${JSON.stringify([...parts])}) await import(part); process.exit();`;
  await promisify(execFile)(process.execPath, ["--input-type=module", "-e", load], {
    cwd: BIN,
    env: { ...process.env, NODE_PATH: "" },
  });
});

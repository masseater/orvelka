import { expect, it } from "vite-plus/test";
import { fileOf } from "#/files.ts";
import { STAGES } from "#/tuning/index.ts";

it("どのステージにも、空の絵がある", () => {
  for (const { id } of STAGES) expect(fileOf(`sky/${id}.webp`)).toBeTruthy();
});

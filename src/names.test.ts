import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const JAPANESE = /[\u3040-\u30ff\u4e00-\u9fff]/;

describe("英語の名前", () => {
  let names: typeof import("./names.ts");

  beforeEach(async () => {
    vi.resetModules();
    vi.stubGlobal("document", {});
    vi.stubGlobal("location", { search: "?lang=en" });
    names = await import("./names.ts");
    vi.unstubAllGlobals();
  });

  test("機体、ステージ、形、変形の名前に、日本語が残らない", () => {
    const told = [
      names.UPRIGHT,
      ...STAGES.map((_, i) => names.placeOf(i)),
      ...MACHINES.flatMap((m, i) => [
        names.nameOf(i),
        names.craftOf(i),
        ...m.modes.map((_q, k) => names.formOf(i, k)),
      ]),
    ];
    expect(told.filter((s) => JAPANESE.test(s))).toEqual([]);
  });

  test("形を2つ以上持つ機体は形ごとに、変形する機体は変形後の姿に、名前がある", () => {
    MACHINES.forEach((m, i) => {
      const forms = m.modes.map((_q, k) => names.formOf(i, k));
      expect([m.id, new Set(forms).size]).toEqual([m.id, m.modes.length]);
      expect([m.id, !!names.craftOf(i)]).toEqual([m.id, !!m.morph]);
    });
  });
});

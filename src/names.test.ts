import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { CARDS, MACHINES, REACTIONS, STAGES, type ReactionKind } from "#/tuning/index.ts";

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

  test("機体、ステージ、形、変形、やられ方の名前に、日本語が残らない", () => {
    const told = [
      names.UPRIGHT,
      ...STAGES.map((_, i) => names.placeOf(i)),
      ...(Object.keys(REACTIONS) as ReactionKind[]).map((kind) => names.fateOf(kind)),
      ...MACHINES.flatMap((m, i) => [
        names.nameOf(i),
        names.kindOf(i),
        names.craftOf(i),
        ...m.modes.map((_q, k) => names.formOf(i, k)),
      ]),
    ];
    expect(told.filter((s) => JAPANESE.test(s))).toEqual([]);
  });

  test("機体の型は、日本語で違う呼び名なら、英語でも違う呼び名になる", () => {
    const pairs = new Set(MACHINES.map((m, i) => `${m.kind} ${names.kindOf(i)}`));
    expect(new Set(MACHINES.map((_, i) => names.kindOf(i))).size).toBe(pairs.size);
  });

  test("形を2つ以上持つ機体は形ごとに、変形する機体は変形後の姿に、名前がある", () => {
    MACHINES.forEach((m, i) => {
      const forms = m.modes.map((_q, k) => names.formOf(i, k));
      expect([m.id, new Set(forms).size]).toEqual([m.id, m.modes.length]);
      expect([m.id, !!names.craftOf(i)]).toEqual([m.id, !!m.morph]);
    });
  });
});

describe("英語の技の名前", () => {
  let techniques: typeof import("./techniques.ts");

  beforeEach(async () => {
    vi.resetModules();
    vi.stubGlobal("document", {});
    vi.stubGlobal("location", { search: "?lang=en" });
    techniques = await import("./techniques.ts");
    vi.unstubAllGlobals();
  });

  test("全部の技に英語の名前があり、無くなった技の名前は残っていない", () => {
    const known = Object.entries(techniques.ENGLISH).flatMap(([machine, list]) =>
      Object.keys(list).map((k) => `${machine}.${k}`),
    );
    expect(known.toSorted()).toEqual([...CARDS.keys()].toSorted());
  });

  test("ひとつの機体の中で、違う名前の技は、英語でも違う名前になる", () => {
    MACHINES.forEach((m, machine) => {
      const cards = [...CARDS.values()].filter((c) => c.machine === machine);
      const [ja, en] = [
        new Set(cards.map((c) => c.def.label)),
        new Set(cards.map((c) => techniques.techOf(c.def))),
      ];
      expect([m.id, en.size]).toEqual([m.id, ja.size]);
      expect([...en].filter((s) => JAPANESE.test(s))).toEqual([]);
    });
  });
});

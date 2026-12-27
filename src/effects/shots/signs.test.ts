import { expect, test } from "vite-plus/test";
import { CARDS, isMelee, type Look, type ShotSpec } from "#/tuning/index.ts";
import { machineOf } from "../outline.ts";
import { signOf } from "./signs.ts";

const SHARED: readonly Look[] = ["beam", "lance", "tracer", "bolt", "shell"];

const shotsOf = (id: string): ShotSpec[] => {
  const { def } = CARDS.get(id)!;
  const spawns = isMelee(def) ? def.stages.flatMap((s) => s.spawns ?? []) : (def.spawns ?? []);
  return spawns.flatMap(({ shot }) => [shot, shot.child, shot.leave].filter((s) => !!s));
};

test("基本の射撃は、どの機体から出ても同じ基本形で描く", () => {
  for (const look of SHARED) {
    const used = [...CARDS.keys()].flatMap((k) =>
      shotsOf(k)
        .filter((s) => s.look === look)
        .map((s) => signOf(k, s.look)),
    );
    expect(used.length, look).toBeGreaterThan(0);
    expect(new Set(used).size, look).toBe(1);
    expect(used[0], look).toBeDefined();
  }
});

test("糸と縄の固有武装は、それぞれ専用の形で描く", () => {
  const special = [...CARDS.keys()].flatMap((k) =>
    shotsOf(k)
      .filter(({ look }) => look === "needle" || look === "spear")
      .map(({ look }) => ({ k, look, sign: signOf(k, look) })),
  );
  expect(special.length).toBeGreaterThan(0);
  for (const { k, look, sign } of special) {
    expect(sign, `${k} ${look}`).toBeDefined();
    if (look === "needle" || machineOf(k) === "fid")
      expect(sign, `${k} ${look}`).toBe(signOf("fid.main", "needle"));
    else expect(sign, `${k} ${look}`).not.toBe(signOf("fid.main", "needle"));
  }
});

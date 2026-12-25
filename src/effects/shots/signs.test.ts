import { expect, test } from "vite-plus/test";
import { CARDS, MACHINES, isMelee, type Look, type ShotSpec } from "#/tuning/index.ts";
import { signOf } from "./signs.ts";

const DRAWN: ReadonlySet<Look> = new Set([
  "beam",
  "lance",
  "tracer",
  "shell",
  "bolt",
  "needle",
  "spear",
]);

const shotsOf = (id: string): ShotSpec[] => {
  const { def } = CARDS.get(id)!;
  const spawns = isMelee(def) ? def.stages.flatMap((s) => s.spawns ?? []) : (def.spawns ?? []);
  return spawns.flatMap(({ shot }) =>
    [shot, shot.child, shot.child?.last, shot.leave].filter((s) => !!s),
  );
};

test("主射の弾の形は、ほかの機体と重ならない", () => {
  const mains = MACHINES.flatMap(({ id }) =>
    [...CARDS.keys()]
      .filter((k) => k.startsWith(`${id}.main`))
      .flatMap((k) => shotsOf(k).map(({ look }) => ({ id, shape: signOf(k, look) ?? look }))),
  );
  expect(new Set(mains.map(({ id }) => id)).size).toBe(MACHINES.length);
  for (const same of Map.groupBy(mains, ({ shape }) => shape).values())
    expect([...new Set(same.map(({ id }) => id))]).toHaveLength(1);
});

test("光線、砲弾、曳光弾、針、銛は、どの技から出ても機体の形で描く", () => {
  const plain = [...CARDS.keys()].flatMap((k) =>
    shotsOf(k)
      .filter(({ look }) => DRAWN.has(look) && !signOf(k, look))
      .map(({ look }) => `${k} ${look}`),
  );
  expect(plain).toEqual([]);
});

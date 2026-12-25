import { expect, test } from "vite-plus/test";
import { CARDS, isMelee } from "#/tuning/index.ts";
import { STRIKES } from "./melee-poses.ts";

const strokes = (id: string): string => id.replace(/\.fly\.melee$/, ".fly");
const melees = [...CARDS.values()].flatMap(({ id, def }) =>
  isMelee(def) ? [{ id: strokes(id), stages: def.stages.length }] : [],
);

test("格闘は、段の数だけ姿勢を持つ", () => {
  expect(
    melees
      .filter(({ id, stages }) => STRIKES[id]?.length !== stages)
      .map(({ id, stages }) => `${id} 段 ${stages} 姿勢 ${STRIKES[id]?.length ?? 0}`),
  ).toEqual([]);
});

test("どの格闘にも使われない姿勢はない", () => {
  const used = new Set(melees.map(({ id }) => id));
  expect(Object.keys(STRIKES).filter((id) => !used.has(id))).toEqual([]);
});

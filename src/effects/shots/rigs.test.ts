import { expect, test } from "vite-plus/test";
import type { V } from "#/render/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { outlineOf } from "../outline.ts";
import { rigOf, rut } from "./rigs.ts";

test("照射の基本形と予告の輪は、どの機体でも同じ円形にそろえる", () => {
  const turns = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2);
  expect(rigOf()).toBeDefined();
  for (const [out, back] of turns.map((a) => outlineOf()(a, 10, 30))) {
    expect(out).toBe(10);
    expect(back).toBe(0);
  }
});

test("地面を削る跡は、光が地面に触れているところだけに付く", () => {
  const deep = (y: number, dir: V): number[] =>
    rut(STAGES[0]!, [0, y, 0], dir, 140, 10).map((q) => q.deep);
  expect(Math.max(...deep(60, [0, 0, 1]))).toBe(0);
  expect(Math.max(...deep(9, [0, 0, 1]))).toBeGreaterThan(0.5);
  const down = deep(60, [0, -0.6, 0.8]);
  expect(down[2]).toBe(0);
  expect(Math.max(...down)).toBeGreaterThan(0.5);
});

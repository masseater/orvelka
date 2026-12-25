import { expect, test } from "vite-plus/test";
import type { V } from "#/render/index.ts";
import { CARDS, STAGES, isMelee } from "#/tuning/index.ts";
import { machineOf, outlineOf } from "../outline.ts";
import { rigOf, rut } from "./rigs.ts";

const beams = [...CARDS]
  .filter(([, { def }]) =>
    (isMelee(def) ? def.stages.flatMap((s) => s.spawns ?? []) : (def.spawns ?? [])).some(
      ({ shot }) => shot.look === "laser",
    ),
  )
  .map(([id]) => id);

test("照射は、撃つ機体ごとに違う飾りで描く", () => {
  const rigs = new Map(beams.map((id) => [machineOf(id), rigOf(id)]));
  expect(rigs.size).toBe(6);
  expect(new Set(rigs.values()).size).toBe(rigs.size);
});

test("太い照射の予告の輪は、機体ごとに形が違い、どこも光の幅より内側へ入らない", () => {
  const turns = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2);
  const drawn = ["halyard.super", "bollard.spshot", "fresnel.spshot"].map((id) =>
    turns.map((a) => outlineOf(id)(a, 10, 30)),
  );
  expect(new Set(drawn.map((d) => JSON.stringify(d))).size).toBe(3);
  for (const [out] of drawn.flat()) expect(out).toBeGreaterThanOrEqual(10);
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

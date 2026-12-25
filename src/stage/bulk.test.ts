import { BufferAttribute, BufferGeometry, Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { nextRandom } from "#/math.ts";
import { surfaceAt } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { xyz, type V3 } from "#/vec.ts";
import type { Mosaic } from "./brittle.ts";
import { bulkOf, solidOf, type Obstacle } from "./bulk.ts";
import { facesAround } from "./index.testing.ts";
import { reach } from "./glance.ts";
import { obstaclesIn } from "./obstacle.ts";

const PROP = 7;
const FLAT = STAGES[0]!;
const [X, Z] = [130, 180];
const FLOOR = surfaceAt(FLAT, X, Z);
const all = (): boolean => true;

const panel = (wide: number, tall: number, at: V3 = [X, FLOOR + 12, Z]): BufferGeometry => {
  const [x, y, z] = at;
  const [w, h] = [wide / 2, tall / 2];
  const spots = [
    [x - w, y - h, z],
    [x + w, y - h, z],
    [x + w, y + h, z],
    [x - w, y + h, z],
  ].flat();
  return new BufferGeometry()
    .setAttribute("position", new BufferAttribute(Float32Array.from(spots), 3))
    .setIndex([0, 1, 2, 0, 2, 3]);
};
const NOTHING = panel(0, 0);
const mosaic = (shape: BufferGeometry): Mosaic => ({
  shape,
  hosts: [],
  chunks: [],
  plots: [{ host: PROP, start: 0, count: 6, at: [X, FLOOR, Z], r: 40 }],
});
const across = (solid: Obstacle, y = FLOOR + 12): boolean =>
  reach(solid, [X, y, Z + 30], [0, 0, -60], 60) < 60;

describe("カメラが避ける景色の形", () => {
  it("板は見通しを遮り、細い線は遮らない", () => {
    const shown = (shape: BufferGeometry): boolean =>
      across(solidOf(FLAT, bulkOf(FLAT, shape, mosaic(NOTHING)), all));
    expect(shown(panel(14, 14))).toBe(true);
    expect(shown(panel(60, 0.25))).toBe(false);
    expect(shown(panel(0.25, 24))).toBe(false);
  });

  it("壊せる物は、立っている間だけ見通しを遮る", () => {
    const bulk = bulkOf(FLAT, NOTHING, mosaic(panel(14, 14)));
    expect(across(solidOf(FLAT, bulk, all))).toBe(true);
    expect(across(solidOf(FLAT, bulk, (host) => host !== PROP))).toBe(false);
  });

  it("地面に張り付いた面は遮らない", () => {
    const bulk = bulkOf(FLAT, panel(40, 1, [X, FLOOR + 0.6, Z]), mosaic(NOTHING));
    expect(across(solidOf(FLAT, bulk, all), FLOOR + 0.6)).toBe(false);
  });

  it.each([
    ["塩の原の船の切り口", 0, -262, -58],
    ["塩の原の結晶", 0, -148, 8],
    ["船渠の岸壁", 1, -128, 150],
    ["鯨の頭骨", 2, 170, 3],
    ["鯨の丘の筒虫", 2, 236, -262],
  ] as const)("%s で、実際に描く面と食い違わない", (_, place, x, z) => {
    const stage = STAGES[place]!;
    const middle = new Vector3(x, surfaceAt(stage, x, z) + 10, z);
    const solid = obstaclesIn({ stage, walls: [] });
    const pierced = facesAround({ stage, walls: [] }, middle, 52);
    const lot = { seed: 5 };
    const roll = (least: number, most: number): number => least + nextRandom(lot) * (most - least);
    const lines = Array.from({ length: 60 }, () => {
      const a = roll(0, Math.PI * 2);
      const from = new Vector3(x + Math.sin(a) * 34, 0, z + Math.cos(a) * 34);
      from.y = surfaceAt(stage, from.x, from.z) + roll(4, 22);
      const to = middle.clone().add(new Vector3(roll(-12, 12), roll(-6, 8), roll(-12, 12)));
      const across = new Vector3(Math.cos(a), 0, -Math.sin(a));
      const hits = [-2, -1, 0, 1, 2].filter((k) => {
        const off = across.clone().multiplyScalar(k);
        return pierced(from.clone().add(off), to.clone().add(off));
      }).length;
      const way = to.clone().sub(from);
      return { hits, seen: reach(solid, xyz(from), xyz(way), way.length()) === way.length() };
    });
    const [shut, open] = [lines.filter((q) => q.hits === 5), lines.filter((q) => !q.hits)];
    expect(Math.min(shut.length, open.length)).toBeGreaterThan(5);
    expect(shut.filter((q) => q.seen).length / shut.length).toBeLessThan(0.15);
    expect(open.filter((q) => !q.seen).length / open.length).toBeLessThan(0.4);
  });
});

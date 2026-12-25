import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { expect, it } from "vite-plus/test";
import { raisedFirst } from "./water.ts";

const corners = (g: BufferGeometry): number[][] => {
  const index = [...g.index!.array];
  return Array.from({ length: index.length / 3 }, (_, i) => index.slice(i * 3, i * 3 + 3));
};

it("盛り上がった地面の面を前へ集め、鏡には平らな地面を描かずに済ませる", () => {
  const ground = new BufferGeometry();
  const heights = [0, 0, 0, 4, 0, 2];
  const spots = heights.flatMap((y, i) => [i, y, i % 2]);
  ground.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  ground.setIndex([0, 1, 2, 1, 2, 3, 0, 2, 4, 4, 5, 0]);
  const before = corners(ground);
  const count = raisedFirst(ground);
  const after = corners(ground);
  const raised = (face: number[]): boolean => face.some((v) => heights[v]! > 0);
  expect(count).toBe(6);
  expect(after.map(raised)).toEqual([true, true, false, false]);
  expect(after.map(String).toSorted()).toEqual(before.map(String).toSorted());
});

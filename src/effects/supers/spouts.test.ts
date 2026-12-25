import { Vector3 } from "three/webgpu";
import { expect, it } from "vite-plus/test";
import { facing } from "./spouts.ts";

const eye = new Vector3(0, 8, 50);
const hub = [0, 0] as const;

it("相手よりカメラの側に立つ水柱ほど、低く描く", () => {
  const [near, beside, beyond] = [
    [0, 0, 12],
    [12, 0, 0],
    [0, 0, -12],
  ].map((at) => facing(at as [number, number, number], hub, eye));
  expect(near).toBeCloseTo(1);
  expect(beside).toBeCloseTo(0);
  expect(beyond).toBe(0);
  expect(facing([9, 0, 9], hub, eye)).toBeGreaterThan(beside!);
});

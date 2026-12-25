import { Vector3 } from "three/webgpu";
import { expect, it } from "vite-plus/test";
import { Air, Sides } from "#/render/index.ts";
import { LOOKS } from "#/stage/index.ts";
import { GLOW, Glows } from "./glows.ts";

const FLASH = 45;
const SPARK = 2;

const strengths = (dim: number): [flash: number, spark: number] => {
  const glows = new Glows(4, new Air(LOOKS["saltpan"]!.sky), new Sides(), 1);
  for (const size of [FLASH, SPARK])
    glows.add(GLOW.star, { at: [0, 0, 0], size, color: [1, 1, 1], life: 7 });
  glows.write(1, new Vector3(0, 0, 130), dim);
  const tint = glows.mesh.geometry.getAttribute("i1");
  return [tint.getW(0), tint.getW(1)];
};

it("止まった一撃の光は、画面を覆う大きさのものだけが弱まり、火花の明るさは変わらない", () => {
  const [bright, dimmed] = [strengths(0), strengths(1)];
  expect(bright[0]).toBeCloseTo(bright[1]);
  expect(dimmed[0] / bright[0]).toBeLessThan(0.2);
  expect(dimmed[1]).toBeCloseTo(bright[1]);
});

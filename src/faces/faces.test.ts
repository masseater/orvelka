import { Color, Matrix3, Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { ROSTER, mechOf } from "#/mech/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { bustOf, faceOf, tintOf, viewOf } from "./index.ts";

const CONES = new Matrix3().fromArray([
  0.41222, 0.2119, 0.0883, 0.53633, 0.6807, 0.28172, 0.05145, 0.1074, 0.62998,
]);
const OKLAB = new Matrix3().fromArray([
  0.21045, 1.978, 0.0259, 0.79362, -2.42859, 0.78277, -0.00407, 0.45059, -0.80868,
]);

const seen = ({ r, g, b }: Color): Vector3 => {
  const { x, y, z } = new Vector3(r, g, b).applyMatrix3(CONES);
  return new Vector3(Math.cbrt(x), Math.cbrt(y), Math.cbrt(z)).applyMatrix3(OKLAB);
};
const SIDES = ["#1fc7ff", "#ff3f58"].map((side) => seen(new Color(side)));
const tints = MACHINES.map(({ id }, i) => ({ id, tint: seen(new Color(tintOf(i))) }));

test("全機の胸像と、左右それぞれを向く立ち姿、全ステージの眺めが、1枚ずつある", () => {
  const pictures = [
    ...MACHINES.flatMap((_, i) => [bustOf(i), faceOf(i), faceOf(i, true)]),
    ...STAGES.map((_, i) => viewOf(i)),
  ];
  expect(new Set(pictures).size).toBe(3 * MACHINES.length + STAGES.length);
});

test("地の色は #rrggbb で書く", () => {
  for (let i = 0; i < MACHINES.length; i++) expect(tintOf(i)).toMatch(/^#[0-9a-f]{6}$/);
});

test.each(tints)("$id の地の色は、鮮やかで、暗すぎも明るすぎもしない", ({ tint }) => {
  expect(tint.x).toBeGreaterThan(0.43);
  expect(tint.x).toBeLessThan(0.84);
  expect(Math.hypot(tint.y, tint.z)).toBeGreaterThan(0.08);
});

test.each(tints)("$id の地の色は、選んでいる枠の黄色と、両軍の色を避ける", ({ tint }) => {
  const hue = (Math.atan2(tint.z, tint.y) * 180) / Math.PI;
  expect(hue > 70 && hue < 112).toBe(false);
  for (const side of SIDES) expect(tint.distanceTo(side)).toBeGreaterThan(0.08);
});

test.each(tints)("$id の地の色に近い塗装は、機体の8分の1に満たない", ({ id, tint }) => {
  const paint = mechOf(id).levels.at(-1)!.getAttribute("aColor");
  const near = Array.from({ length: paint.count }, (_, i) =>
    seen(new Color().fromBufferAttribute(paint, i)),
  ).filter((p) => p.distanceTo(tint) < 0.12);
  expect(near.length / paint.count).toBeLessThan(1 / 8);
});

test.each(tints)("$id の地の色は、ほかの機体と見分けがつく", ({ id, tint }) => {
  const others = tints.filter((o) => o.id !== id).map((o) => o.tint.distanceTo(tint));
  expect(Math.min(...others)).toBeGreaterThan(0.08);
});

test("機体選択で隣り合う地の色は、はっきり違う", () => {
  const row = ROSTER.map((i) => tints[i]!);
  for (const [k, { id, tint }] of row.slice(1).entries())
    expect(tint.distanceTo(row[k]!.tint), `${row[k]!.id} ${id}`).toBeGreaterThan(0.13);
});

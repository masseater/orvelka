import { expect, it } from "vite-plus/test";
import { GLOW, type GlowOptions } from "./glows.ts";
import { clinch } from "./hits.ts";
import type { Kit } from "./kit.ts";

const drawn = (grand: boolean) => {
  const seen: { type: number; size: number }[] = [];
  const kit = {
    glows: { add: (type: number, { size }: GlowOptions) => seen.push({ type, size }) },
    sparks: () => {},
  } as unknown as Kit;
  clinch(kit, [0, 0, 0], 1.5, 0, grand);
  const of = (type: number) => seen.filter((q) => q.type === type);
  return { rings: of(GLOW.ring).length, star: of(GLOW.star)[0]!.size };
};

it("威力の大きい一撃は、輪が二重で、星が1.5倍になる", () => {
  const [plain, grand] = [drawn(false), drawn(true)];
  expect([plain.rings, grand.rings]).toEqual([1, 2]);
  expect(grand.star / plain.star).toBeCloseTo(1.5);
});

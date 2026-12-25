import { expect, it } from "vite-plus/test";
import { groundAt } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { poolsOf, wetness } from "./shore.ts";
import { HAUL, survey } from "./site.ts";

const [saltpan, drydock, whalefall] = (["saltpan", "drydock", "whalefall"] as const).map((id) =>
  STAGES.find((s) => s.id === id)!,
) as [(typeof STAGES)[number], (typeof STAGES)[number], (typeof STAGES)[number]];
const hues = (count: number): number[] => Array.from({ length: count }, () => 0);
const siteOf = (stage: typeof saltpan) => survey(stage, hues(stage.solids.length));
const wetOn = (stage: typeof saltpan, soil: "crust" | "slab" | "silt") =>
  wetness(siteOf(stage), soil);
const share = (wet: ReturnType<typeof wetness>, half: number): number => {
  const spots = Array.from({ length: 80 * 80 }, (_, i) => [
    ((i % 80) / 79 - 0.5) * 2 * half,
    (Math.floor(i / 80) / 79 - 0.5) * 2 * half,
  ]);
  return spots.filter(([x, z]) => wet(x!, 0, z!) > 0.5).length / spots.length;
};

it("塩の原は3割から5割が水で、塩を運ぶ道は乾いている", () => {
  const wet = wetOn(saltpan, "crust");
  expect(share(wet, saltpan.half)).toBeGreaterThan(0.3);
  expect(share(wet, saltpan.half)).toBeLessThan(0.5);
  for (const path of HAUL) for (const [x, z] of path) expect(wet(x, 0, z)).toBe(0);
});

it("水面より高い所は、下が水でも乾いている", () => {
  const wet = wetOn(saltpan, "crust");
  const [x, z] = [Math.round(0.5 * saltpan.half), Math.round(0.1 * saltpan.half)];
  const near = Array.from({ length: 900 }, (_, i) => [
    x + (i % 30) * 4,
    z + Math.floor(i / 30) * 4,
  ]);
  const pool = near.find(([u, v]) => wet(u!, 0, v!) === 1)!;
  expect(wet(pool[0]!, 6, pool[1]!)).toBe(0);
});

it("鯨の丘の水は水路だけで、船渠の床はどこも水しぶきを上げない", () => {
  const creek = share(wetOn(whalefall, "silt"), whalefall.half);
  expect(creek).toBeGreaterThan(0.005);
  expect(creek).toBeLessThan(0.1);
  expect(share(wetOn(drydock, "slab"), drydock.half)).toBe(0);
});

it("塩の原の水は、どこも鏡を描く範囲に入り、範囲どうしは重ならない", () => {
  const site = siteOf(saltpan);
  const [wet, pools] = [wetness(site, "crust"), poolsOf(site, "crust")];
  const holding = (x: number, z: number) =>
    pools.filter(([left, back, right, front]) => x > left && x < right && z > back && z < front);
  for (let x = -saltpan.half; x < saltpan.half; x += 7.3)
    for (let z = -saltpan.half; z < saltpan.half; z += 7.3) {
      if (groundAt(saltpan, x, z, 200) > 0) continue;
      const held = holding(x, z).length;
      expect(held, `${x}, ${z}`).toBeLessThanOrEqual(1);
      if (wet(x, 0, z) > 0) expect(held, `${x}, ${z}`).toBe(1);
    }
});

it("めったに見えない船渠の水たまりと、細い鯨の丘の水路には鏡を描かない", () => {
  expect(poolsOf(siteOf(drydock), "slab")).toEqual([]);
  expect(poolsOf(siteOf(whalefall), "silt")).toEqual([]);
});

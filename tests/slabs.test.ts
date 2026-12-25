import { expect, test } from "vitest";
import { STAGES } from "../src/sim/stage.ts";
import { buffers, cut, pack, unpack } from "../src/view/slabs.ts";
import { buildGround } from "../src/view/stagebuild.ts";

const PARTS = ["shape", "ground"] as const;

test("別の処理から受け取ったステージの形は、その場で組んだものと同じ", () => {
  const rock = cut(STAGES[2]!);
  const want = structuredClone(pack(rock));
  const slabs = pack(rock);
  const got = unpack(structuredClone(slabs, { transfer: buffers(slabs) }));
  for (const k of PARTS) {
    const { index, attributes, radius } = want[k];
    expect(got[k].index!.array).toEqual(index);
    expect(Object.keys(got[k].attributes)).toEqual(attributes.map(([name]) => name));
    for (const [name, array, size] of attributes) {
      expect(got[k].getAttribute(name).itemSize).toBe(size);
      expect(Buffer.compare(Buffer.from(got[k].getAttribute(name).array.buffer), Buffer.from(array.buffer))).toBe(0);
    }
    expect(got[k].boundingSphere!.radius).toBe(radius);
  }
  expect([got.hosts, got.plots]).toEqual([want.hosts, want.plots]);
  expect(Buffer.compare(got.site, want.site)).toBe(0);
}, 30000);

test("地面の高さの計算で、起動と出撃を待たせない", () => {
  for (const s of STAGES) {
    const t0 = performance.now();
    buildGround(s);
    expect(performance.now() - t0, s.name).toBeLessThan(1500);
  }
});

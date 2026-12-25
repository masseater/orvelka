import type { TypedArray } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import type { PackedGeometry } from "#/mech/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { ROCKS, saveRock } from "./rock.ts";
import { openRock } from "./rockfile.ts";
import { buildGround } from "./scenery.ts";
import { buffers, cut, rockFrom, slabsOf, type Slabs } from "./slabs.ts";

const PLACE = 2;
const STAGE = STAGES[PLACE]!;
const PARTS = ["shape", "ground"] as const;
const bytesOf = (a: TypedArray): Buffer => Buffer.from(a.buffer, a.byteOffset, a.byteLength);

function expectSame(got: PackedGeometry, want: PackedGeometry): void {
  expect([got.at, got.radius]).toEqual([want.at, want.radius]);
  expect(
    got.attributes.map(([name, array, ...rest]) => [name, array.constructor, ...rest]),
  ).toEqual(want.attributes.map(([name, array, ...rest]) => [name, array.constructor, ...rest]));
  expect(Buffer.compare(bytesOf(got.index), bytesOf(want.index))).toBe(0);
  for (const [i, [name, array]] of want.attributes.entries())
    expect(Buffer.compare(bytesOf(got.attributes[i]![1]), bytesOf(array)), name).toBe(0);
}

function expectSameStage(got: Slabs, want: Slabs): void {
  for (const k of PARTS) expectSame(got[k], want[k]);
  expect([got.hosts, got.plots]).toEqual([want.hosts, want.plots]);
  expectSame(got.brittle.shape, want.brittle.shape);
  expect({ ...got.brittle, shape: null }).toEqual({ ...want.brittle, shape: null });
  expect(Buffer.compare(got.site, want.site)).toBe(0);
  expect(got.bulk.heaps).toEqual(want.bulk.heaps);
  expect(Buffer.compare(bytesOf(got.bulk.cells), bytesOf(want.bulk.cells))).toBe(0);
}

test("別の処理から受け取ったステージの形は、その場で組んだものと同じ", () => {
  const rock = cut(STAGE);
  const want = structuredClone(slabsOf(rock));
  const slabs = slabsOf(rock);
  const got = slabsOf(rockFrom(structuredClone(slabs, { transfer: buffers(slabs) })));
  expectSameStage(got, want);
}, 30000);

test("ビルドのときに書いたステージの形を開くと、その場で組んだものと同じになる", async () => {
  expect(ROCKS).toEqual(STAGES.map((s) => s.id));
  const want = slabsOf(cut(STAGE));
  const got = await openRock(STAGE, await saveRock(PLACE));
  expectSameStage(got, want);
}, 30000);

test("地面の高さの計算で、起動と出撃を待たせない", () => {
  for (const s of STAGES) {
    const t0 = performance.now();
    buildGround(s);
    expect(performance.now() - t0, s.name).toBeLessThan(1500);
  }
});

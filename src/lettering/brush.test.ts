import { expect, test } from "vite-plus/test";
import { Brush } from "./brush.ts";

function sheet(a: number, e: number, f: number) {
  const cuts: number[][] = [];
  const g = {
    at: [a, e, f],
    getTransform: () => ({ a: g.at[0], d: g.at[0], e: g.at[1], f: g.at[2] }),
    resetTransform: () => void (g.at = [1, 0, 0]),
    setTransform: (m: { a: number; e: number; f: number }) => void (g.at = [m.a, m.e, m.f]),
    save: () => undefined,
    restore: () => undefined,
    beginPath: () => undefined,
    clip: () => undefined,
    rect: (...box: number[]) => void cuts.push([...g.at, ...box]),
  };
  return { g, cuts, b: new Brush(g as unknown as CanvasRenderingContext2D) };
}

test("色を分ける境目は画素の境目にそろい、左右の間に隙間も重なりも無い", () => {
  const { g, cuts, b } = sheet(1.37, 12.4, -3.2);
  const seen: number[][] = [];
  b.part(10.3, 5.1, 20.2, 9, () => seen.push([...g.at]));
  b.part(30.5, 5.1, 40, 9, () => seen.push([...g.at]));
  expect(cuts).toStrictEqual([
    [1, 0, 0, 27, 4, 27, 12],
    [1, 0, 0, 54, 4, 55, 12],
  ]);
  expect(seen).toStrictEqual([
    [1.37, 12.4, -3.2],
    [1.37, 12.4, -3.2],
  ]);
});

test("幅が1画素に満たない側は描かない", () => {
  const { cuts, b } = sheet(1, 0, 0);
  let drawn = 0;
  b.part(4, 0, 0.3, 10, () => drawn++);
  b.part(4, 0, 0, 10, () => drawn++);
  expect([cuts.length, drawn]).toStrictEqual([0, 0]);
});

import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { bake, hull, lathe, merge, type Poly } from "#/mech/index.ts";
import { cross, dot, sub } from "#/vec.ts";
import { Shell, layers, leafAt, leavesOf, type Lump, type Split } from "./shatter.ts";

const INNER = { aColor: [1, 0, 0], aSurf: [], aWear: [] };

function shellOf(p: Poly, bevel: number): { shell: Shell; whole: Lump } {
  const { pos, nor, idx } = bake(p, bevel);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos), 3));
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(nor), 3));
  g.setAttribute("aColor", new BufferAttribute(new Float32Array(pos.length), 3));
  return { shell: new Shell(g, ["position", "normal", "aColor"]), whole: { skin: idx, core: [] } };
}

const volumeOf = (shell: Shell, { skin, core }: Lump): number => {
  const all = [...skin, ...core];
  let sum = 0;
  for (let i = 0; i < all.length; i += 3)
    sum += dot(shell.spot(all[i]!), cross(shell.spot(all[i + 1]!), shell.spot(all[i + 2]!))) / 6;
  return sum;
};

const openEdges = (shell: Shell, { skin, core }: Lump): number => {
  const name = (i: number): string =>
    shell
      .spot(i)
      .map((v) => Math.round(v * 1000))
      .join();
  const all = [...skin, ...core].map(name);
  const count = new Map<string, number>();
  for (let i = 0; i < all.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [all[i + k]!, all[i + ((k + 1) % 3)]!];
      if (a !== b)
        count.set(
          a < b ? `${a}>${b}` : `${b}>${a}`,
          (count.get(a < b ? `${a}>${b}` : `${b}>${a}`) ?? 0) + (a < b ? 1 : -1),
        );
    }
  return [...count.values()].filter((n) => n).length;
};

const block = hull(
  [
    { y: 0, w: 4, d: 3, c: 0.5 },
    { y: 9, w: 3, d: 2, c: 0.4 },
  ],
  1,
);
const drum = lathe(
  [
    [2, 0],
    [2.4, 3],
    [1.6, 8],
  ],
  9,
  2,
  "y",
);
const pipe = lathe(
  [
    [1.2, 0],
    [2, 0],
    [2, 8],
    [1.2, 8],
    [1.2, 0],
  ],
  12,
  3,
  "y",
  [false, false],
);

describe("組み上がった形を、平らな割れ目で割る", () => {
  test("割っても体積は変わらず、どの破片も割れ口まで閉じている", () => {
    for (const [p, bevel] of [
      [block, 0.1],
      [drum, 0],
      [pipe, 0],
      [merge(block, drum.clone().move(6, 0, 0)), 0.05],
    ] as const) {
      const { shell, whole } = shellOf(p, bevel);
      const plan = {
        at: [0, 3, 0],
        way: [0.3, 1, 0.1],
        high: { at: [0, 6, 0], way: [-0.2, 1, 0.4], low: { at: [0.2, 4, 0], way: [1, 0.1, 0.2] } },
      } as const;
      const all = shell.split(whole, plan as never, INNER);
      expect(all).toHaveLength(4);
      expect(all.reduce((sum, c) => sum + volumeOf(shell, c), 0)).toBeCloseTo(
        volumeOf(shell, whole),
        3,
      );
      for (const c of all) expect(volumeOf(shell, c)).toBeGreaterThan(1);
      expect(all.map((c) => openEdges(shell, c))).toEqual([0, 0, 0, 0]);
    }
  });

  test("重ねた割れ目は下から順に番号が付き、割らない小さな部品も、自分のある所の破片に付く", () => {
    const flat = (y: number): Split => ({ at: [0, y, 0], way: [0, 1, 0] });
    const plan = layers([flat(2), flat(5), flat(7)], (k) =>
      k === 1 ? { at: [0, 0, 0], way: [1, 0, 0] } : undefined,
    );
    expect(leavesOf(plan)).toBe(5);
    expect(
      [
        [0, 1, 0],
        [-1, 3, 0],
        [1, 3, 0],
        [0, 6, 0],
        [0, 8, 0],
      ].map((p) => leafAt(plan, p as never)),
    ).toEqual([0, 1, 2, 3, 4]);
    const { shell, whole } = shellOf(block, 0);
    shell.split(whole, plan, INNER).forEach((c, k) => {
      const [i] = c.skin as [number];
      const [a, b, d] = [shell.spot(i), shell.spot(c.skin[1]!), shell.spot(c.skin[2]!)];
      expect(leafAt(plan, [0, 1, 2].map((n) => (a[n]! + b[n]! + d[n]!) / 3) as never)).toBe(k);
    });
  });

  test("割れ口には、表面とは別の、選んだ見た目が付き、向かい合う面は逆を向く", () => {
    const { shell, whole } = shellOf(block, 0.1);
    const [low, high] = shell.split(whole, { at: [0, 4, 0], way: [0, 1, 0] }, INNER) as [
      Lump,
      Lump,
    ];
    const [normal, color] = ["normal", "aColor"].map(
      (n) => shell.lists.find((l) => l.name === n)!.array,
    ) as [number[], number[]];
    expect(new Set(low.core.map((i) => normal[i * 3 + 1]))).toEqual(new Set([1]));
    expect(new Set(high.core.map((i) => normal[i * 3 + 1]))).toEqual(new Set([-1]));
    expect(low.core.every((i) => color[i * 3] === 1)).toBe(true);
    expect(low.skin.every((i) => color[i * 3] === 0)).toBe(true);
    expect(sub(shell.spot(low.core[0]!), [0, 4, 0])[1]).toBeCloseTo(0, 5);
  });
});

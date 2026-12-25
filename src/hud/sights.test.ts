import { describe, expect, it } from "vite-plus/test";
import type { BattleView } from "#/battle/index.ts";
import { Brush } from "#/lettering/index.ts";
import { createWorld, spec } from "#/sim/index.ts";
import { Sights } from "./sights.ts";

const [VW, VH] = [1920, 1080];
const slots = [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 as const }));

interface Written {
  text: string;
  x: number;
  y: number;
}

function look(
  names: Record<number, string>,
  height = 0,
  aside = 0,
): { at: (s: string) => Written; w: World } {
  const written: Written[] = [];
  const g = new Proxy(
    { measureText: (s: string) => ({ width: s.length * 22 }) } as Record<string, unknown>,
    {
      get: (kept, key: string) =>
        kept[key] ??
        ((...a: [string, number, number]) => {
          if (key === "fillText") written.push({ text: a[0], x: a[1], y: a[2] });
        }),
    },
  );
  const w = createWorld({ stage: 0, seed: 1, slots });
  const me = w.fighters.find((f) => f.slot === 0)!;
  const foes = w.fighters.filter((f) => f.team !== me.team);
  me.target = foes[0]!.slot;
  const view = {
    actors: w.fighters.map((f) => ({ slot: f.slot, at: { x: f.slot * 0.2 - 0.6, y: 0, z: 0 } })),
    viewers: [{ follow: { heading: 0 } }],
    project: (_: number, x: number, y: number) => ({
      x: x + aside,
      y: height + y * 0.01,
      front: true,
    }),
  } as unknown as BattleView;
  const sights = new Sights(new Brush(g as unknown as CanvasRenderingContext2D));
  sights.tick(w, me);
  sights.draw(w, view, 0, me, () => "#fff", names, [], VW, VH, 400);
  return { at: (s) => written.find((t) => t.text === s)!, w };
}

type World = ReturnType<typeof createWorld>;

describe("敵の名前", () => {
  it("狙っている敵も狙っていない敵も、機体名が出る。味方の機体名は出ない", () => {
    const { at, w } = look({});
    for (const f of w.fighters.filter((q) => q.slot))
      expect(!!at(spec(f).kana), spec(f).kana).toBe(f.team === 1);
  });

  it("狙っている敵は、上から機体名、ユーザー名、耐久の順に、同じ端で揃えて並ぶ", () => {
    const { at, w } = look({ 2: "カワセミ", 3: "モズ" });
    const f = w.fighters.find((q) => q.slot === 2)!;
    const [name, player, hp] = [at(spec(f).kana), at("カワセミ"), at(String(f.hp))];
    expect(name.y).toBeLessThan(player.y - 18);
    expect(player.y).toBeLessThan(hp.y - 40);
    expect(new Set([name.x, player.x, hp.x]).size).toBe(1);
    expect(at("モズ").y).toBeGreaterThan(at(spec(w.fighters.find((q) => q.slot === 3)!).kana).y);
  });

  it("狙っている敵が画面の上の端にいても、名前は上の戦力の表示に重ならない", () => {
    const { at, w } = look({ 2: "カワセミ" }, 0.95);
    expect(at(spec(w.fighters.find((q) => q.slot === 2)!).kana).y).toBeGreaterThan(156 + 18);
  });

  it("狙っていない敵が画面の横の端にいても、名前は画面からはみ出さない", () => {
    const { at, w } = look({}, 0, 0.96);
    const { kana } = spec(w.fighters.find((q) => q.slot === 3)!);
    expect(at(kana).x + (kana.length * 22) / 2).toBeLessThan(VW);
  });
});

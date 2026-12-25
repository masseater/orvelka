import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { Brush } from "#/lettering/index.ts";
import { alive, createWorld, type World } from "#/sim/index.ts";
import type { Box } from "./slate.ts";

const VH = 1080;
const WIDTHS = [1380, 1440, 1920, 2322];
const slots = [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 as const }));

const spanOf = (c: string): number => (c >= "\u0080" ? 1 : "fijlrt,. ".includes(c) ? 0.22 : 0.37);

function brush(): Brush {
  const kept: Record<string, unknown> = { font: "" };
  kept["measureText"] = (text: string) => ({
    width:
      Number(/([\d.]+)px/.exec(String(kept["font"]))![1]) *
      Array.from(text).reduce((sum, c) => sum + spanOf(c), 0),
  });
  const g = new Proxy(kept, { get: (at, key: string) => at[key] ?? (() => undefined) });
  return new Brush(g as unknown as CanvasRenderingContext2D);
}

const crossed = (a: Box, z: Box): boolean =>
  Math.min(a[2], z[2]) - Math.max(a[0], z[0]) > 1 &&
  Math.min(a[3], z[3]) - Math.max(a[1], z[1]) > 1;

async function tags(vw: number, w: World): Promise<(readonly [string, Box])[]> {
  const { boxOf, fixed, told } = await import("./legend.ts");
  const { Rack } = await import("./rack.ts");
  const { porch } = await import("./forces.ts");
  const b = brush();
  const me = w.fighters[0]!;
  const rack = new Rack(b);
  rack.tick(w, me);
  const [arms] = rack.boxes(vw, VH) as [Box];
  const y = 101 + porch(vw, 2).drop;
  const front = { x: vw / 2, y, color: "", align: "center" } as const;
  const list = [
    ...fixed(w, me, arms, false, vw, VH),
    ...told({ ring: null, alarm: { ...front, coming: false } }, vw),
  ];
  return list.map((t) => [t.key, boxOf(b, t, vw)] as const);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("表示の名札", () => {
  it.each(["", "?lang=en"])("どの幅の窓でも、重ならず、はみ出さない %s", async (search) => {
    vi.stubGlobal("location", { search });
    vi.stubGlobal("document", {});
    vi.resetModules();
    const w = createWorld({ stage: 0, seed: 1, slots });
    for (const vw of WIDTHS) {
      const all = await tags(vw, w);
      expect(all.map(([key]) => key).toSorted()).toEqual(
        ["aimed", "arms", "boost", "burst", "chart", "foes", "force", "life", "mate"].toSorted(),
      );
      for (const [key, [left, top, right, foot]] of all)
        expect([vw, key, left >= 0 && top >= 0 && right <= vw && foot <= VH]).toEqual([
          vw,
          key,
          true,
        ]);
      const hits = all.flatMap(([a, p], i) =>
        all.slice(i + 1).flatMap(([z, q]) => (crossed(p, q) ? [`${vw} ${a} ${z}`] : [])),
      );
      expect(hits).toEqual([]);
    }
  });

  it("落ちている間は、消えている耐久、覚醒、ブーストに名札を付けない", async () => {
    const w = createWorld({ stage: 0, seed: 1, slots });
    const me = w.fighters[0]!;
    me.hp = 0;
    me.state = (await import("#/sim/index.ts")).ST.dead;
    expect(alive(me)).toBe(false);
    const keys = (await tags(1920, w)).map(([key]) => key);
    expect(keys).not.toContain("life");
    expect(keys).not.toContain("boost");
    expect(keys).toContain("force");
  });

  it("狙いの輪が窓の外に出ている間は、輪の名札を出さない", async () => {
    const { told } = await import("./legend.ts");
    const ring = { y: 400, color: "", align: "right", hold: "red" } as const;
    expect(told({ ring: { ...ring, x: 900 }, alarm: null }, 1920)).toHaveLength(1);
    expect(told({ ring: { ...ring, x: 1940 }, alarm: null }, 1920)).toHaveLength(0);
    expect(told({ ring: { ...ring, x: -20 }, alarm: null }, 1920)).toHaveLength(0);
  });
});

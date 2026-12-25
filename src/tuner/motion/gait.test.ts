import { describe, expect, test } from "vite-plus/test";
import { MACHINES } from "#/tuning/index.ts";
import { gaitOf, type Gait } from "./gait.ts";

const KEYS = [
  "start",
  "pace",
  "round",
  "stop",
  "step",
  "span",
  "climb",
  "fall",
  "leap",
  "bend",
] as const satisfies readonly (keyof Gait)[];
const rows = MACHINES.flatMap((m, i) =>
  m.modes.map((q, k) => ({
    id: m.id,
    form: `${m.id}/${q.name}`,
    first: !k,
    own: q.legs,
    gait: gaitOf(i, k),
  })),
);
const apart = (a: Gait, b: Gait): string[] =>
  KEYS.filter((k) => Math.max(a[k], b[k]) > Math.min(a[k], b[k]) * 1.15);
const most = (key: keyof Gait, way: 1 | -1 = 1): string =>
  rows.toSorted((a, b) => (b.gait[key] - a.gait[key]) * way)[0]!.form;

describe("機体ごとの動き", () => {
  test("どの2機も、測った10項目のうち4つ以上が15%を超えて違う", () => {
    const alike = rows.flatMap((a, i) =>
      rows.slice(i + 1).flatMap((b) => {
        const by = apart(a.gait, b.gait);
        return a.id !== b.id && by.length < 4
          ? [`${a.form} と ${b.form} は ${by.join("、") || "どれも同じ"}`]
          : [];
      }),
    );
    expect(alike).toEqual([]);
  });
  test("形態で足が変わるなら、乗って分かるだけ違う", () => {
    for (const q of rows.filter((r) => r.own)) {
      const base = rows.find((r) => r.id === q.id && r.first)!;
      expect(
        KEYS.filter(
          (k) => Math.max(q.gait[k], base.gait[k]) > Math.min(q.gait[k], base.gait[k]) * 1.1,
        ).length,
        q.form,
      ).toBeGreaterThanOrEqual(3);
    }
  });
  test("動きの説明に書いた「全機でいちばん」は、測った値と合う", () => {
    expect({
      start: most("start"),
      pace: most("pace", -1),
      slow: most("pace"),
      small: most("round", -1),
      wide: most("round"),
      slide: most("stop"),
      sharp: most("span", -1),
      long: most("span"),
      low: most("climb", -1),
      high: most("climb"),
      hang: most("fall", -1),
      sink: most("fall"),
      leap: most("leap"),
    }).toEqual({
      start: "cutwater/通常",
      pace: "capstan/逆巻き",
      slow: "limpet/通常",
      small: "semaphore/通常",
      wide: "capstan/緩み",
      slide: "cutwater/通常",
      sharp: "fender/通常",
      long: "foghorn/通常",
      low: "limpet/通常",
      high: "ballast/空荷",
      hang: "sextant/通常",
      sink: "ballast/前積み",
      leap: "fid/通常",
    });
    const firsts = rows.filter((r) => r.first).toSorted((a, b) => a.gait.pace - b.gait.pace);
    expect(firsts[0]!.id).toBe("capstan");
  });
  test("足の値は目盛りの中に収まり、最初の形態はいつも機体の値で動く", () => {
    for (const m of MACHINES) {
      expect(m.modes[0]!.legs, m.name).toBeUndefined();
      for (const g of [m.legs, ...m.modes.flatMap((q) => q.legs ?? [])]) {
        for (const v of [g.halt, g.light, g.float])
          if (v !== undefined) expect(v >= 0 && v <= 1, m.name).toBe(true);
        for (const v of [
          g.dash,
          g.cruise,
          g.fade,
          g.veer,
          g.stride,
          g.snap,
          g.ride,
          g.steer,
          g.low,
          g.walk,
          g.turn,
        ])
          if (v !== undefined) expect(v, m.name).toBeGreaterThan(0);
      }
    }
  });
});

import { describe, expect, it } from "vite-plus/test";
import { MACHINES } from "../src/tuning.ts";
import { COST, HANDS, KIND } from "../src/tuning/language/kinds.ts";
import { handsFor, holdersOf } from "../tools/line.ts";

const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.name, i] as const]));

describe("種別とコストの基準", () => {
  it.each(CREW)("%s: 種別とコストが決める手を、どれも持っている", (_, i) => {
    expect(handsFor(i).filter((h) => !holdersOf(i, h).length).map((h) => HANDS[h])).toEqual([]);
  });
  it.each(CREW)("%s: ダッシュの回数、耐久、撃ちながら落ちる技の数が、コストの基準に収まる", (_, i) => {
    const m = MACHINES[i]!;
    const { dashes, hp: [least, most], falls } = COST[m.cost as keyof typeof COST];
    const kind = KIND[m.kind];
    expect(m.dashes).toBe(dashes + kind.extra);
    expect(m.hp).toBeGreaterThanOrEqual(least);
    expect(m.hp).toBeLessThanOrEqual(most);
    if ((kind.hands as readonly string[]).includes("fall")) expect(holdersOf(i, "fall").length).toBeGreaterThanOrEqual(falls);
  });
});

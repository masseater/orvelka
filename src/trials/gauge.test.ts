import { expect, test } from "vite-plus/test";
import { CARDS } from "#/tuning/index.ts";
import { enter, rig } from "./index.ts";

test("覚醒ゲージは、撃たれると溜まり、覚醒中は当てても撃たれても溜まらない", () => {
  const c = CARDS.get("halyard.main")!;
  const gauges = (burst: number): number[] => {
    const r = rig([c.machine, null, 1, null], { dist: 40 });
    const both = [r.w.fighters[0]!, r.w.fighters[1]!];
    for (const f of both) Object.assign(f, { ex: 30, burstLeft: burst });
    r.play([enter(both[0]!, c)], 60);
    expect(r.log.some((e) => e.t === "hit")).toBe(true);
    return both.map((f) => f.ex);
  };
  for (const ex of gauges(0)) expect(ex).toBeGreaterThan(30);
  for (const ex of gauges(900)) expect(ex).toBeLessThanOrEqual(30);
});

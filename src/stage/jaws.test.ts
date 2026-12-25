import { describe, expect, it } from "vite-plus/test";
import { segmentHit } from "#/sim/index.ts";
import { STAGES, type Stage } from "#/tuning/index.ts";
import { jawsOf, sighted } from "./jaws.ts";

const skulls = STAGES.flatMap((stage) =>
  stage.solids.flatMap((s) => (s.t === "box" && s.tag === "skull" ? [{ stage, s }] : [])),
);

describe("鯨の口の骨", () => {
  it("カメラの見通しだけを遮り、弾と機体は通す", () => {
    expect(skulls.length).toBeGreaterThan(0);
    for (const { stage, s } of skulls) {
      const through = jawsOf(s).map(({ x, z, y0, y1, hx, yaw }) => (of: Stage): boolean => {
        const [far, y] = [hx + 1, (y0 + y1) / 2];
        const [dx, dz] = [Math.cos(yaw) * far, -Math.sin(yaw) * far];
        return segmentHit(of, x - dx, y, z - dz, x + dx, y, z + dz) < 0;
      });
      const open = through.filter((passes) => passes(stage));
      expect(open.length).toBeGreaterThan(through.length / 2);
      for (const passes of open) expect(passes(sighted(stage))).toBe(false);
    }
  });

  it("骨の無いステージの物は増えない", () => {
    for (const stage of STAGES.filter((q) => !skulls.some((k) => k.stage === q)))
      expect(sighted(stage).solids).toEqual(stage.solids);
  });
});

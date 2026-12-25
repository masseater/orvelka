import { describe, expect, it } from "vite-plus/test";
import { ST, bySlot } from "#/sim/index.ts";
import { rig } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { LEAP, REACH, TURN, aheadOf, footworkOf, type Spot } from "./footwork.ts";
import { spacing } from "./panels.ts";

const forms = MACHINES.flatMap((m, i) =>
  footworkOf(i).map((f, k) => ({ id: `${m.id} ${k}`, ...f })),
);
const most = (spots: readonly Spot[], pick: (s: Spot) => number): number =>
  Math.max(...spots.map(pick));

describe("性能の欄の、曲がり方と跳び方の図", () => {
  it("どの形態の軌跡も、枠に収まる", () => {
    for (const { id, turn, leap } of forms) {
      expect(
        most(turn, ([x]) => x),
        `${id} 横`,
      ).toBeLessThanOrEqual(TURN.w);
      expect(
        most(turn, ([, y]) => -y),
        `${id} 前`,
      ).toBeLessThanOrEqual(TURN.h);
      expect(
        most(leap, ([, y]) => -y),
        `${id} 高さ`,
      ).toBeLessThanOrEqual(LEAP.h);
      const touch = leap.findIndex(([, y], k) => k > 20 && y > -0.05);
      expect(leap[touch]![0], `${id} 降りた所`).toBeLessThan(REACH);
    }
  });

  it("動きの違う機体と形態は、図も違う", () => {
    const drawn = forms.map(({ turn, leap }) =>
      JSON.stringify([turn, leap].map((s) => s.map(([x, y]) => [Math.round(x), Math.round(y)]))),
    );
    expect(new Set(drawn).size).toBe(drawn.length);
  });

  it("動きが変わる形態の軌跡は、点線で重ねる", () => {
    for (const [i, m] of MACHINES.entries()) {
      const extra = footworkOf(i).length - 1;
      expect(spacing(i).match(/class="form"/g)?.length ?? 0, m.id).toBe(extra * 2);
    }
    expect(footworkOf(MACHINES.findIndex((m) => m.id === "ballast")).length).toBeGreaterThan(1);
  });

  it("「速度」の目盛りは、実際に1秒で進む距離", () => {
    for (const [i, m] of MACHINES.entries())
      for (const mode of m.modes.keys()) {
        const r = rig([i, null, 0, null], { dist: 1600 });
        const me = bySlot(r.w, 0)!;
        me.mode = mode;
        const run: number[] = [];
        r.play(["8C 8 8C 8*80"], 0, () => {
          if (me.state === ST.dash && run.length < 60) run.push(Math.hypot(me.vx, me.vz));
        });
        const real = run.reduce((sum, v) => sum + v, 0);
        expect(
          Math.abs(aheadOf(i, mode) / real - 1),
          `${m.id} ${mode} ${real.toFixed(1)}`,
        ).toBeLessThan(0.03);
      }
  });
});

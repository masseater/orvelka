import { describe, expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { CARDS, MACHINES, reachOf, type ActionDef } from "#/tuning/index.ts";
import { aims, drill } from "./drill.ts";

const OFF = 16;
const GAP = 9;
const TWIST = 80;
const JERK = 80;
const HOMING = 1.5;

describe("撃つ間に敵が高速で動いても", () => {
  test.each(
    MACHINES.map((m, i) => [m.name, i] as const).filter(([, i]) =>
      [...CARDS.values()].some((c) => c.machine === i && aims(c)),
    ),
  )("%s の銃口は弾の向きと合い、腰と腕は曲がる限りを超えない", (_, machine) => {
    const seen = drill(machine, ["左", "真上", "真下", "背後左"]);
    expect(seen.length).toBeGreaterThan(0);
    for (const s of seen) {
      const at = `${s.card} ${s.scene}`;
      const { up, down } = reachOf(CARDS.get(s.card)!.def as ActionDef);
      expect(s.off, `${at} 銃口と弾の角度`).toBeLessThan(OFF);
      expect(s.gap, `${at} 銃口と弾の筋の距離`).toBeLessThan(GAP);
      expect(s.twist, `${at} 腰のひねり`).toBeLessThan(TWIST);
      expect(s.jerk, `${at} 肩の1コマの回転`).toBeLessThan(JERK);
      expect(s.rise, `${at} 上向き`).toBeLessThan(up / DEG + HOMING);
      expect(s.dip, `${at} 下向き`).toBeLessThan(down / DEG + HOMING);
    }
  });
});

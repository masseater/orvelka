import { describe, expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { CARDS, MACHINES, reachOf, type ActionDef } from "#/tuning/index.ts";
import { aims, drill, tosses } from "./drill.ts";

const GUN = { off: 18, gap: 9, twist: 80 };
const TOSS = { off: 36, gap: 13, twist: 105 };
const JERK = 80;
const HOMING = 1.5;

describe("撃つ間に敵が高速で動いても", () => {
  test.each(
    MACHINES.map((m, i) => [m.name, i] as const).filter(([, i]) =>
      [...CARDS.values()].some((c) => c.machine === i && aims(c)),
    ),
  )("%s の銃口は弾の向きと合い、腰と腕は曲がる限りを超えない", (_, machine) => {
    const seen = drill(machine, ["真上", "真下", "背後左"]);
    expect(seen.length).toBeGreaterThan(0);
    for (const s of seen) {
      const at = `${s.card} ${s.scene}`;
      const card = CARDS.get(s.card)!;
      const { up, down } = reachOf(card.def as ActionDef);
      const { off, gap, twist } = tosses(card) ? TOSS : GUN;
      expect(s.off, `${at} 銃口と弾の角度`).toBeLessThan(off);
      expect(s.gap, `${at} 銃口と弾の筋の距離`).toBeLessThan(gap);
      expect(s.twist, `${at} 腰のひねり`).toBeLessThan(twist);
      expect(s.jerk, `${at} 肩の1コマの回転`).toBeLessThan(JERK);
      expect(s.rise, `${at} 上向き`).toBeLessThan(up / DEG + HOMING);
      expect(s.dip, `${at} 下向き`).toBeLessThan(down / DEG + HOMING);
    }
  });
});

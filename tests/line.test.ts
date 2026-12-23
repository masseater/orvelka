import { describe, expect, test } from "vitest";
import { savable } from "../src/sim/line.ts";
import { ST, bySlot } from "../src/sim/state.ts";
import { SYSTEM } from "../src/tuning.ts";
import { rig } from "./drive.ts";

const L = SYSTEM.line;
const land = (r: ReturnType<typeof rig>, slot: number): void => {
  const f = bySlot(r.w, slot)!;
  f.st = ST.land;
  f.sf = 0;
  f.sd = SYSTEM.landing.overheat;
  f.boost = 0;
  f.vx = 0;
  f.vz = 0;
};

describe("綱", () => {
  test("相方の着地硬直を引き上げ、引いた側がブーストを払う", () => {
    const r = rig([0, 1, 2, 3], { dist: 260 });
    land(r, 1);
    const before = bySlot(r.w, 0)!.boost;
    r.play(["L"]);
    const [a, b] = [bySlot(r.w, 0)!, bySlot(r.w, 1)!];
    expect(b.st).toBe(ST.haul);
    expect(before - a.boost).toBeCloseTo(L.haulCost, 0);
    expect(b.boost).toBeCloseTo(L.haulGive, 0);
    expect(r.log.some((e) => e.t === "haul" && e.a === 0 && e.b === 1)).toBe(true);
  });
  test("引き上げられた側は12Fで動ける", () => {
    const at = (n: number): number => {
      const r = rig([0, 1, 2, 3], { dist: 260 });
      land(r, 1);
      r.play(["L", `5*${n} C*4`], 1);
      return bySlot(r.w, 1)!.st;
    };
    expect(at(4)).toBe(ST.haul);
    expect(at(L.haulFree + 2)).not.toBe(ST.haul);
  });
  test("自分の着地は自分では救えない", () => {
    const r = rig([0, 1, 2, 3], { dist: 260 });
    land(r, 0);
    r.play(["L"]);
    expect(bySlot(r.w, 0)!.st).toBe(ST.land);
    expect(r.log.some((e) => e.t === "haul")).toBe(false);
  });
  test("撃たれた相方は救えない", () => {
    const r = rig([0, 1, 2, 3], { dist: 260 });
    const b = bySlot(r.w, 1)!;
    b.st = ST.stagger;
    b.sf = 0;
    b.sd = 40;
    expect(savable(b)).toBe(false);
    r.play(["L"]);
    expect(r.log.some((e) => e.t === "haul")).toBe(false);
  });
  test("使うと600Fは巻き直しになり、継ぎ縄で90F縮む", () => {
    const r = rig([0, 1, 2, 3], { dist: 260 });
    land(r, 1);
    r.play(["L"], L.haulFrames + 1);
    const k = r.w.lines[0];
    expect(k.cool).toBeGreaterThan(L.cool - 6);
    land(r, 1);
    r.play(["L"], 2);
    expect(r.log.filter((e) => e.t === "haul").length).toBe(1);
  });
  test("引き上げの途中で敵の弾が綱を横切ると切れ、相方はブースト0で落ちる", () => {
    let cut = false;
    for (let wait = 0; wait < 26 && !cut; wait++) {
      const t = rig([0, 1, 0, 1], { dist: 80 });
      const [p, q, s] = [bySlot(t.w, 0)!, bySlot(t.w, 1)!, bySlot(t.w, 2)!];
      p.x = -50; p.z = 6; q.x = 50; q.z = 6;
      s.x = 0; s.z = -40; s.yaw = 0;
      t.play([undefined, undefined, "A"], wait);
      land(t, 1);
      t.play(["L"], L.haulFrames);
      const snap = t.log.find((v) => v.t === "snap");
      if (!snap) continue;
      cut = true;
      expect(snap.a).toBe(1);
      expect(q.boost).toBeLessThan(200);
      expect(t.w.lines[0].cool).toBeGreaterThan(L.cool);
    }
    expect(cut).toBe(true);
  });
  test("張った綱は、歩いて横切った敵をよろけさせ、ステップで横切った敵は通す", () => {
    const run = (move: string): { trip: boolean; hp: number } => {
      const r = rig([0, 1, 2, 3], { dist: 80 });
      const [a, b, e] = [bySlot(r.w, 0)!, bySlot(r.w, 1)!, bySlot(r.w, 2)!];
      a.x = -45; a.z = 0; b.x = 45; b.z = 0;
      e.x = 0; e.z = -9; e.yaw = 0; e.target = 0;
      const hp = e.hp;
      r.play(["L*110", undefined, move]);
      return { trip: r.log.some((v) => v.t === "trip" && v.a === 0 && v.b === 2), hp: hp - e.hp };
    };
    const walk = run("5*24 8*80");
    expect(walk.trip).toBe(true);
    expect(walk.hp).toBe(L.tripDamage);
    const step = run("5*24 8 5*2 8*14");
    expect(step).toEqual({ trip: false, hp: 0 });
  });
  test("張り始めは予兆だけで、当たらない", () => {
    const r = rig([0, 1, 2, 3], { dist: 80 });
    const [a, b, e] = [bySlot(r.w, 0)!, bySlot(r.w, 1)!, bySlot(r.w, 2)!];
    a.x = -45; a.z = 0; b.x = 45; b.z = 0;
    e.x = 0; e.z = 0;
    r.play([`L*${L.hold + L.warn - 1}`]);
    expect(r.log.some((v) => v.t === "taut")).toBe(true);
    expect(r.log.some((v) => v.t === "trip")).toBe(false);
    r.play(["L*6"]);
    expect(r.log.some((v) => v.t === "trip")).toBe(true);
  });
  test("1対1と、相方のいないときは何も起きない", () => {
    const r = rig([0, null, 2, null], { dist: 80 });
    r.play(["L*60"], 10);
    expect(r.log.some((v) => ["haul", "taut", "trip", "snap"].includes(v.t))).toBe(false);
  });
});

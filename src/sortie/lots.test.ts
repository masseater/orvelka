import { describe, expect, it } from "vite-plus/test";
import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import { formOf, sortie, type Form } from "./form.ts";
import { Lots, type Past } from "./lots.ts";

const dice = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
};
const all: Form = { ...formOf({}), me: ANY, mate: ANY, foeA: ANY, foeB: ANY };
const fresh = (seed = 1): { lots: Lots; past: Past } => {
  const past: Past = { own: [], rest: [] };
  return { past, lots: new Lots(() => past, dice(seed)) };
};
describe("ランダムの枠", () => {
  it("自分の機体は、全機が一巡するまで同じものが出ない。二巡目からも、直前の3試合の機体は出ない", () => {
    const { lots } = fresh();
    const got: number[] = [];
    for (let i = 0; i < ROSTER.length * 200; i++) {
      got.push(lots.cast("tag", all).me);
      lots.spend();
    }
    expect(new Set(got.slice(0, ROSTER.length)).size).toBe(ROSTER.length);
    for (let i = 3; i < got.length; i++) expect(new Set(got.slice(i - 3, i + 1)).size).toBe(4);
    for (const m of ROSTER) expect(got.filter((x) => x === m).length).toBeGreaterThan(180);
  });

  it("4機は重ならず、相方と敵は前の試合の3機と替わり、どの機体も同じくらい出る", () => {
    const { lots } = fresh(5);
    const count = new Map<number, number>();
    let last: number[] = [];
    for (let i = 0; i < 1200; i++) {
      const c = lots.cast("tag", all);
      expect(new Set([c.me, c.mate, c.foeA, c.foeB]).size).toBe(4);
      const rest = [c.mate, c.foeA, c.foeB];
      for (const m of rest) {
        expect(last).not.toContain(m);
        count.set(m, (count.get(m) ?? 0) + 1);
      }
      last = rest;
      lots.spend();
    }
    for (const m of ROSTER)
      expect(Math.abs((count.get(m)! * ROSTER.length) / 3600 - 1)).toBeLessThan(0.15);
  });

  it("決めた枠はそのまま使い、ランダムの枠はそれと重ねない。試合を組むまで変わらない", () => {
    const { lots } = fresh(9);
    for (let i = 0; i < 300; i++) {
      const f = { ...all, me: ROSTER[i % 12]!, foeA: ROSTER[(i * 7) % 12]! };
      const c = lots.cast("tag", f);
      expect([c.me, c.foeA, c.lots]).toEqual([f.me, f.foeA, true]);
      expect([c.me, c.foeA]).not.toContain(c.mate);
      expect([c.me, c.foeA, c.mate]).not.toContain(c.foeB);
      expect(lots.cast("tag", f)).toEqual(c);
      expect(sortie("tag", c, { seed: i }).lots).toBe(true);
      lots.spend();
    }
    expect(lots.cast("tag", formOf({})).lots).toBe(false);
    expect(sortie("tag", lots.cast("tag", formOf({})), { seed: 1 })).not.toHaveProperty("lots");
  });

  it("使わない枠は引かない", () => {
    const { lots, past } = fresh();
    lots.cast("solo", all);
    expect([past.own.length, past.rest.length]).toEqual([1, 1]);
    lots.spend();
    lots.cast("course", all);
    expect([past.own.length, past.rest.length]).toEqual([2, 2]);
  });

  it("機体を決めた枠は、ランダムに戻すと別の機体になる", () => {
    const { lots, past } = fresh(3);
    const first = lots.of("me");
    expect(lots.of("me")).toBe(first);
    expect(past.own).toEqual([first]);
    lots.drop("me");
    expect(lots.of("me")).not.toBe(first);
  });
});

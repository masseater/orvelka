import { describe, expect, it } from "vite-plus/test";
import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import { formOf, sortie, type Form } from "./form.ts";
import { Lots, stride, type Past } from "./lots.ts";

const dice = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
};
const all: Form = { ...formOf({}), me: ANY, mate: ANY, foeA: ANY, foeB: ANY };
const fresh = (seed = 1): { lots: Lots; past: Past } => {
  const past: Past = { own: [], rest: [] };
  return { past, lots: new Lots(() => past, dice(seed)) };
};
const sit = (l: Lots, ms: number): string[] => {
  const heard: string[] = [];
  for (let t = 0; t < ms; t += 16) {
    const b = l.tick((l as unknown as { last: number }).last + 16);
    if (b) heard.push(b);
  }
  return heard;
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

  it("一覧の上を通っただけでは引き直さず、決めるたびに別の機体になる", () => {
    const { lots, past } = fresh(3);
    const first = lots.of("me");
    lots.choose("me", ANY);
    expect(lots.of("me")).toBe(first);
    expect(past.own).toEqual([first]);
    expect(lots.gone).toEqual([]);
    lots.face("me");
    expect(lots.gone).toEqual([first]);
    lots.choose("me", ANY);
    const second = lots.of("me");
    expect(second).not.toBe(first);
    lots.choose("me", 4);
    expect(lots.of("me")).not.toBe(second);
  });

  it("ほかの枠を見て回るあいだは、重なっても引き直さない。決めたら替える", () => {
    const { lots } = fresh(4);
    const c = lots.cast("tag", { ...all, me: 0 });
    const over = { ...all, me: c.mate };
    expect(lots.cast("tag", over, true).mate).toBe(c.mate);
    expect(lots.cast("tag", over).mate).not.toBe(c.mate);
  });

  it("回っているあいだ、同じ名前は二度出ない。機体が12から16まで増えても変わらない", () => {
    for (let n = 12; n <= 16; n++)
      expect(
        new Set(Array.from({ length: 9 }, (_, hop) => (hop * stride(n)) % n)).size,
        `${n}機`,
      ).toBe(9);
    const { lots } = fresh(6);
    const me = lots.cast("solo", all).me;
    const seen = [lots.face("me")];
    while (lots.rolling) {
      lots.tick((lots as unknown as { last: number }).last + 16);
      if (lots.face("me") !== seen.at(-1)) seen.push(lots.face("me"));
    }
    expect(seen).toHaveLength(9);
    expect(new Set(seen).size).toBe(9);
    expect(seen.at(-1)).toBe(me);
  });

  it("名前が回ってから、自分、相方、敵の順に止まる。途中で押すとすぐに止まる", () => {
    const { lots } = fresh(8);
    const c = lots.cast("tag", all);
    expect(lots.rolling).toBe(false);
    const seats = ["me", "mate", "foeA", "foeB"] as const;
    expect(seats.map((k) => lots.still(k))).toEqual([false, false, false, false]);
    for (const k of seats) expect(lots.face(k)).not.toBe(c[k]);
    expect(lots.rolling).toBe(true);
    const heard = [...sit(lots, 600)];
    expect(seats.map((k) => lots.still(k))).toEqual([true, false, false, false]);
    expect(lots.face("me")).toBe(c.me);
    heard.push(...sit(lots, 500));
    expect(lots.rolling).toBe(false);
    expect(heard.filter((x) => x === "land")).toHaveLength(4);
    expect(heard.length).toBeLessThan(20);
    expect(seats.map((k) => lots.face(k))).toEqual([c.me, c.mate, c.foeA, c.foeB]);
    expect(sit(lots, 500)).toEqual([]);

    lots.spend();
    lots.cast("tag", all);
    for (const k of seats) lots.face(k);
    lots.land();
    expect(lots.rolling).toBe(false);
    expect(seats.every((k) => lots.still(k))).toBe(true);
  });

  it("画面が固まったあとでも、回っているところから見せる", () => {
    const { lots } = fresh();
    lots.cast("solo", all);
    lots.face("me");
    lots.tick(9000);
    expect(lots.rolling).toBe(true);
  });
});

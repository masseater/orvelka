import { describe, expect, test } from "vitest";
import { CARDS, MACHINES, type ActionDef } from "../src/tuning.ts";
import { type Rig, ready, rig } from "./drive.ts";

const solo = (id: string): Rig => rig([MACHINES.findIndex((m) => m.id === id), null, 0, null], { dist: 120 });
const card = (id: string) => {
  const c = CARDS.get(id)!;
  return { c, slot: c.slot, def: c.def as ActionDef };
};

describe("弾倉", () => {
  const { slot, def } = card("halyard.main");
  const { max, reload } = def.ammo!;
  test("弾は撃った瞬間に減る。撃つ前にダッシュで中断すれば減らない", () => {
    const left = (after: number): number[] => {
      const r = solo("halyard");
      r.play([`A 5*${after} 8C 8 8C 8*30`]);
      return [r.w.fighters[0]!.ammo[slot]!, r.log.filter((e) => e.t === "shoot").length];
    };
    expect(left(def.start - 6)).toEqual([max, 0]);
    expect(left(def.start)).toEqual([max - 1, 1]);
  });
  test("動きで始まる技の弾は、動き出した時に減る", () => {
    const { c, slot: at, def: { glide, start, ammo } } = card("cutwater.spmelee");
    const r = solo("cutwater");
    const script = ready(r.w.fighters[0]!, c);
    r.w.fighters[0]!.ammo[at] = ammo!.max;
    const seen: number[] = [];
    r.play([script], start, (w) => seen.push(w.fighters[0]!.ammo[at]!));
    expect(glide!.from).toBeLessThan(start);
    expect(seen.indexOf(ammo!.max - 1)).toBe(glide!.from - 1);
  });
  test("1発ずつ戻る弾倉は、撃っている間も戻る", () => {
    const r = solo("halyard");
    const f = r.w.fighters[0]!;
    f.ammo[slot] = 3;
    r.play([Array.from({ length: 3 }, () => `A 5*${def.total}`).join(" ")]);
    expect(f.ammo[slot]).toBe(0);
    r.play([], reload - 3 * (def.total + 1));
    expect(r.log.filter((e) => e.t === "shoot")).toHaveLength(3);
    expect(f.ammo[slot]).toBe(1);
  });
  test("撃ち切ってから戻る弾倉は、撃ち終えてから戻り始める", () => {
    const { c, slot: at, def: { total } } = card("halyard.spshot");
    const r = solo("halyard");
    const f = r.w.fighters[0]!;
    const script = ready(f, c);
    f.ammo[at] = 1;
    r.play([script], total - 2);
    expect([f.ammo[at], f.reload[at]]).toEqual([0, 0]);
    r.play([], 20);
    expect(f.reload[at]).toBeGreaterThan(15);
  });
});

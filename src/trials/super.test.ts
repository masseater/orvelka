import { describe, expect, test } from "vite-plus/test";
import { look } from "#/ai/index.ts";
import type { Fighter } from "#/sim/index.ts";
import { CARDS, MACHINES, isMelee, machineIndex, type MoveCard } from "#/tuning/index.ts";
import { enter, rig, struck, type Rig } from "./index.ts";

const supers = [...CARDS.values()].filter((c) => c.weapon === "super");
const spawnsOf = ({ def }: MoveCard) => (isMelee(def) ? [] : (def.spawns ?? []));
const shooting = supers.filter((c) => spawnsOf(c).length).map((c) => [c.id, c] as const);

function unleash(c: MoveCard, dist: number): { r: Rig; me: Fighter; foe: Fighter } {
  const r = rig([c.machine, null, 1, null], { dist });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  Object.assign(foe, { hp: 9999, hpMax: 9999 });
  r.play([enter(me, c)]);
  return { r, me, foe };
}

describe("撃つ覚醒技", () => {
  test.each(["sextant", "fender", "capstan", "semaphore"])(
    "%s は、最後の一撃が100以上で、いちばん重い",
    (id) => {
      const { r, foe } = unleash(CARDS.get(`${id}.super`)!, 80);
      r.play(["5*330"]);
      const beats = new Map<number, number>();
      for (const e of r.log)
        if (e.t === "hit" && e.a === foe.slot) beats.set(e.f, (beats.get(e.f) ?? 0) + e.v);
      const [last = 0, ...others] = [...beats.values()].toReversed();
      expect(last).toBeGreaterThanOrEqual(100);
      expect(last).toBeGreaterThan(Math.max(...others));
    },
  );

  test.each(shooting)("%s は、赤ロックのどこにいる敵も、止まる最後の1発で倒す", (_, c) => {
    const ends = [0.3, 0.6, 0.8, 1].map((share) => {
      const { r, foe } = unleash(c, MACHINES[c.machine]!.lock * share);
      for (let n = 0; n < 400 && !foe.yellowLock; n++) r.play(["5"]);
      return [share, foe.yellowLock, foe.hitstop >= 12];
    });
    expect(ends).toEqual([0.3, 0.6, 0.8, 1].map((share) => [share, 1, true]));
  });

  test.each(shooting)("%s は、最後の1発を撃つまで怯まず、撃ち終えたら怯む", (id, c) => {
    const last = Math.max(...spawnsOf(c).map(({ at }) => at));
    const carriesOn = [1, last, last + 1].map((frame) => {
      const { r, me, foe } = unleash(c, 60);
      for (let n = 0; n < 300 && me.moveFrame < frame; n++) r.play(["5"]);
      struck(r.w, me, foe, "stagger", 0, 1, false);
      return me.action?.id === id;
    });
    expect(carriesOn).toEqual([true, true, false]);
  });

  test("撃ち終えた相方の弾が敵を狙っているあいだ、CPUはその敵を任せる", () => {
    const c = CARDS.get("sextant.super")!;
    const r = rig([c.machine, machineIndex("fender"), machineIndex("halyard"), null], {
      dist: 100,
    });
    const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
    Object.assign(foe, { hp: 9999, hpMax: 9999 });
    me.target = foe.slot;
    const left = (): number => look(r.w, mate).mate!.cutting;
    const before = left();
    r.play([enter(me, c)]);
    for (let n = 0; n < 200 && me.action; n++) r.play(["5"]);
    const during = left();
    for (let n = 0; n < 400 && r.w.shots.length; n++) r.play(["5"]);
    expect([before, during, left()]).toEqual([-1, foe.slot, -1]);
  });
});

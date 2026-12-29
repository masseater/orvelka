import { describe, expect, test } from "vite-plus/test";
import type { Fighter, Shot } from "#/sim/index.ts";
import { CARDS, SYSTEM, type ActionDef } from "#/tuning/index.ts";
import { enter, rig, struck, type Rig } from "./drive.ts";

const senders = [...CARDS.values()].filter((c) => (c.def as ActionDef).mode?.recall);

interface Sent {
  r: Rig;
  me: Fighter;
  foe: Fighter;
  hunters: () => Shot[];
}
function send(id: string): Sent {
  const card = CARDS.get(id)!;
  const r = rig([card.machine, null, 0, null], { dist: 90 });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  Object.assign(foe, { hp: 9999, hpMax: 9999 });
  r.play(["5*2"]);
  r.play([enter(me, card), "5*40"]);
  me.ammo[card.slot] = 0;
  return {
    r,
    me,
    foe,
    hunters: () => r.w.shots.filter((s) => s.source === id && s.spec.kind === "drone" && !s.dead),
  };
}

describe.each(senders.map((c) => [c.id, c] as const))("%s で送り出した物は", (id, card) => {
  const def = card.def as ActionDef;
  const others = [...CARDS.values()].filter(
    (c) =>
      c.machine === card.machine && (c.def as ActionDef).docks === "call" && c.weapon !== "super",
  );
  const held = [...CARDS.values()].filter(
    (c) => c.machine === card.machine && (c.def as ActionDef).docks === "wait",
  );

  test("動く敵のそばに付いて回る", () => {
    const { r, foe, hunters } = send(id);
    const { seek } = def.spawns![0]!.shot;
    const reach = seek! + SYSTEM.shot.drone.height * 2;
    r.play(["5*60"], 0, () => expect(hunters().length).toBe(def.spawns!.length));
    r.play(["5*120", "", "4C 5 4C 4*20 5*90"]);
    for (const s of hunters())
      expect(Math.hypot(s.x - foe.x, s.y - foe.y, s.z - foe.z)).toBeLessThan(reach);
  });

  test("時間が来ると戻り、戻ってから弾を込め直す", () => {
    const { r, me, hunters } = send(id);
    const spent = me.reload[card.slot]!;
    r.play([`5*${me.modeLeft - 2}`]);
    expect(me.mode).toBe(def.mode!.set);
    expect(me.reload[card.slot]).toBe(spent);
    r.play(["5*8"]);
    expect(me.mode).toBe(0);
    expect(hunters()).toEqual([]);
    expect(me.reload[card.slot]).not.toBe(spent);
  });

  test.each(held.map((c) => [c.def.label, c] as const))("戻るまで %s は撃てない", (_, c) => {
    const { r, me, hunters } = send(id);
    r.play([`${enter(me, c)} 5*20`]);
    expect(me.action).toBeNull();
    expect(hunters()).toHaveLength(def.spawns!.length);
    r.play([`5*${me.modeLeft + 2}`]);
    r.play([enter(me, c)]);
    expect(me.action?.id).toBe(c.id);
  });

  test("ダウンすると戻る", () => {
    const { r, me, foe, hunters } = send(id);
    struck(r.w, me, foe, "knock", 0, 1, false);
    r.play(["5*2"]);
    expect(me.mode).toBe(0);
    expect(hunters()).toEqual([]);
  });

  test.each(others.map((c) => [c.def.label, c] as const))("%s を出すと戻る", (_, c) => {
    const { r, me, hunters } = send(id);
    r.play([enter(me, c), "5*3"]);
    expect(me.mode).toBe(0);
    expect(hunters()).toEqual([]);
  });
});

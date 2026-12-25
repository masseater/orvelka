import { expect, test } from "vite-plus/test";
import { wrap } from "#/math.ts";
import { Actor } from "#/motion/index.ts";
import { NEUTRAL, stepWorld } from "#/sim/index.ts";
import { parse, rig } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";

test("SKIPJACK の3連射は、1発ごとに上体の向きを滑らかに変え、撃つ腕を下げずに続く", () => {
  const { w } = rig([MACHINES.findIndex((m) => m.id === "skipjack"), null, 0], { dist: 90 });
  const me = w.fighters[0]!;
  const actor = new Actor(me.slot, me);
  const turns: number[] = [];
  const fired: number[] = [];
  const heights: number[] = [];
  for (const word of parse("5A 5*15 5A 5*15 5A 5*20")) {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    actor.tick(w, me);
    actor.place(w, me, 1);
    const chest = actor.rig.bones["chest"]!.matrixWorld.elements;
    turns.push(wrap(Math.atan2(chest[8]!, chest[10]!) - me.yaw));
    if (me.action?.spawns?.some((s) => s.at === me.moveFrame)) fired.push(turns.length - 1);
    if (fired.length && fired.length < 3)
      heights.push(actor.rig.bones["wristL"]!.matrixWorld.elements[13]! - me.y);
  }
  const [first, second, third] = fired.map((i) => turns[i]!);
  expect(second! - first!).toBeGreaterThan(0.3);
  expect(second! - third!).toBeGreaterThan(0.6);
  expect(Math.min(...heights)).toBeGreaterThan(Math.max(...heights) - 1.5);
  expect(Math.max(...turns.slice(1).map((v, i) => Math.abs(v - turns[i]!)))).toBeLessThan(0.2);
});

import { expect, test } from "vite-plus/test";
import { BTN, bySlot, createWorld } from "#/sim/index.ts";
import { MACHINES, weightsAt } from "#/tuning/index.ts";
import { MELEE_STARTS } from "./book.ts";
import { Kit } from "./kit.ts";
import { startMelee } from "./perform.ts";

test("格闘を出すとき、溜めかけの射撃は放して派生に使えるようにし、溜めきった射撃は持ち続ける", () => {
  const heldAfterMelee = (shotHold: number): number => {
    const slots = [{ machine: 0, burst: 0 as const }, null, null, null];
    const me = bySlot(createWorld({ stage: 0, seed: 1, slots }), 0)!;
    me.input.shotHold = shotHold;
    const kit = new Kit(0, 0, 1, weightsAt(0));
    kit.mind.heldButtons = BTN.shot;
    startMelee(kit, me, MELEE_STARTS[0]![0]!);
    return kit.mind.heldButtons;
  };
  const { shot } = MACHINES[0]!.charge;
  expect([heldAfterMelee(shot - 1), heldAfterMelee(shot)]).toEqual([0, BTN.shot]);
});

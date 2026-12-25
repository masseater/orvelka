import { describe, expect, test } from "vite-plus/test";
import { BTN, NEUTRAL, packPad } from "../src/sim/input.ts";
import { ST } from "../src/sim/state.ts";
import { MACHINES, SYSTEM } from "../src/tuning.ts";
import { rig } from "./drive.ts";

describe("時間切れ", () => {
  test.each([["自分たち", [3000, 1500], 0], ["相手", [1500, 3000], 1], ["引き分け", [3000, 3000], 2]] as const)("戦力ゲージの残りが多いほうが勝つ。%s", (_, gauge, winner) => {
    const r = rig([0, 0, 0, 0], { dist: 400 });
    Object.assign(r.w, { gauge: [...gauge], timeLeft: 3 });
    r.play([], 2);
    expect(r.w.over).toBe(0);
    r.play([], 1);
    expect([r.w.over, r.w.winner]).toEqual([1, winner]);
  });
});

describe("着地の隙", () => {
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s は、溜めた射撃を撃つと、着地の途中から動ける", (_, machine) => {
    const r = rig([machine, null, 0, null], { dist: 200 });
    const me = r.w.fighters[0]!;
    const held = packPad({ x: 0, y: 0, btn: BTN.shot });
    Object.assign(me, { y: 6, grounded: 0, st: ST.fall, boost: 0 });
    for (let i = 0; i < 200 && me.st !== ST.land; i++) r.step([held]);
    r.step([held]);
    expect([me.st, me.sd]).toEqual([ST.land, SYSTEM.landing.overheat]);
    me.input.shotHold = MACHINES[machine]!.charge.shot;
    r.step([NEUTRAL]);
    expect(me.act).toBe(MACHINES[machine]!.actions.chargeShot);
  });
});

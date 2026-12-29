import { expect, test } from "vite-plus/test";
import { NEUTRAL, createWorld, stepWorld } from "#/sim/index.ts";
import { Tally } from "./tally.ts";

const seconds = (n: number): number => Math.round(n * 60);

test("与えたダメージは、最後に当ててから約3秒残り、次に当てた相手の数字へすぐ替わる", () => {
  const w = createWorld({
    stage: 0,
    seed: 1,
    slots: [{ machine: 0, burst: 0 }, null, { machine: 0, burst: 0 }, { machine: 0, burst: 0 }],
  });
  const [me, near, far] = w.fighters as [
    (typeof w.fighters)[0],
    (typeof w.fighters)[0],
    (typeof w.fighters)[0],
  ];
  const tally = new Tally();
  const wait = (frames: number): void => {
    for (let i = 0; i < frames; i++) {
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      tally.tick(w, me);
    }
  };
  const strike = (slot: number, v: number): void => {
    w.events = [{ t: "hit", a: slot, b: me.slot, v } as (typeof w.events)[number]];
    tally.tick(w, me);
  };
  wait(1);
  strike(near.slot, 70);
  wait(seconds(2.8));
  expect(tally.shown(near.slot)?.dmg).toBe(70);
  strike(far.slot, 90);
  expect(tally.shown(near.slot)?.dmg).toBe(90);
  wait(seconds(3));
  expect(tally.shown(near.slot)).toBeUndefined();
});

import { expect, it } from "vite-plus/test";
import { NEUTRAL } from "../src/sim/input.ts";
import { Tally } from "../src/ui/tally.ts";
import { rig, struck } from "./drive.ts";

const REST = 400;

it("与えたダメージの数字は、敵ごとに、続けて当てた1回のつなぎの分だけを足す", () => {
  const { w, step } = rig([0, null, 1, 2]);
  const [me, a, b] = w.fighters;
  const tally = new Tally();
  const hit = (foe: typeof a, dmg: number): void => {
    w.events = [];
    struck(w, foe!, me!, "stagger", 0, 1, true, 0, { dmg });
    tally.tick(w, me!);
  };
  const wait = (frames: number): void => {
    for (let i = 0; i < frames; i++) {
      step([NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      tally.tick(w, me!);
    }
  };
  hit(b, 200);
  wait(20);
  hit(a, 40);
  expect(tally.shown(a!.slot)).toMatchObject({ hits: 1, dmg: 40 });
  expect(tally.shown(b!.slot)).toMatchObject({ hits: 1, dmg: 200 });
  wait(20);
  hit(a, 30);
  expect(tally.shown(a!.slot)).toMatchObject({ hits: 2, dmg: 70 });
  wait(REST);
  expect(tally.shown(a!.slot)).toBeUndefined();
  hit(a, 30);
  expect(tally.shown(a!.slot)).toMatchObject({ hits: 1, dmg: 30 });
});

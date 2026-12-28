import { expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { createWorld } from "#/sim/create.ts";
import { aimAt, followWithAim } from "./bearing.ts";

test("狙いは、1コマに決めた角度まで敵を追い、追い付いたら敵に重なる", () => {
  const w = createWorld({
    stage: 0,
    seed: 1,
    slots: [{ machine: 0, burst: 0 }, null, { machine: 0, burst: 0 }, null],
  });
  const [me, foe] = [w.fighters[0]!, w.fighters[1]!];
  const off = (): number => {
    const [a, b] = [
      Math.atan2(me.aimX - me.x, me.aimZ - me.z),
      Math.atan2(foe.x - me.x, foe.z - me.z),
    ];
    return Math.abs(a - b) / DEG;
  };
  aimAt(me, foe);
  foe.x += 30;
  const start = off();
  followWithAim(me, foe, 4 * DEG);
  expect(off()).toBeCloseTo(start - 4, 1);
  for (let i = 0; i < 10; i++) followWithAim(me, foe, 4 * DEG);
  expect([me.aimX, me.aimY, me.aimZ]).toEqual([foe.x, foe.y, foe.z]);
});

import { expect, it } from "vite-plus/test";
import { createWorld } from "#/sim/index.ts";
import { Bout } from "./bout.ts";

const slots = [0, 1, 7, 4].map((machine) => ({ machine, burst: 0 as const }));

it("背景の試合は、入場のあとの途中から始まり、時間が切れると次の試合に替わる", () => {
  const bout = new Bout({ stage: 0, seed: 7, slots, frames: 600 }, [2, 2, 2, 2]);
  const { world } = bout;
  const start = world.frame;
  const fresh = createWorld({ stage: 0, seed: 7, slots });
  expect(start).toBeGreaterThan(300);
  expect(world.fighters.map((f) => [f.x, f.z])).not.toEqual(fresh.fighters.map((f) => [f.x, f.z]));
  const spots = world.fighters.map((f) => f.x);
  const beats = Array.from({ length: 200 }, () => bout.tick());
  expect(beats.filter(Boolean)).toHaveLength(1);
  expect(bout.world).toBe(world);
  expect([!!world.over, world.frame]).toEqual([false, start + 200 - beats.indexOf(true) - 1]);
  expect(world.fighters.map((f) => f.x)).not.toEqual(spots);
});

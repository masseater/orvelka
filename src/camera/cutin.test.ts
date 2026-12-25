import { beforeAll, expect, test } from "vite-plus/test";
import { load } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { createWorld, type SimEvent, type World } from "#/sim/index.ts";
import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import { Cutin } from "./cutin.ts";

const { halt } = SYSTEM.ex;

beforeAll(async () => {
  for (const n of [0, 1]) await load(MACHINES[n]!.id);
});

test("自分より先に相手が覚醒していたと後から分かったら、相手のカットインに替わり、取り消された自分の爆発は出ない", () => {
  const w = createWorld({
    stage: 0,
    seed: 1,
    slots: [{ machine: 0, burst: 0 }, { machine: 1, burst: 0 }, null, null],
  });
  const cutin = new Cutin(
    w.fighters.map((f) => new Actor(f.slot, f)),
    w,
    [0, 1, 0],
  );
  const exploded: number[] = [];
  const show = (left: number, by: number, ...bursts: number[]): number | undefined => {
    const events = bursts.map((a): SimEvent => ({
      t: "burst",
      a,
      b: -1,
      x: 0,
      y: 0,
      z: 0,
      v: 0,
      s: "",
    }));
    const now: World = { ...w, halt: left, haltBy: by, events };
    if (!cutin.tick(now)) exploded.push(...cutin.told(now).events.map((e) => e.a));
    return cutin.at(1)?.slot;
  };
  show(halt, 0, 0);
  expect(show(halt - 1, 0)).toBe(0);
  show(halt - 5, 1, 1);
  for (let left = halt - 6; left >= 0; left--) expect(show(left, left ? 1 : -1)).toBe(1);
  show(0, -1);
  expect(exploded).toEqual([1]);
});

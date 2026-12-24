import { describe, expect, test } from "vitest";
import { climbOf } from "../src/sim/lift.ts";
import { ST, bySlot } from "../src/sim/state.ts";
import { type Lift, MACHINES, SYSTEM } from "../src/tuning.ts";
import { rig } from "./drive.ts";

const ALL = MACHINES.map((_, i) => i);
const { ceiling } = SYSTEM.move;

interface Moment {
  y: number;
  vy: number;
  st: number;
  boost: number;
}
const track = (m: number, script: string, from = 0): Moment[] => {
  const r = rig([m, null, 0, null], { dist: 500 });
  const f = bySlot(r.w, 0)!;
  if (from) Object.assign(f, { y: from, grounded: 0, st: ST.fall });
  const seen: Moment[] = [];
  r.play([script], 0, () => seen.push({ y: f.y, vy: f.vy, st: f.st, boost: f.boost }));
  return seen;
};
const grows = (key: keyof Lift, value: (m: number) => number): void => {
  const order = [...ALL].sort((a, b) => MACHINES[a]!.lift[key] - MACHINES[b]!.lift[key]);
  const got = order.map((m) => ({ name: MACHINES[m]!.name, at: MACHINES[m]!.lift[key], value: value(m) }));
  for (const [i, q] of got.entries()) if (i) expect(q.value, `${got[i - 1]!.name}→${q.name}`).toBeGreaterThanOrEqual(got[i - 1]!.value);
  expect(got.at(-1)!.value).toBeGreaterThan(got[0]!.value * 1.2);
};

describe("上昇と落下", () => {
  test("軽い機体ほど、少し押しただけでも、押し続けても高く上がる", () => {
    const high = (script: string) => (m: number) => Math.max(...track(m, script).map((o) => o.y));
    grows("light", high("5C 5*90"));
    grows("light", high("5C*20 5*120"));
  });
  test("浮く機体ほど、同じ高さから長く落ちる", () => {
    grows("float", (m) => track(m, "5*240", 100).findIndex((o) => o.y <= 0));
  });
  test("どの機体も、上がり続けられる時間は同じ", () => {
    const climb = (m: number): number => track(m, "5C*200").filter((o) => o.st === ST.rise && o.boost > 0).length;
    expect(new Set(ALL.map(climb)).size).toBe(1);
  });
  test("押した次のコマには、もう上がっている", () => {
    for (const m of ALL) expect(track(m, "5C*2")[1]!.vy, MACHINES[m]!.name).toBeGreaterThan(0);
  });
  test("天井へは、ぶつからずに緩やかに止まる", () => {
    for (const m of ALL) {
      const up = track(m, "5C*140");
      const jolts = up.slice(2).map((o, i) => up[i + 1]!.vy - o.vy);
      expect(Math.max(...jolts), MACHINES[m]!.name).toBeLessThan(climbOf(MACHINES[m]!, 0).rise * 0.2);
      expect(Math.max(...up.map((o) => o.y)), MACHINES[m]!.name).toBeLessThan(ceiling);
    }
  });
  test("目盛りは0から1。最初の形態は、いつも機体の値で動く", () => {
    for (const m of MACHINES) {
      for (const { light, float } of [m.lift, ...m.modes.flatMap((q) => q.lift ?? [])]) {
        expect(light, m.name).toBeGreaterThanOrEqual(0);
        expect(light, m.name).toBeLessThanOrEqual(1);
        expect(float, m.name).toBeGreaterThanOrEqual(0);
        expect(float, m.name).toBeLessThanOrEqual(1);
      }
      expect(m.modes[0]!.lift, m.name).toBeUndefined();
    }
  });
});

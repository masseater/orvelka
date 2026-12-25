import { describe, expect, test } from "vite-plus/test";
import { bySlot, createWorld, stepWorld, type World } from "#/sim/index.ts";
import type { TrainingOptions } from "./dummy.ts";
import { Training } from "./training.ts";

const match = (options: Partial<TrainingOptions>): { w: World; t: Training } => {
  const w = createWorld({
    stage: 0,
    seed: 3,
    training: true,
    slots: [{ machine: 0, burst: 0 }, null, { machine: 10, burst: 0 }, null],
  });
  const t = new Training(0, 2);
  Object.assign(t.options, options);
  return { w, t };
};
const step = ({ w, t }: ReturnType<typeof match>, times = 1): number[] => {
  const sent: number[] = [];
  for (let i = 0; i < times; i++) {
    const [me, foe] = t.pads(w, 5);
    stepWorld(w, [me, 5, foe, 5]);
    t.after(w);
    sent.push(foe);
  }
  return sent;
};
const shares = (w: World): number[] =>
  [0, 2].map((slot) => bySlot(w, slot)!).map((f) => Math.round((f.hp / f.hpMax) * 100));

describe("トレーニングの設定", () => {
  test("耐久の残りを選ぶと、2機ともその割合になり、減らしても戻る", () => {
    const m = match({ hull: 0.33 });
    step(m);
    expect(shares(m.w)).toEqual([33, 33]);
    bySlot(m.w, 2)!.hp = 1;
    step(m);
    expect(shares(m.w)).toEqual([33, 33]);
  });
  test("耐久が戻らない設定では、残りを選び直したときと位置を戻したときだけ揃う", () => {
    const m = match({ hull: 0.5, heal: false });
    step(m);
    const foe = bySlot(m.w, 2)!;
    foe.hp = 40;
    step(m);
    expect(foe.hp).toBe(40);
    m.t.options.hull = 0.2;
    step(m);
    expect(shares(m.w)).toEqual([20, 20]);
    foe.hp = foe.hpMax;
    m.t.rewind();
    step(m);
    expect(shares(m.w)).toEqual([20, 20]);
  });
  test("CPUの強さを変えると、同じ場面でも違う動きをする", () => {
    const [weak, strong] = [0, 5].map((level) => step(match({ dummy: "cpu", level }), 600));
    expect(weak).not.toEqual(strong);
    const m = match({ dummy: "cpu", level: 0 });
    step(m);
    m.t.options.level = 5;
    expect(step(m, 600)).not.toEqual(weak!.slice(1));
  });
});

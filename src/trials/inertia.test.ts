import { describe, expect, test } from "vite-plus/test";
import { ST, glideSpeed, legsOf, type Fighter } from "#/sim/index.ts";
import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import { rig, struck, type Rig } from "./drive.ts";

const HIGH = "5C*70 5*4";
const DASH = "8C 8 8C 8*20";
const MORPH = "8C 5C 8C*50";
const bodies = MACHINES.flatMap((m, machine) =>
  m.modes.map((_, mode) => ({ name: `${m.id}.${mode}`, machine, mode })),
);
const speed = (f: Fighter): number => Math.hypot(f.vx, f.vz);
const floor = (f: Fighter): number => {
  const m = MACHINES[f.machine]!;
  return SYSTEM.inertia.least * glideSpeed(legsOf(m, f.mode)) * m.modes[f.mode]!.speed;
};

function alone(machine: number, mode = 0): { r: Rig; me: Fighter; foe: Fighter } {
  const r = rig([machine, null, 0, null], { dist: 900 });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  Object.assign(me, { mode, ex: 100 });
  return { r, me, foe };
}

describe("慣性", () => {
  const stops = {
    ダッシュ: { script: `${HIGH} ${DASH}`, after: "5*40", from: ST.dashEnd },
    盾: { script: `${HIGH} ${DASH} 2 5`, after: "8 5*30", from: ST.guard },
    覚醒: { script: `${HIGH} ${DASH}`, after: "5E 5*70", from: ST.burst },
  };
  test.each(Object.entries(stops))(
    "%s をやめても、空中では最低値より遅くならない",
    (_, { script, after, from }) => {
      for (const { name, machine, mode } of bodies) {
        const { r, me } = alone(machine, mode);
        r.play([script]);
        let least = 0;
        let seen = false;
        r.play([after], 0, () => {
          if (me.state === from && !seen) [seen, least] = [true, Math.min(speed(me), floor(me))];
          if (seen && !me.grounded) expect(speed(me), name).toBeGreaterThan(least * 0.99);
        });
        expect(seen, name).toBe(true);
      }
    },
  );

  test("ステップは、そのまま終えれば止まり、ジャンプでキャンセルすれば勢いが残る", () => {
    for (const { name, machine, mode } of bodies) {
      const after = (rest: string): number => {
        const { r, me } = alone(machine, mode);
        r.play([`${HIGH} 6 5 6 5*6 ${rest}`]);
        expect(me.grounded, name).toBe(0);
        return speed(me);
      };
      expect(after("5*34"), name).toBeLessThan(after("5C*4 5*30") * 0.7);
    }
  });

  test("変形を解いても、進む速さも昇る速さも1コマで途切れない", () => {
    for (const { name, machine } of bodies.filter((b) => !b.mode && MACHINES[b.machine]!.morph)) {
      const { r, me } = alone(machine);
      r.play([`${HIGH} ${MORPH}`]);
      expect(me.state, name).toBe(ST.morph);
      let [v, vy] = [speed(me), me.vy];
      r.play(["5*30"], 0, () => {
        expect(speed(me), name).toBeGreaterThan(v * 0.9);
        expect(vy - me.vy, name).toBeLessThan(0.15);
        [v, vy] = [speed(me), me.vy];
      });
    }
  });

  test("落ちながら足を止めて撃っても、落ちる勢いは1コマで消えない", () => {
    for (const { name, machine } of bodies.filter((b) => !b.mode)) {
      const { r, me } = alone(machine);
      const sub = MACHINES[machine]!.actions.sub[0];
      if (sub?.move !== "stop" || sub.glide) continue;
      Object.assign(me, { y: 150, vy: -1.2, grounded: 0, state: ST.fall });
      let vy = me.vy;
      r.play(["5S 5*3"], 0, () => {
        if (vy < -0.1) expect(me.vy, name).toBeLessThan(vy * 0.6);
        vy = me.vy;
      });
      expect(me.state, name).toBe(ST.act);
    }
  });

  test("着地しても、0.2秒は勢いの4分の1が残る", () => {
    for (const { name, machine, mode } of bodies) {
      const { r, me } = alone(machine, mode);
      Object.assign(me, { vz: -2, vy: -0.4, y: 0.2, grounded: 0, state: ST.fall });
      r.play(["5"]);
      expect(me.state, name).toBe(ST.land);
      const v = speed(me);
      r.play(["5*12"]);
      expect(speed(me), name).toBeGreaterThan(v / 4);
    }
  });

  test("射撃を受けても、その場で受け身を取っても、飛んでいた勢いが残る", () => {
    const { r, me, foe } = alone(0);
    Object.assign(me, { y: 60, vx: 2, grounded: 0, state: ST.fall });
    struck(r.w, me, foe, "stagger", 0, 1, false);
    expect(me.vx).toBeGreaterThan(0.9);
    struck(r.w, me, foe, "knock", 1, 0, false);
    let v = speed(me);
    for (let i = 0; i < 200 && me.state !== ST.ukemi; i++) {
      v = speed(me);
      r.play([i % 2 ? "5C" : "5"]);
    }
    expect(me.state).toBe(ST.ukemi);
    expect(speed(me)).toBeGreaterThan(v * 0.9);
  });
});

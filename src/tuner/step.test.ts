import { describe, expect, test } from "vite-plus/test";
import { wrap } from "#/math.ts";
import { ST, type Fighter } from "#/sim/index.ts";
import { ready, rig, type Rig } from "#/trials/index.ts";
import { CARDS, MACHINES, SYSTEM } from "#/tuning/index.ts";
import { HIGH, slip } from "./measure.ts";

const field = (machine = 0, dist = 900): { r: Rig; me: Fighter } => {
  const r = rig([machine, null, 0, null], { dist });
  return { r, me: r.w.fighters[0]! };
};
const run = (script: string): number => {
  const { r, me } = field();
  const x = me.x;
  let far = 0;
  r.play([`${script} 5*40`], 0, () => {
    if (me.state === ST.step) far = me.x - x;
  });
  return far;
};
const steps = (script: string, dist = 100): number[] => {
  const { r } = field(0, dist);
  r.play([script]);
  return r.log.filter((e) => e.t === "step" && e.a === 0).map((e) => e.f);
};
const [SHORT, LONG] = [slip(0, false), slip(0, true)];
const PAUSE = SHORT.frames + SYSTEM.step.end;

describe("ステップ", () => {
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s は、離すと定義の短い距離、入れたままだと長い距離まで進み、勢いを残して流れる",
    (_, m) => {
      const { stride, snap, ride } = MACHINES[m]!.legs;
      const rate = MACHINES[m]!.modes[0]!.speed;
      for (const high of [false, true])
        for (const held of [false, true]) {
          const s = slip(m, held, { before: high ? HIGH : "" });
          const want = (held ? SYSTEM.step.heldDistance : SYSTEM.step.distance) * stride * rate;
          expect(Math.abs(s.step - want), `${s.step}`).toBeLessThan(
            (SYSTEM.step.kick * snap) / 2 + want * 0.05,
          );
          expect(s.speeds[0]!).toBeGreaterThan(SYSTEM.step.kick * snap * rate * 0.95);
          expect(s.total).toBeGreaterThan(s.step);
          const after = s.speeds.slice(s.frames, s.frames + (high ? 99 : SYSTEM.step.end - 1));
          after.forEach((v, i) =>
            expect(v / s.speeds[s.frames + i - 1]!, `${i}F`).toBeGreaterThan(
              1 - SYSTEM.step.endLoss / ride - 0.002,
            ),
          );
        }
    },
  );
  test("動きながら踏むと、どの向きへも直前より速く出る。上限があり、ステップを続けて踏んでも速くならない", () => {
    const firsts = (m: number, script: string): [was: number, first: number][] => {
      const { r, me } = field(m);
      const out: [number, number][] = [];
      let [was, run] = [0, 0];
      r.play([script], 0, () => {
        const v = Math.hypot(me.vx, me.vz);
        if (me.state === ST.step && (!run || me.stepDistance < run)) out.push([was, v]);
        run = me.state === ST.step ? me.stepDistance : 0;
        was = v;
      });
      return out;
    };
    MACHINES.forEach(({ name, legs: { snap }, modes }, m) => {
      const [least, most] = [SYSTEM.step.kick, SYSTEM.step.kickMax].map(
        (v) => v * snap * modes[0]!.speed,
      ) as [number, number];
      for (const way of ["6 5 6", "8 5 8", "4 5 4"]) {
        const [[was, first]] = firsts(m, `6C 6 6C 6*20 5 ${way}`) as [[number, number]];
        expect(was, name).toBeGreaterThan(1);
        expect(first, `${name} ${way}`).toBeCloseTo(
          Math.max(least, Math.min(was * SYSTEM.step.carryOver, most)),
          9,
        );
      }
      const chain = firsts(
        m,
        `5*4 ${["6", "8", "4", "2"].map((d) => `${d} 5 ${d} 5*${SYSTEM.step.repeatAfter}`).join(" ")}`,
      );
      expect(
        chain.map(([, first]) => first),
        name,
      ).toEqual([least, least, least, least].map((v) => expect.closeTo(v, 9)));
    });
  });
  test("途中でレバーを離すか、別の向きへ入れると、長い距離まで行かずに終わる", () => {
    const [short, long] = [run("6 5 6"), run(`6 5 6*${LONG.frames * 2}`)];
    const some = Math.round((SHORT.frames + LONG.frames) / 2);
    for (const script of [`6 5 6*${some}`, `6 5 6*${some} 8*4`]) {
      expect(run(script)).toBeGreaterThan(short);
      expect(run(script)).toBeLessThan(long);
    }
  });
  test("延びているあいだに飛んでくる弾の誘導は切れない", () => {
    const { r, me } = field(0, 130);
    const cuts: number[] = [];
    r.play([`6 5 6*30`], 0, () => {
      if (me.state === ST.step && me.homingCutLeft > 0) cuts.push(me.stateFrame);
    });
    expect(cuts.length).toBeGreaterThan(0);
    expect(Math.max(...cuts)).toBeLessThan(SHORT.frames);
  });
  test("機体の向きは変わらない。相手の方へ向き直るのは、攻撃を出したとき", () => {
    for (const [before, d] of [
      ["6C 6 6C 6*12 5*2", "4"],
      ["2C 2 2C 2*12 5*2", "6"],
      ["4*20 5*2", "8"],
    ] as const) {
      const { r, me } = field(0, 160);
      r.play([before]);
      const kept: number[] = [];
      r.play([`${d} 5 ${d}*20 5*${PAUSE}`], 0, () => {
        if (me.state === ST.step || me.state === ST.stepEnd) kept.push(me.yaw);
      });
      expect(kept.length).toBeGreaterThanOrEqual(SHORT.frames - 1);
      expect(new Set(kept).size).toBe(1);
      expect(Math.abs(wrap(kept[0]! - Math.PI))).toBeGreaterThan(before.startsWith("4*") ? 0.5 : 1);
    }
  });
  test("同じ方向へは続けて出ない。硬直が解けるか、別の方向、ダッシュ、ジャンプ、攻撃を挟めば出る", () => {
    const again = `${"6 5 ".repeat(8)}5`;
    expect(steps(`6 5 ${again}`).length).toBe(1);
    const [first, second] = steps(`6 5 ${"6 5 ".repeat(PAUSE)}`);
    expect(second! - first!).toBeGreaterThanOrEqual(PAUSE);
    for (const way of ["4 5 4", "8 5 8", "2 5 2"])
      expect([
        way,
        steps(`6 5 6*2 5*${SYSTEM.step.repeatAfter} ${way} 5*${SYSTEM.step.repeatAfter} 6 5 6 5*4`)
          .length,
      ]).toEqual([way, 3]);
    for (const between of ["5C 5 5C 5*8", "5C*3 5*2", "5A 5*3", "5B 5*12"])
      expect([between, steps(`6 5 6*2 5*${SHORT.frames} ${between} 6 5 6 5*4`, 30).length]).toEqual(
        [between, 2],
      );
  });
  test("出なかったステップは、あとから出てこない。同時に押したジャンプは出る", () => {
    expect(steps(`6 5 6*2 5*${PAUSE - 8} 6 5 6 5*40`).length).toBe(1);
    const { r, me } = field(0, 100);
    r.play(["6 5 6*2 5*12 6 5 6C*4"]);
    expect(me.state).toBe(ST.rise);
  });
  test("ステップからのジャンプは、その瞬間の速さを決めた割合で引き継ぐ。止まりきってからでは残らない", () => {
    const leap = (wait: number): [before: number, after: number] => {
      const { r, me } = field();
      r.play([`6 5 6 5*${wait}`]);
      const before = Math.hypot(me.vx, me.vz);
      r.play(["5C"]);
      expect(me.state).toBe(ST.rise);
      return [before, Math.hypot(me.vx, me.vz)];
    };
    for (const wait of [2, 8, SHORT.frames - 4]) {
      const [before, after] = leap(wait);
      expect(before).toBeGreaterThan(SYSTEM.step.holdSpeed * 0.9);
      expect(Math.abs(after / before - SYSTEM.step.jumpKeep), `${wait}F`).toBeLessThan(0.06);
    }
    expect(leap(PAUSE + 60)[1]).toBeLessThan(0.1);
  });
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s の主射と前格闘を、当たる直前のステップで避けられる",
    (_, m) => {
      for (const key of ["main", "melee.f"]) {
        const c = [...CARDS.values()].find((q) => q.machine === m && q.key === key)!;
        const far = key === "main" ? Math.min(110, MACHINES[m]!.lock - 20) : 34;
        const hits = (word: string): number[] => {
          const r = rig([m, null, 6, null], { dist: far });
          r.w.fighters[1]!.hp = 9999;
          r.play([`${ready(r.w.fighters[0]!, c)} 5*120`, undefined, word]);
          return r.log.filter((e) => e.t === "hit" && e.b === 0).map((e) => e.f);
        };
        const first = hits("5*120")[0]!;
        expect([c.id, first > 0]).toEqual([c.id, true]);
        for (const d of ["6", "4"])
          expect([c.id, d, hits(`5*${first - 13} ${d} 5 ${d}*8 5*60`)]).toEqual([c.id, d, []]);
      }
    },
  );
});

describe("建物の上で足場がなくなったら", () => {
  const TOP = 24;
  const roof = (): { r: Rig; me: Fighter } => {
    const r = rig([0, null, 0, null], { dist: 60 });
    r.w.stage = {
      ...r.w.stage,
      solids: [{ t: "box", tag: "hull", x: 0, z: 0, hx: 30, hz: 60, yaw: 0, y0: 0, y1: TOP }],
    };
    const [me, foe] = r.w.fighters as [Fighter, Fighter];
    Object.assign(me, { x: 26, y: TOP });
    Object.assign(foe, { y: TOP });
    return { r, me };
  };
  test("ステップのあいだは高さを保ち、終わってから落ちる。途中で高さが飛ばない", () => {
    for (const script of ["6 5 6", "6 5 6*30", "2B 5*60 6 5 6 5*2"]) {
      const { r, me } = roof();
      const seen: [number, number, number][] = [];
      r.play([script], 90, () => seen.push([me.state, me.y, me.x]));
      const step = seen.filter(([st]) => st === ST.step);
      expect(step.length).toBeGreaterThan(10);
      expect(new Set(step.map(([, y]) => y))).toEqual(new Set([TOP]));
      expect(step.at(-1)![2]).toBeGreaterThan(34);
      expect(seen.at(-1)![1]).toBe(0);
      const from = seen.findLastIndex(([, y]) => y === TOP);
      const drops = seen.slice(from + 1).map(([, y], i) => seen[from + i]![1] - y);
      expect(Math.max(...drops.slice(0, 6))).toBeLessThan(1);
      expect(drops.every((d) => d >= 0)).toBe(true);
    }
  });
  test("着地の硬直と、撃ち終わった技の途中でも、宙に止まらず落ちる。撃つ前の技は止まったまま撃つ", () => {
    const shot = MACHINES[0]!.actions.spShot[0]!;
    for (const [st, o, falls] of [
      [ST.land, { stateLength: 40 }, true],
      [ST.act, { action: shot, moveFrame: shot.total - 4 }, true],
      [ST.act, { action: shot, moveFrame: 1 }, false],
    ] as [number, Partial<Fighter>, boolean][]) {
      const { r, me } = roof();
      Object.assign(me, { state: st, stateFrame: 1, ...o, x: 40 });
      r.play(["5*2"]);
      expect([st, me.grounded, me.y < TOP]).toEqual([st, 0, falls]);
    }
  });
});

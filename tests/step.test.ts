import { describe, expect, test } from "vitest";
import { wrap } from "../src/sim/math.ts";
import { ST, type Fighter } from "../src/sim/state.ts";
import { CARDS, MACHINES, SYSTEM } from "../src/tuning.ts";
import { ready, type Rig, rig } from "./drive.ts";

const M = SYSTEM.move;
const HIGH = "5C*40 5*3";
const field = (machine = 0, dist = 900): { r: Rig; me: Fighter } => {
  const r = rig([machine, null, 0, null], { dist });
  return { r, me: r.w.fighters[0]! };
};
const slip = (machine: number, script: string, before = ""): { far: number; boost: number; stepped: number } => {
  const { r, me } = field(machine);
  if (before) r.play([before]);
  const [x, z, boost] = [me.x, me.z, me.boost];
  let low = boost;
  let stepped = 0;
  r.play([`${script} 5*100`], 0, () => {
    low = Math.min(low, me.boost);
    if (me.st === ST.step) stepped++;
  });
  return { far: Math.hypot(me.x - x, me.z - z), boost: boost - low, stepped };
};
const steps = (script: string, dist = 100): number[] => {
  const { r } = field(0, dist);
  r.play([script]);
  return r.log.filter((e) => e.t === "step" && e.a === 0).map((e) => e.f);
};

describe("ステップ", () => {
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s は、レバーを離すと約22m で止まり、入れたままだと少しだけ長く続く", (_, m) => {
    for (const before of ["", HIGH]) {
      const [short, long] = [slip(m, "6 5 6", before), slip(m, `6 5 6*${M.stepFrames + M.stepMore.frames}`, before)];
      expect(short.far).toBeGreaterThan(20);
      expect(short.far).toBeLessThan(before ? 33 : 24);
      expect(long.far - short.far).toBeGreaterThan(8);
      expect(long.far - short.far).toBeLessThan(15);
      expect(long.stepped - short.stepped).toBe(M.stepMore.frames);
      expect(long.boost).toBeGreaterThan(short.boost);
    }
  });
  test("途中でレバーを離すか、別の向きへ入れると、そこから短く止まる", () => {
    const [short, long] = [slip(0, "6 5 6").far, slip(0, "6 5 6*30 5").far];
    for (const script of ["6 5 6*10", "6 5 6*10 8*4"]) {
      const { far } = slip(0, script);
      expect(far).toBeGreaterThan(short);
      expect(far).toBeLessThan(long);
    }
  });
  test("延びているあいだに飛んでくる弾の誘導は切れない", () => {
    const { r, me } = field(0, 130);
    const cuts: number[] = [];
    r.play([`6 5 6*30`], 0, () => { if (me.st === ST.step && me.cut > 0) cuts.push(me.sf); });
    expect(cuts.length).toBeGreaterThan(0);
    expect(Math.max(...cuts)).toBeLessThan(M.stepMore.from);
  });
  test("機体の向きは変わらない。相手の方へ向き直るのは、攻撃を出したとき", () => {
    for (const [before, d] of [["6C 6 6C 6*12 5*2", "4"], ["2C 2 2C 2*12 5*2", "6"], ["4*20 5*2", "8"]] as const) {
      const { r, me } = field(0, 160);
      r.play([before]);
      const kept: number[] = [];
      r.play([`${d} 5 ${d}*20 5*10`], 0, () => { if (me.st === ST.step || me.st === ST.stepEnd) kept.push(me.yaw); });
      expect(kept.length).toBeGreaterThan(M.stepFrames);
      expect(new Set(kept).size).toBe(1);
      expect(Math.abs(wrap(kept[0]! - Math.PI))).toBeGreaterThan(before.startsWith("4*") ? 0.5 : 1);
    }
  });
  test("同じ方向へは続けて出ない。硬直が解けるか、別の方向、ダッシュ、ジャンプ、攻撃を挟めば出る", () => {
    const again = `${"6 5 ".repeat(8)}5`;
    expect(steps(`6 5 ${again}`).length).toBe(1);
    const [first, second] = steps(`6 5 ${"6 5 ".repeat(30)}`);
    expect(second! - first!).toBeGreaterThanOrEqual(M.stepFrames + M.stepRest);
    for (const way of ["4 5 4", "8 5 8", "2 5 2"]) expect([way, steps(`6 5 6*2 5*8 ${way} 5*8 6 5 6 5*4`).length]).toEqual([way, 3]);
    for (const between of ["5C 5 5C 5*8", "5C*3 5*2", "5A 5*3", "5B 5*12"]) expect([between, steps(`6 5 6*2 5*9 ${between} 6 5 6 5*4`, 30).length]).toEqual([between, 2]);
  });
  test("出なかったステップは、あとから出てこない。同時に押したジャンプは出る", () => {
    expect(steps(`6 5 6*2 5*${M.stepFrames + M.stepRest - 8} 6 5 6 5*40`).length).toBe(1);
    const { r, me } = field(0, 100);
    r.play(["6 5 6*2 5*12 6 5 6C*4"]);
    expect(me.st).toBe(ST.rise);
  });
  test("ステップからのジャンプは、出だしの速さを引き継ぐ。止まりきってからでは残らない", () => {
    const leap = (wait: number): number => {
      const { r, me } = field();
      r.play([`6 5 6 5*${wait}`]);
      let v = 0;
      r.play(["C*6"], 0, () => { if (me.st === ST.rise && !v) v = Math.hypot(me.vx, me.vz); });
      return v;
    };
    for (const wait of [2, 6, 10]) expect(leap(wait)).toBeGreaterThan(M.stepSpeed * 0.75);
    expect(leap(40)).toBeLessThan(0.1);
  });
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s の主射と前格闘を、当たる直前のステップで避けられる", (_, m) => {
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
      for (const d of ["6", "4"]) expect([c.id, d, hits(`5*${first - 13} ${d} 5 ${d}*8 5*60`)]).toEqual([c.id, d, []]);
    }
  });
});

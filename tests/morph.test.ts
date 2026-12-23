import { describe, expect, test } from "vitest";
import { ST, type Fighter, bySlot } from "../src/sim/state.ts";
import { CARDS, MACHINES, SYSTEM, machineIndex, type ActionDef } from "../src/tuning.ts";
import { type Rig, SOAR, ready, rig } from "./drive.ts";

const DEG = Math.PI / 180;
const V = SYSTEM.morph;
const at = (r: Rig, slot = 0): Fighter => bySlot(r.w, slot)!;
const solo = (id: string, dist = 300, foe = "halyard"): Rig => rig([machineIndex(id), null, machineIndex(foe), null], { dist });
const lift = (f: Fighter, y: number): void => void Object.assign(f, { y, grounded: 0, st: ST.fall });
const wrap = (a: number): number => Math.abs(a - Math.round(a / (Math.PI * 2)) * Math.PI * 2);
const count = (r: Rig, t: string, slot = 0): number => r.log.filter((e) => e.t === t && e.a === slot).length;
const flyers = MACHINES.flatMap((m, i) => (m.morph ? [[m.name, i] as const] : []));

describe("変形", () => {
  test("ジャンプを押したまま同じ向きへ2回入れると変形し、押していなければステップになる", () => {
    const [held, bare] = [solo("ballast"), solo("ballast")];
    held.play(["5C*3 8C 5C 8C 8*3"]);
    bare.play(["5*3 8 5 8 8*3"]);
    expect(at(held).st).toBe(ST.morph);
    expect(at(bare).st).toBe(ST.step);
  });
  test("変形できない機体では、同じ入力がステップになる", () => {
    const r = solo("halyard");
    r.play(["5C*3 8C 5C 8C 8*3"]);
    expect(at(r).st).toBe(ST.step);
  });
  test("飛んでいるあいだは、ステップもダッシュもジャンプも出ない", () => {
    const r = solo("skipjack");
    r.play([`${SOAR} 6*2 5 6 5*2 8C 8 8C 8*6`]);
    expect(at(r).st).toBe(ST.morph);
    for (const t of ["step", "dash"]) expect(count(r, t), t).toBe(0);
  });
  test("ジャンプを押し続けると昇り、続けて2回押して押し続けると急に降りる", () => {
    const up = solo("skipjack");
    up.play([SOAR]);
    const low = at(up).y;
    up.play(["8C*40"]);
    const high = at(up).y;
    up.play(["8 8C 8 8C*30"]);
    expect(high).toBeGreaterThan(low + 20);
    expect(at(up).y).toBeLessThan(high - 20);
    expect(at(up).st).toBe(ST.morph);
  });
  test("昇れる高さには上限がある", () => {
    const r = solo("capstan", 1200);
    r.play(["5C*3 8C 5C 8C*400"]);
    expect(at(r).y).toBeLessThan(SYSTEM.move.ceiling + 12);
  });
  test("前へ2回入れると、狙っている敵の方へ舳先を急に向ける", () => {
    const r = solo("ballast");
    r.play(["5C*3 6C 5C 6C*3 6*30"]);
    const [f, t] = [at(r), at(r, 2)];
    const off = (): number => wrap(Math.atan2(t.x - f.x, t.z - f.z) - f.yaw) / DEG;
    expect(off()).toBeGreaterThan(40);
    r.play(["5 8 5 8 8*12"]);
    expect(off()).toBeLessThan(6);
  });
  test("レバーを戻すと解け、ダッシュの終わりより長く滑る", () => {
    const slide = (script: string): number => {
      const r = solo("skipjack", 900);
      const f = at(r);
      r.play([script]);
      while (f.st === ST.morph || f.st === ST.dash) r.play(["5"]);
      const from = f.z;
      r.play(["5*24"]);
      return from - f.z;
    };
    expect(slide(`${SOAR} 8*30`)).toBeGreaterThan(slide("8C 8 8C 8*44") * 1.15);
  });
  test("ジャンプを押しているあいだは、レバーを戻しても解けない", () => {
    const r = solo("ballast", 900);
    r.play([`${SOAR} 5C*30`]);
    expect(at(r).st).toBe(ST.morph);
  });
  test.each(flyers)("%s は、押し続けるダッシュの1.6倍から2.4倍の長さを飛べる", (_, i) => {
    const run = (script: string, st: number): number => {
      const r = rig([i, null, 0, null], { dist: 1700 });
      let n = 0;
      r.play([script], 0, () => {
        if (at(r).st === st) n++;
      });
      return n;
    };
    const rate = run(`${SOAR} 8*700`, ST.morph) / run("8C 8 8C 8*700", ST.dash);
    expect(rate).toBeGreaterThan(1.6);
    expect(rate).toBeLessThan(2.4);
  });
  test("艇への折りたたみは8コマで終わり、解けば同じ長さで戻る", () => {
    const r = solo("ballast", 900);
    const folds: number[] = [];
    r.play([`${SOAR} 8*10 5*40`], 0, () => folds.push(at(r).fold));
    expect(Math.max(...folds)).toBe(V.fold);
    expect(at(r).fold).toBe(0);
    expect(folds.every((v, i) => i === 0 || Math.abs(v - folds[i - 1]!) <= 1)).toBe(true);
    expect(r.log.filter((e) => e.t === "morph").map((e) => e.v)).toEqual([1, 0]);
  });
  test("変形中の弾は、舳先から決められた角度より外へは出ない", () => {
    for (const [, i] of flyers) {
      const main = MACHINES[i]!.morph!.arms.main!;
      const nose = main.spawns![0]!.nose!;
      const r = rig([i, null, 0, null], { dist: 300 });
      const f = at(r);
      r.play(["5C*3 6C 5C 6C*4 6*18"]);
      f.ammo = f.ammo.map(() => 9);
      let out = 0;
      r.play([`6A 6*${main.start + 1}`], 0, (w) => {
        for (const s of w.shots) if (s.age === 1 && s.owner === 0) out = Math.max(out, wrap(Math.atan2(s.vx, s.vz) - f.yaw));
      });
      expect(count(r, "shoot"), main.id).toBeGreaterThan(0);
      expect(out / DEG, main.id).toBeLessThan(nose / DEG + 1);
      expect(out / DEG, main.id).toBeGreaterThan(Math.min(nose / DEG - 4, 40));
    }
  });
  test("撃っても飛び続け、足の止まる技を出すと人型へ戻る", () => {
    const go = (key: string): number => {
      const r = solo("ballast", 200);
      r.play([`${SOAR} 8*6 8${key} 8*10`]);
      return at(r).st;
    };
    expect(go("A")).toBe(ST.morph);
    expect(go("S")).toBe(ST.act);
  });
});

describe("押し続けて撃つ武装", () => {
  const main = CARDS.get("ballast.main")!.def as ActionDef;
  const every = main.loop!.to - main.loop!.from;
  test("押しているあいだ撃ち続け、離すと止まる", () => {
    const r = solo("ballast", 120);
    r.play(["A*60 5*40"]);
    expect(count(r, "shoot")).toBe(Math.floor((60 - main.start) / every) + 1);
  });
  test("すぐ離しても、決められた数までは撃つ", () => {
    const r = solo("ballast", 120);
    r.play(["A 5*60"]);
    expect(count(r, "shoot")).toBe(main.loop!.least);
  });
  test("撃ち切ると止まり、時間が来ると全部戻る", () => {
    const r = solo("ballast", 120);
    r.play([`A*${main.ammo!.max * every + 40}`]);
    expect(at(r).ammo[0]).toBe(0);
    expect(count(r, "shoot")).toBe(main.ammo!.max);
    r.play([`5*${main.ammo!.reload}`]);
    expect(at(r).ammo[0]).toBe(main.ammo!.max);
  });
  test("撃っている最中に狙いを替えても、弾は初めの相手へ飛び続ける", () => {
    const r = rig([machineIndex("ballast"), null, 0, 0], { dist: 110 });
    r.play(["A*24 AD A*40"]);
    expect(at(r).target).toBe(3);
    expect(new Set(r.w.shots.filter((s) => s.owner === 0).map((s) => s.target))).toEqual(new Set([2]));
    r.play(["5*30 A 5*14"]);
    expect(r.w.shots.filter((s) => s.owner === 0 && s.age < 12).every((s) => s.target === 3)).toBe(true);
  });
  test("OUTRIGGER はブーストで撃ち、使い切ると撃てない", () => {
    const r = solo("outrigger", 170);
    lift(at(r), 150);
    const before = at(r).boost;
    r.play(["A*60"]);
    const { cost } = CARDS.get("outrigger.main")!.def as ActionDef;
    expect(before - at(r).boost).toBe(count(r, "shoot") * cost!);
    at(r).boost = 0;
    r.play(["5*30"]);
    const shot = count(r, "shoot");
    r.play(["A*30"]);
    expect(count(r, "shoot")).toBe(shot);
    expect(count(r, "empty")).toBeGreaterThan(0);
  });
});

describe("跳び上がって斬り下ろす格闘", () => {
  test("跳んでから斜めに落ち、当たれば地面へ叩きつける", () => {
    const r = solo("skipjack", 34);
    let high = 0;
    r.play(["2B 5*60"], 0, () => { high = Math.max(high, at(r).y); });
    expect(high).toBeGreaterThan(9);
    expect(r.log.some((e) => e.t === "hit" && e.s === "skipjack.b")).toBe(true);
    expect(at(r).y).toBe(0);
  });
  test("地面に着いた瞬間からステップで抜けられる。ふつうの着地は抜けられない", () => {
    const land = (script: string): Rig => {
      const r = solo("skipjack", 60);
      r.play([script]);
      while (!r.log.some((e) => e.t === "land")) r.play(["5"]);
      r.play(["6 5 6 5*2"]);
      return r;
    };
    expect(at(land("2B")).st).toBe(ST.step);
    expect(at(land("C*30")).st).toBe(ST.land);
  });
  test("抜けずに待つと、使ったブーストに見合う着地の隙が残る", () => {
    const stuck = (boost: number): number => {
      const r = solo("skipjack", 60);
      lift(at(r), 12);
      at(r).boost = boost;
      r.play(["2B"]);
      let n = 0;
      r.play(["5*140"], 0, () => {
        if (at(r).grounded && at(r).act) n++;
      });
      return n;
    };
    const { base, overheat } = SYSTEM.landing;
    expect(stuck(SYSTEM.boostMax)).toBeGreaterThanOrEqual(base - 1);
    expect(stuck(SYSTEM.boostMax)).toBeLessThan(base + 4);
    expect(stuck(0)).toBeGreaterThanOrEqual(overheat - 1);
  });
  test("ブーストが切れていても出せる。ブーストを使う特殊格闘は出ない", () => {
    const go = (id: string, key: string): boolean => {
      const r = solo(id, 60);
      lift(at(r), 40);
      at(r).boost = 0;
      r.play([key]);
      return at(r).act !== null;
    };
    expect(go("skipjack", "2B")).toBe(true);
    expect(go("capstan", "5Z")).toBe(false);
    expect(go("skipjack", "6Z")).toBe(true);
  });
});

describe("着地せずに跳ねる", () => {
  const times = MACHINES[machineIndex("skipjack")]!.skip!.times;
  const hop = (lever: string, boost = SYSTEM.boostMax): Rig => {
    const r = solo("skipjack", 1600);
    r.play([`${lever}C ${lever} ${lever}C ${lever}*14`]);
    at(r).boost = boost;
    r.play([`${lever}*420`]);
    return r;
  };
  test("レバーを入れていれば決まった回数だけ跳ね、そのあと着地する", () => {
    const r = hop("8");
    const first = r.log.findIndex((e) => e.t === "land");
    expect(r.log.slice(0, first).filter((e) => e.t === "skip").map((e) => e.v)).toEqual([2, 1, 0]);
  });
  test("ブーストが切れていても跳ねる。レバーを離せば着地する", () => {
    expect(count(hop("8", 0), "skip")).toBeGreaterThanOrEqual(times);
    const r = solo("skipjack", 1600);
    r.play(["8C 8 8C 8*14 5*80"]);
    expect(count(r, "skip")).toBe(0);
    expect(count(r, "land")).toBe(1);
  });
  test("跳ねる回数と水切りの回数は、着地で戻る", () => {
    const r = solo("skipjack", 900);
    lift(at(r), 60);
    r.play(["8Z 5*8 6Z 5*8"]);
    expect(at(r).ammo[CARDS.get("skipjack.spmelee")!.slot]).toBe(0);
    r.play(["5*160"]);
    expect(at(r).ammo[CARDS.get("skipjack.spmelee")!.slot]).toBe(2);
    expect(at(r).skips).toBe(times);
  });
});

describe("自分で巻く弾倉", () => {
  const [gun, reel] = [CARDS.get("capstan.main")!.slot, CARDS.get("capstan.spshot")!.slot];
  test("撃った弾は待っても戻らず、巻くと2発ずつ戻る", () => {
    const r = solo("capstan", 170);
    at(r).ammo[gun] = 1;
    r.play(["5*900"]);
    expect(at(r).ammo[gun]).toBe(1);
    r.play(["Z 5*50"]);
    expect(at(r).ammo[gun]).toBe(3);
  });
  test("3回巻くまで逆巻きは使えず、使うと10秒続く", () => {
    const r = solo("capstan", 170);
    r.play(["Z 5*50 X 5*40"]);
    expect(at(r).mode).toBe(0);
    expect(at(r).ammo[reel]).toBe(1);
    r.play(["Z 5*50 Z 5*50 X 5*40"]);
    expect(at(r).mode).toBe(1);
    expect(at(r).ammo[reel]).toBe(0);
    r.play(["5*600"]);
    expect(at(r).mode).toBe(0);
  });
  test("変形しているあいだにも巻ける", () => {
    const r = solo("capstan", 400);
    at(r).ammo[gun] = 0;
    r.play([`${SOAR} 8Z 8*30`]);
    expect(at(r).st).toBe(ST.morph);
    expect(at(r).ammo[gun]).toBe(1);
  });
});

describe("弾を防ぐ、足を鈍らせる", () => {
  const hurt = (r: Rig): number[] => r.log.filter((e) => e.t === "hit" && e.a === 2).map((e) => e.v);
  test("重りを前へ積んだ BALLAST は、正面からの弾を半分に抑え、後ろからは抑えない", () => {
    const shoot = (mode: number, yaw: number): number => {
      const r = solo("halyard", 80, "ballast");
      Object.assign(at(r, 2), { mode, yaw });
      r.play(["A 5*60"]);
      return hurt(r)[0]!;
    };
    expect(shoot(0, 0)).toBe(Math.ceil(shoot(1, 0) / 2));
    expect(shoot(0, Math.PI)).toBe(shoot(1, Math.PI));
  });
  test("巻きレンズは、決まった威力までどの向きの弾も止め、使い切ると消える", () => {
    const r = solo("halyard", 80, "fresnel");
    r.play(["5*30", undefined, "2S"]);
    const f = at(r, 2);
    expect(f.shell).toBe((CARDS.get("fresnel.sub.back")!.def as ActionDef).shell!.hp);
    f.yaw = Math.PI;
    r.play(["A 5*60 A 5*60"]);
    expect(hurt(r)).toEqual([]);
    expect(f.shell).toBe(0);
    r.play(["A 5*60"]);
    expect(hurt(r).length).toBe(1);
    expect(r.log.filter((e) => e.t === "shell").map((e) => e.v)).toEqual([1, 2]);
  });
  test("絡め綱に当たると、しばらく足が遅くなる", () => {
    const far = (slow: boolean): number => {
      const r = solo("capstan", 70);
      r.play([slow ? "S 5*90" : "5*91"]);
      const f = at(r, 2);
      const { x, z } = f;
      r.play(["5*40", undefined, "6C 6 6C 6*37"]);
      return Math.hypot(f.x - x, f.z - z);
    };
    expect(far(true)).toBeLessThan(far(false) * 0.75);
  });
});

describe("地面で跳ね返る光と石", () => {
  test("折れ光は地面で折れ、手前の低い所と奥の高い所の両方を通る", () => {
    const r = solo("skipjack", 100);
    let after = 0;
    r.play(["X 5*50"], 0, (w) => { after = Math.max(after, ...w.shots.map((s) => s.after)); });
    expect(after).toBeGreaterThan(40);
    expect(r.log.filter((e) => e.t === "hit" && e.s === "skipjack.spshot").length).toBeGreaterThan(5);
  });
  test("折れ光は、地面から離れた相手にも下から当たる", () => {
    const r = solo("skipjack", 90);
    at(r).ammo.fill(1);
    lift(at(r, 2), 46);
    r.play(["X 5*24"]);
    expect(r.log.some((e) => e.t === "hit" && e.s === "skipjack.spshot")).toBe(true);
  });
  test("水切り石は跳ねるたびに向き直り、横へ走って着地した相手に当たる", () => {
    const land = (wait: number): boolean => {
      const r = solo("skipjack", 110);
      r.play([`5*${wait} ${ready(at(r), CARDS.get("skipjack.sub")!)}`, undefined, "6C 6 6C*60 6"], 120);
      const hops = r.log.filter((e) => e.t === "wall" && e.v === 1).length;
      const hit = r.log.find((e) => e.t === "hit" && e.s === "skipjack.sub");
      return hops > 1 && hit !== undefined && r.log.some((e) => e.t === "land" && e.a === 2 && e.f <= hit.f);
    };
    expect(Array.from({ length: 24 }, (_, k) => 20 + k * 4).some(land)).toBe(true);
  });
});

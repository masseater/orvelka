import { describe, expect, test } from "vite-plus/test";
import { ST } from "#/sim/index.ts";
import { MACHINES, SYSTEM, machineIndex } from "#/tuning/index.ts";
import { rig, until } from "./drive.ts";

const RIFLE = MACHINES[0]!.actions.main[0]!.spawns![0]!.shot.dmg;
const cut = (rate: number): number => Math.ceil(RIFLE * rate - 1e-6);

const solo = (m: number, target = 0, dist = 100, o = {}) =>
  rig([m, null, target, null], { dist, ...o });

describe("着地とブースト", () => {
  const landing = (m: number, prep: string): number => {
    const r = solo(m);
    let n = 0;
    r.play([prep], 400, (w) => {
      if (w.fighters[0]!.state === ST.land) n++;
    });
    return n;
  };
  test("着地の硬直は使った量で伸び、使い切ると最も長い", () => {
    const light = landing(0, "C*20 5");
    const mid = landing(0, "C*110 5");
    const heavy = landing(0, "C*146 5");
    const over = landing(0, "C*200 5");
    expect(light).toBe(20);
    expect(mid).toBeGreaterThan(light);
    expect(heavy).toBeGreaterThan(mid);
    expect(heavy).toBeLessThanOrEqual(30);
    expect(over).toBe(41);
  });
  test("着地で全回復する", () => {
    const r = solo(0);
    r.play(["C*100 5"], 300);
    expect(r.w.fighters[0]!.boost).toBe(SYSTEM.boostMax);
  });
  test("上昇だけなら約2.5秒で空になる", () => {
    const r = solo(0);
    let n = 0;
    r.play(["C*200"], 0, (w) => {
      if (w.fighters[0]!.boost > 0 && w.fighters[0]!.state === ST.rise) n++;
    });
    expect(n).toBeGreaterThanOrEqual(148);
    expect(n).toBeLessThanOrEqual(151);
  });
  test.each([
    [0, 8],
    [1, 7],
    [2, 6],
    [3, 6],
  ])("機体%iのブーストダッシュは%i回続く", (m, count) => {
    const r = solo(m, 0, 700);
    r.play([Array(12).fill("C 5 C 5*11").join(" ")]);
    let n = 0;
    for (const e of r.log) {
      if (e.a !== 0) continue;
      if (e.t === "land") break;
      if (e.t === "dash") n++;
    }
    expect(n).toBe(count);
  });
  test.each([0, 1])("機体%iのダッシュを押し続けると約4.3秒もつ", (m) => {
    const r = solo(m, 0, 1200);
    let n = 0;
    r.play(["6C 6 6C*400"], 0, (w) => {
      if (w.fighters[0]!.state === ST.dash) n++;
    });
    expect(n / 60).toBeGreaterThan(4);
    expect(n / 60).toBeLessThan(4.6);
  });
  test("後ろへのダッシュは高コストだけ1回少ない", () => {
    const count = (m: number) => {
      const r = solo(m, 0, 700);
      r.play([Array(12).fill("2C 2 2C 5*11").join(" ")]);
      const land = r.log.find((e) => e.a === 0 && e.t === "land")?.f ?? 1e9;
      return r.log.filter((e) => e.t === "dash" && e.a === 0 && e.f < land).length;
    };
    expect(count(0)).toBe(7);
    expect(count(1)).toBe(6);
    expect(count(2)).toBe(6);
  });
});

describe("キャンセル", () => {
  test("射撃、ダッシュ、射撃、ダッシュ、射撃が入力どおり出て、3発で強制ダウンする", () => {
    const r = solo(0, 0, 90);
    r.play(["A 5*17 8C 8 8C 5*3 A 5*17 8C 8 8C 5*3 A 5*17"], 60);
    expect(r.log.filter((e) => e.t === "shoot").length).toBe(3);
    const hits = r.log.filter((e) => e.t === "hit");
    expect(hits.map((e) => e.v)).toEqual([cut(1), cut(0.7), cut(0.4)]);
    expect(r.log.some((e) => e.t === "forced")).toBe(true);
  });
  test("足を止める射撃も発射後すぐダッシュで消せる", () => {
    const r = solo(0);
    r.play(["S 5*13 6C 6 6C 6*3"]);
    expect(r.w.fighters[0]!.state).toBe(ST.dash);
  });
  test("格闘はステップで消せる。止まっているあいだに入れても、動き出しで出る", () => {
    const r = solo(0, 0, 14);
    const f = r.w.fighters[0]!;
    r.play(["B 5"]);
    until(r, () => f.hitstop > 0);
    r.play(["6 5 6"]);
    until(r, () => !f.hitstop);
    r.play([], 1);
    expect(f.state).toBe(ST.step);
    expect(f.rainbow).toBe(1);
  });
  test("射撃はステップでは消せない", () => {
    const r = solo(0);
    r.play(["S 5*14 6 5 6 5"]);
    expect(r.w.fighters[0]!.state).toBe(ST.act);
  });
  test("足の止まる射撃から足の止まらない射撃へつなぐと落下する", () => {
    const r = solo(machineIndex("fresnel"));
    r.play(["C*60 5*2 S 5*13 A"], 6);
    expect(r.w.fighters[0]!.state).toBe(ST.fall);
  });
  test("向きの外への射撃は足が止まる", () => {
    const r = solo(0);
    r.play(["2*30 A 5*4"]);
    expect(r.w.fighters[0]!.state).toBe(ST.act);
  });
});

describe("誘導", () => {
  const shoot = (dist: number, victim: string) => {
    const r = solo(0, 0, dist);
    r.play(["A", undefined, victim], 90);
    return r.log.filter((e) => e.t === "hit").length;
  };
  test("赤ロックで撃った弾は歩く相手に当たる", () => expect(shoot(130, "6*90")).toBe(1));
  test("緑ロックで撃った弾は歩く相手に当たらない", () => expect(shoot(260, "6*90")).toBe(0));
  test("赤ロックで撃った弾もステップで誘導が切れる", () =>
    expect(shoot(130, "5*22 6 5 6 6*60")).toBe(0));
  test("ステップの後に撃たれた弾は誘導する", () => {
    const r = solo(0, 0, 130);
    r.play(["5*30 A", undefined, "6 5 6 5*20 6*80"], 40);
    expect(r.log.filter((e) => e.t === "hit").length).toBe(1);
  });
  test("横ダッシュを続ける相手には届かず、着地には当たる", () => {
    expect(shoot(130, "6C 6 6C*70")).toBe(0);
    const r = solo(0, 0, 130);
    r.play(["5*78 A", undefined, "6C 6 6C*70 5*60"], 60);
    const hit = r.log.find((e) => e.t === "hit");
    expect(hit).toBeDefined();
  });
});

describe("規則の組み合わせから出る動き", () => {
  const travel = (script: string, extra = 160) => {
    const r = solo(0, 0, 600);
    let used = 0;
    let far = 0;
    const x0 = r.w.fighters[0]!.x;
    r.play([script], extra, (w) => {
      const f = w.fighters[0]!;
      if (f.state !== ST.ground && f.state !== ST.land)
        used = Math.max(used, SYSTEM.boostMax - f.boost);
      far = Math.abs(f.x - x0);
    });
    return { far, used };
  };
  test("慣性ジャンプはダッシュの速度を保って遠くへ飛ぶ", () => {
    const hop = travel("6C 6 6C 6*6 5 C*14 5");
    const dash = travel("6C 6 6C 6*6 5");
    expect(hop.far).toBeGreaterThan(dash.far * 1.35);
    expect(hop.far / hop.used).toBeGreaterThan(0.02);
  });
  test("ステップからのジャンプは横の速度を引き継ぐ", () => {
    const fuwa = travel("6 5 6 5 C*12 5");
    const plain = travel("C*12 5");
    expect(fuwa.far).toBeGreaterThan(plain.far + 25);
  });
  test("着地の直前の行動で着地の時刻がずれる", () => {
    const land = (script: string) => {
      const r = solo(0);
      r.play([script], 200);
      return r.log.find((e) => e.t === "land")!.f;
    };
    const plain = land("C*50 5");
    expect(land("C*50 5*30 6 5 6 5")).toBeGreaterThan(plain + 12);
    expect(land("C*50 5*30 2 8")).toBeGreaterThan(plain + 8);
  });
  test("オーバーヒートでも盾が出て、受けるとブーストが戻る", () => {
    const r = solo(0, 0, 60);
    r.w.fighters[0]!.boost = 0;
    r.w.fighters[0]!.y = 40;
    r.w.fighters[0]!.grounded = 0;
    r.w.fighters[0]!.state = ST.fall;
    r.play(["5*20 2 8*20", undefined, "A"], 6);
    expect(r.log.some((e) => e.t === "guard")).toBe(true);
    expect(r.w.fighters[0]!.boost).toBeGreaterThan(0);
  });
});

describe("被弾", () => {
  test("ダウン値5で強制ダウンし、起き上がるまで無敵", () => {
    const r = solo(0, 0, 90);
    r.play(["A 5*17 8C 8 8C 5*3 A 5*17 8C 8 8C 5*3 A 5*17"], 40);
    const v = r.w.fighters[1]!;
    expect(v.yellowLock).toBe(1);
    const hp = v.hp;
    r.play(["5*30 A"], 40);
    expect(v.hp).toBe(hp);
  });
  test("起き上がりの無敵は動けるようになってから47フレーム、攻撃すると14フレーム", () => {
    const wake = (after: string) => {
      const r = solo(0, 0, 90);
      const v = r.w.fighters[1]!;
      v.state = ST.down;
      v.stateFrame = 0;
      v.yellowLock = 1;
      let free = -1;
      let end = -1;
      r.play([undefined, undefined, `5*50 8 5*31 ${after}`], 120, (w) => {
        if (v.state === ST.fall && free < 0) free = w.frame;
        if (v.invincibleLeft === 0 && free > 0 && end < 0) end = w.frame;
      });
      return end - free;
    };
    expect(wake("5")).toBe(47);
    expect(wake("A")).toBeLessThanOrEqual(16);
  });
  test("相方の射撃で格闘が止まる", () => {
    const r = rig([0, null, 0, 0], { dist: 14 });
    r.w.fighters[2]!.z = -30;
    r.w.fighters[2]!.x = 24;
    r.play(["B 5*10 B 5*10 B", undefined, undefined, "A"], 40);
    const cut = r.log.find((e) => e.t === "hit" && e.a === 0 && e.b === 3);
    expect(cut).toBeDefined();
    expect(r.log.filter((e) => e.t === "hit" && e.b === 0 && e.f > cut!.f).length).toBe(0);
  });
  test("正面から格闘を出し合うと、先に刃が出た方だけが当たり、同じ格闘なら両方に当たる", () => {
    const meet = (foe: string) => {
      const r = rig([0, null, 0, null], { dist: 60 });
      r.play(["5B*2 5*40", undefined, `${foe}B*2 5*40`]);
      return r.log.filter((e) => e.t === "hit" || e.t === "clash");
    };
    const even = meet("5");
    expect(even.slice(0, 3).map((e) => [e.t, e.f - even[0]!.f])).toEqual([
      ["hit", 0],
      ["hit", 0],
      ["clash", 0],
    ]);
    const beaten = meet("8");
    expect(beaten.map((e) => [e.t, e.a])).toEqual([["hit", 0]]);
  });
  test("補正の下限は1割、350を超えた分は4分の1", () => {
    const r = solo(0, 0, 90);
    const v = r.w.fighters[1]!;
    v.correction = 0.9;
    r.play(["A"], 60);
    expect(r.log.find((e) => e.t === "hit")!.v).toBe(cut(0.1));
  });
});

describe("戦力と覚醒", () => {
  test("残量が足りない再出撃は耐久が比例して減る", () => {
    const r = rig([0, 2, 0, 0]);
    r.w.gauge[0] = 4000;
    r.w.fighters[0]!.hp = 0;
    r.play([], 400);
    expect(r.w.gauge[0]).toBe(1000);
    expect(r.w.fighters[0]!.hp).toBe(Math.ceil(MACHINES[0]!.hp / 3));
  });
  test("半覚と全覚の長さは型の表どおりで、発動で止まるあいだは減らない", () => {
    const len = (ex: number) => {
      const r = solo(0);
      r.w.fighters[0]!.ex = ex;
      let n = 0;
      r.play(["ABC"], 1200, (w) => {
        if (w.fighters[0]!.burstLeft > 0) n++;
      });
      return n;
    };
    expect(Math.abs(len(50) - SYSTEM.ex.halt - 420)).toBeLessThanOrEqual(1);
    expect(Math.abs(len(100) - SYSTEM.ex.halt - 1050)).toBeLessThanOrEqual(1);
  });
  test("被弾中の覚醒は全ゲージ、凌だけ半分で抜けられる", () => {
    const escape = (burst: 0 | 3, ex: number) => {
      const r = solo(0, 0, 90, { burst });
      const v = r.w.fighters[1]!;
      v.ex = ex;
      r.play(["A", undefined, "5*40 E"], 10);
      return v.burstLeft > 0;
    };
    expect(escape(0, 70)).toBe(false);
    expect(escape(0, 100)).toBe(true);
    expect(escape(3, 60)).toBe(true);
  });
});

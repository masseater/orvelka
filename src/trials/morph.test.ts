import { describe, expect, test } from "vite-plus/test";
import { ST, bounceOn, bySlot, type Fighter, type Flight } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  machineIndex,
  type ActionDef,
  type ShotSpec,
} from "#/tuning/index.ts";
import { SOAR, press, ready, rig, type Rig } from "./drive.ts";

const DEG = Math.PI / 180;
const at = (r: Rig, slot = 0): Fighter => bySlot(r.w, slot)!;
const solo = (id: string, dist = 300, foe = "halyard"): Rig =>
  rig([machineIndex(id), null, machineIndex(foe), null], { dist });
const lift = (f: Fighter, y: number): void =>
  void Object.assign(f, { y, grounded: 0, state: ST.fall });
const wrap = (a: number): number => Math.abs(a - Math.round(a / (Math.PI * 2)) * Math.PI * 2);
const count = (r: Rig, t: string, slot = 0): number =>
  r.log.filter((e) => e.t === t && e.a === slot).length;
const flyers = MACHINES.flatMap((m, i) => (m.morph ? [[m.name, i] as const] : []));

describe("変形", () => {
  test("ジャンプを押したまま同じ向きへ2回入れると変形し、押していなければステップになる", () => {
    const [held, bare] = [solo("ballast"), solo("ballast")];
    held.play(["5C*3 8C 5C 8C 8*3"]);
    bare.play(["5*3 8 5 8 8*3"]);
    expect(at(held).state).toBe(ST.morph);
    expect(at(bare).state).toBe(ST.step);
  });
  test("変形できない機体では、同じ入力がステップになる", () => {
    const r = solo("halyard");
    r.play(["5C*3 8C 5C 8C 8*3"]);
    expect(at(r).state).toBe(ST.step);
  });
  test("飛んでいるあいだは、ステップもダッシュもジャンプも出ない", () => {
    const r = solo("skipjack");
    r.play([`${SOAR} 6*2 5 6 5*2 8C 8 8C 8*6`]);
    expect(at(r).state).toBe(ST.morph);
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
    expect(at(up).state).toBe(ST.morph);
  });
  test("変形していても、人型で昇り続けても、同じ高さで頭打ちになる", () => {
    const { ceiling } = SYSTEM.move;
    const r = solo("capstan", 1200);
    r.play(["5C*3 8C 5C 8C*400"]);
    expect(at(r).y).toBeCloseTo(ceiling);
    const climb = solo("halyard", 1200);
    lift(at(climb), 100);
    climb.play(["5C*120"]);
    expect(at(climb).y).toBeCloseTo(ceiling);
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
      while (f.state === ST.morph || f.state === ST.dash) r.play(["5"]);
      const from = f.z;
      r.play(["5*24"]);
      return from - f.z;
    };
    expect(slide(`${SOAR} 8*30`)).toBeGreaterThan(slide("8C 8 8C 8*44") * 1.15);
  });
  test("ジャンプを押しているあいだは、レバーを戻しても解けない", () => {
    const r = solo("ballast", 900);
    r.play([`${SOAR} 5C*30`]);
    expect(at(r).state).toBe(ST.morph);
  });
  test.each(flyers)("%s は、押し続けるダッシュの1.6倍から2.4倍の長さを飛べる", (_, i) => {
    const run = (script: string, st: number): number => {
      const r = rig([i, null, 0, null], { dist: 1700 });
      let n = 0;
      r.play([script], 0, () => {
        if (at(r).state === st) n++;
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
    expect(Math.max(...folds)).toBe(SYSTEM.morph.foldFrames);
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
        for (const s of w.shots)
          if (s.age === 1 && s.owner === 0)
            out = Math.max(out, wrap(Math.atan2(s.vx, s.vz) - f.yaw));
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
      return at(r).state;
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
    expect(new Set(r.w.shots.filter((s) => s.owner === 0).map((s) => s.target))).toEqual(
      new Set([2]),
    );
    r.play(["5*30 A 5*14"]);
    expect(r.w.shots.filter((s) => s.owner === 0 && s.age < 12).every((s) => s.target === 3)).toBe(
      true,
    );
  });
  test("OUTRIGGER は左右の砲を交互に使い、浮きを離すと体から30m離れた所で撃つ", () => {
    const sides = (mode: number): number[] => {
      const r = solo("outrigger", 170);
      const f = at(r);
      f.mode = mode;
      const seen: number[] = [];
      r.play(["A*60"], 0, (w) => {
        for (const s of w.shots)
          if (s.age === 1) seen.push(Math.round((s.prevX - f.x) * -Math.cos(f.yaw)));
      });
      return seen;
    };
    const near = Math.round((CARDS.get("outrigger.main")!.def as ActionDef).spawns![0]!.from[0]);
    expect(sides(0)).toEqual([near, -near, near]);
    expect(sides(1)).toEqual([30, -30, 30]);
  });
  test("OUTRIGGER が横を向いて走っていても、離した浮きは敵の方角の左右から動かない", () => {
    const r = solo("outrigger", 170);
    at(r).mode = 1;
    const off: number[] = [];
    r.play(["6C 6 6C*2 6A*40"], 0, (w) => {
      const f = at(r);
      const t = at(r, 2);
      const far = Math.hypot(t.x - f.x, t.z - f.z);
      for (const e of w.events) {
        if (e.t !== "shoot" || e.a !== 0) continue;
        expect(
          Math.abs(((t.x - f.x) * Math.sin(f.yaw) + (t.z - f.z) * Math.cos(f.yaw)) / far),
        ).toBeLessThan(0.7);
        off.push(((t.x - f.x) * (e.z - f.z) - (t.z - f.z) * (e.x - f.x)) / far);
      }
    });
    expect(off.map(Math.sign)).toEqual([1, -1]);
    for (const q of off) expect(Math.abs(q)).toBeCloseTo(30, -1);
  });
  test("離した浮きは、間に壁があれば壁の手前で止まり、壁の向こうからは撃てない", () => {
    const r = solo("outrigger", 170);
    const f = at(r);
    f.mode = 1;
    r.w.stage = {
      ...r.w.stage,
      solids: [
        { t: "box", tag: "block", x: f.x + 15, z: f.z, hx: 3, hz: 60, y0: 0, y1: 80, yaw: 0 },
      ],
    };
    const xs: number[] = [];
    r.play(["A*60"], 0, (w) => {
      for (const e of w.events) if (e.t === "shoot" && e.a === 0) xs.push(e.x - f.x);
    });
    expect(xs.length).toBeGreaterThan(2);
    expect(Math.max(...xs)).toBeCloseTo(11, 0);
    expect(Math.min(...xs)).toBeCloseTo(-30, 0);
  });
  test("左右の浮きから出る照射は、外へ開いて始まり、相手のところで閉じる", () => {
    for (const mode of [0, 1]) {
      const r = solo("outrigger", 120);
      const f = at(r);
      f.mode = mode;
      const gap: number[] = [];
      r.play([`${ready(f, CARDS.get("outrigger.spshot.fore")!)} 5*70`], 0, (w) => {
        const [a, b] = w.shots
          .filter((s) => s.spec.kind === "laser")
          .map((s) => s.x + (s.vx / s.vz) * (at(r, 2).z - s.z));
        if (a !== undefined && b !== undefined) gap.push(Math.abs(a - b));
      });
      expect(Math.max(...gap), String(mode)).toBeGreaterThan(25);
      expect(Math.min(...gap), String(mode)).toBeLessThan(2);
      expect(
        r.log.some((e) => e.t === "hit" && e.a === 2 && e.s === "outrigger.spshot.fore"),
        String(mode),
      ).toBe(true);
    }
  });
});

describe("跳び上がって斬り下ろす格闘", () => {
  test("跳んでから斜めに落ち、当たれば地面へ叩きつける", () => {
    const r = solo("ballast", 34);
    let high = 0;
    r.play(["2B 5*60"], 0, () => {
      high = Math.max(high, at(r).y);
    });
    expect(high).toBeGreaterThan(9);
    expect(r.log.some((e) => e.t === "hit" && e.s === "ballast.b")).toBe(true);
    expect(at(r).y).toBe(0);
  });
  test.each(["halyard", "cutwater", "harpoon", "ballast"])(
    "%s は、降りて止まるまでに刃の届く敵へ必ず当て、体の半分より長く滑らない",
    (id) => {
      const { reach } = (CARDS.get(`${id}.b`)!.def as ActionDef).blow!;
      for (let dist = 12; dist <= 70; dist++) {
        const r = solo(id, dist);
        r.play(["2B"]);
        while (!r.log.some((e) => e.t === "land" || e.t === "hit")) r.play(["5"]);
        const from = at(r).z;
        r.play(["5*30"]);
        if (r.log.some((e) => e.t === "hit")) continue;
        expect(Math.hypot(at(r).x - at(r, 2).x, at(r).z - at(r, 2).z), `${dist}`).toBeGreaterThan(
          reach - 1.5,
        );
        expect(from - at(r).z, `${dist}`).toBeLessThan(SYSTEM.body.height / 2);
      }
    },
  );
  test("地面に着いた瞬間からステップで抜けられる。ふつうの着地は抜けられない", () => {
    const land = (script: string): Rig => {
      const r = solo("ballast", 120);
      r.play([script]);
      while (!r.log.some((e) => e.t === "land")) r.play(["5"]);
      r.play(["6 5 6 5*2"]);
      return r;
    };
    expect(at(land("2B")).state).toBe(ST.step);
    expect(at(land("C*30")).state).toBe(ST.land);
  });
  test("抜けずに待つと、使ったブーストに見合う着地の隙が残る", () => {
    const stuck = (boost: number): number => {
      const r = solo("ballast", 120);
      lift(at(r), 12);
      at(r).boost = boost;
      r.play(["2B"]);
      let n = 0;
      r.play(["5*140"], 0, () => {
        if (at(r).grounded && at(r).action) n++;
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
      return at(r).action !== null;
    };
    expect(go("ballast", "2B")).toBe(true);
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
    expect(
      r.log
        .slice(0, first)
        .filter((e) => e.t === "skip")
        .map((e) => e.v),
    ).toEqual([2, 1, 0]);
  });
  test("ブーストが切れていても跳ねる。レバーを離せば着地する", () => {
    expect(count(hop("8", 0), "skip")).toBeGreaterThanOrEqual(times);
    const r = solo("skipjack", 1600);
    r.play(["8C 8 8C 8*14 5*80"]);
    expect(count(r, "skip")).toBe(0);
    expect(count(r, "land")).toBe(1);
  });
  test("水切りは一度使うと空になり、地面で跳ねるか着地すると戻る", () => {
    const { slot } = CARDS.get("skipjack.spmelee")!;
    const r = solo("skipjack", 1600);
    lift(at(r), 60);
    r.play(["8Z 8*30 8Z 8*8"]);
    expect(at(r).ammo[slot]).toBe(0);
    expect(count(r, "empty")).toBe(1);
    while (!count(r, "skip")) r.play(["8"]);
    expect(at(r).ammo[slot]).toBe(1);
    r.play(["8Z 8*4 5*160"]);
    expect(at(r).ammo[slot]).toBe(1);
    expect(at(r).skipsLeft).toBe(times);
  });
  test("潮だまりを張ると、どこまで走っても、回数も速さも関係なく跳ね続けられる", () => {
    const r = solo("skipjack", 1600);
    r.play([`${press("spShot.back")} 5*30`]);
    const pool = r.w.shots.find((s) => s.spec.kind === "pool")!;
    const [f, from] = [at(r), pool.z];
    lift(f, 20);
    f.skipsLeft = 0;
    r.play(["8*240"]);
    expect(pool.y).toBe(0);
    expect(Math.abs(f.z - from)).toBeGreaterThan(pool.spec.radius * 3);
    expect(count(r, "skip")).toBeGreaterThan(4);
    expect(count(r, "land")).toBe(0);
  });
});

describe("巻いた数だけ重くなる一発", () => {
  const turns = (r: Rig, n: number): void => {
    for (let i = 0; i < n; i++) r.play(["S 5*40"]);
  };
  const dmg = (id: string): number => (CARDS.get(id)!.def as ActionDef).spawns![0]!.shot.dmg;
  test("3回まで巻け、撃つと巻いた数に応じた弾が出て緩む", () => {
    const ids = ["capstan.main", "capstan.main.one", "capstan.main.two", "capstan.main.three"];
    [0, 1, 2, 3, 4].forEach((n) => {
      const r = solo("capstan", 170);
      turns(r, n);
      expect(at(r).mode).toBe(Math.min(n, 3));
      r.play(["A 5*24"]);
      expect(r.w.shots.map((s) => s.source)).toEqual([ids[Math.min(n, 3)]]);
      expect(at(r).mode).toBe(0);
    });
    expect(ids.every((id, i) => i === 0 || dmg(id) > dmg(ids[i - 1]!))).toBe(true);
  });
  test("逆巻きは、巻いた数だけ長く続く。巻いていなければ滑るだけ", () => {
    const frames = (CARDS.get("capstan.spmelee")!.def as ActionDef).mode!.frames!;
    const last = (n: number): number => {
      const r = solo("capstan", 170);
      turns(r, n);
      let k = 0;
      r.play([`6Z 5*${frames * 3 + 60}`], 0, () => {
        if (at(r).mode === 4) k++;
      });
      expect(at(r).mode).toBe(0);
      return k;
    };
    expect([0, 1, 2, 3].map(last)).toEqual([0, 1, 2, 3].map((n) => n * frames));
  });
  test("変形しているあいだにも巻け、変形中に撃っても緩まない", () => {
    const r = solo("capstan", 400);
    r.play([`${SOAR} 8S 8*32 8S 8*32 8A 8*20`]);
    expect(at(r).state).toBe(ST.morph);
    expect(count(r, "shoot")).toBe(1);
    expect(at(r).mode).toBe(2);
  });
});

describe("重り、身代わり灯、足を鈍らせるもの", () => {
  const hurt = (r: Rig): number[] =>
    r.log.filter((e) => e.t === "hit" && e.a === 2).map((e) => e.v);
  test("重りを前へ積んだ BALLAST は、後ろへ積んだときより早く地面に着く", () => {
    const fall = (mode: number): number => {
      const r = solo("ballast", 300);
      lift(at(r), 60);
      at(r).mode = mode;
      let n = 0;
      while (!at(r).grounded) {
        r.play(["5"]);
        n++;
      }
      return n;
    };
    expect(fall(0)).toBeLessThan(fall(1) * 0.85);
  });
  test("身代わり灯を走らせると、狙ってきた弾は像を追い、像が消えるとまた本人へ飛ぶ", () => {
    const c = CARDS.get("fresnel.spmelee.side")!;
    const r = solo("halyard", 110, "fresnel");
    r.play([undefined, undefined, ready(at(r, 2), c)], (c.def as ActionDef).start);
    const image = r.w.shots.find((s) => s.spec.lure)!;
    const { x, z } = image;
    r.play(["A 5*60"]);
    expect(hurt(r)).toEqual([]);
    expect(Math.hypot(image.x - x, image.z - z)).toBeCloseTo(image.spec.run! * 61, 0);
    const hold = (): void => void Object.assign(image, { x: 0, z: 0 });
    hold();
    r.play(["A 5*40"], 0, hold);
    expect(image.hp).toBeLessThan(image.spec.hp!);
    r.play([`5*${image.spec.life} A 5*60`]);
    expect(r.w.shots.includes(image)).toBe(false);
    expect(hurt(r).length).toBe(1);
  });
  test("真上から落ちる弾と格闘は、身代わり灯に欺かれない", () => {
    const go = (id: string, key: string, dist: number): boolean => {
      const r = solo(id, dist, "fresnel");
      r.play(["5*4", undefined, ready(at(r, 2), CARDS.get("fresnel.spmelee.side")!)]);
      r.play([`5*30 ${key} 5*110`]);
      return r.log.some((e) => e.t === "hit" && e.a === 2);
    };
    expect(go("halyard", "8B", 24)).toBe(true);
    expect(go("limpet", "5X", 150)).toBe(true);
  });
  test("絡め綱に当たると、しばらく足が遅くなる", () => {
    const far = (slow: boolean): number => {
      const r = solo("capstan", 70);
      r.play([slow ? "X 5*90" : "5*91"]);
      const f = at(r, 2);
      const { x, z } = f;
      r.play(["5*40", undefined, "6C 6 6C 6*37"]);
      return Math.hypot(f.x - x, f.z - z);
    };
    expect(far(true)).toBeLessThan(far(false) * 0.75);
  });
});

describe("地面で跳ね返る光と石", () => {
  test("天測照射は地面で折れ、手前の低い所と奥の高い所の両方を通る", () => {
    const r = solo("sextant", 100);
    let after = 0;
    r.play([`${ready(at(r), CARDS.get("sextant.cs")!)} 5*50`], 0, (w) => {
      after = Math.max(after, ...w.shots.map((s) => s.mirroredLength));
    });
    expect(after).toBeGreaterThan(40);
    expect(r.log.filter((e) => e.t === "hit" && e.s === "sextant.cs").length).toBeGreaterThan(5);
  });
  test("天測照射は、地面から離れた相手にも下から当たる", () => {
    const r = solo("sextant", 90);
    lift(at(r, 2), 46);
    r.play([`${ready(at(r), CARDS.get("sextant.cs")!)} 5*24`]);
    expect(r.log.some((e) => e.t === "hit" && e.s === "sextant.cs")).toBe(true);
  });
  test("水切り石は跳ねるたびに向き直り、横へ走って着地した相手に当たる", () => {
    const land = (wait: number): boolean => {
      const r = solo("skipjack", 110);
      r.play(
        [`5*${wait} ${ready(at(r), CARDS.get("skipjack.sub")!)}`, undefined, "6C 6 6C*60 6"],
        120,
      );
      const hops = r.log.filter((e) => e.t === "wall" && e.v === 1).length;
      const hit = r.log.find((e) => e.t === "hit" && e.s === "skipjack.sub");
      return (
        hops > 1 &&
        hit !== undefined &&
        r.log.some((e) => e.t === "land" && e.a === 2 && e.f <= hit.f)
      );
    };
    expect(Array.from({ length: 24 }, (_, k) => 20 + k * 4).some(land)).toBe(true);
  });
  test("大岩は、横へステップされても、次に跳ねたところから狙い直して当たる", () => {
    const r = solo("skipjack", 130);
    r.play([`5*4 ${ready(at(r), CARDS.get("skipjack.spshot")!)}`, undefined, "5*34 6 5 6*3"], 160);
    expect(r.log.some((e) => e.t === "cut" && e.a === 2)).toBe(true);
    expect(r.log.some((e) => e.t === "seek" && e.s === "skipjack.spshot|stone")).toBe(true);
    expect(r.log.filter((e) => e.t === "hit" && e.s === "skipjack.spshot").length).toBe(1);
  });
  test("転がる石は低い段差を跳び越えて向こうの敵に当たり、高い壁では止まる", () => {
    const over = (id: string, height: number, me: number): boolean => {
      const r = solo("skipjack", 130);
      r.w.stage = {
        ...r.w.stage,
        solids: [{ t: "box", tag: "block", x: 0, z: 0, hx: 200, hz: 5, y0: 0, y1: height, yaw: 0 }],
      };
      at(r).z = me;
      at(r, 2).z = -60;
      r.play([ready(at(r), CARDS.get(id)!).replace("5S", "6S")], 160);
      return r.log.some((e) => e.t === "hit" && e.s === id);
    };
    for (const id of ["skipjack.spshot", "skipjack.sub"])
      for (const me of [35, 50, 65, 80, 95, 110]) {
        for (const low of [7.5, 11]) expect(over(id, low, me), `${id} ${low}m ${me}`).toBe(true);
        expect(over(id, 40, me), `${id} ${me}`).toBe(false);
      }
  });
  test("高い所から投げた石は、頭の上を越えずに、下にいる敵へ当たる", () => {
    const strikes = (id: string, height: number, dist: number): boolean => {
      const r = solo("skipjack", dist);
      lift(at(r), height);
      r.play([ready(at(r), CARDS.get(id)!)], 120);
      return r.log.some((e) => e.t === "hit" && e.s === id);
    };
    for (const id of ["skipjack.sub", "skipjack.spshot", "skipjack.super"])
      for (const height of [15, 30, 60])
        for (const dist of [30, 50, 80, 110])
          expect(strikes(id, height, dist), `${id} 高さ${height}m 距離${dist}m`).toBe(true);
  });
  test("浮いて動ける敵には、いつもの石は届かず、覚醒技の石は高さを合わせて当たる", () => {
    const strikes = (id: string, dist: number): boolean => {
      const r = solo("skipjack", dist);
      const foe = at(r, 2);
      lift(foe, 34);
      r.play([ready(at(r), CARDS.get(id)!)], 100, () => {
        [foe.y, foe.vy] = [34, 0];
      });
      return r.log.some((e) => e.t === "hit" && e.s === id);
    };
    for (const dist of [40, 70, 100, 130]) {
      for (const id of ["skipjack.sub", "skipjack.spshot"])
        expect(strikes(id, dist), `${id} ${dist}m`).toBe(false);
      expect(strikes("skipjack.super", dist), `${dist}m`).toBe(true);
    }
  });
  test("覚醒技の石は、浮いた敵へ届く最後の跳ね返りで、その高さまで跳ね上がる", () => {
    const { gravity, hop } = SYSTEM.shot.skim;
    const stone = (id: string): ShotSpec => (CARDS.get(id)!.def as ActionDef).spawns![0]!.shot;
    const leap = (id: string, far: number, up: number): number => {
      const spec = stone(id);
      const s: Flight = {
        spec,
        tracking: 1,
        age: 0,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: -1,
        vz: spec.speed,
      };
      bounceOn(s, { x: 0, y: up, z: far });
      return s.vy;
    };
    const { speed } = stone("skipjack.super");
    for (const [far, up] of [
      [60, 20],
      [90, 30],
      [110, 40],
    ] as const) {
      const frames = far / speed;
      expect(
        leap("skipjack.super", far, up) * frames - (gravity * frames * (frames + 1)) / 2,
        `${far}m ${up}m`,
      ).toBeCloseTo(up);
    }
    const low = stone("skipjack.super").hop;
    expect(leap("skipjack.super", 260, 30)).toBe(low);
    expect(leap("skipjack.super", 90, SYSTEM.body.center)).toBe(low);
    expect(leap("skipjack.sub", 90, 30)).toBe(hop);
  });
  test("潮だまりに近づかれた敵は足が鈍り、離れれば戻る。味方は鈍らない", () => {
    const r = rig([machineIndex("skipjack"), 0, 0, null], { dist: 90 });
    const [me, mate, foe] = [at(r), at(r, 1), at(r, 2)];
    r.play([`${press("spShot.back")} 5*20`]);
    const pool = r.w.shots.find((s) => s.spec.kind === "pool")!;
    Object.assign(me, { x: foe.x - 8, z: foe.z });
    Object.assign(mate, { x: foe.x - 12, z: foe.z });
    r.play(["5*4"]);
    expect(foe.slowLeft).toBe(pool.spec.slow!);
    expect(mate.slowLeft).toBe(0);
    foe.x += 60;
    r.play([`5*${pool.spec.slow!}`]);
    expect(foe.slowLeft).toBe(0);
  });
});

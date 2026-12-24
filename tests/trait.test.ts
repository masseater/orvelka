import { describe, expect, test } from "vitest";
import { ST, type Fighter, bySlot } from "../src/sim/state.ts";
import { CARDS, SYSTEM, isMelee, machineIndex, type ActionDef } from "../src/tuning.ts";
import { type Rig, press, ready, rig } from "./drive.ts";

const at = (r: Rig, slot = 0): Fighter => bySlot(r.w, slot)!;
const act = (id: string): ActionDef => CARDS.get(id)!.def as ActionDef;
const solo = (id: string, dist = 120, foe = "halyard"): Rig => rig([machineIndex(id), null, machineIndex(foe), null], { dist });
const hurt = (r: Rig, slot = 2, source?: string): number[] => r.log.filter((e) => e.t === "hit" && e.a === slot && (!source || e.s === source)).map((e) => e.v);
const count = (r: Rig, t: string, slot = 0): number => r.log.filter((e) => e.t === t && e.a === slot).length;
const put = (r: Rig, slot: number, o: Partial<Fighter>): void => void Object.assign(at(r, slot), o);
const start = (r: Rig, id: string, slot = 0): string => ready(at(r, slot), CARDS.get(id)!);

describe("狙いを外す技", () => {
  test.each(["halyard", "semaphore"])("%s の特格は、出だしで飛んでくる弾の誘導を切る", (id) => {
    const r = solo("halyard", 150, id);
    r.play(["A 5*70", undefined, `5*24 ${press("spMelee.side")}`]);
    expect(count(r, "cut", 2)).toBe(1);
    expect(hurt(r)).toEqual([]);
  });
  test("誘導を切るのは出だしだけ。流れ終えるころに撃たれた弾は追いかけてくる", () => {
    const { evade, total } = act("halyard.spmelee");
    const r = solo("halyard", 150);
    r.play([`5*${evade!.to + 2} A 5*${total}`, undefined, press("spMelee.side")]);
    expect(count(r, "cut", 2)).toBe(0);
    expect(r.w.shots.find((s) => s.owner === 0)?.track).toBe(1);
  });
});

describe("帆を張っているあいだ", () => {
  const sail = (): Rig => {
    const r = solo("halyard", 110);
    r.play([`${start(r, "halyard.cm")} 5*30`]);
    return r;
  };
  test("主射とサブが変わり、畳むと元へ戻る。弾倉は主射だけ共通", () => {
    const r = sail();
    const [before] = at(r).ammo;
    r.play(["A 5*40"]);
    expect(hurt(r, 2, "halyard.main.sail").length).toBe(1);
    expect(at(r).ammo[0]).toBeLessThan(before!);
    r.play(["S 5*3"]);
    expect(at(r).act?.id).toBe("halyard.sub.sail");
    r.play(["5*600 S 5*3"]);
    expect(at(r).mode).toBe(0);
    expect(at(r).act?.id).toBe("halyard.sub");
  });
  test("帆打ちは横一列に並んで進み、横へ歩く相手も逃がさない", () => {
    const r = sail();
    r.play(["S 5*14", undefined, "6*15"]);
    const row = r.w.shots.filter((s) => s.source === "halyard.sub.sail");
    expect(row.length).toBe(5);
    const [first, last] = [row[0]!, row.at(-1)!];
    expect(Math.hypot(first.x - last.x, first.z - last.z)).toBeCloseTo(32, 0);
    expect(row.every((s) => Math.hypot(s.vx - first.vx, s.vz - first.vz) < 1e-3)).toBe(true);
    r.play(["5*40", undefined, "6*40"]);
    expect(hurt(r, 2, "halyard.sub.sail").length).toBeGreaterThan(0);
  });
});

describe("弾を割る舳先", () => {
  const cut = (volley: string, foe = "halyard"): Rig => {
    const r = rig([machineIndex("cutwater"), null, machineIndex(foe), machineIndex("limpet")], { dist: 150 });
    put(r, 3, { x: 45, z: -15 });
    r.play([`5*20 ${press("spMelee")}`, undefined, volley], 70);
    return r;
  };
  test("受けた弾は左右へ走る波になり、横にいる敵へ当たる", () => {
    const r = cut("5*4 A");
    expect(count(r, "deflect")).toBe(1);
    expect(r.log.filter((e) => e.t === "shoot" && e.s === "cutwater.spmelee|surf").length).toBe(2);
    expect(hurt(r, 0)).toEqual([]);
    expect(hurt(r, 3, "cutwater.spmelee")).toEqual([act("cutwater.spmelee").barrier!.split!.dmg]);
  });
  test("撃たれなければ波は出ない。連射を割っても、1回の波切りで出る波は3組まで", () => {
    expect(cut("5").log.some((e) => e.t === "shoot")).toBe(false);
    const r = cut("5*8 A 5*20 A", "kedge");
    expect(count(r, "deflect")).toBeGreaterThan(SYSTEM.shot.split.most);
    expect(r.log.filter((e) => e.t === "shoot" && e.a === 0).length).toBe(SYSTEM.shot.split.most * 2);
  });
});

describe("受けた力で弾む構え", () => {
  const stand = (lean: string, dist = 120): Rig => {
    const r = solo("fender", dist);
    r.play([`5*6 ${press("spMelee")} ${lean}*70`, undefined, "5A"]);
    return r;
  };
  test("弾を受けると、入れていたレバーの方向へ跳び、地面でもう一度弾む。着地の隙はない", () => {
    const [right, left] = [stand("6"), stand("4")];
    for (const r of [right, left]) {
      expect(hurt(r, 0)).toEqual([]);
      expect(r.log.some((e) => e.t === "charge" && e.s === "fender.bound")).toBe(true);
      expect(count(r, "skip")).toBe(1);
      expect(count(r, "land")).toBe(0);
    }
    expect(at(right).x).toBeGreaterThan(60);
    expect(at(left).x).toBeLessThan(-60);
  });
  test("レバーを入れなければ敵へ向かい、近ければ踏みつける", () => {
    const r = stand("5", 55);
    expect(hurt(r, 2, "fender.bound")).toEqual([act("fender.bound").blow!.dmg]);
  });
  test("続けて別の敵から届いた弾も、跳び始めに弾く", () => {
    const r = rig([machineIndex("fender"), null, 0, 0], { dist: 120 });
    r.play([`5*8 ${press("spMelee")} 6*60`, undefined, "5A", "5A"]);
    expect(count(r, "deflect")).toBe(2);
    expect(r.log.filter((e) => e.t === "charge" && e.s === "fender.bound").length).toBe(1);
    expect(hurt(r, 0)).toEqual([]);
  });
});

describe("号令を待つ信号弾", () => {
  const hung = (): Rig => {
    const r = solo("semaphore", 130);
    r.play([`${start(r, "semaphore.spshot")} 5*130`]);
    return r;
  };
  const flares = (r: Rig): number => r.w.shots.filter((s) => s.spec.look === "flare" && s.spec.kind === "drone").length;
  const n = act("semaphore.spshot").spawns!.length;
  test("号令を出すまで敵のそばに浮かび、どの号令でも一斉に落ちる", () => {
    for (const id of ["semaphore.sub", "semaphore.sub.side", "semaphore.sub.back", "semaphore.cs"]) {
      const r = hung();
      expect(flares(r), id).toBe(n);
      expect(hurt(r), id).toEqual([]);
      r.play([`${start(r, id)} 5*40`]);
      expect(flares(r), id).toBe(0);
      expect(hurt(r, 2, "semaphore.spshot").length, id).toBe(n);
    }
  });
  test("主射では落ちず、撃ち落とせる", () => {
    const r = hung();
    r.play(["A 5*90"]);
    expect(flares(r)).toBe(n);
    r.play([undefined, undefined, "A 5*40"], 0, (w) => {
      const lure = w.shots.find((s) => s.spec.look === "flare");
      if (lure) Object.assign(lure, { x: 0, y: SYSTEM.body.center, z: 0 });
    });
    expect(flares(r)).toBe(n - 1);
  });
});

describe("守りながら撃つ", () => {
  test("殻口砲は殻を閉じたまま出て、押し続けると3発まで、軽く押せば1発", () => {
    const go = (hold: string): Rig => {
      const r = solo("limpet", 110);
      r.play([`${press("spMelee")} 5*10 ${hold} 5*60`, undefined, "5*8 A 5*60"]);
      return r;
    };
    const shots = (r: Rig): number => r.log.filter((e) => e.t === "shoot" && e.s.startsWith("limpet.mouth")).length;
    const [tap, hold] = [go("A"), go("A*100")];
    expect(shots(tap)).toBe(1);
    expect(shots(hold)).toBe(3);
    for (const r of [tap, hold]) {
      expect(count(r, "deflect")).toBe(1);
      expect(hurt(r, 0)).toEqual([]);
    }
  });
  test("支え撃ちは自分の防材を通り、敵の弾は防材で止まる", () => {
    const r = solo("bollard", 130);
    r.play([`${press("spMelee")} 5*17 A 5*60`, undefined, "5*24 A 5*40"]);
    expect(hurt(r, 2, "bollard.brace").length).toBe(2);
    expect(hurt(r, 0)).toEqual([]);
    expect(r.w.shots.find((s) => s.spec.kind === "wall")!.hp).toBeLessThan(act("bollard.spmelee").spawns![0]!.shot.hp!);
  });
});

describe("足を鈍らせる音", () => {
  test("大霧笛が当たった敵は、痺れが解けたあとも足が遅い", () => {
    const r = solo("foghorn", 60);
    r.play([`${start(r, "foghorn.spshot")} 5*40`]);
    expect(at(r, 2).st).toBe(ST.stun);
    r.play([`5*${SYSTEM.react.stun}`]);
    expect(at(r, 2).st).toBe(ST.ground);
    expect(at(r, 2).slow).toBeGreaterThan(200);
  });
});

describe("盾では防げないプレッシャー", () => {
  const RING = "foghorn.spmelee";
  const { armor, spawns } = act(RING);
  const fires = spawns![0]!.at;
  const near = (dist: number, foe: string, id = "halyard"): Rig => {
    const r = solo("foghorn", dist, id);
    r.play([`${press("spMelee")} 5*90`, undefined, foe]);
    return r;
  };

  test("盾を構えていても、まわりの敵が2機とも痺れる", () => {
    const r = rig([machineIndex("foghorn"), null, 0, 0], { dist: 26 });
    put(r, 3, { x: at(r).x, z: at(r).z - 24 });
    r.play([`5*12 ${press("spMelee")} 5*${fires + 12}`, undefined, "2 8*100", "5"]);
    expect(count(r, "guard", 2)).toBe(0);
    expect([2, 3].map((slot) => hurt(r, slot, RING).length)).toEqual([1, 1]);
    expect([2, 3].map((slot) => at(r, slot).st)).toEqual([ST.stun, ST.stun]);
  });
  test("体を包む殻だけは、プレッシャーを止める", () => {
    const r = near(26, `5*${fires - 12} ${press("spMelee")} 5*60`, "limpet");
    expect(count(r, "deflect", 2)).toBe(1);
    expect(hurt(r)).toEqual([]);
  });
  test("溜めているあいだに撃たれても、怯まずに出し切る", () => {
    const r = near(30, "A 5*90");
    const [shot] = r.log.filter((e) => e.t === "hit" && e.a === 0);
    expect(shot!.f).toBeLessThan(armor!.to);
    expect(hurt(r, 2, RING).length).toBe(1);
  });
  test("広がりきる前に走って離れれば、届かない", () => {
    expect(hurt(near(26, "2C 2 2C 2*70"))).toEqual([]);
  });
});

describe("頭上から追う弾", () => {
  test("打ち上げ銛は、相手より高く昇ってから順に当たる", () => {
    const r = solo("harpoon", 130);
    let top = 0;
    r.play([`${start(r, "harpoon.cs")} 5*110`], 0, (w) => {
      for (const s of w.shots) if (s.source === "harpoon.cs") top = Math.max(top, s.y);
    });
    expect(top).toBeGreaterThan(26);
    expect(hurt(r, 2, "harpoon.cs").length).toBeGreaterThanOrEqual(3);
  });
});

describe("飛び方の段が変わる弾", () => {
  const SUB = "bollard.sub";
  const { phases } = act(SUB).spawns![0]!.shot;
  const again = phases!.find((p) => p.seek)!.from;
  const swum = (foe: string): Rig => {
    const r = solo("bollard", 150);
    r.play([`${start(r, SUB)} 5*360`, undefined, foe]);
    return r;
  };
  const step = (f: number): string => `5*${f} 6 5 6 5`;

  test("ステップでかわされても、止まって狙い直し、足を止めた相手へ当たる", () => {
    const r = swum(step(50));
    expect(count(r, "cut", 2)).toBe(1);
    expect(count(r, "seek")).toBe(6);
    const [first] = r.log.filter((e) => e.t === "hit");
    expect(first!.f).toBeGreaterThan(r.log.find((e) => e.t === "seek")!.f);
    expect(r.log.some((e) => e.t === "forced" && e.a === 2)).toBe(true);
  });
  test("狙い直したあとにもう一度ステップを踏み、走り続ければ当たらない", () => {
    const last = act(SUB).spawns!.at(-1)!.at + again;
    expect(hurt(swum(`5*50 6 5 6 5*${last - 50} 6 5 6 6C 6 6C 6*200`))).toEqual([]);
  });
});

describe("跳び上がって斬り下ろす格闘を持つ機体", () => {
  test.each(["halyard", "cutwater", "harpoon", "ballast"])("%s は、当てた相手を弾ませ、宙にいても地面へ戻れる", (id) => {
    const def = CARDS.get(`${id}.b`)!.def;
    expect(isMelee(def)).toBe(false);
    const r = solo(id, 30);
    r.play(["2B 5*60"]);
    expect(hurt(r, 2, `${id}.b`).length).toBe(1);
    expect(r.log.some((e) => e.t === "down" && e.a === 2)).toBe(true);
    const high = solo(id, 400);
    put(high, 0, { y: 70, grounded: 0, st: ST.fall });
    high.play(["2B 5*45"]);
    expect(at(high).grounded).toBe(1);
  });
});

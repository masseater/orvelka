import { describe, expect, test } from "vite-plus/test";
import { ST, bySlot, lockState, spec, type Fighter, type Shot } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  machineIndex,
  type ActionDef,
} from "#/tuning/index.ts";
import { press, ready, rig, type Rig } from "./drive.ts";

const at = (r: Rig, slot = 0): Fighter => bySlot(r.w, slot)!;
const act = (id: string): ActionDef => CARDS.get(id)!.def as ActionDef;
const solo = (id: string, dist = 120, foe = "halyard"): Rig =>
  rig([machineIndex(id), null, machineIndex(foe), null], { dist });
const hurt = (r: Rig, slot = 2, source?: string): number[] =>
  r.log.filter((e) => e.t === "hit" && e.a === slot && (!source || e.s === source)).map((e) => e.v);
const count = (r: Rig, t: string, slot = 0): number =>
  r.log.filter((e) => e.t === t && e.a === slot).length;
const put = (r: Rig, slot: number, o: Partial<Fighter>): void => void Object.assign(at(r, slot), o);
const start = (r: Rig, id: string, slot = 0): string => ready(at(r, slot), CARDS.get(id)!);

describe("狙いを外す技", () => {
  const evading = [...CARDS.values()].filter((c) => !isMelee(c.def) && c.def.evade);
  test.each(evading.map((c) => [c.id, c] as const))(
    "%s は、出だしで飛んでくる弾の誘導を切る",
    (_, c) => {
      const r = solo("halyard", 150, MACHINES[c.machine]!.id);
      r.play(["A 5*70", undefined, `5*24 ${ready(at(r, 2), c).replace("5", "6")}`]);
      expect(count(r, "cut", 2)).toBe(1);
      expect(hurt(r)).toEqual([]);
    },
  );
  test("誘導を切るのは出だしだけ。流れ終えるころに撃たれた弾は追いかけてくる", () => {
    const { evade, total } = act("halyard.spmelee.sail");
    const r = solo("halyard", 150);
    r.play([
      `5*${evade!.to + 2} A 5*${total}`,
      undefined,
      start(r, "halyard.spmelee.sail", 2).replace("5", "6"),
    ]);
    expect(count(r, "cut", 2)).toBe(0);
    expect(r.w.shots.find((s) => s.owner === 0)?.tracking).toBe(1);
  });
});

describe("形態を変える技", () => {
  test("移った先の形態だけの武装も、弾が戻って使える", () => {
    const shifts = [...CARDS.values()].filter(
      (c) => !isMelee(c.def) && !derived(c) && c.def.mode?.frames,
    );
    expect(shifts.length).toBeGreaterThan(0);
    for (const c of shifts) {
      const r = solo(MACHINES[c.machine]!.id, 300);
      r.play([`${ready(at(r), c)} 5*40`]);
      put(r, 0, { ammo: at(r).ammo.map((n, k) => (k === c.slot ? 0 : n)) });
      const { mode } = at(r);
      r.play([`5*${(c.def as ActionDef).mode!.frames! / 2}`]);
      expect([c.id, at(r).mode]).toEqual([c.id, mode]);
      for (const q of CARDS.values())
        if (q.machine === c.machine && q.mode === mode && q.slot >= 0)
          expect([q.id, at(r).ammo[q.slot]! > 0]).toEqual([q.id, true]);
    }
  });
});

describe("帆を張っているあいだ", () => {
  const sail = (): Rig => {
    const r = solo("halyard", 110);
    r.play([`${start(r, "halyard.spmelee")} 5*30`]);
    return r;
  };
  test("帆を張っているあいだに、切り返しで何度も滑れる", () => {
    const r = solo("halyard", 110);
    r.play(["5*1140 Z 5*30 Z 5*40 Z 5*40 Z 5*40"]);
    expect(r.log.filter((e) => e.t === "charge" && e.s === "halyard.spmelee.sail").length).toBe(3);
  });
  test("主射とサブが変わり、畳むと元へ戻る。弾倉は主射だけ共通", () => {
    const r = sail();
    const [before] = at(r).ammo;
    r.play(["A 5*40"]);
    expect(hurt(r, 2, "halyard.main.sail").length).toBe(1);
    expect(at(r).ammo[0]).toBeLessThan(before!);
    r.play(["S 5*3"]);
    expect(at(r).action?.id).toBe("halyard.sub.sail");
    r.play(["5*660 S 5*3"]);
    expect(at(r).mode).toBe(0);
    expect(at(r).action?.id).toBe("halyard.sub");
  });
  test("横並びフィンは横一列に並んで進み、横へ歩く相手も逃がさない", () => {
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
    const r = rig([machineIndex("cutwater"), null, machineIndex(foe), machineIndex("limpet")], {
      dist: 150,
    });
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
  test("波の片方は、狙っていない敵のほうへ曲がる", () => {
    const near = (bends: boolean): number => {
      const r = rig(
        [machineIndex("cutwater"), null, machineIndex("halyard"), machineIndex("limpet")],
        {
          dist: 90,
        },
      );
      const other = at(r, 3);
      Object.assign(other, { x: at(r).x + 60, z: at(r).z - 40 });
      let closest = Infinity;
      r.play([`5*12 ${press("spMelee")} 5*80`, undefined, "5*4 A 5*80"], 0, (w) => {
        for (const s of w.shots.filter((q) => q.source === "cutwater.spmelee")) {
          if (!bends) s.tracking = 0;
          closest = Math.min(closest, Math.hypot(s.x - other.x, s.z - other.z));
        }
      });
      return closest;
    };
    expect(near(true)).toBeLessThan(near(false));
  });
  test("撃たれなければ波は出ない。連射を割っても、1回の波切りで出る波は3組まで", () => {
    expect(cut("5").log.some((e) => e.t === "shoot")).toBe(false);
    const r = cut("5*8 A 5*20 A", "kedge");
    expect(count(r, "deflect")).toBeGreaterThan(SYSTEM.shot.split.most);
    expect(r.log.filter((e) => e.t === "shoot" && e.a === 0).length).toBe(
      SYSTEM.shot.split.most * 2,
    );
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
  test("構えは、終わるまでステップでもダッシュでも消せない", () => {
    const held = (escape: string): boolean => {
      const r = solo("fender");
      r.play([`${press("spMelee")} 5*8 ${escape} 5*10`]);
      return at(r).action?.id === "fender.spmelee";
    };
    expect(["5", "6 5 6", "6C 6 6C"].map(held)).toEqual([true, true, true]);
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
  const flares = (r: Rig): number =>
    r.w.shots.filter((s) => s.spec.look === "flare" && s.spec.kind === "drone").length;
  const n = act("semaphore.spshot").spawns!.length;
  test("号令を出すまで敵について回り、どの号令でも間を空けて1発ずつ落ちる", () => {
    const { every } = act("semaphore.spshot").spawns![0]!.shot;
    for (const id of [
      "semaphore.sub",
      "semaphore.sub.side",
      "semaphore.sub.back",
      "semaphore.cs",
    ]) {
      const r = hung();
      expect(flares(r), id).toBe(n);
      expect(hurt(r), id).toEqual([]);
      const fell: number[] = [];
      r.play([`${start(r, id)} 5*90`], 0, (w) =>
        fell.push(
          ...w.events
            .filter((e) => e.t === "shoot" && e.s === "semaphore.spshot|flare")
            .map(() => w.frame),
        ),
      );
      expect(
        fell.map((at) => at - fell[0]!),
        id,
      ).toEqual(Array.from({ length: n }, (_, k) => k * every!));
      expect(flares(r), id).toBe(0);
      expect(hurt(r, 2, "semaphore.spshot").length, id).toBe(n);
    }
  });
  test("歩いて離れる敵にも、消えるまで付いて回る", () => {
    const r = solo("semaphore", 130);
    r.play([`${start(r, "semaphore.spshot")} 5*300`, undefined, "6*330"]);
    const foe = r.w.fighters.find((f) => f.slot === 2)!;
    const hung = r.w.shots.filter((s) => s.spec.look === "flare");
    expect(hung.length).toBe(n);
    for (const s of hung) expect(Math.hypot(s.x - foe.x, s.z - foe.z)).toBeLessThan(60);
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
    const shots = (r: Rig): number =>
      r.log.filter((e) => e.t === "shoot" && e.s.startsWith("limpet.mouth")).length;
    const [tap, hold] = [go("A"), go("A*100")];
    expect(shots(tap)).toBe(1);
    expect(shots(hold)).toBe(3);
    for (const r of [tap, hold]) {
      expect(count(r, "deflect")).toBe(1);
      expect(hurt(r, 0)).toEqual([]);
    }
  });
  test("支え撃ちは自分の鋼板バリアを通り、敵の弾は鋼板バリアで止まる", () => {
    const r = solo("bollard", 130);
    r.play([`${press("spMelee")} 5*17 A 5*60`, undefined, "5*24 A 5*40"]);
    expect(hurt(r, 2, "bollard.brace").length).toBe(2);
    expect(hurt(r, 0)).toEqual([]);
    expect(r.w.shots.find((s) => s.spec.kind === "wall")!.hp).toBeLessThan(
      act("bollard.spmelee").spawns![0]!.shot.hp!,
    );
  });
});

describe("盾", () => {
  test.each([
    ["照射", "halyard.spshot"],
    ["続けて撃つ弾", "foghorn.cs"],
  ])("%sを1発目で受ければ、受けているあいだ続きも通さない", (_, id) => {
    const r = solo(id.split(".")[0]!, 80);
    const c = CARDS.get(id)!;
    const first = act(id).spawns![0]!.at;
    r.play([`${ready(at(r), c)} 5*90`, undefined, `5*${first - 4} 2 8*90`]);
    expect(count(r, "guard", 2)).toBeGreaterThan(2);
    expect(hurt(r)).toEqual([]);
  });
});

describe("地面を走る機体", () => {
  const stops = (id: string): string[] => {
    const r = solo(id, 200);
    const seen: string[] = [];
    r.play(["6C 6 6C 6*30 5*50"], 0, () => {
      const [name] = Object.entries(ST).find(([, v]) => v === at(r).state)!;
      if (seen.at(-1) !== name) seen.push(name);
    });
    return seen.slice(seen.indexOf("slide"));
  };
  test("走り終えて滑ったあと、着地と同じだけ固まる。履帯の機体は固まらない", () => {
    expect(stops("cutwater")).toEqual(["slide", "land", "ground"]);
    expect(stops("bollard")).toEqual(["slide", "land", "ground"]);
    expect(stops("limpet")).toEqual(["slide", "ground"]);
  });
});

describe("置いたあと、どこに居ても働く武装", () => {
  const cards = (kinds: readonly string[]) =>
    [...CARDS.values()].filter(
      (c) =>
        !isMelee(c.def) && c.def.spawns?.some((s) => kinds.includes(s.shot.kind) && !s.shot.dmg),
    );
  test("身を守る物は、置いた所ではなく、自分か相方について動く", () => {
    const worn = cards(["wall", "fog", "pool"]);
    expect(worn.length).toBeGreaterThan(5);
    for (const c of worn) {
      const r = rig([c.machine, 0, 0, 0], { dist: 340 });
      r.play([`${ready(at(r), c)} 5*30 6C 6 6C*40 6*10`, "4C 4 4C*70"]);
      const [s] = r.w.shots.filter((q) => q.source === c.id);
      const bearer = at(r, s!.spec.cling === "ally" ? 1 : 0);
      expect([c.id, s!.bearer, Math.hypot(s!.x - bearer.x, s!.z - bearer.z) < 5]).toEqual([
        c.id,
        bearer.slot,
        true,
      ]);
    }
  });
  test("身にまとった物の弾は、消えてから溜まり始める", () => {
    for (const c of cards(["wall", "fog", "pool"])) {
      const r = rig([c.machine, 0, 0, 0], { dist: 340 });
      r.play([`${ready(at(r), c)} 5*30`]);
      put(r, 0, { ammo: at(r).ammo.map(() => 0), reload: at(r).reload.map(() => 0) });
      const slot = CARDS.get(c.id)!.slot;
      r.play(["5*60"]);
      expect([c.id, at(r).reload[slot]]).toEqual([c.id, 0]);
      for (const s of r.w.shots) s.dead = 1;
      r.play(["5*60"]);
      expect([c.id, at(r).reload[slot]! > 50]).toEqual([c.id, true]);
    }
  });
  test("鋼板バリアは、どの向きから撃たれても、受けきる量まで射撃を止める。格闘は止めない", () => {
    const { hp } = act("bollard.spmelee").spawns![0]!.shot;
    const shield = (x: number, z: number): Rig => {
      const r = solo("bollard", 130);
      r.play([`${press("spMelee")} 5*30`]);
      Object.assign(at(r, 2), { x: at(r).x + x, z: at(r).z + z });
      return r;
    };
    for (const [x, z] of [
      [0, 90],
      [90, 0],
      [-90, 0],
      [0, -90],
    ] as const) {
      const r = shield(x, z);
      r.play([undefined, undefined, "A 5*50"]);
      expect(hurt(r, 0)).toEqual([]);
      expect(r.w.shots.find((s) => s.bearer === 0)!.hp).toBe(
        hp! - act("halyard.main").spawns![0]!.shot.dmg,
      );
    }
    const broken = shield(0, 90);
    broken.play([undefined, undefined, "A 5*50 A 5*50 A 5*50 A 5*50"]);
    expect(count(broken, "deflect")).toBeGreaterThan(1);
    expect(hurt(broken, 0).length).toBeGreaterThan(0);
    const near = shield(0, 14);
    near.play([undefined, undefined, "B 5*40"]);
    expect(hurt(near, 0).length).toBeGreaterThan(0);
  });
  test("目隠し霧が当たった敵は、どこへ逃げても遠くを赤ロックできない。外れた霧は、その場に残る", () => {
    const throws = (dodge: string): Rig => {
      const r = solo("foghorn", 130);
      r.play([`${press("sub.fore")} 5*90`, undefined, dodge]);
      return r;
    };
    const hit = throws("5");
    expect(hurt(hit, 2, "foghorn.sub.fore").length).toBe(1);
    hit.play([undefined, undefined, "5*30 6C 6 6C*60"]);
    expect(lockState(hit.w, at(hit, 2)).red).toBe(false);
    hit.play(["5"], 200);
    expect(lockState(hit.w, at(hit, 2)).red).toBe(true);
    const miss = throws("6C 6 6C*88");
    const [fog] = miss.w.shots.filter((s) => s.spec.kind === "fog");
    expect([hurt(miss).length, fog!.bearer]).toEqual([0, -1]);
    expect(lockState(miss.w, at(miss, 2)).red).toBe(true);
  });
  test("浮輪の柵は浮かんだまま待ち、主射を撃つと3つとも敵へ飛ぶ", () => {
    const r = solo("fender", 120);
    r.play([`${start(r, "fender.cs")} 5*120`]);
    expect([r.w.shots.filter((s) => s.source === "fender.cs").length, hurt(r).length]).toEqual([
      3, 0,
    ]);
    r.play(["A 5*70"]);
    expect(hurt(r, 2, "fender.cs").length).toBeGreaterThan(1);
    expect(r.w.shots.filter((s) => s.source === "fender.cs").length).toBe(0);
  });
  test("待ち貝は敵のそばへ落ち、近くに居る敵へ跳びつく。離れた敵には、近づくまで跳ばない", () => {
    const go = (dodge: string): Rig => {
      const r = solo("limpet", 130);
      r.play([`${press("sub.back")} 5*200`, undefined, dodge]);
      return r;
    };
    expect(hurt(go("5"), 2, "limpet.sub.back")).toContain(
      act("limpet.sub.back").spawns![0]!.shot.leave!.child!.dmg,
    );
    const far = go("5*20 6C 6 6C*70");
    const [shell] = far.w.shots.filter((s) => s.source === "limpet.sub.back");
    expect([hurt(far).length, shell!.spec.kind]).toEqual([0, "drone"]);
    Object.assign(at(far, 2), { x: shell!.x + shell!.spec.wary! - 6, z: shell!.z });
    far.play(["5*60"]);
    expect(hurt(far, 2, "limpet.sub.back").length).toBeGreaterThan(0);
  });
  test("沈み星は敵のほうへ漂い、決めた距離まで寄ったときに1発だけ沈む", () => {
    const { wary } = act("sextant.spmelee").spawns![0]!.shot;
    for (const dist of [60, 130, 190]) {
      const r = solo("sextant", dist);
      const foe = at(r, 2);
      const sank: number[] = [];
      r.play([`${start(r, "sextant.spmelee")} 5*200`], 0, (w) => {
        for (const e of w.events)
          if (e.t === "shoot" && w.shots.find((s) => s.id === e.b)!.spec.kind === "shot")
            sank.push(Math.hypot(e.x - foe.x, e.z - foe.z));
      });
      expect([sank.length, hurt(r, 2, "sextant.spmelee").length], `${dist}m`).toEqual([1, 1]);
      expect(sank[0], `${dist}m`).toBeLessThan(wary!);
    }
  });
  test("浮標機雷は綱で引かれてついてきて、追ってきた敵を痺れさせる", () => {
    const r = solo("kedge", 60);
    r.play([`${press("sub")} 5*30 2C 2 2C*50`]);
    const towed = r.w.shots.filter((s) => s.source === "kedge.sub.a");
    const { rope } = towed[0]!.spec;
    const chain = [{ x: at(r).x, y: at(r).y + SYSTEM.body.center, z: at(r).z }, ...towed];
    expect(towed.length).toBe(3);
    for (let i = 1; i < chain.length; i++)
      expect(
        Math.hypot(
          chain[i]!.x - chain[i - 1]!.x,
          chain[i]!.y - chain[i - 1]!.y,
          chain[i]!.z - chain[i - 1]!.z,
        ),
      ).toBeLessThan(rope! + 4);
    Object.assign(at(r, 2), { x: towed[2]!.x, y: 0, z: towed[2]!.z });
    r.play(["5*4"]);
    expect(at(r, 2).state).toBe(ST.stun);
  });
  test("投げ捨てた重りは、呼び戻すか錘引きを出すと、離れた所からでも敵へ飛ぶ", () => {
    for (const call of ["spShot", "spMelee"]) {
      const r = solo("ballast", 150);
      r.play([`${press("spShot.back")} 5*110`, undefined, "6C 6 6C*60 6*30"]);
      expect(r.w.shots.filter((s) => s.spec.kind === "drone").length).toBe(4);
      const before = hurt(r).length;
      r.play([`4C 4 4C*50 5*30 ${press(call)} 5*80`]);
      expect(hurt(r, 2, "ballast.spshot.back").length).toBeGreaterThan(before);
    }
  });
});

describe("覚醒技の締め", () => {
  const supers = [...CARDS.values()].filter(
    (c) => c.weapon === "super" && !MACHINES[c.machine]!.draft,
  );
  test.each(supers.map((c) => [c.id, c] as const))(
    "%s は、全部当てると、最後の一撃がいちばん重い",
    (_, c) => {
      const r = solo(MACHINES[c.machine]!.id, 80);
      put(r, 2, { hp: 5000, hpMax: 5000 });
      r.play([`${start(r, c.id)} 5*330`]);
      const beats = new Map<number, number>();
      for (const e of r.log)
        if (e.t === "hit" && e.a === 2) beats.set(e.f, (beats.get(e.f) ?? 0) + e.v);
      const [last = 0, ...others] = [...beats.values()].toReversed();
      const total = others.reduce((sum, v) => sum + v, last);
      expect(last / total).toBeGreaterThan(0.17);
      expect(last / Math.max(1, ...others)).toBeGreaterThan(0.95);
    },
  );
});

describe("最後だけそろえて撃つ船団", () => {
  const ships = act("kedge.super").spawns!;
  const { shots, child } = ships[0]!.shot;
  const { last } = child!;

  test("六艘は1艘ずつ順に撃ち、最後の1発だけは、いちばん重い弾を同じコマにそろえて撃つ", () => {
    const r = solo("kedge", 80);
    r.play([`${start(r, "kedge.super")} 5*150`]);
    const [turns, salvo] = [child!, last!].map(({ look }) =>
      r.log.filter((e) => e.t === "shoot" && e.s === `kedge.super|${look}`).map((e) => e.f),
    );
    expect(turns).toHaveLength(ships.length * (shots! - 1));
    expect(new Set(turns).size).toBe(turns!.length);
    expect(salvo).toHaveLength(ships.length);
    expect(new Set(salvo).size).toBe(1);
    expect(hurt(r).at(-1)).toBeGreaterThan(10 * Math.max(...hurt(r).slice(0, -1)));
  });
});

describe("足を鈍らせる音", () => {
  test("大霧笛が当たった敵は、痺れが解けたあとも足が遅い", () => {
    const r = solo("foghorn", 60);
    r.play([`${start(r, "foghorn.spshot")} 5*40`]);
    expect(at(r, 2).state).toBe(ST.stun);
    r.play([`5*${at(r, 2).stateLength}`]);
    expect(at(r, 2).state).toBe(ST.ground);
    expect(at(r, 2).slowLeft).toBeGreaterThan(200);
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
    expect([2, 3].map((slot) => at(r, slot).state)).toEqual([ST.stun, ST.stun]);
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

describe("撃ってから突っ込む支援機", () => {
  const CALL = "halyard.spshot.side";
  const { spawns, blow, opens } = act(CALL).assist![0]!;
  const call = (foe: string): Rig => {
    const r = solo("halyard", 110);
    r.play([`${start(r, CALL)} 5*150`, undefined, foe]);
    return r;
  };
  test("弾を撃ち終えてから走り、最後に殴って浮かせる", () => {
    const r = call("5");
    const hits = r.log.filter((e) => e.t === "hit" && e.a === 2);
    expect(hits.length).toBe(spawns!.length + 1);
    expect(hits.at(-1)!.v).toBeGreaterThan(spawns![0]!.shot.dmg * 2);
    expect(at(r, 2).state === ST.knock || at(r, 2).state === ST.down).toBe(true);
    const swing = r.log.findLast((e) => e.t === "hit" && e.a === 2)!.f;
    expect(swing).toBeGreaterThan(
      r.log.findLast((e) => e.t === "shoot" && e.s.startsWith(CALL))!.f + blow!.start,
    );
  });
  test("撃っているあいだに壊せば、突進は来ない", () => {
    const r = solo("halyard", 110);
    r.play([`${start(r, CALL)} 5*150`, undefined, `5*${act(CALL).start} A`], 0, (w) => {
      const [helper] = w.assists;
      if (helper?.state === "work" && helper.motionFrame < opens!)
        Object.assign(helper, { x: 0, z: 0 });
    });
    expect(r.log.some((e) => e.t === "leave" && e.v === 1)).toBe(true);
    expect(hurt(r).every((v) => v <= spawns![0]!.shot.dmg)).toBe(true);
  });
});

describe("前へ進む大波", () => {
  const WAVE = "cutwater.spshot";
  const { radius, run, tall } = act(WAVE).spawns![0]!.shot;
  const wave = (foe: string, dist = 90): Rig => {
    const r = solo("cutwater", dist);
    r.play([`${start(r, WAVE)} 5*90`, undefined, foe]);
    return r;
  };
  test("地面の相手を1度だけさらい、横へ外れた相手と跳び越えた相手には当たらない", () => {
    expect(hurt(wave("5"), 2, WAVE).length).toBe(1);
    const off = rig([machineIndex("cutwater"), null, 0, 0], { dist: 90 });
    put(off, 3, { x: radius + SYSTEM.body.hurt + 3, z: at(off, 2).z });
    off.play([`${start(off, WAVE)} 5*90`]);
    expect(hurt(off, 3)).toEqual([]);
    const over = solo("cutwater", 90);
    over.play([`${start(over, WAVE)} 5*90`], 0, () =>
      put(over, 2, { y: tall! + 1, vy: 0, grounded: 0, state: ST.fall }),
    );
    expect(hurt(over)).toEqual([]);
  });
  test("自分に向かって来る弾を止め、耐えきれなくなると崩れる", () => {
    const r = wave("5*18 A");
    expect(hurt(r, 0)).toEqual([]);
    const thin = solo("cutwater", 90);
    thin.play([start(thin, WAVE)], act(WAVE).start + 2);
    const w = thin.w.shots.find((s) => s.spec.kind === "wall")!;
    w.hp = 1;
    thin.play([undefined, undefined, "A"], 30);
    expect(w.dead).toBe(1);
    expect(hurt(thin)).toEqual([]);
  });
  test("建物にぶつかると止まる", () => {
    const r = solo("cutwater", 160);
    r.w.stage = {
      ...r.w.stage,
      solids: [{ t: "box", tag: "block", x: 0, z: 0, hx: 40, hz: 6, y0: 0, y1: 60, yaw: 0 }],
    };
    let reach = Infinity;
    r.play([`${start(r, WAVE)} 5*90`], 0, (w) => {
      for (const s of w.shots) if (s.spec.run) reach = Math.min(reach, s.z);
    });
    expect(reach).toBeGreaterThan(0);
    expect(reach).toBeLessThan(6 + run! * 4);
    expect(hurt(r)).toEqual([]);
  });
});

describe("弾が残す物", () => {
  const blazes = (r: Rig): Shot[] => r.w.shots.filter((s) => s.spec.look === "blaze" && !s.dead);
  test("火船は、当たった所でも止まった所でも地面を燃やし、火は消えるまで踏んだ機体を焼く。味方は10分の1だけ減る", () => {
    const BOAT = "halyard.cm";
    const near = solo("halyard", 70);
    near.play([`${start(near, BOAT)} 5*60`]);
    expect(hurt(near, 2, BOAT).length).toBeGreaterThan(1);
    const r = rig([machineIndex("halyard"), 0, 0, null], { dist: 330 });
    put(r, 2, { x: 200 });
    r.play([start(r, BOAT)], act(BOAT).start + act(BOAT).spawns![0]!.shot.life + 6);
    const [fire] = blazes(r);
    expect(fire!.y).toBeLessThan(SYSTEM.body.center);
    put(r, 1, { x: fire!.x, z: fire!.z });
    put(r, 2, { x: fire!.x, z: fire!.z });
    r.play(["5*30"]);
    const [ally, foe] = [hurt(r, 1, BOAT), hurt(r, 2, BOAT)];
    expect(foe.length).toBeGreaterThan(0);
    expect(ally[0]).toBe(Math.ceil(fire!.spec.dmg * SYSTEM.damage.onAlly));
    r.play([`5*${fire!.spec.life}`]);
    expect(blazes(r)).toEqual([]);
  });
  test("刺さった銛は、手繰ると敵へ飛び戻る。撃ち落とされると残らない", () => {
    const throwing = (): Rig => {
      const r = solo("harpoon", 120);
      r.play([`${start(r, "harpoon.spshot")} 5*80`, undefined, "5*18 6C 6 6C*30 5*30"]);
      return r;
    };
    const stuck = (r: Rig): Shot | undefined =>
      r.w.shots.find((s) => s.spec.kind === "drone" && s.spec.look === "spear");
    const r = throwing();
    expect(hurt(r)).toEqual([]);
    expect(stuck(r)!.spec.speed).toBe(0);
    r.play([`${start(r, "harpoon.spmelee.b")} 5*60`]);
    expect(stuck(r)).toBeUndefined();
    expect(hurt(r, 2, "harpoon.spshot").length).toBe(1);
    const shot = throwing();
    const { spawns } = act("harpoon.spshot");
    shot.play([undefined, undefined, "A"], 40, () => {
      const rod = stuck(shot);
      if (rod)
        Object.assign(rod, {
          x: (at(shot).x + at(shot, 2).x) / 2,
          y: SYSTEM.body.center,
          z: (at(shot).z + at(shot, 2).z) / 2,
        });
    });
    expect(stuck(shot)?.hp ?? 0).toBeLessThan(spawns![0]!.shot.leave!.hp!);
  });
});

describe("広がって足を絡める網", () => {
  test("体の脇を抜ける相手も捕まえ、解けたあともしばらく足が鈍い", () => {
    const NET = "harpoon.spmelee.a";
    const { shot } = act(NET).spawns![0]!;
    const r = solo("harpoon", 60);
    r.play([`${start(r, NET)} 5*30`]);
    expect(at(r, 2).state).toBe(ST.stun);
    r.play([`5*${at(r, 2).stateLength + 10}`]);
    expect(at(r, 2).state).toBe(ST.ground);
    expect(at(r, 2).slowLeft).toBeGreaterThan(shot.slow! / 4);
  });
});

describe("怯まずに進む突進", () => {
  const ARMED = [...CARDS.values()].filter(
    (c) => !isMelee(c.def) && c.def.armor && c.def.blow && c.weapon === "spMelee",
  );
  test.each(ARMED.map((c) => [c.id, c] as const))("%s は、撃たれて傷つきながらも当てる", (_, c) => {
    const def = c.def as ActionDef;
    const r = rig([c.machine, null, 0, null], {
      dist: Math.min(60, def.blow!.reach + (def.glide ? 40 : 0)),
    });
    const wait = 10;
    r.play([`5*${wait} ${ready(at(r), c)}`, undefined, "A"], def.total);
    const taken = r.log.filter((e) => e.t === "hit" && e.a === 0);
    expect(taken.length).toBeGreaterThan(0);
    expect(taken[0]!.f).toBeLessThanOrEqual(wait + def.armor!.to + 1);
    expect(hurt(r, 2, c.id).length).toBeGreaterThan(0);
  });
  test("1発で倒す弾には止められる", () => {
    const c = CARDS.get("semaphore.spmelee.fore")!;
    const r = solo("semaphore", 100);
    const cs = CARDS.get("halyard.cs")!;
    r.play([`5*4 ${ready(at(r), c)}`, undefined, ready(at(r, 2), cs)], 60);
    expect(count(r, "forced")).toBe(1);
    expect(hurt(r, 2, c.id)).toEqual([]);
  });
});

describe("極太の照射", () => {
  test.each(["bollard.spshot", "fresnel.spshot"])(
    "%s は、筋の脇に立つ相手も巻き込み、撃ち始めてから外へ走れば抜けられる",
    (id) => {
      const { start: opens, spawns } = act(id);
      const { radius } = spawns![0]!.shot;
      const side = radius + SYSTEM.body.hurt - 1;
      const r = rig([machineIndex(id.split(".")[0]!), null, 0, 0], { dist: 160 });
      put(r, 3, { x: side, z: at(r, 2).z });
      r.play([start(r, id)], opens + 50);
      expect(hurt(r, 3, id).length).toBeGreaterThan(4);
      const quick = solo(id.split(".")[0]!, 160);
      quick.play([`${start(quick, id)} 5*120`, undefined, `5*${opens - 8} 6C 6 6C*70`]);
      expect(hurt(quick).length).toBeLessThan(4);
    },
  );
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
  test.each(["halyard", "cutwater", "harpoon", "ballast"])(
    "%s は、当てた相手を弾ませ、宙にいても地面へ戻れる",
    (id) => {
      const def = CARDS.get(`${id}.b`)!.def;
      expect(isMelee(def)).toBe(false);
      const r = solo(id, 30);
      r.play(["2B 5*60"]);
      expect(hurt(r, 2, `${id}.b`).length).toBe(1);
      expect(r.log.some((e) => e.t === "down" && e.a === 2)).toBe(true);
      const high = solo(id, 400);
      put(high, 0, { y: 70, grounded: 0, state: ST.fall });
      high.play(["2B 5*70"]);
      expect(at(high).grounded).toBe(1);
    },
  );
});

describe("最後の1機で持ち直す機体", () => {
  const LASTS = MACHINES.filter((m) => m.rally);
  const fell = (r: Rig, slot = 0): void => {
    put(r, slot, { hp: 0, lastHitBy: slot ? 0 : 2 });
    r.play(["5"]);
  };
  const last = (id: string, dist?: number): Rig => {
    const r = solo(id, dist);
    r.w.gauge[0] = spec(at(r)).cost;
    return r;
  };
  test("持ち直す機体は3機。落ちるだけの傷を受けても、倒れて踏みとどまり、試合は続く", () => {
    expect(LASTS.map((m) => m.id).sort()).toEqual(["fender", "fid", "skipjack"]);
    for (const m of LASTS) {
      const r = last(m.id);
      const [before] = r.w.gauge;
      fell(r);
      expect([m.id, at(r).hp, at(r).state, r.w.gauge[0], r.w.over]).toEqual([
        m.id,
        m.rally!.hp,
        ST.knock,
        before,
        0,
      ]);
      expect([count(r, "rally"), count(r, "kill")]).toEqual([1, 0]);
    }
  });
  test("倒れてから起きるまで追い打ちは当たらず、起きれば戦える", () => {
    const r = last("fid", 60);
    fell(r);
    r.play(["5*20", undefined, "A 5*20"]);
    expect(at(r).hp).toBe(100);
    for (let i = 0; i < 300 && at(r).state !== ST.ground; i++) r.play(["6"]);
    expect(at(r).state).toBe(ST.ground);
    r.play(["A 5*30"]);
    expect(r.w.shots.some((q) => q.owner === 0) || hurt(r).length > 0).toBe(true);
  });
  test("戦力に余りがあるうちは、そのまま落ちる。最後の1機になってから一度だけ持ち直す", () => {
    const r = solo("skipjack");
    fell(r);
    expect([count(r, "rally"), count(r, "kill")]).toEqual([0, 1]);
    r.play([`5*${SYSTEM.react.respawnFrames + 120}`]);
    r.w.gauge[0] = spec(at(r)).cost;
    fell(r);
    fell(r);
    expect([count(r, "rally"), count(r, "kill"), r.w.over > 0]).toEqual([1, 2, true]);
  });
  test("持たない機体は、最後の1機でもそのまま落ちる", () => {
    const r = last("halyard");
    fell(r);
    expect([count(r, "rally"), count(r, "kill")]).toEqual([0, 1]);
  });
});

describe("追い込まれた機体の背水", () => {
  const { frames, shell, mends } = SYSTEM.stand;
  const cornered = (team: 0 | 1, dist = 60): Rig => {
    const r = solo("halyard", dist);
    r.w.gauge[team] = spec(at(r)).cost;
    return r;
  };
  test("落ちると負ける機体は、当てられた瞬間に始まる。膜が受けた攻撃では、傷もよろけもダウンも補正も付かない", () => {
    const r = cornered(0);
    const { hp } = at(r);
    r.play(["5*40", undefined, "A"]);
    expect([count(r, "stand"), count(r, "soak"), hurt(r, 0).length]).toEqual([1, 1, 0]);
    const { standLeft, state, correction, downValue } = at(r);
    expect(standLeft).toBeGreaterThan(0);
    expect([at(r).hp, state, correction, downValue]).toEqual([hp, ST.ground, 0, 0]);
    expect(at(r).shell).toBeLessThan(shell);
  });
  test("膜は、残りより重い一撃も1度は受け切って割れる。割れたあとは、いつもどおりに当たる", () => {
    const r = cornered(0);
    const { hp } = at(r);
    r.play(["5*40", undefined, "A"]);
    put(r, 0, { shell: 1 });
    r.play(["5*50", undefined, "A"]);
    expect([at(r).hp, at(r).shell]).toEqual([hp, 0]);
    r.play(["5*50", undefined, "A"]);
    expect(at(r).hp).toBeLessThan(hp);
    expect(hurt(r, 0).length).toBe(1);
  });
  test("当てた瞬間にも始まり、当てたダメージの半分だけ耐久が戻る", () => {
    const r = cornered(0);
    put(r, 0, { hp: 300 });
    r.play(["A 5*40"]);
    const dealt = hurt(r).reduce((n, v) => n + v, 0);
    expect(dealt).toBeGreaterThan(0);
    expect(at(r).hp).toBe(300 + Math.ceil(dealt * mends));
  });
  test("時間が来ると膜も消え、同じ試合では二度と始まらない", () => {
    const r = cornered(0);
    r.play(["A 5*40"]);
    r.play([`5*${frames}`]);
    expect([count(r, "stand"), count(r, "standEnd")]).toEqual([1, 1]);
    expect([at(r).standLeft, at(r).shell]).toEqual([0, 0]);
    r.play(["A 5*40"]);
    expect(count(r, "stand")).toBe(1);
  });
  test("戦力に余りがあるうちは始まらない", () => {
    const r = solo("halyard", 60);
    r.play(["A 5*40", undefined, "5*50 A 5*40"]);
    expect(hurt(r).length).toBeGreaterThan(0);
    expect(count(r, "stand")).toBe(0);
  });
  test("膜の分だけ、落ちるはずの一撃に耐える", () => {
    const r = cornered(0);
    put(r, 0, { hp: 10 });
    r.play(["5*40", undefined, "A"]);
    expect(count(r, "kill")).toBe(0);
    expect(at(r).hp).toBe(10);
  });
});

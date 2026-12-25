import { afterEach, describe, expect, test } from "vite-plus/test";
import { len2 } from "#/math.ts";
import { ST, bySlot, glideSpeed, lockState } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SLIDES,
  SYSTEM,
  fallsOf,
  isMelee,
  leapFrames,
  machineIndex,
  trunk,
  type ActionDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { close, opensAt, press, ready, rig, struck, type Rig } from "./drive.ts";

const card = (id: string): MoveCard => CARDS.get(id)!;
const at = (r: Rig, slot: number) => bySlot(r.w, slot)!;
const id = (key: string): number => machineIndex(key);
const hurt = (r: Rig, slot: number, source?: string) =>
  r.log.filter((e) => e.t === "hit" && e.a === slot && (source === undefined || e.s === source));
const put = (r: Rig, slot: number, o: Partial<{ x: number; y: number; z: number }>): void => {
  Object.assign(at(r, slot), o, o.y ? { grounded: 0, state: ST.fall } : {});
};

describe("落ちる手は、本当に落ちる", () => {
  const falls = MACHINES.flatMap((m, i) =>
    m.modes.flatMap((_, mode) =>
      fallsOf(i, mode)
        .filter(
          ([from]) =>
            (from.def as ActionDef).glide?.toward !== "enemy" || (from.def as ActionDef).barrier,
        )
        .map(
          ([from, to]) =>
            [
              `${m.name}${mode ? "（形態替え）" : ""} ${(from.def as ActionDef).label}→${(to.def as ActionDef).label}`,
              from,
              to,
              mode,
            ] as const,
        ),
    ),
  );
  test.each(falls)("%s", (_, from, to, mode) => {
    const when = MACHINES[from.machine]!.routes.find(
      ([k, , keys]) => (k === from.key || k === trunk(from.key)) && keys.includes(to.key as never),
    )![1];
    const run = (link: boolean): { y: number; st: number } => {
      const r = rig([from.machine, null, 0, null], {
        dist: (from.def as ActionDef).glide?.toward === "enemy" ? 400 : 100,
      });
      put(r, 0, { y: 90 });
      const start = ready(at(r, 0), from);
      at(r, 0).mode = mode;
      r.play([`${start} 5*${opensAt(when, from)} ${link ? press(to.key) : "5"} 5*22`]);
      return { y: at(r, 0).y, st: at(r, 0).state };
    };
    const [cut, held] = [run(true), run(false)];
    expect(cut.st).toBe(ST.fall);
    expect(cut.y).toBeLessThan(held.y - 8);
  });
});

describe("慣性ジャンプ", () => {
  const FREE = "5*2 C 6C*7";
  const HELD = "6*2 6C*8";
  const fly = (
    m: number,
    leap: string,
    after = "6*200",
  ): { high: number; far: number; jumps: number[] } => {
    const r = rig([m, null, 0, null], { dist: 900 });
    const f = at(r, 0);
    let [high, from, far] = [0, NaN, 0];
    r.play([`6C 6 6C 6*11 ${leap} ${after}`], 0, () => {
      if (f.state === ST.rise && Number.isNaN(from)) from = f.x;
      if (r.log.some((e) => e.t === "land" || e.t === "skip")) return;
      high = Math.max(high, f.y);
      far = Math.abs(f.x - from);
    });
    return { high, far, jumps: r.log.filter((e) => e.t === "jump" && e.v > 0).map((e) => e.v) };
  };
  test("レバーを離して跳ぶと高く遠く、入れたまま跳ぶと低く短い", () => {
    const [free, held] = [fly(0, FREE), fly(0, HELD)];
    expect(free.jumps).toEqual([1]);
    expect(held.jumps).toEqual([2]);
    expect(held.far).toBeLessThan(free.far * 0.85);
    expect(held.high).toBeLessThan(free.high);
  });
  test("レバーを離したままでも勢いが残り、進む向きへ入れるとさらに伸び、逆へ入れると短く止まる", () => {
    const [on, off, back] = [
      fly(0, FREE),
      fly(0, "5*2 C*8", "5*200"),
      fly(0, "5*2 C 4C*7", "4*200"),
    ];
    expect(on.far).toBeGreaterThan(off.far * 1.04);
    expect(off.far).toBeGreaterThan(back.far * 1.3);
  });
  const track = (
    m: number,
    script: string,
  ): { v: number; way: number; st: number; air: number }[] => {
    const r = rig([m, null, 0, null], { dist: 900 });
    const f = at(r, 0);
    const out: { v: number; way: number; st: number; air: number }[] = [];
    r.play([script], 0, () => {
      if (out.some((o) => o.air) && r.log.some((e) => e.t === "land")) return;
      out.push({
        v: Math.hypot(f.vx, f.vz),
        way: Math.atan2(f.vx, f.vz) * (180 / Math.PI),
        st: f.state,
        air: f.grounded ? 0 : 1,
      });
    });
    return out;
  };
  const DASH = "6C 6 6C 6*11";
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s は、跳ぶ瞬間に速度を落とさず、レバーを離しているあいだは、機体ごとの速さを保って着地する",
    (_, m) => {
      for (const leap of [FREE, HELD]) {
        const seen = track(m, `${DASH} ${leap} 5*200`);
        const up = seen.findIndex((o, i) => i > 12 && o.st === ST.rise);
        expect(seen[up]!.v, leap).toBeGreaterThan(seen[up - 1]!.v * 0.95);
      }
      const free = track(m, `${DASH} 5*2 C*8 5*200`);
      const up = free.findIndex((o, i) => i > 12 && o.st === ST.rise);
      const own = glideSpeed(MACHINES[m]!.legs) * MACHINES[m]!.modes[0]!.speed;
      expect(free.at(-1)!.v).toBeGreaterThan(Math.min(own, free[up]!.v) * 0.99);
      expect(free.slice(up + 45).every((o, i, all) => !i || o.v > all[i - 1]!.v * 0.99)).toBe(true);
    },
  );
  test("跳んだあとに横へ入れると、勢いを保ったまま曲がる", () => {
    const seen = track(0, `${DASH} 5*2 C 8C*7 8*200`);
    const end = seen.at(-1)!;
    expect(Math.abs(end.way - 90)).toBeGreaterThan(45);
    expect(end.v).toBeGreaterThan(MACHINES[0]!.legs.cruise * 0.8);
  });
  test("ダッシュを止めて落ちはじめてから跳んでも、残った勢いを引き継ぐ", () => {
    const seen = track(0, `C 5 6C 6 6C 6*11 5*18 C*8 5*200`);
    const up = seen.findLastIndex(
      (o, i) => i > 0 && o.st === ST.rise && seen[i - 1]!.st !== ST.rise,
    );
    expect(seen[up]!.v).toBeGreaterThan(seen[up - 1]!.v * 0.96);
    expect(seen[up]!.v).toBeGreaterThan(1);
  });
  test("レバーを離すのが少し遅れても、高い慣性ジャンプになる", () => {
    const [late, slow] = [fly(0, "6*2 6C*3 C*5"), fly(0, "6*2 6C*6 C*2")];
    expect(late.jumps).toEqual([1]);
    expect(slow.jumps).toEqual([2]);
  });
  test("伸びは機体で違い、FID が最も遠く、重い BALLAST と、止まる足の KEDGE、LIMPET が最も短い", () => {
    const order = MACHINES.map((m, i) => ({ id: m.id, far: fly(i, FREE).far }))
      .sort((p, q) => q.far - p.far)
      .map((p) => p.id);
    expect(order[0]).toBe("fid");
    expect(order.slice(-3).sort()).toEqual(["ballast", "kedge", "limpet"]);
  });
  test("ダッシュの1回目の入力と見分けがつくまで、慣性ジャンプとは知らせない", () => {
    const r = rig([0, null, 0, null], { dist: 900 });
    r.play(["6C 6 6C 6*11 5 C 5 6C 6*20"]);
    expect(r.log.filter((e) => e.t === "jump" && e.v > 0)).toEqual([]);
    expect(r.log.filter((e) => e.t === "dash").length).toBe(2);
  });
});

describe("アシスト", () => {
  const S = id("semaphore");
  const leaves = (r: Rig): [string, number][] =>
    r.log.filter((e) => e.t === "leave").map((e) => [e.s.split("|")[1]!, e.v]);
  test("一人が呼べるのは同時に一組。次を呼ぶと前の機体は帰る", () => {
    const r = rig([S, null, 0, null], { dist: 150 });
    r.play([`${ready(at(r, 0), card("semaphore.sub.back"))} 5*60 ${press("sub.side")} 5*14`]);
    expect(leaves(r)).toEqual([["limpet", 0]]);
    expect(r.w.assists.filter((q) => q.state !== "go").map((q) => q.spec.unit)).toEqual(["fid"]);
  });
  test("支援機がいるあいだ、その弾は回復しない", () => {
    const r = rig([id("halyard"), null, 0, null], { dist: 120 });
    const f = at(r, 0);
    const c = card("halyard.spshot.side");
    ready(f, c);
    f.ammo[c.slot] = 1;
    r.play([press("spShot.side")]);
    const seen: number[] = [];
    r.play([], (c.def as ActionDef).assist![0]!.stay + 60, (w) => {
      if (w.assists.length) seen.push(f.reload[c.slot]!);
    });
    expect(seen.length).toBeGreaterThan(60);
    expect(Math.max(...seen)).toBe(0);
    expect(f.reload[c.slot]).toBeGreaterThan(0);
  });
  test("撃つ支援機は1発で壊れ、撃つのをやめる", () => {
    const go = (foe: string): { gone: number; hits: number } => {
      const r = rig([id("halyard"), null, id("bollard"), null], { dist: 110 });
      r.play([`${ready(at(r, 0), card("halyard.spshot.side"))} 5*24`]);
      const q = r.w.assists[0]!;
      Object.assign(q, { x: 0, z: at(r, 0).z - 30 });
      r.play([undefined, undefined, foe], 120);
      return { gone: leaves(r)[0]![1], hits: hurt(r, 2, "halyard.spshot.side").length };
    };
    expect(go("5")).toEqual({ gone: 0, hits: 6 });
    const shot = go("5A");
    expect(shot.gone).toBe(1);
    expect(shot.hits).toBeLessThan(6);
  });
  test("盾の支援機は呼んだ機体への弾を受け止め、耐えきれなくなると壊れる", () => {
    const r = rig([S, null, 0, null], { dist: 150 });
    r.play([`${ready(at(r, 0), card("semaphore.sub.back"))} 5*30`]);
    r.play([undefined, undefined, "A 5*50 A 5*50"]);
    expect(hurt(r, 0)).toEqual([]);
    const shield = r.w.assists[0]!;
    expect(shield.hp).toBe(
      shield.spec.hp - 2 * (card("halyard.main").def as ActionDef).spawns![0]!.shot.dmg,
    );
    r.play([undefined, undefined, "A 5*50"]);
    expect(leaves(r)).toEqual([["limpet", 1]]);
  });
  test("呼んだ機体が撃破されると、支援機も消える", () => {
    const r = rig([id("kedge"), null, 0, null], { dist: 150 });
    r.play([`${ready(at(r, 0), card("kedge.cs"))} 5*60`]);
    expect(r.w.assists.length).toBe(2);
    at(r, 0).hp = 1;
    r.play([undefined, undefined, "A"], 60);
    expect(at(r, 0).state).toBe(ST.dead);
    expect(leaves(r)).toEqual([
      ["barge", 2],
      ["barge", 2],
    ]);
  });
  test("支援機の攻撃は、呼んだ機体の手柄になる", () => {
    const r = rig([S, null, 0, null], { dist: 90 });
    r.play([ready(at(r, 0), card("semaphore.sub.side"))], 120);
    const hit = hurt(r, 2, "semaphore.sub.side");
    expect(hit.length).toBeGreaterThan(1);
    expect(hit.every((e) => e.b === 0)).toBe(true);
    expect(at(r, 0).dealt).toBe(hit.reduce((sum, e) => sum + e.v, 0));
  });
});

describe("受け止める技", () => {
  const H = id("halyard");
  const GUARD = "2 8*40";
  test("返し技は、格闘を受け止めて殴り返す", () => {
    const r = rig([id("fender"), null, id("fid"), null], { dist: 40 });
    r.play([`5*6 ${ready(at(r, 0), card("fender.spmelee"))}`, undefined, "5B"], 90);
    expect(r.log.filter((e) => e.t === "counter").map((e) => e.a)).toEqual([0]);
    expect(hurt(r, 0)).toEqual([]);
    expect(hurt(r, 2, "fender.back").length).toBe(1);
  });
  test("正面を守る技は、前からの弾だけを弾く", () => {
    const shot = (z: number): Rig => {
      const r = rig([id("cutwater"), null, H, H], { dist: 150 });
      put(r, 3, { x: 0, z });
      r.play([`5*12 ${press("spMelee")}`, undefined, undefined, "5A"], 60);
      return r;
    };
    const [front, behind] = [shot(-60), shot(200)];
    expect(front.log.filter((e) => e.t === "deflect").map((e) => e.b)).toEqual([3]);
    expect(hurt(front, 0)).toEqual([]);
    expect(behind.log.some((e) => e.t === "deflect")).toBe(false);
    expect(hurt(behind, 0).map((e) => e.b)).toEqual([3]);
  });
  test("かばいは、包んだ相方への弾もまとめて受け止める", () => {
    const shoot = (cover: string): number => {
      const r = rig([id("fender"), H, H, null], { dist: 150 });
      at(r, 2).target = 1;
      r.play([cover, undefined, "5*4 5A 5*50"], 40);
      return hurt(r, 1).length;
    };
    expect(shoot("5")).toBe(1);
    expect(shoot(press("spMelee.back"))).toBe(0);
  });
  test("真上から落ちる砲弾は盾で受けられず、撃った機体から離れる向きへ飛ばす", () => {
    const go = (c: string): { t: string[]; away: number } => {
      const r = rig([id("semaphore"), null, H, null], { dist: 130 });
      const from = at(r, 2).z;
      r.play([ready(at(r, 0), card(c)), undefined, `5*8 ${GUARD}`], 60);
      return {
        t: r.log.filter((e) => e.a === 2 && (e.t === "guard" || e.t === "hit")).map((e) => e.t),
        away: from - at(r, 2).z,
      };
    };
    expect(go("semaphore.main").t[0]).toBe("guard");
    const shell = go("semaphore.sub");
    expect(shell.t[0]).toBe("hit");
    expect(shell.away).toBeGreaterThan(5);
  });
  test("霧の中の味方は、離れた敵から赤ロックされない", () => {
    const r = rig([id("foghorn"), null, H, null], { dist: 130 });
    const red = (): boolean => lockState(r.w, at(r, 2)).red;
    expect(red()).toBe(true);
    r.play([ready(at(r, 0), card("foghorn.sub"))], 40);
    expect(red()).toBe(false);
    put(r, 2, { z: at(r, 0).z - SYSTEM.fog.clear * 0.8 });
    expect(red()).toBe(true);
  });
});

describe("銃の長さ", () => {
  const LINE = ["shot", "laser", "fin", "lob", "skim", "boomerang"];
  const direct = (kinds: readonly string[]) =>
    [...CARDS.values()]
      .filter(
        (c) =>
          !c.fly &&
          !close(c) &&
          (c.def as ActionDef).spawns?.some(
            (s) => !s.over && !s.place && !s.shot.cling && kinds.includes(s.shot.kind),
          ),
      )
      .map((c) => [`${MACHINES[c.machine]!.name} ${(c.def as ActionDef).label}`, c] as const);
  const touching = 2 * SYSTEM.body.radius + 0.05;
  test.each(direct([...LINE, "mine", "wall", "drone", "pool", "fog"]))(
    "邪魔のない所では、%s は決めた銃口から出る",
    (_, c) => {
      const r = rig([c.machine, null, 0, null], { dist: 200 });
      const spawns = (c.def as ActionDef).spawns!;
      let was = { ...at(r, 0) };
      let seen = 0;
      r.play([ready(at(r, 0), c)], 160, (w) => {
        for (const e of w.events) {
          const born =
            e.t === "shoot" && e.a === 0 ? w.shots.find((s) => s.id === e.b)?.spec : undefined;
          const from = spawns
            .filter((s) => s.shot === born)
            .flatMap((s) => [s.from, s.away ?? s.from]);
          if (!from.length) continue;
          const far = Math.hypot(e.x - was.x, e.z - was.z);
          expect(Math.min(...from.map((p) => Math.abs(Math.hypot(p[0], p[2]) - far)))).toBeLessThan(
            0.05,
          );
          seen++;
        }
        was = { ...at(r, 0) };
      });
      expect(seen).toBeGreaterThan(0);
    },
  );
  test.each(direct([...LINE, "mine"]))(
    "壁に体をつけても、%s は厚さ6m の壁の向こうへ出ない",
    (_, c) => {
      const r = rig([c.machine, null, 0, null], { dist: 6 + touching });
      r.w.stage = {
        ...r.w.stage,
        solids: [{ t: "box", tag: "block", x: 0, z: 0, hx: 200, hz: 3, y0: 0, y1: 400, yaw: 0 }],
      };
      put(r, 2, { z: -28 });
      let far = Infinity;
      r.play([ready(at(r, 0), c)], 160, (w) => {
        for (const s of w.shots) if (s.owner === 0 && !s.dead) far = Math.min(far, s.z);
      });
      expect(r.log.some((e) => e.t === "shoot")).toBe(true);
      expect(far).toBeGreaterThan(-3);
    },
  );
  test.each(direct(LINE))("体が触れている相手にも、%s は当たる", (_, c) => {
    const r = rig([c.machine, null, 0, null], { dist: touching });
    r.play([ready(at(r, 0), c)], 160);
    expect(hurt(r, 2).length).toBeGreaterThan(0);
  });
  test.each(
    direct(["laser"]).flatMap(([name, c]) =>
      [touching, 9, 12, 16].map((dist) => [name, dist, c] as const),
    ),
  )("%s は、%fm 先の頭上20m にいる相手にも当たる", (_, dist, c) => {
    const r = rig([c.machine, null, 0, null], { dist });
    const still = { ...at(r, 2), y: 20 };
    const hold = (): void =>
      void Object.assign(at(r, 2), { x: still.x, y: still.y, z: still.z, vx: 0, vy: 0, vz: 0 });
    hold();
    r.play([ready(at(r, 0), c)], 100, hold);
    expect(hurt(r, 2).length).toBeGreaterThan(3);
  });
});

describe("滑りながら撃つ技", () => {
  const slid = (
    key: string,
    lean: "4" | "6" | "5",
    dist: number,
    foe = "5",
  ): { r: Rig; hits: number; x: number; z: number } => {
    const r = rig([id("skipjack"), null, id("halyard"), null], { dist, training: true });
    const { x, z } = at(r, 0);
    r.play([`5*8 ${lean}${press(key).at(-1)} ${lean}*90`, undefined, `5*8 ${foe}`]);
    return { r, hits: hurt(r, 2).length, x: at(r, 0).x - x, z: at(r, 0).z - z };
  };
  test.each(["sub", "spShot.side"])("%s は、撃ちながらレバーの側へ滑る", (key) => {
    const [right, left] = [slid(key, "6", 120), slid(key, "4", 120)];
    expect(right.x).toBeGreaterThan(40);
    expect(left.x).toBeCloseTo(-right.x, 0);
  });
  test.each([30, 60])("横転照射は、%fm に立つ相手を、どちらへ倒れても同じだけ照らす", (dist) => {
    expect([slid("spShot.side", "6", dist).hits, slid("spShot.side", "4", dist).hits]).toEqual([
      10, 10,
    ]);
  });
  test("水切り石は、レバーを入れなければ相手へ近づきながら投げる", () => {
    const { x, z, hits } = slid("sub", "5", 160);
    expect([Math.abs(x) < 1, z < -40, hits]).toEqual([true, true, 3]);
  });
  test.each([40, 90, 140])(
    "横転照射は、%fm で当てた相手を、滑り抜けても落とすまで照らし続ける",
    (dist) => {
      const { r } = slid("spShot.side", "6", dist);
      expect(at(r, 2).yellowLock).toBe(1);
    },
  );
  test("横転照射は、滑るのと同じ側へ走る相手を捕らえ、逆へ走る相手は照らし続けられない", () => {
    const dash = (way: string): number =>
      slid("spShot.side", "6", 100, `${way}C ${way} ${way}C ${way}*120`).hits;
    expect(dash("4")).toBeGreaterThan(5);
    expect(dash("6")).toBeLessThan(2);
  });
});

describe("足を止める武装が引き継ぐ慣性", () => {
  const spShot = card("halyard.spshot").def as ActionDef;
  const { slip } = spShot;
  afterEach(() => void Object.assign(spShot, { slip }));
  const DASH = "6C 6 6C 6*10 5";
  const go = (key: string, before: string, foe = "5"): { far: number; hits: number } => {
    const c = card(key);
    const r = rig([c.machine, null, id("harpoon"), null], { dist: 100, training: true });
    const f = at(r, 0);
    r.play([`5*6 ${before}`]);
    const { x, z } = f;
    r.play([`${ready(f, c)} 5*${(c.def as ActionDef).total}`, undefined, foe]);
    return { far: len2(f.x - x, f.z - z), hits: hurt(r, 2, key).length };
  };
  test("選んだ種類の順に、長く滑る", () => {
    const far = Object.keys(SLIDES).map((kind) => {
      Object.assign(spShot, { slip: kind });
      return go("halyard.spshot", DASH).far;
    });
    for (const [i, longer] of far.slice(1).entries()) expect(longer).toBeGreaterThan(far[i]! + 5);
  });
  test.each(["halyard.spshot", "cutwater.cs"])(
    "%s は、走った勢いのまま5機分より長く滑る",
    (key) => {
      expect(go(key, DASH).far).toBeGreaterThan(5 * SYSTEM.body.height);
      expect(go(key, "5*13").far).toBeLessThan(2 * SYSTEM.body.height);
    },
  );
  test("滑りながらの照射は、立っている相手と同じ側へ走る相手を照らし続け、逆へ走る相手には当たらない", () => {
    const [still, along, against] = ["5*140", "4C 4 4C 4*140", "6C 6 6C 6*140"].map(
      (foe) => go("halyard.spshot", DASH, foe).hits,
    );
    expect([still, along, against]).toEqual([10, 10, 0]);
  });
});

describe("動きながら照らす主射", () => {
  const rows = [...CARDS.values()]
    .filter(
      (c) =>
        (c.def as ActionDef).move === "free" &&
        (c.def as ActionDef).spawns?.[0]?.shot.kind === "laser",
    )
    .map((c) => [c.id, c, c.def as ActionDef] as const);
  const lit = (r: Rig) =>
    r.w.shots.find((s) => s.owner === 0 && s.spec.kind === "laser" && !s.dead);
  const run = (c: MoveCard, before: string, after: string, foe = "5", dist = 110, y = 0) => {
    const r = rig([c.machine, null, id("halyard"), null], { dist, training: true });
    put(r, 2, { y });
    const [f, trail] = [at(r, 0), [] as { x: number; z: number; v: number; off: number }[]];
    r.play([`${before} ${after[0]}${press(c.key).at(-1)} ${after}`, undefined, foe], 0, () => {
      const s = lit(r);
      if (s)
        trail.push({
          x: f.x,
          z: f.z,
          v: len2(f.vx, f.vz),
          off: Math.hypot(s.x - f.x, s.y - f.y - 11, s.z - f.z),
        });
    });
    return { r, trail, hits: hurt(r, 2, c.id).length };
  };
  const SIDE = "6C 6 6C 6*12";
  test("動きながら照らす主射が1つはある", () => expect(rows.length).toBeGreaterThan(0));
  test.each(rows)("%s は、横へ走る速さのまま照らし続け、光は銃口から離れない", (_, c, a) => {
    const { trail, hits } = run(c, SIDE, "6*80");
    const { dash } = MACHINES[c.machine]!.legs;
    expect(trail.length).toBeGreaterThanOrEqual(a.spawns![0]!.shot.life);
    expect(trail.every((p) => p.v > dash * 0.5 && p.off < 12)).toBe(true);
    expect(hits).toBeGreaterThanOrEqual(4);
  });
  test.each(rows)("%s は、上昇、落下、着地のどの途中でも、立つ敵を照らし続ける", (_, c) => {
    for (const before of ["5C*20 5C", "5C*30 5*16", "5C*20 5*34"])
      expect(run(c, before, "5*70").hits, before).toBeGreaterThanOrEqual(4);
  });
  test.each(rows)("%s は、落ちる敵の高さに合わせて曲がり、横へ走る敵は追わない", (_, c) => {
    expect(run(c, "2C 2 2C 2*14", "2*70", "5", 110, 110).hits).toBeGreaterThanOrEqual(4);
    expect(run(c, "5", "5*70", "5*8 6C 6 6C 6*60", 160).hits).toBe(0);
  });
  const AHEAD = "8C 8 8C 8*8";
  test.each(rows)("%s は、撃つ前か撃った瞬間に敵を追い越したら、振り向いて照らす", (_, c) => {
    for (const dist of [24, 40, 56])
      expect(run(c, AHEAD, "8*70", "6*100", dist).hits, `${dist}m`).toBeGreaterThanOrEqual(4);
  });
  test.each(rows)("%s は、照らしながら敵の真下を通り抜けても途切れない", (_, c) => {
    expect(run(c, AHEAD, "8*70", "5C*60", 76).hits).toBeGreaterThanOrEqual(4);
  });
  test.each(rows)("%s は、敵が射角の外へ出るか、ダッシュし直すと途切れる", (_, c, a) => {
    const { life } = a.spawns![0]!.shot;
    expect(run(c, SIDE, "6*20 3*4 2*60").trail.length).toBeLessThan(life);
    expect(run(c, SIDE, "6*22 6C 6 6C 6*40").trail.length).toBeLessThan(life - 4);
  });
});

describe("置く技と曲げる技", () => {
  const F = id("fresnel");
  test("レンズは主射に合わせて撃ち、撃ち切ると消える", () => {
    const r = rig([F, null, 0, null], { dist: 150 });
    at(r, 0).ammo = at(r, 0).ammo.map(() => 9);
    r.play([`${press("sub")} 5*50`]);
    const lenses = r.w.shots.filter((s) => s.spec.look === "lens");
    expect(lenses.length).toBe(2);
    const relayed = (): number =>
      r.log.filter(
        (e) => e.t === "shoot" && e.s.startsWith("fresnel.sub|") && !e.s.endsWith("lens"),
      ).length;
    for (let i = 1; i <= lenses[0]!.spec.shots!; i++) {
      r.play(["5A 5*50"]);
      expect(relayed()).toBe(i * lenses.length);
    }
    r.play([], 30);
    expect(r.w.shots.some((s) => s.spec.look === "lens")).toBe(false);
  });
  test("レンズは弾を1発受けると壊れる", () => {
    const r = rig([F, null, 0, null], { dist: 150 });
    r.play([`${press("sub")} 5*50`]);
    const lens = r.w.shots.find((s) => s.spec.look === "lens")!;
    lens.x = at(r, 0).x;
    lens.z = at(r, 0).z - 40;
    lens.y = SYSTEM.body.center;
    r.play([undefined, undefined, "5A"], 40);
    expect(r.w.shots.filter((s) => s.spec.look === "lens").length).toBe(1);
    expect(hurt(r, 0)).toEqual([]);
  });
  test("灯台照射は、撃っているあいだレバーで曲がる", () => {
    const aim = (lean: string): number => {
      const r = rig([F, null, 0, null], { dist: 200 });
      r.play([`${ready(at(r, 0), card("fresnel.spshot"))} 5*30 ${lean}*20`]);
      return r.w.shots.find((s) => s.spec.kind === "laser")!.vx;
    };
    expect(aim("6")).toBeGreaterThan(aim("5") + 0.05);
    expect(aim("4")).toBeLessThan(aim("5") - 0.05);
  });
  test("戻る弾は、行きと帰りで2回当たる", () => {
    const r = rig([id("fender"), null, id("bollard"), null], { dist: 80 });
    r.play([ready(at(r, 0), card("fender.spshot"))], 120);
    expect(hurt(r, 2, "fender.spshot").length).toBe(2);
  });
});

describe("相方を助ける技", () => {
  test("救助綱は、よろけている相方を手元へ引き抜く", () => {
    const go = (tow: string): number => {
      const r = rig([id("kedge"), id("halyard"), id("halyard"), null], { dist: 110 });
      put(r, 1, { x: 0, z: -5 });
      at(r, 2).target = 1;
      r.play([`5*26 ${tow}`, undefined, "5A"], 50);
      expect(hurt(r, 1).length).toBe(1);
      return Math.hypot(at(r, 1).x - at(r, 0).x, at(r, 1).z - at(r, 0).z);
    };
    expect(go("5")).toBeGreaterThan(55);
    expect(go(press("spShot.back"))).toBeLessThan(35);
  });
  test("補給は、相方のブーストと弾を戻す", () => {
    const r = rig([id("semaphore"), id("halyard"), 0, null], { dist: 150 });
    const m = at(r, 1);
    put(r, 1, { y: 60 });
    m.boost = 1000;
    m.ammo = m.ammo.map(() => 0);
    r.play([press("spShot.back")], 24);
    const aid = (card("semaphore.spshot.back").def as ActionDef).aid!;
    expect(m.boost).toBeGreaterThan(1000 + SYSTEM.boostMax * aid.boost * 0.9);
    expect(m.ammo[0]).toBe(aid.ammo);
  });
});

describe("跳び上がって斬る技", () => {
  const leaps = [...CARDS.values()]
    .filter((c) => !isMelee(c.def) && c.def.dive && c.def.glide)
    .map((c) => [`${MACHINES[c.machine]!.name} ${(c.def as ActionDef).label}`, c] as const);
  const aimed = leaps.filter(([, c]) => (c.def as ActionDef).glide!.toward === "enemy");
  test.each(leaps)("%s は、体の2倍から3.5倍の高さまで上がり、40コマまでに降りる", (_, { def }) => {
    const { glide } = def as ActionDef;
    const tall = (glide!.lift * glide!.to) / 2 / SYSTEM.body.height;
    expect(tall).toBeGreaterThanOrEqual(1.99);
    expect(tall).toBeLessThanOrEqual(3.51);
    expect(leapFrames(def as ActionDef, 0)).toBeLessThanOrEqual(40);
  });
  test.each(aimed)(
    "%s は、跳んだあとに相手が逃げても追わず、跳んだ瞬間に相手がいた所へ降りる",
    (_, c) => {
      const lands = (theirs: string): [number, number] => {
        const r = rig([c.machine, null, id("cutwater"), null], { dist: 40 });
        at(r, 2).invincibleLeft = 999;
        let spot: [number, number] | undefined;
        r.play([ready(at(r, 0), c), undefined, theirs], 60, (w) => {
          if (w.events.some((e) => e.t === "land" && e.a === 0)) spot = [at(r, 0).x, at(r, 0).z];
        });
        return spot!;
      };
      const [still, gone] = [lands("5"), lands("5*2 6C 6 6C 6*30")];
      expect(Math.hypot(still[0] - gone[0], still[1] - gone[1])).toBeLessThan(0.01);
      expect(still[1]).toBeCloseTo(-20 + ((c.def as ActionDef).dive!.gap ?? SYSTEM.dive.gap), 0);
    },
  );
  test.each(aimed)("%s は、吹き飛んでいる相手には、落ちる所を合わせて当てる", (_, c) => {
    const r = rig([c.machine, null, id("bollard"), null], { dist: 24 });
    struck(r.w, at(r, 2), at(r, 0), "knock", 1, 0, true, 0, { push: 1, lift: 1.1 });
    r.play([ready(at(r, 0), c)], 60);
    expect(hurt(r, 2, c.id).length).toBe(1);
  });
  test.each(aimed)(
    "%s は、跳んでいる間に相手が地面へ落ちて滑っても、その体へ降りて当てる",
    (_, c) => {
      const r = rig([c.machine, null, id("bollard"), null], { dist: 24 });
      const [me, foe] = [at(r, 0), at(r, 2)];
      struck(r.w, foe, me, "knock", 0, -1, true, 1);
      while (foe.vy >= 0) r.play([], 1);
      Object.assign(foe, { y: 1, z: me.z - 16 });
      let lay = false;
      r.play([ready(me, c)], 60, () => {
        lay ||= foe.state === ST.down && !hurt(r, 2, c.id).length;
      });
      expect([lay, hurt(r, 2, c.id).length]).toEqual([true, 1]);
    },
  );
});

describe("突っ込む技", () => {
  const dives = [...CARDS.values()].filter(
    (c) =>
      !isMelee(c.def) && c.def.blow && c.def.glide?.toward === "enemy" && c.weapon !== "counter",
  );
  test.each(
    dives.map((c) => [`${MACHINES[c.machine]!.name} ${(c.def as ActionDef).label}`, c] as const),
  )("%s は、当たった相手を突き抜けない", (_, c) => {
    const r = rig([c.machine, null, id("bollard"), null], {
      dist: (c.def as ActionDef).dive ? 34 : 60,
    });
    at(r, 2).hp = at(r, 2).hpMax = 5000;
    let past = false;
    r.play([ready(at(r, 0), c)], 130, () => {
      past ||= at(r, 0).z < at(r, 2).z;
    });
    expect(hurt(r, 2, c.id).length).toBeGreaterThan(0);
    expect(past).toBe(false);
  });
  test("防舷突進は、撃たれても止まらない", () => {
    const r = rig([id("fender"), null, id("halyard"), null], { dist: 100 });
    r.play([ready(at(r, 0), card("fender.spmelee.fore")), undefined, "5A"], 60);
    expect(hurt(r, 0).length).toBe(1);
    expect(hurt(r, 2, "fender.spmelee.fore").length).toBe(1);
  });
});

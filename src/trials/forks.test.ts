import { describe, expect, test } from "vite-plus/test";
import {
  ST,
  bySlot,
  forkLive,
  forkOpen,
  moveKey,
  routeOpen,
  stageTiming,
  type Fighter,
} from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  forksOf,
  machineIndex,
  type Fork,
  type MeleeDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { press, ready, rig, until, type Rig } from "./drive.ts";

const card = (id: string): MoveCard => CARDS.get(id)!;
const at = (r: Rig, slot: number): Fighter => bySlot(r.w, slot)!;
const id = (key: string): number => machineIndex(key);
const NEAR = 20;
const AFAR = 400;

interface Swing {
  keys: string[];
  hits: string[];
  r: Rig;
}

function swing(machine: number, script: string, dist = NEAR, mode = 0): Swing {
  const r = rig([machine, null, id("fid"), null], { dist });
  const f = at(r, 0);
  f.ammo = f.ammo.map(() => 9);
  f.mode = mode;
  const keys: string[] = [];
  r.play([script], 200, () => {
    const key = moveKey(f);
    if (key && keys.at(-1) !== key) keys.push(key);
  });
  return { keys, hits: r.log.filter((e) => e.t === "hit").map((e) => e.s), r };
}

const SAIL = 1;

describe("技の途中のボタンで出る派生", () => {
  const H = id("halyard");
  test("形態を決めた派生は、その形態のあいだだけ出る。ほかの形態では、次の段へ進む", () => {
    expect(swing(H, "5B 5*2 8B 5*30 5B 5*60").keys).toEqual(["melee.n"]);
    expect(swing(H, "5B 5*2 8B 5*30 5B 5*60", NEAR, SAIL).keys).toEqual(["melee.n", "melee.rush"]);
  });
  test("当たる前に押しても取っておき、当たってから出る", () => {
    const early = swing(H, "5B 5*2 8B 5*90", NEAR, SAIL);
    expect(early.keys).toEqual(["melee.n", "melee.rush"]);
    expect(early.hits.slice(0, 2)).toEqual(["halyard.n", "halyard.rush"]);
  });
  test("同じボタンでも、レバーで別の派生になり、入れなければ次の段へ進む", () => {
    expect(swing(H, "5B 5*2 2B 5*60").keys).toEqual(["melee.n", "melee.lift"]);
    expect(swing(H, "5B 5*2 5A 5*60").keys).toEqual(["melee.n", "melee.shot"]);
    const plain = swing(H, "5B 5*2 5B 5*30 5B 5*60");
    expect(plain.keys).toEqual(["melee.n"]);
    expect(plain.hits.length).toBe(3);
  });
  test("空振りからは出ない", () => {
    const miss = swing(H, "5B 5*2 8B 5*90", AFAR);
    expect(miss.keys).toEqual(["melee.n"]);
    expect(miss.hits).toEqual([]);
  });
  test("最後の段からは出ず、ふつうの格闘が出る", () => {
    const from = (stage: number): string => {
      const r = rig([H, null, id("fid"), null], { dist: NEAR });
      const f = at(r, 0);
      f.mode = SAIL;
      r.play(["5B"]);
      while (f.meleeStage < stage) r.play([f.hitsLanded ? "5B 5" : "5"]);
      until(r, () => f.hitsLanded > 0);
      r.play([`8B 5*${18 + f.hitstop}`]);
      return moveKey(f);
    };
    expect((card("halyard.n").def as MeleeDef).stages.length).toBe(3);
    expect([0, 1, 2].map(from)).toEqual(["melee.rush", "melee.rush", "melee.f"]);
  });
  test("自動でつながる派生は、押し足さなくても最後の段まで出る", () => {
    for (const [i, m] of MACHINES.entries()) {
      for (const c of [...CARDS.values()].filter(
        (q) => q.machine === i && derived(q) && (q.def as MeleeDef).auto,
      )) {
        const { r, hits } = swing(
          i,
          `${ready(at(rig([i, null, id("fid"), null]), 0), c)} 5*200`,
          NEAR,
          Math.max(0, c.mode),
        );
        const swings = (c.def as MeleeDef).stages.reduce((n, s) => n + (s.hits ?? 1), 0);
        const landed = hits.filter((s) => s === c.id).length;
        expect([
          m.id,
          c.key,
          landed === swings || at(r, 2).state === ST.down || r.log.some((e) => e.t === "forced"),
        ]).toEqual([m.id, c.key, true]);
      }
    }
  });
  test("斬り抜けは、相手の向こう側へ抜ける", () => {
    for (const m of ["cutwater", "fid"]) {
      const { r, keys } = swing(id(m), "5B 5*2 6B 5*60");
      expect(keys).toContain("melee.pass");
      const [me, foe] = [at(r, 0), at(r, 2)];
      expect([m, me.z < foe.z]).toEqual([m, true]);
    }
  });
  test("打ち上げは、相手を浮かせて受け身を遅らせる", () => {
    for (const m of ["halyard", "cutwater", "fresnel", "fid", "sextant", "harpoon", "semaphore"]) {
      const r = rig([id(m), null, id("fid"), null], { dist: NEAR });
      let high = 0;
      r.play(["5B 5*2 2B 5*80"], 0, () => {
        high = Math.max(high, at(r, 2).y);
      });
      expect([m, high > 25]).toEqual([m, true]);
    }
  });
  test("KEDGE の追い撃ちは長砲のときだけ、撃ってから出る。弾は別に数える", () => {
    const K = id("kedge");
    const main = card("kedge.main.b");
    const go = (mode: number): { keys: string[]; shots: number } => {
      const s = swing(K, "5A 5*40 5A 5*60", 120, mode);
      return { keys: s.keys, shots: s.r.log.filter((e) => e.t === "shoot").length };
    };
    expect(go(1).keys).toEqual([main.key, "main.second"]);
    expect(go(0).keys).toEqual(["main", "main"].slice(0, go(0).keys.length));
  });
  test("SEMAPHORE の重ね呼びは、先に呼んだ支援機を帰さない", () => {
    const r = rig([id("semaphore"), null, 0, null], { dist: 150 });
    at(r, 0).ammo = at(r, 0).ammo.map(() => 9);
    r.play([`${press("sub.side")} 5*30 5S 5*10`]);
    expect(r.w.assists.map((q) => q.state !== "go")).toEqual([true, true]);
    expect(r.log.filter((e) => e.t === "leave")).toEqual([]);
  });
  test("派生は、覚醒中だけ、始めの数コマだけ、にもできる", () => {
    const r = rig([H, null, id("fid"), null], { dist: NEAR });
    const f = at(r, 0);
    r.play(["5B"]);
    until(r, () => f.hitsLanded > 0);
    const base = forksOf(H, "melee.n")[0]!;
    const with_ = (o: Partial<Fork>): Fork => ({ ...base, ...o });
    expect(forkLive(f, with_({ until: f.moveFrame - 1 }))).toBe(false);
    expect(forkOpen(f, with_({ until: f.moveFrame - 1 }))).toBe(false);
    expect(forkLive(f, with_({ until: f.moveFrame }))).toBe(true);
  });
  test("派生につないでも、使うブーストは次の段へ進むのと同じ", () => {
    const spent = (next: string): number => {
      const r = rig([H, null, id("fid"), null], { dist: NEAR });
      const f = at(r, 0);
      r.play(["5B"]);
      until(r, () => f.hitsLanded > 0);
      const before = f.boost;
      r.play([next], 20);
      return before - f.boost;
    };
    expect(spent("2B")).toBe(SYSTEM.boost.meleeSwing);
    expect(spent("5B")).toBe(SYSTEM.boost.meleeSwing);
  });
});

describe("格闘から別の格闘へのつなぎ", () => {
  const F = id("fid");
  test("当てた段から、レバーで選んだ格闘へ移る。早く押しても、当たるまで待つ", () => {
    for (const wait of [2, 14]) {
      expect(swing(F, `8B 5*${wait} 6B 5*60`).keys).toEqual(["melee.f", "melee.s"]);
      expect(swing(F, `8B 5*${wait} 2B 5*60`).keys).toEqual(["melee.f", "melee.b"]);
    }
    expect(swing(F, "2B 5*2 5B 5*60").keys).toEqual(["melee.b", "melee.n"]);
  });
  test("レバーを入れて押したあと、レバーを戻して連打しても、先に押した技へ移る", () => {
    const mash = "5*4 5B*2 5*4 5B*2 5*4 5B*2 5*40";
    for (const wait of [2, 8, 14]) {
      expect(swing(F, `8B 5*${wait} 6B ${mash}`).keys).toEqual(["melee.f", "melee.s"]);
      expect(swing(F, `5B 5*${wait} 6B ${mash}`).keys.slice(0, 2)).toEqual([
        "melee.n",
        "melee.pass",
      ]);
    }
  });
  test("レバーを入れて押した技は、人の連打の2回目までは消えず、3回目からは後の操作が勝つ", () => {
    const mashed = (first: string, gap: number, times: number): string[] =>
      swing(F, `${first} 5*2 6B ${`5*${gap - 1} 5B `.repeat(times)} 5*80`, 90).keys;
    for (const gap of [9, 10, 11]) {
      expect([mashed("8B", gap, 2), mashed("8B", gap, 3)]).toEqual([
        ["melee.f", "melee.s"],
        ["melee.f"],
      ]);
      expect([mashed("5B", gap, 2), mashed("5B", gap, 3)]).toEqual([
        ["melee.n", "melee.pass"],
        ["melee.n"],
      ]);
    }
  });
  test("空振りからは移らない", () => {
    const miss = swing(F, "8B 5*2 6B 5*90", AFAR);
    expect(miss.keys).toEqual(["melee.f"]);
    expect(miss.hits).toEqual([]);
  });
  test("レバーを入れないか、同じ格闘を押せば、次の段へ進む", () => {
    for (const again of ["5B", "8B"]) {
      const { keys, hits } = swing(F, `8B 5*2 ${again} 5*24 ${again} 5*60`);
      expect(keys).toEqual(["melee.f"]);
      expect(hits.length).toBe(
        (card("fid.f").def as MeleeDef).stages.reduce((n, s) => n + (s.hits ?? 1), 0),
      );
    }
  });
  test("横へ入れたまま連打しても横格闘が続く。レバーを戻して入れ直すと、抜ける派生が出る", () => {
    const passes = MACHINES.flatMap((m, i) =>
      m.branches.some(
        (b) => b.press === "melee" && b.lever === "side" && b.from.includes("melee.s"),
      )
        ? [i]
        : [],
    );
    expect(passes.length).toBeGreaterThan(3);
    for (const m of passes) {
      expect(swing(m, `6B*2 ${"6*10 6B*2 ".repeat(6)}`).keys[0]).toBe("melee.s");
      expect(swing(m, `6B*2 ${"6*10 6B*2 ".repeat(6)}`).keys).not.toContain("melee.pass");
      expect(swing(m, "6B 5*15 6 6B 6*60").keys).toHaveLength(2);
    }
  });
  test("1段の格闘をもう一度押すと、斬り終えてから出る。跳んで斬る格闘は、当たったらすぐに跳び直す。空振りなら、どちらも出ない", () => {
    const restAfterHit = (m: number, dist: number): number | undefined => {
      const r = rig([m, null, F, null], { dist });
      const f = at(r, 0);
      const swings = (): number => r.log.filter((e) => e.t === "charge" && e.a === f.slot).length;
      let rest = 0;
      let second: number | undefined;
      r.play(["2B 5*6 2B"], 110, () => {
        if (swings() > 1) second ??= rest;
        if (f.hitsLanded && !f.hitstop) rest++;
      });
      return second;
    };
    const { total, start } = (card("fid.b").def as MeleeDef).stages[0]!;
    expect(restAfterHit(F, NEAR)).toBeGreaterThanOrEqual(total - start - 1);
    expect(restAfterHit(id("halyard"), NEAR)).toBeLessThanOrEqual(1);
    expect([F, id("halyard")].map((m) => restAfterHit(m, AFAR))).toEqual([undefined, undefined]);
  });
  test("締めが当たって斬り終えたら、同じ格闘も別の格闘も、隙を待たずに出る", () => {
    const next = (press: string): [string, boolean] => {
      const r = rig([F, null, F, null], { dist: NEAR });
      const f = at(r, 0);
      r.play(["8B"]);
      while (f.meleeStage < 2) r.play([f.hitsLanded ? "5B 5" : "5"]);
      until(r, () => f.hitsLanded > 0);
      const { past } = stageTiming(f);
      let left = 0;
      r.play([`${press} 5*${20 + f.hitstop}`], 0, () => {
        if (f.meleeStage === 2) left = f.moveFrame;
      });
      return [moveKey(f), left === past];
    };
    expect(["8B", "6B", "5B", "2B"].map(next)).toEqual([
      ["melee.f", true],
      ["melee.s", true],
      ["melee.n", true],
      ["melee.b", true],
    ]);
  });
  const REACTION = 14;
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s: 連打で敵を落としたら、押し残した格闘は出ず、その一撃のまま斬り終える",
    (_, m) => {
      const r = rig([m, null, F, null], { dist: NEAR });
      const [f, foe] = [at(r, 0), at(r, 2)];
      foe.hp = foe.hpMax = 9999;
      const mash = (frames: number): void => {
        for (let i = 0; i < frames; i++) r.play([i % 9 < 4 ? "5B" : "5"]);
      };
      for (let i = 0; i < 40 && !foe.yellowLock; i++) mash(9);
      expect(foe.yellowLock).toBeGreaterThan(0);
      const [stage, from] = [f.meleeStage, f.moveFrame];
      let was = from;
      let restarted = false;
      const look = (): void => {
        if (moveKey(f) === "") return;
        restarted ||= f.moveFrame < was || f.meleeStage !== stage;
        was = f.moveFrame;
      };
      for (let i = 0; i < REACTION; i++) r.play([i % 9 < 4 ? "5B" : "5"], 0, look);
      r.play([], 60, look);
      expect(restarted).toBe(false);
    },
  );
  test("狙いを替えてから押した武装と格闘は、斬った相手が落ちていれば替えた相手へ、落ちていなければ斬った相手へ続けて出る", () => {
    const S = id("sextant");
    const { length } = (card("sextant.n").def as MeleeDef).stages;
    const marked = (press: string, down: number, stage: number): number => {
      const r = rig([S, null, F, F], { dist: NEAR });
      const f = at(r, 0);
      r.play(["5B"]);
      while (f.meleeStage < stage) r.play([f.hitsLanded ? "5B 5" : "5"]);
      at(r, 2).downValue = down;
      until(r, () => f.hitsLanded > 0);
      const was = moveKey(f);
      r.play([`5D 5 ${press}`]);
      until(r, () => moveKey(f) !== was);
      expect(f.target).toBe(3);
      return f.moveTarget;
    };
    const presses = ["5A", "6B", "5S"];
    const nearlyDown = SYSTEM.damage.downLimit - 0.1;
    expect(length).toBeGreaterThan(1);
    expect(presses.map((q) => marked(q, nearlyDown, length - 1))).toEqual([3, 3, 3]);
    expect(presses.map((q) => marked(q, nearlyDown, 0))).toEqual([3, 3, 3]);
    expect(presses.map((q) => marked(q, 0, length - 1))).toEqual([2, 2, 2]);
  });
  test("派生と同じ入力なら、派生が出る", () => {
    expect(swing(F, "5B 5*2 6B 5*60").keys).toEqual(["melee.n", "melee.pass"]);
    expect(swing(F, "5B 5*2 2B 5*60").keys).toEqual(["melee.n", "melee.lift"]);
  });
  test("レバーを左へ入れた格闘は、左右が入れ替わる", () => {
    const side = (lever: 4 | 6): number => {
      const r = rig([F, null, F, null], { dist: NEAR });
      const f = at(r, 0);
      const from = f.x;
      let far = 0;
      r.play([`${lever}B 5*2 5B 5*30`], 0, () => {
        if (f.meleeStage === 1 && Math.abs(f.x - from) > Math.abs(far)) far = f.x - from;
      });
      return far;
    };
    expect(Math.abs(side(4))).toBeGreaterThan(6);
    expect(side(4) + side(6)).toBeCloseTo(0, 6);
  });
});

describe("格闘から武装へのつなぎ", () => {
  const H = id("halyard");
  const GUNS = ["main", "sub", "spShot", "spMelee"] as const;
  const open = (stage: number, hits: number, ripe = true): boolean[] => {
    const r = rig([H, null, id("fid"), null], { dist: NEAR });
    const f = at(r, 0);
    r.play(["5B"]);
    until(r, () => f.meleePhase === 1);
    Object.assign(f, { meleeStage: stage, hitsLanded: hits });
    f.moveFrame = stageTiming(f).past - (ripe ? 0 : 1);
    return GUNS.map((k) => routeOpen(f, k));
  };
  test("締めが当たって斬り終えたら、どの武装へも移れる。空振りからは移れない", () => {
    expect([open(2, 1), open(2, 0)]).toEqual([
      [true, true, true, true],
      [false, false, false, false],
    ]);
    expect(open(2, 1, false).slice(0, 3)).toEqual([false, false, false]);
    expect(open(1, 1)).toEqual([false, false, false, true]);
  });
  test("途中の段のあとに1回だけ押した武装は、隙が解けたら出る。空振りからは出ない", () => {
    expect(swing(H, "5B 5*20 S 5*90").keys).toEqual(["melee.n", "sub"]);
    expect(swing(H, "5B 5*20 S 5*90", AFAR).keys).toEqual(["melee.n"]);
  });
  test("格闘、格闘、武装と先に押しておけば、押した順に出る", () => {
    const { keys, hits } = swing(H, "5B 5*2 5B 5*2 S 5*90");
    expect(keys).toEqual(["melee.n", "sub"]);
    expect(hits.slice(0, 3)).toEqual(["halyard.n", "halyard.n", "halyard.sub"]);
  });
  test("自動で続く派生の途中に押した武装は、締めまで待たずに捨てる", () => {
    expect(swing(H, "5B 5*2 8B 5*30 S 5*150", NEAR, SAIL).keys).toEqual(["melee.n", "melee.rush"]);
  });
});

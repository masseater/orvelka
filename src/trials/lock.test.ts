import { describe, expect, test } from "vite-plus/test";
import { ST, steadiesAt, type Shot, type World } from "#/sim/index.ts";
import { CARDS, MACHINES, isMelee, machineIndex, type ActionDef } from "#/tuning/index.ts";
import { press, ready, rig, type Rig } from "./drive.ts";

const HALYARD = machineIndex("halyard");
const RED = MACHINES[HALYARD]!.lock;

const duel = (machine: number, dist: number): Rig =>
  rig([machine, null, HALYARD, HALYARD], { dist });
const mine = (w: World): Shot[] => w.shots.filter((s) => s.owner === 0);
const place = (r: Rig, slot: number, x: number, z: number): void => {
  const f = r.w.fighters.find((q) => q.slot === slot)!;
  f.x = x;
  f.z = z;
};
const heading = (s: Shot): number => Math.atan2(s.vx, s.vz);
const toward = (s: Shot, x: number, z: number): number =>
  Math.abs(
    Math.atan2(
      Math.sin(Math.atan2(x - s.prevX, z - s.prevZ) - heading(s)),
      Math.cos(Math.atan2(x - s.prevX, z - s.prevZ) - heading(s)),
    ),
  );

describe("ロックは技を出した瞬間に決まる", () => {
  test("赤ロックで撃ち始めれば、発射までに射程の外へ逃げられても誘導する", () => {
    const r = duel(HALYARD, 160);
    r.play(["A 5*6"]);
    place(r, 2, 0, r.w.fighters[0]!.z - RED - 60);
    r.play(["5*12"]);
    expect(mine(r.w)[0]!.tracking).toBe(1);
    expect(toward(mine(r.w)[0]!, 0, r.w.fighters[0]!.z - RED - 60)).toBeLessThan(0.1);
  });
  test("緑ロックで撃ち始めれば、発射までに射程へ入られても、押した時の場所へ飛ぶ", () => {
    const r = duel(HALYARD, 240);
    const [x, z] = [
      r.w.fighters.find((f) => f.slot === 2)!.x,
      r.w.fighters.find((f) => f.slot === 2)!.z,
    ];
    r.play(["A 5*6"]);
    place(r, 2, 70, r.w.fighters[0]!.z - 90);
    r.play(["5*12"]);
    const s = mine(r.w)[0]!;
    expect(s.tracking).toBe(0);
    expect(toward(s, x, z)).toBeLessThan(0.05);
    expect(toward(s, 70, r.w.fighters[0]!.z - 90)).toBeGreaterThan(0.4);
  });
  test("赤ロックで始めた射撃からつなぐと、緑ロックへ逃げられても誘導する", () => {
    const r = duel(HALYARD, 160);
    r.play(["A 5*18"]);
    place(r, 2, 0, r.w.fighters[0]!.z - RED - 60);
    r.play(["S 5*16"]);
    const fins = mine(r.w).filter((s) => s.spec.look === "fin");
    expect(fins.length).toBe(2);
    expect(fins.every((s) => s.tracking === 1)).toBe(true);
  });
  test("緑ロックで始めた射撃からつなぐと、赤ロックへ入っても誘導しない", () => {
    const r = duel(HALYARD, 240);
    r.play(["A 5*18"]);
    place(r, 2, 0, r.w.fighters[0]!.z - 90);
    r.play(["S 5*16"]);
    const fins = mine(r.w).filter((s) => s.spec.look === "fin");
    expect(fins.length).toBe(2);
    expect(fins.every((s) => s.tracking === 0)).toBe(true);
  });
  test.each([
    [160, RED + 60, 0],
    [240, 90, 1],
  ])(
    "チャージショットは引き継がない。%im で撃ち始め、%im で打ち切ると、誘導は%i",
    (dist, next, track) => {
      const r = duel(HALYARD, dist);
      r.w.fighters[0]!.input.shotHold = MACHINES[HALYARD]!.charge.shot;
      r.play(["S 5*13"]);
      place(r, 2, 0, r.w.fighters[0]!.z - next);
      r.w.fighters[0]!.input.shotHold = MACHINES[HALYARD]!.charge.shot;
      r.play(["A 5*18"]);
      const lance = mine(r.w).find((s) => s.spec.look === "lance")!;
      expect(lance.tracking).toBe(track);
    },
  );
});

describe("ステップは、出ている技の狙いも切る", () => {
  test("撃つ前に切られた弾は、切られた時の場所へ飛び、曲がらない", () => {
    const r = duel(HALYARD, 130);
    r.play(["A 5*7", undefined, "5*5 6 5 6"]);
    const old = {
      x: r.w.fighters.find((f) => f.slot === 2)!.x,
      z: r.w.fighters.find((f) => f.slot === 2)!.z,
    };
    r.play(["5*10", undefined, "6*10"]);
    const s = mine(r.w)[0]!;
    expect(s.tracking).toBe(0);
    expect(toward(s, old.x, old.z)).toBeLessThan(0.05);
  });
  test("切られたあとも、別の射撃へつなげば狙い直す", () => {
    const r = duel(HALYARD, 130);
    r.play(["A 5*20", undefined, "5*5 6 5 6*14"]);
    expect(mine(r.w)[0]!.tracking).toBe(0);
    r.play(["S 5*16"]);
    expect(
      mine(r.w)
        .filter((s) => s.spec.look === "fin")
        .every((s) => s.tracking === 1),
    ).toBe(true);
  });
  test("派生は切られた狙いを引き継ぎ、狙い直さない", () => {
    const kedge = machineIndex("kedge");
    const r = duel(kedge, 130);
    r.w.fighters[0]!.mode = 1;
    r.play(["A 5*19 A 5*13", undefined, "5*8 6 5 6*24"]);
    const shells = mine(r.w).filter((s) => s.spec.look === "lance");
    expect(shells.length).toBeGreaterThan(0);
    expect(shells.every((s) => s.tracking === 0)).toBe(true);
  });
  const volley = (id: string, dist: number): number[] => {
    const c = CARDS.get(id)!;
    const a = c.def as ActionDef;
    const r = duel(c.machine, dist);
    const seen = new Map<number, number>();
    const first = a.spawns![0]!.at;
    r.play([ready(r.w.fighters[0]!, c), undefined, `5*${first + 4} 6 5 6*30`], a.total, (w) => {
      for (const s of mine(w)) if (!seen.has(s.id)) seen.set(s.id, s.tracking);
    });
    return [...seen.values()];
  };
  test("続けて撃つ技の途中で切られると、残りの弾は曲がらない", () => {
    expect(volley("bollard.sub", 130)).toEqual([1, 1, 1, 0, 0, 0]);
  });
  const again = [...CARDS.values()].filter((c) => (c.def as ActionDef).rehome).map((c) => c.id);
  test("再誘導する武装が1つはある", () => expect(again.length).toBeGreaterThan(0));
  test.each(again)("%s は切られても、次の弾がまた狙い直す", (id) => {
    const tracks = volley(id, 110);
    expect(tracks.length).toBeGreaterThan(1);
    expect(tracks.at(-1)).toBe(1);
  });
});

describe("撃っている最中にロックを替えても、狙いは最初の相手から外れない", () => {
  const sides = (r: Rig): void => {
    place(r, 2, -90, 0);
    place(r, 3, 90, 0);
  };
  const target = (r: Rig): number => r.w.fighters[0]!.target;
  test("弾は最初の相手へ飛び、最初の相手へ曲がる", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play(["A 5*6 D 5*10"]);
    expect(target(r)).toBe(3);
    const s = mine(r.w)[0]!;
    expect(s.target).toBe(2);
    expect(toward(s, -90, 0)).toBeLessThan(0.1);
  });
  test("つないだ射撃も最初の相手へ飛ぶ", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play(["A 5*18 D 5*2 S 5*16"]);
    expect(target(r)).toBe(3);
    expect(
      mine(r.w)
        .filter((s) => s.spec.look === "fin")
        .every((s) => s.target === 2),
    ).toBe(true);
  });
  test("チャージショットで打ち切れば、替えた相手へ撃つ", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.w.fighters[0]!.input.shotHold = MACHINES[HALYARD]!.charge.shot;
    r.play(["S 5*13 D 5*2"]);
    r.w.fighters[0]!.input.shotHold = MACHINES[HALYARD]!.charge.shot;
    r.play(["A 5*16"]);
    expect(mine(r.w).find((s) => s.spec.look === "lance")!.target).toBe(3);
  });
  test("ダッシュを挟めば、替えた相手へ撃つ", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play(["A 5*18 D 8C 8 8C 8*3 A 5*18"]);
    expect(mine(r.w).at(-1)!.target).toBe(3);
  });
  test("足を止める射撃は、最初の相手を向いたまま撃つ", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play(["S 5*4 D 5*9"]);
    const f = r.w.fighters[0]!;
    const aim = Math.atan2(-90 - f.x, -f.z);
    expect(Math.abs(Math.atan2(Math.sin(aim - f.yaw), Math.cos(aim - f.yaw)))).toBeLessThan(0.2);
  });
  test("格闘は最初の相手へ伸びる", () => {
    const r = duel(HALYARD, 130);
    place(r, 2, -30, r.w.fighters[0]!.z);
    place(r, 3, 30, r.w.fighters[0]!.z);
    r.play(["B 5*4 D 5*30"]);
    expect(target(r)).toBe(3);
    const hit = r.log.filter((e) => e.t === "hit");
    expect(hit.length).toBeGreaterThan(0);
    expect(hit.every((e) => e.a === 2)).toBe(true);
  });
  test("呼び出した支援機は、呼んだ時の相手を撃つ", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play(["6X 5*2 D 5*60"], 0, (w) => {
      for (const s of mine(w)) expect(s.target).toBe(2);
    });
    expect(r.log.filter((e) => e.t === "shoot").length).toBeGreaterThan(3);
  });
  test("飛ばした星針は、飛ばした時の相手を撃つ", () => {
    const r = duel(machineIndex("sextant"), 130);
    sides(r);
    r.play(["S 5*20 D 5*70"], 0, (w) => {
      for (const s of mine(w)) expect(s.target).toBe(2);
    });
    expect(target(r)).toBe(3);
  });
  test("足を止めない技が終われば、次の技は替えた相手へ出る", () => {
    const r = duel(HALYARD, 130);
    sides(r);
    r.play([`A 5*6 D 5*40 ${press("main")} 5*18`]);
    expect(mine(r.w).at(-1)!.target).toBe(3);
    expect(r.w.fighters[0]!.state).not.toBe(ST.stagger);
  });
});

describe("撃つ手前で狙いを固める射撃", () => {
  const SNIPES = [...CARDS.values()].flatMap((c) =>
    !isMelee(c.def) && c.def.steady !== undefined ? [[c.id, c, c.def] as const] : [],
  );
  const wait = (r: Rig, done: () => boolean): void => {
    while (!done()) r.play(["5"]);
  };
  test("狙いを固める射撃が1つはある", () => expect(SNIPES.length).toBeGreaterThan(0));
  test.each(SNIPES)(
    "%s は、固める瞬間まで敵を追い、そのあと動かれても、固めた所へまっすぐ飛ぶ",
    (_id, c, def) => {
      const r = duel(c.machine, 130);
      const me = r.w.fighters[0]!;
      r.play([ready(me, c)]);
      wait(r, () => me.moveFrame === steadiesAt(def) - 1);
      place(r, 2, 40, 0);
      r.play(["5"]);
      place(r, 2, -40, 0);
      wait(r, () => mine(r.w).length > 0);
      const s = mine(r.w)[0]!;
      const { vx, vz } = s;
      expect(s.tracking).toBe(0);
      expect(toward(s, 40, 0)).toBeLessThan(0.03);
      r.play(["5*4"]);
      expect([s.vx, s.vz]).toEqual([vx, vz]);
    },
  );
  test.each(SNIPES)("%s は、横へ歩く相手には当たらず、着地の隙は撃つ間合いが広い", (_id, c) => {
    const caught = (foe: string): number =>
      Array.from({ length: 48 }, (_, lag) => {
        const r = duel(c.machine, 130);
        r.play([`5*${lag + 1} ${ready(r.w.fighters[0]!, c)}`, undefined, foe], 60);
        return r.log.some((e) => e.t === "hit" && e.a === 2 && e.s === c.id);
      }).filter(Boolean).length;
    expect(caught("6*120")).toBe(0);
    expect(caught("5C*26 5*90")).toBeGreaterThan(8);
  });
  test("狙いを固めたあとも、手元の子機は動いた先を撃つ", () => {
    const r = duel(machineIndex("sextant"), 130);
    const me = r.w.fighters[0]!;
    r.play([`${press("sub.back")} 5*40 5A`]);
    wait(r, () => me.moveFrame === steadiesAt(CARDS.get("sextant.main")!.def as ActionDef));
    place(r, 2, -40, 0);
    wait(r, () => mine(r.w).some((s) => s.source === "sextant.sub.back" && s.spec.look === "beam"));
    const relayed = mine(r.w).filter(
      (s) => s.source === "sextant.sub.back" && s.spec.look === "beam",
    );
    expect(relayed.map((s) => s.tracking)).toEqual([1, 1]);
    for (const s of relayed) expect(toward(s, -40, 0)).toBeLessThan(0.08);
  });
});

describe("撃った瞬間から押し直して続ける主射", () => {
  const rows = [...CARDS.values()]
    .filter((c) => (c.def as ActionDef).inRow && c.key === "main")
    .map((c) => [c.id, c, c.def as ActionDef] as const);
  test("続けて撃つ主射が1つはある", () => expect(rows.length).toBeGreaterThan(0));
  test.each(rows)("%s は、決めた数まで続き、その次は撃ち終わるまで出ない", (_, c, a) => {
    const start = a.spawns![0]!.at;
    const born = new Map<number, number>();
    const r = duel(c.machine, 130);
    r.play([`${press(c.key)} 5*${start} `.repeat(a.inRow! + 1)], a.total, (w) => {
      for (const s of mine(w)) if (!born.has(s.id)) born.set(s.id, w.frame);
    });
    const times = [...born.values()];
    const gaps = times.slice(1).map((t, i) => t - times[i]!);
    expect(gaps.slice(0, a.inRow! - 1).every((n) => n <= start + 2)).toBe(true);
    expect(gaps[a.inRow! - 1] ?? Infinity).toBeGreaterThan(a.total - start);
  });
  const STEPS = [
    ["押し直す前", 3],
    ["押し直したあと", 12],
  ] as const;
  test.each(
    rows.flatMap(([id, c, a]) => STEPS.map(([when, wait]) => [id, when, c, a, wait] as const)),
  )("%s は、%sにステップされても、次の弾が狙い直して曲がる", (_, _when, c, a, wait) => {
    const start = a.spawns![0]!.at;
    const seen = new Map<number, { track: number; off: number }>();
    const r = duel(c.machine, 160);
    const foe = r.w.fighters.find((f) => f.slot === 2)!;
    r.play(
      [`${press(c.key)} 5*${start + 9} `.repeat(3), undefined, `5*${start + wait} 6 5 6 5*60`],
      60,
      (w) => {
        for (const s of mine(w))
          if (s.age <= 16)
            seen.set(s.id, {
              track: s.tracking,
              off: seen.get(s.id)?.off ?? toward(s, foe.x, foe.z),
            });
      },
    );
    const shots = [...seen.values()];
    expect(shots.map((s) => s.track)).toEqual([0, 1, 1]);
    expect(shots.slice(1).every((s) => s.off < 0.12)).toBe(true);
  });
});

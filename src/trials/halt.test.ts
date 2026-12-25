import { describe, expect, test } from "vite-plus/test";
import { ST, createInput, hashWorld, type Fighter, type World } from "#/sim/index.ts";
import { MACHINES, SYSTEM, machineIndex } from "#/tuning/index.ts";
import { rig, struck, type Rig } from "./drive.ts";

const { halt } = SYSTEM.ex;
const HALYARD = machineIndex("halyard");
type Quartet = [Fighter, Fighter, Fighter, Fighter];

function filled(o: Parameters<typeof rig>[1] = {}): Rig & { all: Quartet } {
  const r = rig([HALYARD, HALYARD, HALYARD, HALYARD], { dist: 120, ...o });
  for (const f of r.w.fighters) f.ex = 100;
  return { ...r, all: r.w.fighters as Quartet };
}
const still = (w: World): number =>
  hashWorld({
    ...w,
    frame: 0,
    halt: 0,
    haltBy: -1,
    fighters: w.fighters.map((f) => ({ ...f, input: createInput() })),
  });
const bursts = (r: Rig): number[] => r.log.filter((e) => e.t === "burst").map((e) => e.f);

describe("覚醒の発動で止まる時間", () => {
  test("発動の次のコマから決まったコマ数だけ、機体も弾も支援機も残り時間も動かない", () => {
    const r = filled();
    r.play(["8", "5A 5*6 5E", "6C 6 6C 6*5", "2Z 5*7"]);
    expect([r.w.halt, r.w.haltBy]).toEqual([halt, 1]);
    const [before, frame, left] = [still(r.w), r.w.frame, r.w.timeLeft];
    const rest: number[] = [];
    r.play([`8*${halt}`, `5*${halt}`, `6*${halt}`], 0, (w) => rest.push(w.halt));
    expect(rest).toEqual(Array.from({ length: halt }, (_, i) => halt - 1 - i));
    expect([r.w.frame, r.w.timeLeft, r.w.haltBy]).toEqual([frame + halt, left, -1]);
    expect(still(r.w)).toBe(before);
    r.play(["5"]);
    expect(still(r.w)).not.toBe(before);
    expect(r.w.timeLeft).toBe(left - 1);
  });
  test("止まっている間に押した操作は、動き出したコマに出る", () => {
    const r = filled();
    r.play([undefined, "5E"]);
    r.play([`5*4 6 5 6 5*${halt - 7}`]);
    expect(r.all[0].state).toBe(ST.ground);
    r.play(["5"]);
    expect(r.all[0].state).toBe(ST.step);
  });
  const { startLock, superMash: mash } = SYSTEM.ex;
  const pressed = (key: string, wait: number): Fighter => {
    const r = filled({ dist: 40 });
    r.play([`5E 5*${wait} ${key}`]);
    while (r.w.halt) r.step([]);
    r.play([], startLock + 4);
    return r.all[0];
  };
  const doing = (f: Fighter): string => `${f.state} ${f.meleeKey || f.action?.id}`;
  test.each([
    ["格闘", "5B"],
    ["射撃", "5A"],
    ["特殊射撃", "5X"],
    ["ジャンプ", "5C"],
    ["ステップ", "6 5 6"],
  ])("発動した本人が止まっている間に1回だけ押した%sも、動けるようになると出る", (_, key) => {
    const idle = doing(pressed("5", 1));
    expect([1, halt >> 1, halt - 4].filter((wait) => doing(pressed(key, wait)) === idle)).toEqual(
      [],
    );
  });
  test("カットインを見てから押した覚醒は、覚醒技になる。発動のときに続けて押した分は数えない", () => {
    expect([4, mash - 2, mash + 1, halt - 4].map((wait) => pressed("5E", wait).superUsed)).toEqual([
      0, 0, 1, 1,
    ]);
  });
  test("溜めは増えも減りもしない。満ちた溜めを離すと、動き出してから撃つ", () => {
    const need = MACHINES[HALYARD]!.charge.shot;
    const [holding, letting, firing] = [0, 0, 0].map(() => filled());
    for (const [r, had] of [
      [holding, 20],
      [letting, 20],
      [firing, need],
    ] as const) {
      r!.play(["5A*2", "5*2"]);
      r!.all[0].input.shotHold = had;
      r!.play(["5A", "5E"]);
    }
    holding!.play([`5A*${halt}`]);
    letting!.play([`5*${halt}`]);
    expect([holding!.all[0].input.shotHold, letting!.all[0].input.shotHold]).toEqual([21, 21]);
    firing!.play([`5*${halt}`]);
    expect(
      firing!.log.filter((e) => e.t === "charge" && e.a === 0 && e.s === "halyard.cs"),
    ).toEqual([]);
    firing!.play(["5"]);
    expect(firing!.all[0].action?.id).toBe("halyard.cs");
  });
  test("ロックの切り替えと相方への指示は、止まっている間も効く", () => {
    const r = filled();
    r.play([undefined, "5E"]);
    const was = r.all[0].target;
    r.play(["5*3 5D 5*3 8O 5*3"]);
    expect(r.w.halt).toBeGreaterThan(0);
    expect(r.all[0].target).not.toBe(was);
    expect(r.all[0].order).toBe(1);
  });
  test("吹き飛んでいる機体が止まっている間に押したジャンプも、受け身になる", () => {
    const r = filled();
    struck(r.w, r.all[0], r.all[2], "knock", 0, 1, true, 20, { lift: 0 });
    r.play([undefined, "5E"]);
    expect(r.all[0].state).toBe(ST.knock);
    r.play([`5*${halt - 6} 5C*2 5*4`]);
    expect(r.log.some((e) => e.t === "ukemi")).toBe(false);
    r.play(["5*60"]);
    expect(r.log.some((e) => e.t === "ukemi" && e.a === 0)).toBe(true);
  });
  test("2機が続けて発動すると、1機ずつ順に止まる", () => {
    const r = filled();
    r.play(["5E", "5*3 5E", "5E"], halt * 3 + 6);
    const at = bursts(r);
    expect(at.map((f) => f - at[0]!)).toEqual([0, halt + 1, (halt + 1) * 2]);
  });
  test("攻撃を受けながらの発動でも止まる", () => {
    const r = filled();
    struck(r.w, r.all[0], r.all[2], "stun", 0, 1, false);
    r.play(["5E"], 12);
    expect(bursts(r)).toHaveLength(1);
    expect(r.w.haltBy).toBe(0);
  });
  test("決着が付いたあとは止まらない", () => {
    const r = filled();
    r.w.timeLeft = 1;
    r.play(["5E"]);
    expect([r.w.over, r.w.halt, r.w.haltBy]).toEqual([1, 0, -1]);
  });
});

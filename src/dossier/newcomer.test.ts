import { describe, expect, it, vi } from "vite-plus/test";
import {
  beam,
  bolt,
  chain,
  circle,
  combo,
  dive,
  flurry,
  laser,
  launch,
  machine,
  ram,
  rules,
  shift,
  slide,
  strings,
  through,
  thrust,
  words,
} from "#/tuning/index.ts";
import { enlist } from "#/tuning/index.testing.ts";
import type { Chip } from "./plan.ts";

function newcomer(): ReturnType<typeof machine> {
  const time = { start: 12, total: 40 };
  const round = { ...time, dmg: 60 };
  const swung = (times: number) => ({ stages: [{ times, start: 9, dmg: 50 }] as const });
  return machine(
    "newcomer",
    rules({
      cost: 1500,
      kind: "gunner",
      hp: 690,
      gun: [0, 9, 0],
      jet: { form: "cone", tone: 0xff8625 },
      foot: "sole",
      charge: { shot: 105, melee: 110 },
      legs: {
        dash: 3.62,
        cruise: 2,
        fade: 15,
        veer: 2.6,
        halt: 0.1,
        stride: 1,
        snap: 1,
        light: 0.62,
        float: 0.42,
        ride: 1.6,
        steer: 1.15,
        low: 0.65,
        walk: 0.46,
        turn: 5,
      },
      cpu: { range: [40, 90], melee: 0.4, high: 0.2, hop: 0.3 },
      modes: {
        base: { speed: 1, dashes: 0 },
        b: { speed: 1.2, dashes: 0, legs: { light: 0.95, float: 0.1 } },
        c: { speed: 0.9, dashes: 0 },
      },
      main: {
        base: beam({ ...round, ammo: { max: 8, reload: 150 } }),
        b: beam({ ...round, move: "stop" }),
        c: laser({ ...round, tilt: 1 }),
      },
      sub: {
        base: bolt({
          ...time,
          dmg: 20,
          n: 3,
          gap: 8,
          ammo: { max: 2, reload: 420 },
          inRow: 2,
          side: beam({ ...round, feed: "sub" }),
          back: beam({ ...round, feed: "sub" }),
        }),
      },
      spShot: shift({ start: 9, total: 40, mode: { toggle: true } }),
      spMelee: slide({ ...time, glide: { from: 1, to: 16, speed: 4, toward: "enemy", lift: 0 } }),
      chargeShot: beam({ ...round, move: "free", cuts: { spMelee: "never", melee: "never" } }),
      chargeMelee: ram({ ...time, blow: { dmg: 120 } }),
      super: beam({ ...round, noDash: true }),
      morph: {
        speed: 3,
        burst: 4,
        turn: 1,
        climb: 1,
        dive: 1,
        cost: 1,
        drain: 1,
        slide: 1,
        main: beam(round),
        sub: beam(round),
      },
      routes: [
        ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
        ["main", 20, ["morph"], "b"],
        ["sub", "last", ["main", "spMelee"]],
        ["sub.side", "never", ["main"]],
        ["sub.back", "hit", ["melee"]],
        ["spShot", "start", ["step"]],
        ["spShot", "start", ["main"], "b"],
        ["spShot", "fire", ["sub", "melee"], "base"],
        ["spMelee", 6, ["main", "sub", "jump"]],
        ["chargeShot", "fire", ["sub", "main", "b"]],
        ["chargeMelee", "last", ["melee"]],
        ["melee", "hit", ["melee", "spMelee"]],
        ["b", "fire", ["main", "spMelee"]],
        ["f", "last", ["sub"]],
      ],
      branches: {
        twice: {
          from: ["main"],
          press: "main",
          when: "fire",
          until: 30,
          to: beam({ ...round, feed: "main" }),
        },
        leap: {
          from: ["sub"],
          press: "melee",
          burst: true,
          when: "fire",
          to: ram({ ...time, blow: { dmg: 80 } }),
        },
        shot: {
          from: ["lift"],
          press: "main",
          stages: [1],
          when: "hit",
          to: ram({ ...time, blow: { dmg: 80 } }),
        },
        hook: {
          from: ["s"],
          press: "main",
          stages: [2, 3],
          to: ram({ ...time, blow: { dmg: 80 } }),
        },
      },
    }),
    strings({
      n: chain(swung(5)),
      f: thrust(swung(1)),
      s: circle(swung(3)),
      b: ram({ ...time, blow: { dmg: 70 } }),
      d: through(swung(1)),
      fly: dive(swung(1)),
      branches: {
        rush: { press: "melee", lever: "fore", stages: [2, 3], to: flurry(swung(6)) },
        lift: { from: ["n", "s", "rush"], press: "melee", lever: "back", to: launch(swung(1)) },
        throw: { from: ["d"], press: "spMelee", to: combo(swung(1)) },
      },
    }),
    words({
      name: "LONGSHOREMAN",
      kana: "ロングショアマン",
      role: "架空・全部入り",
      creed: "積めるだけ積む",
      modes: { base: "構え", b: "解き", c: "鞘" },
      morph: "荷馬車",
      character: {
        plan: "定義に書ける条件を全部使って、紹介ページの型を確かめる",
        gait: "重い荷を積んだまま、まっすぐ走る",
        strong: ["一つ目の長所", "二つ目の長所"],
        weak: ["一つ目の短所"],
        beats: ["skipjack"],
        fears: ["kedge"],
        partner: "荷を受け取ること",
        unique: "書ける条件が全部入っている",
        assist: "呼ばない",
      },
      moves: {
        main: ["荷札", "荷札の説明"],
        "main.b": ["重い荷札", "重い荷札の説明"],
        "main.c": ["荷札の束", "荷札の束の説明"],
        sub: ["縄", "縄の説明"],
        "sub.side": ["横縄", "横縄の説明"],
        "sub.back": ["引き縄", "引き縄の説明"],
        spShot: ["持ち替え", "持ち替えの説明"],
        spMelee: ["踏み込み", "踏み込みの説明"],
        chargeShot: ["大荷", "大荷の説明"],
        chargeMelee: ["総ざらい", "総ざらいの説明"],
        super: ["全荷放出", "全荷放出の説明"],
        "fly.main": ["車輪砲", "車輪砲の説明"],
        "fly.sub": ["積み荷", "積み荷の説明"],
        fly: ["轍"],
        n: ["棹"],
        f: ["棹突き"],
        s: ["棹払い"],
        b: ["飛び降り"],
        d: ["駆け抜け"],
        twice: ["重ね撃ち", "重ね撃ちの説明"],
        leap: ["飛び込み", "飛び込みの説明"],
        shot: ["荷解き", "荷解きの説明"],
        hook: ["鉤撃ち", "鉤撃ちの説明"],
        rush: ["乱れ荷", "乱れ荷の説明"],
        lift: ["荷揚げ", "荷揚げの説明"],
        throw: ["放り投げ", "放り投げの説明"],
      },
    }),
  );
}

enlist(newcomer());
vi.doMock("./follows.ts", async () => {
  const { searchFollows } = await import("./combos.ts");
  const list = searchFollows(machineIndex("newcomer"));
  return { followsOf: () => list };
});
const { MACHINES, machineIndex } = await import("#/tuning/index.ts");
const { armsOf, kinsOf } = await import("#/links.ts");
const { planOf } = await import("./plan.ts");
const { cutsMatch, figureFits, linksMatch, pageHolds } = await import("./figure.ts");
const { chainsFit, chainsHold, flipKeeps, playsAsWritten } = await import("./score.ts");

describe("新しい機体", () => {
  const i = machineIndex("newcomer");
  const read = (list: readonly Chip[]): string[] => list.map((c) => `${c.terms} ${c.text}`.trim());
  const row = (key: string): string[] =>
    read(planOf(i).tracks.find((t) => t.arm.key === key)!.chips);

  it("定義を1つ足すだけで、図も文も出来上がり、実際のつながりと同じになる", () => {
    expect(MACHINES[i]!.name).toBe("LONGSHOREMAN");
    linksMatch(i);
    cutsMatch(i);
    pageHolds(i);
    figureFits(i);
  });

  it("コンボも、定義から探し出したものが載り、札の通りに押すと書いてある威力になる", () => {
    chainsHold(i);
    chainsFit(i);
    flipKeeps(i);
    playsAsWritten(i);
  });

  it("形態、覚醒、段、時間で限られる技は、その条件を札に書く", () => {
    expect(row("main")).toEqual(expect.arrayContaining(["30Fまで A 重ね撃ち", "解き 変形"]));
    expect(row("sub")).toContain("覚醒中 B 飛び込み");
    expect(planOf(i).blocks.flatMap((b) => read(b.chips))).toContain("2・3段目 ↑B 乱れ荷");
  });

  it("形態を変える技からは、変わる前と後で出せる技を分ける", () => {
    const { links } = armsOf(i).find((a) => a.key === "spShot")!;
    expect(links.filter((l) => l.to === "main").map((l) => [l.when, l.until, l.modes])).toEqual([
      [9, Infinity, [0]],
      ["start", 8, [1]],
    ]);
  });

  it("どの格闘からも出る技は1回だけ書き、終わるまで動けない格闘は数えない", () => {
    const { shared, kins } = kinsOf(i);
    expect(shared.map((l) => l.to)).toEqual(["main", "sub", "spShot", "spMelee", "melee"]);
    expect(kins.map((k) => k.strings.map((a) => a.key))).toEqual([
      ["melee.n"],
      ["melee.f"],
      ["melee.s"],
      ["melee.b"],
      ["melee.d"],
      ["melee.rush"],
      ["melee.lift"],
    ]);
  });

  it("溜めを始められない技の名前を書く", () => {
    expect(planOf(i).tracks.find((t) => t.arm.key === "chargeShot")!.notes).toEqual([
      "B+C、溜B、B、飛び込み以外のどの技からも",
    ]);
  });
});

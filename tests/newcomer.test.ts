import { describe, expect, it, vi } from "vitest";
import type { ActionDef, MachineSpec } from "../src/tuning/moves.ts";
import { MACHINES, machineIndex } from "../src/tuning.ts";
import { armsOf, kinsOf } from "../src/ui/links.ts";
import { type Chip, planOf } from "../src/ui/plan.ts";
import { cutsMatch, figureFits, linksMatch, pageHolds } from "./figure.ts";

vi.mock("../src/tuning/machines/capstan.ts", async () => {
  const { shot, stage, swing } = await import("../src/tuning/moves.ts");
  const { halyard } = await import("../src/tuning/machines/halyard.ts");
  const act = (key: string, label: string, move: "free" | "stop", more: Partial<ActionDef> = {}): ActionDef => ({
    id: `newcomer.${key}`, label, help: `${label}の説明`, weapon: "shot", start: 12, total: 40, move, face: "snap", spawns: [{ at: 12, from: [0, 9, 0], shot: shot({ look: "beam", dmg: 60 }) }], ...more,
  });
  const blade = (key: string, label: string, count: number, more: object = {}) => swing(`newcomer.${key}`, label, Array.from({ length: count }, () => stage({ dmg: 50 })), { help: `${label}の説明`, ...more });
  const capstan: MachineSpec = {
    ...halyard, id: "newcomer", name: "LONGSHOREMAN", kana: "ロングショアマン", cost: 1500, role: "架空・全部入り",
    character: { ...halyard.character, plan: "定義に書ける条件を全部使って、紹介ページの型を確かめる", strong: ["一つ目の長所", "二つ目の長所"], weak: ["一つ目の短所"] },
    modes: [{ name: "構え", speed: 1, dashes: 0 }, { name: "解き", speed: 1.2, dashes: 0, lift: { light: 0.95, float: 0.1 } }, { name: "鞘", speed: 0.9, dashes: 0 }],
    morph: { ...halyard.morph!, name: "荷馬車", speed: 3, burst: 4, turn: 1, climb: 1, dive: 1, cost: 1, drain: 1, slide: 1, arms: { main: act("fly.main", "車輪砲", "free"), sub: act("fly.sub", "積み荷", "free"), melee: blade("fly.melee", "轍", 1) } },
    routes: [
      ["main", "fire", ["sub", "spShot", "spMelee", "melee"]], ["main", 20, ["morph"], 1],
      ["sub", "last", ["main", "spMelee"]], ["sub.side", "never", ["main"]], ["sub.back", "hit", ["melee"]],
      ["spShot", "start", ["step"]], ["spShot", "start", ["main"], 1], ["spShot", "fire", ["sub", "melee"], 0],
      ["spMelee", 6, ["main", "sub", "jump"]], ["chargeShot", "fire", ["sub", "main"]], ["chargeMelee", "last", ["melee"]],
      ["melee", "hit", ["spMelee"]], ["melee.b", "fire", ["main", "spMelee"]], ["melee.f", "last", ["sub"]],
    ],
    branches: [
      { from: ["main"], press: "main", when: "fire", until: 30, to: act("main.twice", "重ね撃ち", "stop", { feed: "newcomer.main" }) },
      { from: ["sub"], press: "melee", burst: true, when: "fire", to: act("sub.leap", "飛び込み", "stop", { weapon: "melee", spawns: [], blow: stage({ dmg: 80 }) }) },
      { from: ["melee.n", "melee.s"], press: "melee", lever: "fore", stages: [2, 3], to: blade("rush", "乱れ荷", 6, { auto: true }) },
      { from: ["melee.n", "melee.s", "melee.rush"], press: "melee", lever: "back", to: blade("lift", "荷揚げ", 1) },
      { from: ["melee.lift"], press: "main", stages: [1], when: "hit", to: act("melee.shot", "荷解き", "stop", { spawns: [], blow: stage({ dmg: 80 }) }) },
      { from: ["melee.s"], press: "main", stages: [2, 3], to: act("melee.hook", "鉤撃ち", "stop", { spawns: [], blow: stage({ dmg: 80 }) }) },
      { from: ["melee.d"], press: "spMelee", to: blade("throw", "放り投げ", 1, { auto: true, noDash: true }) },
    ],
    actions: {
      main: [act("main", "荷札", "free", { ammo: { max: 8, reload: 150, mode: "each" } }), act("main.b", "重い荷札", "stop", { feed: "newcomer.main" })],
      sub: [act("sub", "縄", "stop", { ammo: { max: 2, reload: 420, mode: "all" }, spawns: [12, 20, 28].map((at) => ({ at, from: [0, 9, 0], shot: shot({ look: "bolt", dmg: 20 }) })), lever: { side: act("sub.side", "横縄", "stop", { feed: "newcomer.sub" }), back: act("sub.back", "引き縄", "stop", { feed: "newcomer.sub" }) } })],
      spShot: act("spShot", "持ち替え", "stop", { weapon: "special", spawns: [], start: 9, mode: { toggle: true } }),
      spMelee: act("spMelee", "踏み込み", "stop", { weapon: "special", spawns: [], glide: { from: 1, to: 16, speed: 4, toward: "enemy", lift: 0 } }),
      chargeShot: act("chargeShot", "大荷", "free", { cuts: { spMelee: "never", melee: "never" } }),
      chargeMelee: act("chargeMelee", "総ざらい", "stop", { weapon: "melee", spawns: [], blow: stage({ dmg: 120 }) }),
      super: act("super", "全荷放出", "stop", { noDash: true }),
    },
    melee: { n: blade("n", "棹", 5), f: blade("f", "棹突き", 1), s: blade("s", "棹払い", 3), b: act("b", "飛び降り", "stop", { weapon: "melee", spawns: [], blow: stage({ dmg: 70 }) }), d: blade("d", "駆け抜け", 1) },
  };
  return { capstan };
});

describe("新しい機体", () => {
  const i = machineIndex("newcomer");
  const read = (list: readonly Chip[]): string[] => list.map((c) => `${c.terms} ${c.text}`.trim());
  const row = (key: string): string[] => read(planOf(i).tracks.find((t) => t.arm.key === key)!.chips);

  it("定義を1つ足すだけで、図も文も出来上がり、実際のつながりと同じになる", () => {
    expect(MACHINES[i]!.name).toBe("LONGSHOREMAN");
    linksMatch(i);
    cutsMatch(i);
    pageHolds(i);
    figureFits(i);
  });

  it("形態、覚醒、段、時間で限られる技は、その条件を札に書く", () => {
    expect(row("main")).toEqual(expect.arrayContaining(["30Fまで A 重ね撃ち", "解き 変形"]));
    expect(row("sub")).toContain("覚醒中 B 飛び込み");
    expect(planOf(i).blocks.flatMap((b) => read(b.chips))).toContain("2・3段目 ↑B 乱れ荷");
  });

  it("形態を変える技からは、変わる前と後で出せる技を分ける", () => {
    const { links } = armsOf(i).find((a) => a.key === "spShot")!;
    expect(links.filter((l) => l.to === "main").map((l) => [l.when, l.until, l.modes])).toEqual([[9, Infinity, [0]], ["start", 8, [1]]]);
  });

  it("どの格闘からも出る技は1回だけ書き、終わるまで動けない格闘は数えない", () => {
    const { shared, kins } = kinsOf(i);
    expect(shared.map((l) => l.to)).toEqual(["spMelee"]);
    expect(kins.map((k) => k.strings.map((a) => a.key))).toEqual([["melee.n"], ["melee.f"], ["melee.s"], ["melee.b"], ["melee.d"], ["melee.rush"], ["melee.lift"]]);
  });

  it("溜めを始められない技の名前を書く", () => {
    expect(planOf(i).tracks.find((t) => t.arm.key === "chargeShot")!.notes).toEqual(["B+C、溜B、B、飛び込み以外のどの技からも"]);
  });
});

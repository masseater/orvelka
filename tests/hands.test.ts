import { describe, expect, it } from "vitest";
import { type ActionDef, MACHINES, meleeBy } from "../src/tuning.ts";
import { PLAYS, act, armsOf, openings, slackOf, suits, type Tale } from "./hands.ts";

const SIGHT = 16;
const BEATS = [0, 4, 8, 12, SIGHT];
const LIMIT = 3.3;
const CREW = MACHINES.map((m, i) => [m.name, i] as const);
const CROWN = PLAYS.find((p) => p.name === "覚醒技")!;
const DRONES = ["KEDGE", "SEXTANT"];
const AIMED: readonly string[] = ["poke", "punish"];
const told = (t: Tale): string => `${t.parts.length}発、威力${t.dmg}、${t.end}、最後は${t.parts.at(-1) ?? "なし"}`;

describe("人の手で押すつなぎ", () => {
  it.each(PLAYS.map((p) => [p.name, p] as const))("%s: 当たると見越して押しても、当たったのを見てから押しても、どの機体でも続く", (_, p) => {
    const short = CREW.filter(([, i]) => suits(i, p)).map(([name, i]) => [name, slackOf(i, p), i] as const).filter(([, slack]) => slack < SIGHT);
    expect(short.map(([name, slack, i]) => `${name} は遅れ ${slack + 1}F で切れる: ${told(act(i, slack + 1, p))}`)).toEqual([]);
  });
});

describe("武装のあとの続き", () => {
  it.each(CREW)("%s: どの武装も、使う間合いで当ててから、すぐ押しても見てから押しても、落ちるまで主射が続く", (_, i) => {
    const tales = armsOf(i).map((card) => [card, openings(card).map((p) => [p, BEATS.map((late) => [late, act(i, late, p)] as const)] as const)] as const);
    expect(tales.flatMap(([, spots]) => spots.flatMap(([p, all]) => all.filter(([, t]) => !p.fine(t)).map(([late, t]) => `${p.name}、遅れ ${late}F: ${told(t)}`)))).toEqual([]);
    const idle = tales.filter(([{ def }, spots]) => AIMED.includes((def as ActionDef).use!.for) && spots.every(([, all]) => all.every(([, t]) => !t.parts.length)));
    expect(idle.map(([card]) => `${card.def.label}(${card.id})は、動かない相手にも当たらない`)).toEqual([]);
  });
});

describe("覚醒技の決まり方", () => {
  it.each(CREW)("%s: 先にどれだけ当てていても、歩いている相手でも、最後の一撃まで入って落とす", (name, i) => {
    const whole = act(i, 0, CROWN);
    const lost = [1.7, 3.4, 4.5].flatMap((prior) => ([0, 1] as const).map((walks) => [prior, walks, act(i, 0, { ...CROWN, prior }, walks)] as const))
      .filter(([, walks, t]) => !CROWN.fine(t) || (!walks && !DRONES.includes(name) && t.dmg !== whole.dmg));
    expect(lost.map(([prior, walks, t]) => `ダウン値 ${prior}${walks ? "、歩く相手" : ""}: ${told(t)}（先に当てていなければ ${told(whole)}）`)).toEqual([]);
  });
});

describe("出し切りのダウン値", () => {
  it.each(CREW)("%s: N と横は、段の数によらず合計 3.3 で、途中の段では落とさない", (_, i) => {
    for (const key of ["n", "s"]) {
      const { stages } = meleeBy(i, key);
      const sum = stages.reduce((all, s) => all + s.down * ((s.hits ?? 1) - 1) + (s.end?.down ?? s.down), 0);
      expect(Math.abs(sum - LIMIT), `${key} の合計は ${sum}`).toBeLessThan(0.05);
      expect(stages.map((s) => s.fells ?? "always").slice(0, -1).filter((fells) => fells !== "late" && fells !== "never")).toEqual([]);
    }
  });
});

import { describe, expect, it } from "vitest";
import { lockOn } from "../src/sim/shots.ts";
import { ST } from "../src/sim/state.ts";
import { type ActionDef, CARDS, MACHINES, derived, isMelee, meleeBy } from "../src/tuning.ts";
import { ready, rig, struck } from "./drive.ts";
import { PLAYS, act, armsOf, either, openings, slackOf, suits, type Play, type Tale } from "./hands.ts";

const SIGHT = 16;
const BEATS = [0, 4, 8, 12, SIGHT];
const ALOFT = { high: 18 };
const BRISK = 8;
const LIMIT = 3.3;
const CREW = MACHINES.map((m, i) => [m.name, i] as const);
const CROWN = PLAYS.find((p) => p.name === "覚醒技")!;
const DRONES = ["KEDGE", "SEXTANT"];
const AIMED: readonly string[] = ["poke", "punish"];
const told = (t: Tale): string => `${t.parts.length}発、威力${t.dmg}、${t.end}、最後は${t.parts.at(-1) ?? "なし"}`;

type Teller = (machine: number, late: number, p: Play) => Tale;
const aloft: Teller = (i, late, p) => either(i, late, p, ALOFT);

function cuts(p: Play, tell: Teller = act, sight = SIGHT): string[] {
  const short = CREW.filter(([, i]) => suits(i, p)).map(([name, i]) => [name, slackOf(i, p, (late) => tell(i, late, p)), i] as const).filter(([, slack]) => slack < sight);
  return short.map(([name, slack, i]) => `${name} は遅れ ${slack + 1}F で切れる: ${told(tell(i, slack + 1, p))}`);
}

describe("人の手で押すつなぎ", () => {
  it.each(PLAYS.map((p) => [p.name, p] as const))("%s: 当たると見越して押しても、当たったのを見てから押しても、どの機体でも続く", (_, p) => {
    expect(cuts(p)).toEqual([]);
  });
  it.each(PLAYS.map((p) => [p.name, p] as const))("%s: 2機とも宙にいても、前か横へのダッシュで続く", (_, p) => {
    expect(cuts(p, aloft)).toEqual([]);
  });
  it.each(PLAYS.filter((p) => p.name.endsWith("主射")).map((p) => [p.name, p] as const))("%s: 横へダッシュしながらでも続く", (_, p) => {
    expect(cuts(p, (i, late) => act(i, late, p, { aside: true }), BRISK)).toEqual([]);
  });
});

describe("武装のあとの続き", () => {
  const follow = (i: number, tell: Teller) => armsOf(i).map((card) => [card, openings(card).map((p) => [p, BEATS.map((late) => [late, tell(i, late, p)] as const)] as const)] as const);
  const broken = (tales: ReturnType<typeof follow>): string[] => tales.flatMap(([, spots]) => spots.flatMap(([p, all]) => all.filter(([, t]) => !p.fine(t)).map(([late, t]) => `${p.name}、遅れ ${late}F: ${told(t)}`)));
  it.each(CREW)("%s: どの武装も、使う間合いで当ててから、すぐ押しても見てから押しても、落ちるまで主射が続く", (_, i) => {
    const tales = follow(i, act);
    expect(broken(tales)).toEqual([]);
    const idle = tales.filter(([{ def }, spots]) => AIMED.includes((def as ActionDef).use!.for) && spots.every(([, all]) => all.every(([, t]) => !t.parts.length)));
    expect(idle.map(([card]) => `${card.def.label}(${card.id})は、動かない相手にも当たらない`)).toEqual([]);
  });
  it.each(CREW)("%s: 2機とも宙にいても、落ちるまで主射が続く", (_, i) => {
    expect(broken(follow(i, aloft))).toEqual([]);
  });
});

describe("覚醒技の決まり方", () => {
  it.each(CREW)("%s: 先にどれだけ当てていても、歩いている相手でも、最後の一撃まで入って落とす", (name, i) => {
    const whole = act(i, 0, CROWN);
    const lost = [1.7, 3.4, 4.5].flatMap((prior) => ([0, 1] as const).map((walks) => [prior, walks, act(i, 0, { ...CROWN, prior }, { walks })] as const))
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

describe("動けない敵への狙い", () => {
  const aimed = [...CARDS.values()].filter((c) => !c.fly && !derived(c) && !isMelee(c.def) && AIMED.includes(c.def.use?.for ?? "") && c.def.spawns?.some(({ shot }) => !shot.leave && shot.kind !== "mine"));
  it.each(aimed.map((c) => [c.id, c] as const))("%s: 浮いて流されていく敵に、受け身を取られる前に当たる", (_, c) => {
    const r = rig([c.machine, null, 0, null], { dist: 60 });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    struck(r.w, foe, me, "knock", 0.6, -0.8, false, 20);
    r.play([ready(me, c)], 90);
    const hit = r.log.find((e) => e.t === "hit" && e.a === foe.slot);
    const free = r.log.find((e) => e.t === "ukemi" && e.a === foe.slot);
    expect(hit?.f ?? Infinity).toBeLessThan(free?.f ?? 900);
  });
  it("真上へ浮いた敵からは照準が外れない。動ける敵なら、真上へ抜けて外せる", () => {
    const r = rig([0, null, 0, null], { dist: 10 });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    Object.assign(foe, { y: 60, grounded: 0, st: ST.fall });
    expect(lockOn(r.w, me, foe).red).toBe(false);
    struck(r.w, foe, me, "stagger", 0, -1, false, 60);
    expect(lockOn(r.w, me, foe).red).toBe(true);
  });
});

describe("地面から撃つ武装", () => {
  const rooted = [...CARDS.values()].filter((c) => !isMelee(c.def) && c.def.ground && !c.def.glide);
  it.each(rooted.flatMap((c) => [25, 60].map((y) => [c.id, y, c] as const)))("%s: 高さ %s m で押しても、地面に着いてから撃つ", (_, y, c) => {
    const r = rig([c.machine, null, 0, null], { dist: 100 });
    const me = r.w.fighters[0]!;
    Object.assign(me, { y, grounded: 0, st: ST.fall });
    const stood: number[] = [];
    r.play([ready(me, c)], 60, (w) => { if (w.shots.some((s) => s.owner === me.slot)) stood.push(me.grounded); });
    expect(stood[0]).toBe(1);
  });
});

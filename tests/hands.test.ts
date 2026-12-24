import { describe, expect, it } from "vitest";
import { BTN, NEUTRAL, packPad } from "../src/sim/input.ts";
import { resolveHits } from "../src/sim/resolve.ts";
import { lockOn } from "../src/sim/shots.ts";
import { ST, type Fighter, type World, isReacting, meleeOf } from "../src/sim/state.ts";
import { type ActionDef, CARDS, MACHINES, type MoveCard, SYSTEM, derived, isMelee, machineIndex, meleeBy } from "../src/tuning.ts";
import { blowOn, parse, ready, rig, struck } from "./drive.ts";
import { type Aid, Hand, PLAYS, act, armsOf, either, openings, slackOf, suits, type Play, type Tale } from "./hands.ts";

const SIGHT = 16;
const BEATS = [0, 4, 8, 12, SIGHT];
const ALOFT = { high: 18 };
const BRISK = 8;
const LIMIT = 3.3;
const LONE = 2;
const CREW = MACHINES.map((m, i) => [m.name, i] as const);
const CROWN = PLAYS.find((p) => p.name === "覚醒技")!;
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
  const still = (p: Play): boolean => p.name.endsWith("射撃を連打");
  it.each(PLAYS.filter((p) => !still(p)).map((p) => [p.name, p] as const))("%s: 2機とも宙にいても、前か横へのダッシュで続く", (_, p) => {
    expect(cuts(p, aloft)).toEqual([]);
  });
  it.each(PLAYS.filter(still).map((p) => [p.name, p] as const))("%s: 2機とも宙にいても、自機が着地するまでは続く", (_, p) => {
    expect(cuts({ ...p, fine: (t) => p.fine(t) || t.landed }, aloft)).toEqual([]);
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

describe("格闘のあとの武装", () => {
  const GUNS = [["射撃", BTN.shot, "main"], ["サブ射撃", BTN.sub, "sub"], ["特殊射撃", BTN.spShot, "spShot"], ["特殊格闘", BTN.spMelee, "spMelee"]] as const;
  const WAIT = 90;
  const strings = (i: number) => (["n", "s", "f", "b", "d"] as const).filter((key) => isMelee(MACHINES[i]!.melee[key])).flatMap((key) => meleeBy(i, key).stages.map((_, stage) => [key, stage] as const));
  const slashed = (i: number, [key, stage]: ReturnType<typeof strings>[number], late: number, high = 0): Hand | null => {
    const h = new Hand(i, late, key === "d" ? 90 : 24, 0, { high });
    if (key === "d") {
      h.dash();
      h.close(key);
    }
    return h.finish(key, stage) ? h : null;
  };
  const lates = [0, BRISK, SIGHT];
  it.each(CREW)("%s: どの格闘のどの段が当たっても、そのまま射撃を連打すれば、落ちるまで続く", (_, i) => {
    const short = [0, ALOFT.high].flatMap((high) => strings(i).flatMap((from) => lates.map((late) => {
      const h = slashed(i, from, late, high);
      h?.mash(BTN.shot);
      return [high, from, late, h?.tale()] as const;
    }))).filter(([, , , t]) => t?.end !== "強制ダウン" && !t?.landed);
    expect(short.map(([high, [key, stage], late, t]) => `高さ ${high}m、${key} の${stage + 1}段目、遅れ ${late}F: ${t ? told(t) : "当たらない"}`)).toEqual([]);
  });
  it.each(CREW)("%s: どの格闘のどの段のあとでも、武装を1回だけ押せば、消えずに出る", (_, i) => {
    const comes = (h: Hand, weapon: string): boolean => {
      for (let k = 0; k < WAIT; k++) {
        const c = CARDS.get(h.me.act?.id ?? meleeOf(h.me)?.id ?? "");
        if (c && (c.weapon === weapon || c.forks.some((b) => b.press === weapon))) return true;
        h.tick();
      }
      return false;
    };
    const lost = strings(i).flatMap((from) => lates.flatMap((late) => GUNS.filter(([, btn, weapon]) => {
      const h = slashed(i, from, late)!;
      h.tap(btn);
      return !comes(h, weapon);
    }).map(([name]) => `${from[0]} の${from[1] + 1}段目から ${late}F 後の${name}`)));
    expect(lost).toEqual([]);
  });
});

describe("体ごとぶつかる技のあとの続き", () => {
  const PRESSES = [["格闘", BTN.melee], ["射撃", BTN.shot]] as const;
  const TOUCH = 12;
  const bodies = [...CARDS.values()].filter((c) => !c.fly && !derived(c) && !isMelee(c.def) && c.def.blow && ["sub", "spShot", "spMelee", "melee"].includes(c.weapon));
  const crash = (c: MoveCard, btn: number, late: number, high: number): Tale | undefined => {
    const [near, far] = (c.def as ActionDef).use!.at;
    for (const from of [(near + far) / 2, TOUCH]) {
      const h = new Hand(c.machine, late, from, 0, { high });
      h.use(c);
      if (!h.sees()) continue;
      h.mash(btn);
      return h.tale();
    }
    return undefined;
  };
  it("突進、跳んで斬る技、まわりを払う技がある", () => {
    expect(bodies.length).toBeGreaterThan(8);
  });
  it.each(bodies.flatMap((c) => PRESSES.map(([what, btn]) => [c.id, what, c, btn] as const)))("%s が当たったら、%sの連打だけで、落ちるまで続く", (_, __, c, btn) => {
    const tales = [0, ALOFT.high].flatMap((high) => BEATS.map((late) => [high, late, crash(c, btn, late, high)] as const));
    expect(tales.filter(([, , t]) => t?.end !== "強制ダウン").map(([high, late, t]) => `高さ ${high}m、遅れ ${late}F: ${t ? told(t) : "当たらない"}`)).toEqual([]);
  });
  it.each(PRESSES)("受け止めて殴り飛ばしたあとも、%sの連打だけで、落ちるまで続く", (_, btn) => {
    const end = (late: number): string => {
      const r = rig([machineIndex("fender"), null, machineIndex("fid"), null], { dist: 14 });
      const foe = r.w.fighters[1]!;
      const [mine, theirs] = [parse("5*3 5Z*4"), parse("5B*4")];
      let seen = -1;
      for (let i = 0; i < 300; i++) {
        const since = i - seen - late;
        r.step([seen < 0 ? (mine[i] ?? NEUTRAL) : packPad({ x: 0, y: 0, btn: since >= 0 && since % 9 < 4 ? btn : 0 }), NEUTRAL, theirs[i] ?? NEUTRAL, NEUTRAL]);
        if (seen < 0 && r.log.some((e) => e.t === "hit" && e.a === foe.slot)) seen = i;
        if (seen >= 0 && !isReacting(foe)) return foe.yellow ? "強制ダウン" : `${i - seen}F で切れる`;
        if (foe.yellow) return "強制ダウン";
      }
      return "当たらない";
    };
    expect(BEATS.map((late) => [late, end(late)])).toEqual(BEATS.map((late) => [late, "強制ダウン"]));
  });
});

describe("覚醒技の決まり方", () => {
  it.each(CREW)("%s: 先にどれだけ当てていても、歩いている相手でも、最後の一撃まで入って落とす", (_, i) => {
    const whole = act(i, 0, CROWN);
    const lost = [1.7, 3.4, 4.5].flatMap((prior) => ([0, 1] as const).map((walks) => [prior, walks, act(i, 0, { ...CROWN, prior }, { walks })] as const))
      .filter(([, walks, t]) => !CROWN.fine(t) || (!walks && t.dmg !== whole.dmg));
    expect(lost.map(([prior, walks, t]) => `ダウン値 ${prior}${walks ? "、歩く相手" : ""}: ${told(t)}（先に当てていなければ ${told(whole)}）`)).toEqual([]);
  });
  const due = ({ foe, r }: Hand) => r.w.shots.filter((s) => !s.dead && s.owner !== foe.slot && !(s.hitMask & (1 << foe.slot)) && s.spec.kind !== "mine"
    && (s.spec.child ? s.hits < s.spec.shots! : s.spec.kind !== "laser" && (s.spec.speed && Math.hypot(s.vx, s.vz) < 0.05 ? s.y > foe.y : (foe.x - s.x) * s.vx + (foe.z - s.z) * s.vz > 0)));
  it.each(CREW)("%s: 近くても離れていても、これから届く弾が残っているうちは落とさない", (_, i) => {
    const early = [24, 60, 100, 140].flatMap((from) => [0, 1.7, 3.4].map((prior) => {
      const h = new Hand(i, 0, from, prior);
      h.crown();
      return [from, prior, h.foe.yellow ? due(h).length : 0] as const;
    })).filter(([, , left]) => left);
    expect(early.map(([from, prior, left]) => `${from}m、ダウン値 ${prior}: 残り${left}発を空振りする`)).toEqual([]);
  });
});

describe("相方と同じ敵を攻めるとき", () => {
  const during = (...whens: number[]): Aid[] => (["stagger", "knock"] as const).flatMap((hit) => whens.map((when) => ({ hit, when })));
  const said = ({ hit, when, blade }: Aid): string => `${when}F後に${hit === "knock" ? "吹き飛ばす" : "よろけさせる"}${blade ? "格闘" : "弾"}`;
  const JOINT = ["横が当たるたびに、ステップして横", "横が当たったら、ステップして横を出し切る", "Nが当たったら、ステップしてNを出し切る", "横を出し切って、主射", "ダッシュ格闘が当たったら、横を出し切る"];
  it.each(PLAYS.filter((p) => JOINT.includes(p.name)).map((p) => [p.name, p] as const))("%s: 途中のどこで相方の弾が当たっても、落とすのは自分", (_, p) => {
    const mine = (t: Tale): boolean => p.fine(t) || (t.end === "強制ダウン" && ["締め", "単発"].includes(t.parts.at(-1)!));
    const spans = (i: number): number[] => [2, 10, 18, 26, 34, 42, 50].filter((when) => meleeBy(i, "s").stages.length > 1 || when < SYSTEM.react.claim);
    const taken = CREW.filter(([, i]) => suits(i, p)).flatMap(([name, i]) => during(...spans(i)).map((aid) => [name, aid, act(i, BRISK, p, { aid })] as const));
    expect(taken.filter(([, , t]) => !mine(t)).map(([name, aid, t]) => `${name}、${said(aid)}: ${told(t)}`)).toEqual([]);
  });
  it.each(CREW)("%s: 格闘を出し切る途中のどこで相方の弾が当たっても、掴んだ敵を離さず、締めまで入る", (_, i) => {
    const strings = ["n", "s", "f", "b"].filter((key) => isMelee(MACHINES[i]!.melee[key as "n"])).map((key) => [key, meleeBy(i, key).stages.reduce((all, s) => all + (s.hits ?? 1), 0)] as const);
    const short = strings.flatMap(([key, whole]) => during(2, 8, 14, 20, 26, 32, 38, 44, 50).map((aid) => {
      const h = new Hand(i, 0, 24, 0, { aid });
      h.finish(key);
      return [key, whole, aid, h.tale()] as const;
    })).filter(([, whole, , t]) => t.parts.length < whole);
    expect(short.map(([key, whole, aid, t]) => `${key}、${said(aid)}: ${whole}回のうち${told(t)}`)).toEqual([]);
  });
  it.each(CREW)("%s: 覚醒技の途中のどこで相方の弾や格闘が当たっても、残りの弾まで入って、自分の最後の1発で落とす", (_, i) => {
    const spent = { ...CROWN, prior: 3.4 };
    const whole = act(i, 0, spent).parts.length;
    const aids = during(2, 10, 20, 40).flatMap((aid) => [aid, { ...aid, blade: true }]);
    const lost = aids.map((aid) => [aid, act(i, 0, spent, { aid })] as const).filter(([, t]) => !CROWN.fine(t) || t.parts.length < whole * 0.8);
    expect(lost.map(([aid, t]) => `${said(aid)}: ${whole}発のうち${told(t)}`)).toEqual([]);
  });

  const trio = (mine: string) => {
    const r = rig([machineIndex(mine), 0, machineIndex("fid"), machineIndex("fid")], { dist: 60 });
    const [me, mate, foe, other] = r.w.fighters as [Fighter, Fighter, Fighter, Fighter];
    Object.assign(me, { target: foe.slot, burst: 1, burstLeft: 900, superUsed: 0 });
    return { r, me, mate, foe, other };
  };
  const full = { down: SYSTEM.damage.downLimit };
  it("覚醒技が狙っていない敵は、相方の弾で落ちて飛ぶ", () => {
    const { r, me, mate, foe, other } = trio("bollard");
    r.play(["E"], 4);
    expect([me.act?.id, me.mark]).toEqual(["bollard.super", foe.slot]);
    resolveHits(r.w, [foe, other].map((v) => blowOn(v, mate, "knock", 1, 0, false, full)));
    expect([foe, other].map((v) => [v.st, v.yellow])).toEqual([[ST.stagger, 0], [ST.knock, 1]]);
  });
  it("斬った味方の次を待つのは、その味方が動ける間だけ。格闘なら、相方もすぐ落とせる", () => {
    const after = (wait: number, melee: boolean, shaken = false): number => {
      const { r, me, mate, foe } = trio("fid");
      resolveHits(r.w, [blowOn(foe, me, "stagger", 0, -1, true, { pin: 90 })]);
      r.play([], wait);
      if (shaken) struck(r.w, me, foe, "stagger", 0, 1, false);
      resolveHits(r.w, [blowOn(foe, mate, "stagger", 1, 0, melee, full)]);
      return foe.yellow;
    };
    const { claim, hitstop } = SYSTEM.react;
    expect([after(1, false), after(claim + hitstop - 2, false), after(claim + hitstop + 2, false)]).toEqual([0, 0, 1]);
    expect([after(1, true), after(1, false, true)]).toEqual([1, 1]);
  });
});

describe("出し切りのダウン値", () => {
  it.each(CREW)("%s: N と横は、1段なら 2.0、2段から上は段の数によらず合計 3.3 で、途中の段では落とさない", (_, i) => {
    for (const key of ["n", "s"]) {
      const { stages } = meleeBy(i, key);
      const sum = stages.reduce((all, s) => all + s.down * ((s.hits ?? 1) - 1) + (s.end?.down ?? s.down), 0);
      expect(Math.abs(sum - (stages.length > 1 ? LIMIT : LONE)), `${key} の合計は ${sum}`).toBeLessThan(0.05);
      expect(stages.map((s) => s.fells ?? "always").slice(0, -1).filter((fells) => fells !== "late" && fells !== "never")).toEqual([]);
    }
  });
});

describe("動けない敵への狙い", () => {
  const turns = ({ spawns }: ActionDef): boolean => spawns!.some(({ shot }) => shot.phases);
  const aimed = [...CARDS.values()].filter((c) => !c.fly && !derived(c) && !isMelee(c.def) && c.def.spawns?.some(({ shot }) => !shot.leave && shot.kind !== "mine") && (AIMED.includes(c.def.use?.for ?? "") || turns(c.def)));
  it.each(aimed.map((c) => [c.id, c] as const))("%s: 浮いて流されていく敵に、受け身を取られる前に当たる", (_, c) => {
    const chase = (dist: number, wait: number, blow: (foe: Fighter, me: Fighter, w: World) => void): boolean => {
      const r = rig([c.machine, null, 0, null], { dist });
      const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
      blow(foe, me, r.w);
      r.play([], wait);
      r.play([ready(me, c)], 90);
      const hit = r.log.find((e) => e.t === "hit" && e.a === foe.slot);
      const free = r.log.find((e) => ["ukemi", "down"].includes(e.t) && e.a === foe.slot);
      return (hit?.f ?? Infinity) < (free?.f ?? 900);
    };
    expect(chase(60, 0, (foe, me, w) => struck(w, foe, me, "knock", 0.6, -0.8, false, 20))).toBe(true);
    const flown = [30, 45].flatMap((dist) => [15, 30].map((y) => [dist, y] as const));
    expect(flown.filter(([dist, y]) => !chase(dist, 10, (foe, me, w) => struck(w, foe, me, "knock", 0, -1, true, y, { push: 1.6, lift: 0.9, pin: 48 })))).toEqual([]);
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

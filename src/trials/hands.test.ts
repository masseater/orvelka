import { describe, expect, it } from "vite-plus/test";
import {
  BTN,
  NEUTRAL,
  ST,
  cloneWorld,
  hashWorld,
  isReacting,
  lockOn,
  meleeOf,
  packPad,
  setState,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  derived,
  isMelee,
  machineIndex,
  meleeBy,
  type ActionDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, parse, ready, rig, struck } from "./drive.ts";
import {
  Hand,
  PLAYS,
  SEEN,
  act,
  armsOf,
  either,
  openings,
  slackOf,
  suits,
  type Field,
  type Play,
  type Tale,
} from "./hands.ts";

const SIGHT = 16;
const BEATS = [0, 4, 8, 12, SIGHT];
const ALOFT = { high: 18 };
const BRISK = 8;
const within =
  (from: number) =>
  (late: number): boolean =>
    from <= SEEN || late < SIGHT;
const LIMIT = 3.3;
const LONE = 2;
const MATE = 1;
const CREW = MACHINES.map((m, i) => [m.name, i] as const);
const CROWN = PLAYS.find((p) => p.name === "覚醒技")!;
const AIMED: readonly string[] = ["poke", "punish"];
const told = (t: Tale): string =>
  `${t.parts.length}発、威力${t.dmg}、${t.end}、最後は${t.parts.at(-1) ?? "なし"}`;

type Teller = (machine: number, late: number, p: Play) => Tale;
const aloft: Teller = (i, late, p) => either(i, late, p, ALOFT);
const afoot: Teller = (i, late, p) => either(i, late, p, {});

function cuts(p: Play, tell: Teller = act, sight = SIGHT): string[] {
  const short = CREW.filter(([, i]) => suits(i, p))
    .map(([name, i]) => [name, slackOf(i, p, (late) => tell(i, late, p), sight), i] as const)
    .filter(([, slack]) => slack < sight);
  return short.map(
    ([name, slack, i]) => `${name} は遅れ ${slack + 1}F で切れる: ${told(tell(i, slack + 1, p))}`,
  );
}

type Cut = readonly [key: "n" | "s" | "f" | "b" | "d", stage: number];
const strings = (i: number): Cut[] =>
  (["n", "s", "f", "b", "d"] as const)
    .filter((key) => isMelee(MACHINES[i]!.melee[key]))
    .flatMap((key) => meleeBy(i, key).stages.map((_, stage) => [key, stage] as const));
function slashed(i: number, [key, stage]: Cut, late: number, high = 0): Hand | null {
  const h = new Hand(i, late, key === "d" ? 90 : 24, 0, { high });
  if (key === "d") {
    h.dash();
    h.close(key);
  }
  return h.finish(key, stage) ? h : null;
}
function grazed(i: number, late: number, high: number): Hand | null {
  const h = new Hand(i, late, 60, 0, { high });
  h.shoot();
  return h.sees() ? h : null;
}

describe("人の手で押すつなぎ", () => {
  it.each(PLAYS.map((p) => [p.name, p] as const))(
    "%s: 当たると見越して押しても、当たったのを見てから押しても、どの機体でも続く",
    (_, p) => {
      expect(cuts(p)).toEqual([]);
    },
  );
  const still = (p: Play): boolean => p.name.endsWith("射撃を連打");
  it.each(PLAYS.filter((p) => !still(p)).map((p) => [p.name, p] as const))(
    "%s: 2機とも宙にいても、前か横へのダッシュで続く",
    (_, p) => {
      expect(cuts(p, aloft)).toEqual([]);
    },
  );
  it.each(PLAYS.filter(still).map((p) => [p.name, p] as const))(
    "%s: 2機とも宙にいても、自機が着地するまでは続く",
    (_, p) => {
      expect(cuts({ ...p, fine: (t) => p.fine(t) || t.landed }, aloft)).toEqual([]);
    },
  );
  it.each(PLAYS.filter((p) => p.name.endsWith("主射")).map((p) => [p.name, p] as const))(
    "%s: 横へダッシュしながらでも続く",
    (_, p) => {
      expect(cuts(p, (i, late) => act(i, late, p, { aside: true }), BRISK)).toEqual([]);
    },
  );
  const chained = PLAYS.filter((p) => p !== CROWN);
  it.each(
    chained.flatMap((p) =>
      (
        [
          ["敵", [0, 20]],
          ["自分", [20, 0]],
        ] as const
      ).map(([who, high]) => [p.name, who, p, high] as const),
    ),
  )("%s: %sだけ20m上にいても続く", (_, _who, p, high) => {
    expect(cuts(p, (i, late) => either(i, late, p, { high }), BRISK)).toEqual([]);
  });
  it.each(chained.map((p) => [p.name, p] as const))(
    "%s: 当てたときのブーストが半分でも、自機が着地するまでは続く",
    (_, p) => {
      expect(
        cuts(
          { ...p, fine: (t) => p.fine(t) || t.landed },
          (i, late) => act(i, late, p, { boost: 0.5 }),
          BRISK,
        ),
      ).toEqual([]);
    },
  );
});

describe("覚醒や換装をしているあいだのつなぎ", () => {
  const ON = PLAYS.filter(
    (p) => !p.name.endsWith("横を出し切る") && !p.name.endsWith("Nを出し切る"),
  );
  const lapses = (crew: typeof CREW, plays: readonly Play[], field: Field): string[] =>
    plays.flatMap((p) =>
      crew
        .filter(([, i]) => suits(i, p))
        .flatMap(([name, i]) =>
          [0, BRISK]
            .map((late) => [late, either(i, late, p, field)] as const)
            .filter(([, t]) => !p.fine(t) && t.end !== "強制ダウン")
            .map(([late, t]) => `${name}、${p.name}、遅れ ${late}F: ${told(t)}`),
        ),
    );
  it.each(BURSTS.map((b) => [b.name, b.id] as const))(
    "%s: 敵に入るダウン値が減っても、押し続ければ、落ちるまで続く",
    (_, burst) => {
      expect(lapses(CREW, ON, { burst })).toEqual([]);
    },
  );
  const kits = CREW.flatMap(([name, i]) =>
    MACHINES[i]!.modes.slice(1).map((m, k) => [name, m.name!, i, k + 1] as const),
  );
  it.each(kits)("%s: %s でも、同じつなぎが続く", (name, _, i, mode) => {
    expect(lapses([[name, i]], PLAYS, { mode })).toEqual([]);
  });
  const rays = [...CARDS.values()].filter(
    (c) =>
      !isMelee(c.def) &&
      c.weapon !== "super" &&
      c.def.move === "stop" &&
      c.def.spawns?.some((s) => s.shot.kind === "laser"),
  );
  it.each(rays.map((c) => [c.id, c] as const))(
    "%s: 足を止めて照射すれば、使う間合いのどこからでも、覚醒中でも、最後まで当てれば落ちる",
    (_, c) => {
      const [near, far] = (c.def as ActionDef).use!.at;
      const left = [near, (near + far) / 2, far]
        .flatMap((from) =>
          [undefined, ...BURSTS.map((b) => b.id)].map((burst) => {
            const h = new Hand(c.machine, 0, from, 0, { burst });
            h.use(c);
            while (h.me.action && !h.over) h.tick();
            return [from, burst, h.foe.yellowLock, h.foe.downValue] as const;
          }),
        )
        .filter(([, , yellow]) => !yellow);
      expect(
        left.map(
          ([from, burst, , down]) =>
            `${from}m、${burst === undefined ? "覚醒なし" : BURSTS[burst]!.name}: ダウン値 ${down.toFixed(2)}`,
        ),
      ).toEqual([]);
    },
  );
});

describe("当てた敵がよろけているうちに発動した覚醒", () => {
  const NEXT = [
    ["覚醒技", (h) => h.crown()],
    ["格闘の連打", (h) => h.mash(BTN.melee)],
    ["射撃の連打", (h) => h.mash(BTN.shot)],
  ] as const satisfies readonly (readonly [string, (h: Hand) => void])[];
  it.each(CREW.flatMap(([name, i]) => BURSTS.map((b) => [name, b.name, i, b.id] as const)))(
    "%s、%s: 主射か格闘のどの段を当ててからでも、カットインのあとの攻撃が、敵の倒れる前に届く",
    (_, __, i, burst) => {
      const opened = (late: number, high: number) => [
        ["主射", grazed(i, late, high)] as const,
        ...strings(i).map(
          (cut) => [`${cut[0]} の${cut[1] + 1}段目`, slashed(i, cut, late, high)] as const,
        ),
      ];
      const short = NEXT.flatMap(([next, go]) =>
        [0, ALOFT.high].flatMap((high) =>
          [0, SIGHT].flatMap((late) =>
            opened(late, high).map(([open, h]) => {
              h?.ignite(burst);
              const lit = (h?.me.burstLeft ?? 0) > 0;
              if (h) go(h);
              return [`高さ ${high}m、${open}、遅れ ${late}F、${next}`, lit, h?.tale()] as const;
            }),
          ),
        ),
      ).filter(([, lit, t]) => !lit || (t?.end !== "強制ダウン" && !t?.landed));
      expect(short.map(([how, lit, t]) => `${how}: ${lit && t ? told(t) : "発動しない"}`)).toEqual(
        [],
      );
    },
  );
});

describe("武装のあとの続き", () => {
  const follow = (i: number, tell: Teller) =>
    armsOf(i).map(
      (card) =>
        [
          card,
          openings(card).map(
            (p) =>
              [
                p,
                BEATS.filter(within(p.from as number)).map(
                  (late) => [late, tell(i, late, p)] as const,
                ),
              ] as const,
          ),
        ] as const,
    );
  const broken = (tales: ReturnType<typeof follow>): string[] =>
    tales.flatMap(([, spots]) =>
      spots.flatMap(([p, all]) =>
        all
          .filter(([, t]) => !p.fine(t))
          .map(([late, t]) => `${p.name}、遅れ ${late}F: ${told(t)}`),
      ),
    );
  it.each(CREW)(
    "%s: どの武装も、使う間合いで当ててから、すぐ押しても見てから押しても、落ちるまで主射が続く",
    (_, i) => {
      const tales = follow(i, afoot);
      expect(broken(tales)).toEqual([]);
      const idle = tales.filter(
        ([{ def }, spots]) =>
          AIMED.includes((def as ActionDef).use!.for) &&
          spots.every(([, all]) => all.every(([, t]) => !t.parts.length)),
      );
      expect(
        idle.map(([card]) => `${card.def.label}(${card.id})は、動かない相手にも当たらない`),
      ).toEqual([]);
    },
  );
  it.each(CREW)("%s: 2機とも宙にいても、落ちるまで主射が続く", (_, i) => {
    expect(broken(follow(i, aloft))).toEqual([]);
  });
});

describe("格闘のあとの武装", () => {
  const GUNS = [
    ["射撃", BTN.shot, "main"],
    ["サブ射撃", BTN.sub, "sub"],
    ["特殊射撃", BTN.spShot, "spShot"],
    ["特殊格闘", BTN.spMelee, "spMelee"],
  ] as const;
  const WAIT = 90;
  const lates = [0, BRISK, SIGHT];
  it.each(CREW)(
    "%s: どの格闘のどの段が当たっても、そのまま射撃を連打すれば、落ちるまで続く",
    (_, i) => {
      const short = [0, ALOFT.high]
        .flatMap((high) =>
          strings(i).flatMap((from) =>
            lates.map((late) => {
              const h = slashed(i, from, late, high);
              h?.mash(BTN.shot);
              return [high, from, late, h?.tale()] as const;
            }),
          ),
        )
        .filter(([, , , t]) => t?.end !== "強制ダウン" && !t?.landed);
      expect(
        short.map(
          ([high, [key, stage], late, t]) =>
            `高さ ${high}m、${key} の${stage + 1}段目、遅れ ${late}F: ${t ? told(t) : "当たらない"}`,
        ),
      ).toEqual([]);
    },
  );
  it.each(CREW)("%s: どの格闘のどの段のあとでも、武装を1回だけ押せば、消えずに出る", (_, i) => {
    const comes = (h: Hand, weapon: string): boolean => {
      for (let k = 0; k < WAIT; k++) {
        const c = CARDS.get(h.me.action?.id ?? meleeOf(h.me)?.id ?? "");
        if (c && (c.weapon === weapon || c.forks.some((b) => b.press === weapon))) return true;
        h.tick();
      }
      return false;
    };
    const lost = strings(i).flatMap((from) =>
      lates.flatMap((late) =>
        GUNS.filter(([, btn, weapon]) => {
          const h = slashed(i, from, late)!;
          h.load();
          h.tap(btn);
          return !comes(h, weapon);
        }).map(([name]) => `${from[0]} の${from[1] + 1}段目から ${late}F 後の${name}`),
      ),
    );
    expect(lost).toEqual([]);
  });
});

describe("体ごとぶつかる技のあとの続き", () => {
  const PRESSES = [
    ["格闘", BTN.melee],
    ["射撃", BTN.shot],
  ] as const;
  const TOUCH = 12;
  const bodies = [...CARDS.values()].filter(
    (c) =>
      !c.fly &&
      !derived(c) &&
      !isMelee(c.def) &&
      c.def.blow &&
      ["sub", "spShot", "spMelee", "melee"].includes(c.weapon),
  );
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
  it.each(bodies.flatMap((c) => PRESSES.map(([what, btn]) => [c.id, what, c, btn] as const)))(
    "%s が当たったら、%sの連打だけで、落ちるまで続く",
    (_, __, c, btn) => {
      const tales = [0, ALOFT.high].flatMap((high) =>
        BEATS.map((late) => [high, late, crash(c, btn, late, high)] as const),
      );
      expect(
        tales
          .filter(([, , t]) => t?.end !== "強制ダウン" && !(btn === BTN.shot && t?.landed))
          .map(([high, late, t]) => `高さ ${high}m、遅れ ${late}F: ${t ? told(t) : "当たらない"}`),
      ).toEqual([]);
    },
  );
  it.each(PRESSES)("受け止めて殴り飛ばしたあとも、%sの連打だけで、落ちるまで続く", (_, btn) => {
    const end = (late: number): string => {
      const r = rig([machineIndex("fender"), null, machineIndex("fid"), null], { dist: 14 });
      const foe = r.w.fighters[1]!;
      const [mine, theirs] = [parse("5*3 5Z*4"), parse("5B*4")];
      let seen = -1;
      for (let i = 0; i < 300; i++) {
        const since = i - seen - late;
        r.step([
          seen < 0
            ? (mine[i] ?? NEUTRAL)
            : packPad({ x: 0, y: 0, btn: since >= 0 && since % 9 < 4 ? btn : 0 }),
          NEUTRAL,
          theirs[i] ?? NEUTRAL,
          NEUTRAL,
        ]);
        if (seen < 0 && r.log.some((e) => e.t === "hit" && e.a === foe.slot)) seen = i;
        if (seen >= 0 && !isReacting(foe))
          return foe.yellowLock ? "強制ダウン" : `${i - seen}F で切れる`;
        if (foe.yellowLock) return "強制ダウン";
      }
      return "当たらない";
    };
    expect(BEATS.map((late) => [late, end(late)])).toEqual(
      BEATS.map((late) => [late, "強制ダウン"]),
    );
  });
});

describe("覚醒技の決まり方", () => {
  it.each(CREW)(
    "%s: 先にどれだけ当てていても、歩いている相手でも、最後の一撃まで入って落とす",
    (_, i) => {
      const whole = act(i, 0, CROWN);
      const lost = [1.7, 3.4, 4.5]
        .flatMap((prior) =>
          ([0, 1] as const).map(
            (walks) => [prior, walks, act(i, 0, { ...CROWN, prior }, { walks })] as const,
          ),
        )
        .filter(([, walks, t]) => !CROWN.fine(t) || (!walks && t.dmg !== whole.dmg));
      expect(
        lost.map(
          ([prior, walks, t]) =>
            `ダウン値 ${prior}${walks ? "、歩く相手" : ""}: ${told(t)}（先に当てていなければ ${told(whole)}）`,
        ),
      ).toEqual([]);
    },
  );
  const due = ({ foe, r }: Hand) =>
    r.w.shots.filter(
      (s) =>
        !s.dead &&
        s.owner !== foe.slot &&
        !(s.hitMask & (1 << foe.slot)) &&
        s.spec.kind !== "mine" &&
        (s.spec.child
          ? s.hits < s.spec.shots!
          : s.spec.kind !== "laser" &&
            (s.spec.speed && Math.hypot(s.vx, s.vz) < 0.05
              ? s.y > foe.y
              : (foe.x - s.x) * s.vx + (foe.z - s.z) * s.vz > 0)),
    );
  it.each(CREW)("%s: 近くても離れていても、これから届く弾が残っているうちは落とさない", (_, i) => {
    const early = [24, 60, 100, 140]
      .flatMap((from) =>
        [0, 1.7, 3.4].map((prior) => {
          const h = new Hand(i, 0, from, prior);
          h.crown();
          return [from, prior, h.foe.yellowLock ? due(h).length : 0] as const;
        }),
      )
      .filter(([, , left]) => left);
    expect(
      early.map(([from, prior, left]) => `${from}m、ダウン値 ${prior}: 残り${left}発を空振りする`),
    ).toEqual([]);
  });
  it.each(CREW)(
    "%s: 武装が当たってすぐに出しても、先に撃っていた弾では落とさず、最後の一撃まで入る",
    (_, i) => {
      const lost = armsOf(i)
        .flatMap((card) =>
          openings(card).flatMap(({ from }) =>
            [0, 1.7].flatMap((prior) =>
              ((from as number) > SEEN ? [0, 6] : [0, 6, 12, 18]).map((late) => {
                const h = new Hand(i, late, from as number, prior);
                h.use(card);
                const begun = h.sees() && h.crown();
                return {
                  where: `${card.id}を${from}mで当て、遅れ${late}F、ダウン値${prior}`,
                  begun,
                  t: h.tale(),
                };
              }),
            ),
          ),
        )
        .filter(({ begun, t }) => begun && !CROWN.fine(t));
      expect(lost.map(({ where, t }) => `${where}: ${told(t)}`)).toEqual([]);
    },
  );
  it.each(CREW)(
    "%s: 出したあとに射撃、格闘、サブを連打しても、それで先に落とさず、最後の一撃まで入る",
    (_, i) => {
      const lost = [24, 60, 100]
        .flatMap((from) =>
          [0, 1.7, 3.4].flatMap((prior) =>
            [BTN.shot, BTN.melee, BTN.sub].map((btn) => {
              const h = new Hand(i, 0, from, prior);
              h.crown(btn);
              return { where: `${from}m、ダウン値${prior}`, t: h.tale() };
            }),
          ),
        )
        .filter(({ t }) => !CROWN.fine(t));
      expect(lost.map(({ where, t }) => `${where}: ${told(t)}`)).toEqual([]);
    },
  );
  const opened = (i: number, mate: number | null, prior: number, dist = 60) => {
    const r = rig([i, mate, machineIndex("ballast"), null], { dist });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters.at(-1)!];
    Object.assign(me, { target: foe.slot, burstLeft: 900, superUsed: 0 });
    Object.assign(foe, { hp: 9999, hpMax: 9999, downValue: prior });
    return { r, me, foe };
  };
  it.each(CREW)("%s: 最後の一撃のほかは、敵のダウン値を増やさない", (_, i) => {
    const most = [0, 1.7, 3.4].map((prior) => {
      const { r, foe } = opened(i, null, prior);
      const seen = parse("5E*4 5*400").flatMap((key) => {
        if (foe.yellowLock) return [];
        r.step([key, NEUTRAL, NEUTRAL, NEUTRAL]);
        return foe.yellowLock ? [] : [foe.downValue];
      });
      return [prior, Math.max(...seen), foe.yellowLock] as const;
    });
    expect(most).toEqual([0, 1.7, 3.4].map((prior) => [prior, prior, 1]));
  });
  const closing = (i: number) => {
    const d = MACHINES[i]!.actions.super;
    return isMelee(d) ? d.stages.at(-1)! : d.blow;
  };
  it.each(CREW.filter(([, i]) => !closing(i)))(
    "%s: 最後に当たった1発で、相手だけが止まる。巻き戻しても、同じコマ数だけ止まる",
    (_, i) => {
      const { r, me, foe } = opened(i, null, 0);
      const stops = parse("5E*4 5*400").flatMap((key) => {
        const [again, was] = [cloneWorld(r.w), foe.hitstop];
        const pads = [key, NEUTRAL, NEUTRAL, NEUTRAL];
        r.step(pads);
        if (foe.hitstop <= was) return [];
        stepWorld(again, pads);
        const same = hashWorld(again) === hashWorld(r.w);
        return [{ long: foe.hitstop >= 12, mine: me.hitstop, falls: foe.yellowLock, same }];
      });
      expect(stops).toEqual([{ long: true, mine: 0, falls: 1, same: true }]);
    },
  );
  it.each(CREW.filter(([, i]) => !closing(i)))(
    "%s: 赤ロックのどこにいる敵も、小さな弾では倒れず、止まる最後の1発で倒れる",
    (_, i) => {
      const ends = [0.3, 0.6, 0.8, 1].map((share) => {
        const { r, foe } = opened(i, null, 0, MACHINES[i]!.lock * share);
        r.play(["5E*4"]);
        for (let n = 0; n < 400 && !foe.yellowLock; n++) r.play(["5"]);
        return [share, foe.yellowLock, foe.hitstop >= 12];
      });
      expect(ends).toEqual([0.3, 0.6, 0.8, 1].map((share) => [share, 1, true]));
    },
  );
  it.each(CREW.filter(([, i]) => !closing(i)))(
    "%s: 最後の1発を撃ち終えるまでは撃たれても怯まず、撃ち終えたら怯む",
    (_, i) => {
      const { spawns } = MACHINES[i]!.actions.super as ActionDef;
      const last = Math.max(...spawns!.map(({ at }) => at));
      const carriesOn = [1, last, last + 1].map((frame) => {
        const { r, me, foe } = opened(i, null, 0);
        r.play(["5E"]);
        for (let n = 0; n < 300 && me.moveFrame < frame; n++) r.play(["5"]);
        struck(r.w, me, foe, "stagger", 0, 1, false);
        return me.action?.id === MACHINES[i]!.actions.super.id;
      });
      expect(carriesOn).toEqual([true, true, false]);
    },
  );
  it.each(CREW.filter(([, i]) => closing(i)))(
    "%s: 最後の一撃は、ふだんの格闘のどの締めより長く止まる",
    (_, i) => {
      const usual = (["n", "f", "s", "b", "d"] as const).flatMap((key) => {
        const d = MACHINES[i]!.melee[key];
        const s = isMelee(d) ? d.stages.at(-1) : d.blow;
        return s ? [s.end?.stop ?? s.stop] : [];
      });
      expect(closing(i)!.stop).toBeGreaterThan(Math.max(...usual));
    },
  );
  const flurries = CREW.filter(([, i]) => {
    const d = MACHINES[i]!.actions.super;
    return isMelee(d) || !d.blow || d.blow.hits;
  });
  it.each(
    flurries.flatMap(
      ([name, i]) =>
        [
          [name, "届かなければ、覚醒技の最後の一撃", i, 2, 0],
          [name, "届けば、その弾", i, 3.4, MATE],
        ] as const,
    ),
  )("%s: 途中で相方の主射が当たると、ダウン値の合計が5に%sで落ちる", (_, __, i, prior, by) => {
    const tales = [0, 15, 30, 45, 60, 75, 90]
      .map((wait) => {
        const { r, me, foe } = opened(i, machineIndex("halyard"), prior);
        Object.assign(r.w.fighters[MATE]!, { target: foe.slot });
        r.play(["5E*4", `5*${wait} A 5*400`]);
        const on = r.log.filter((e) => e.a === foe.slot && (e.t === "hit" || e.t === "forced"));
        const fell = on.findIndex((e) => e.t === "forced"),
          helped = on.findIndex((e) => e.b === MATE);
        return {
          wait,
          by: on[fell]?.b,
          midway: helped > 0 && helped < fell,
          strayed: r.log.some((e) => e.t === "hit" && e.a === me.slot),
        };
      })
      .filter((t) => !t.strayed && t.midway);
    expect(tales.length).toBeGreaterThan(0);
    expect(tales.filter((t) => t.by !== by)).toEqual([]);
  });
});

describe("相方と同じ敵を攻めるとき", () => {
  it("味方が斬っている途中の敵も、相方の弾でふつうに落ちる", () => {
    const r = rig([machineIndex("fid"), machineIndex("halyard"), machineIndex("ballast"), null], {
      dist: 24,
    });
    const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
    Object.assign(me, { target: foe.slot });
    Object.assign(mate, { target: foe.slot });
    Object.assign(foe, { hp: 9999, hpMax: 9999, downValue: LIMIT });
    r.play(["5B", "5*10 A 5*90"]);
    const fell = r.log.findIndex((e) => e.t === "forced" && e.a === foe.slot);
    const cut = r.log
      .slice(0, fell)
      .filter((e) => e.t === "hit" && e.a === foe.slot && e.b === me.slot);
    expect([r.log[fell]?.b, cut.length > 0]).toEqual([MATE, true]);
  });
  const carries = [...CARDS.values()].filter(
    ({ machine, def }) =>
      !MACHINES[machine]!.draft && isMelee(def) && def.stages.some((s) => s.grip),
  );
  it.each(carries.map((c) => [c.id, c] as const))(
    "%s: 掴んだ敵が、相方の弾を受けて手からこぼれても、連打を続ければ落ちるまで続く",
    (_, c) => {
      const felled = (after: number): boolean => {
        const r = rig([c.machine, 0, 5, null], { dist: 24 });
        const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
        const keys = parse(enter(me, c));
        const mash = parse("5B*4 5*5");
        let held = 0;
        for (let t = 0; t < 420 && !foe.yellowLock && (held < after || isReacting(foe)); t++) {
          r.step([keys[t] ?? mash[t % mash.length]!, NEUTRAL, NEUTRAL, NEUTRAL]);
          if (foe.grippedBy === me.slot && ++held === after)
            struck(r.w, foe, mate, "stagger", 1, 0, false, 0, { down: 1.7 });
        }
        return foe.yellowLock > 0;
      };
      expect(
        [1, 6, 12, 18, 26].filter((after) => !felled(after)).map((after) => `掴んでから ${after}F`),
      ).toEqual([]);
    },
  );
  it("相方が掴んでいる敵は、自分が覚醒技を出しても、相方の手から離れない", () => {
    const r = rig(
      [machineIndex("halyard"), machineIndex("harpoon"), machineIndex("ballast"), null],
      { dist: 24 },
    );
    const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
    Object.assign(me, { target: foe.slot, burstLeft: 900, superUsed: 0 });
    Object.assign(mate, { x: foe.x, target: foe.slot });
    r.play([undefined, "8B*4"]);
    for (let i = 0; i < 40 && foe.grippedBy !== MATE; i++) r.play(["5"]);
    r.play(["5E"]);
    expect([me.superUsed, foe.grippedBy]).toEqual([1, MATE]);
  });
});

describe("出し切りのダウン値", () => {
  it.each(CREW)(
    "%s: N と横は、1段なら 2.0、2段から上は段の数によらず合計 3.3 で、途中の段では落とさない",
    (_, i) => {
      for (const key of ["n", "s"]) {
        const { stages } = meleeBy(i, key);
        const sum = stages.reduce(
          (all, s) => all + s.down * ((s.hits ?? 1) - 1) + (s.end?.down ?? s.down),
          0,
        );
        expect(
          Math.abs(sum - (stages.length > 1 ? LIMIT : LONE)),
          `${key} の合計は ${sum}`,
        ).toBeLessThan(0.05);
        expect(
          stages
            .map((s) => s.fells ?? "always")
            .slice(0, -1)
            .filter((fells) => fells !== "late" && fells !== "never"),
        ).toEqual([]);
      }
    },
  );
});

describe("動けない敵への狙い", () => {
  const turns = ({ spawns }: ActionDef): boolean => spawns!.some(({ shot }) => shot.phases);
  const aimed = [...CARDS.values()].filter(
    (c) =>
      !c.fly &&
      !derived(c) &&
      !isMelee(c.def) &&
      c.def.spawns?.some(({ shot }) => !shot.leave && shot.kind !== "mine") &&
      (AIMED.includes(c.def.use?.for ?? "") || turns(c.def)),
  );
  it.each(aimed.map((c) => [c.id, c] as const))(
    "%s: 浮いて流されていく敵に、受け身を取られる前に当たる",
    (_, c) => {
      const chase = (
        dist: number,
        wait: number,
        blow: (foe: Fighter, me: Fighter, w: World) => void,
      ): boolean => {
        const r = rig([c.machine, null, 0, null], { dist });
        const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
        blow(foe, me, r.w);
        r.play([], wait);
        r.play([ready(me, c)], 90);
        const hit = r.log.find((e) => e.t === "hit" && e.a === foe.slot);
        const free = r.log.find((e) => ["ukemi", "down"].includes(e.t) && e.a === foe.slot);
        return (hit?.f ?? Infinity) < (free?.f ?? 900);
      };
      expect(chase(60, 0, (foe, me, w) => struck(w, foe, me, "knock", 0.6, -0.8, false, 20))).toBe(
        true,
      );
      const flown = [30, 45].flatMap((dist) => [15, 30].map((y) => [dist, y] as const));
      expect(
        flown.filter(
          ([dist, y]) =>
            !chase(dist, 10, (foe, me, w) =>
              struck(w, foe, me, "knock", 0, -1, true, y, { push: 1.6, lift: 0.9 }),
            ),
        ),
      ).toEqual([]);
    },
  );
  it.each(CREW)("%s: 地面に倒れている敵にも、届く前に落ちて倒れる敵にも、主射が当たる", (_, i) => {
    const falls = [0, 5, 14].flatMap((y) => [40, 110].map((dist) => [y, dist] as const));
    expect(
      falls.filter(([y, dist]) => {
        const r = rig([i, null, 0, null], { dist });
        const foe = r.w.fighters[1]!;
        Object.assign(foe, { y, vx: y ? 1.2 : 0, grounded: y ? 0 : 1 });
        setState(foe, y ? ST.knock : ST.down);
        r.play(["5A"], 50);
        return !r.log.some((e) => e.t === "hit" && e.a === foe.slot);
      }),
    ).toEqual([]);
  });
  const SLASHES = [
    ["斬り飛ばされた", "knock"],
    ["叩きつけられて跳ね返る", "bounce"],
  ] as const;
  it.each(CREW.flatMap(([name, i]) => SLASHES.map(([how, hit]) => [name, how, i, hit] as const)))(
    "%s: 主射が出る直前に、相方の格闘で%s敵にも、主射が当たる",
    (_, __, i, hit) => {
      const keys = parse("5*10 5A*4");
      const shoot = (dist: number, slashedAt = -1, side = 0) => {
        const r = rig([i, 0, 0, null], { dist });
        const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
        me.target = foe.slot;
        for (let t = 0; t < 100; t++) {
          if (t === slashedAt) struck(r.w, foe, mate, hit, side, 0, true, 6, { stop: 9 });
          r.step([keys[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
        }
        return {
          fired: r.log.find((e) => e.t === "shoot")!.f,
          hits: r.log.some((e) => e.t === "hit" && e.b === me.slot),
        };
      };
      const missed = [50, 80].flatMap((dist) => {
        const { fired } = shoot(dist);
        return [1, 5, 9]
          .flatMap((before) => [-1, 1].map((side) => [dist, before, side] as const))
          .filter(([, before, side]) => !shoot(dist, fired - before, side).hits);
      });
      expect(
        missed.map(
          ([dist, before, side]) => `${dist}m、撃つ ${before}F 前に${side < 0 ? "左" : "右"}へ`,
        ),
      ).toEqual([]);
    },
  );
  it("真上へ浮いた敵からは照準が外れない。動ける敵なら、真上へ抜けて外せる", () => {
    const r = rig([0, null, 0, null], { dist: 10 });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    Object.assign(foe, { y: 60, grounded: 0, state: ST.fall });
    expect(lockOn(r.w, me, foe).red).toBe(false);
    struck(r.w, foe, me, "stagger", 0, -1, false, 60);
    expect(lockOn(r.w, me, foe).red).toBe(true);
  });
});

describe("地面から撃つ武装", () => {
  const rooted = [...CARDS.values()].filter((c) => !isMelee(c.def) && c.def.ground && !c.def.glide);
  it.each(rooted.flatMap((c) => [25, 60].map((y) => [c.id, y, c] as const)))(
    "%s: 高さ %s m で押しても、地面に着いてから撃つ",
    (_, y, c) => {
      const r = rig([c.machine, null, 0, null], { dist: 100 });
      const me = r.w.fighters[0]!;
      Object.assign(me, { y, grounded: 0, state: ST.fall });
      const stood: number[] = [];
      r.play([ready(me, c)], 60, (w) => {
        if (w.shots.some((s) => s.owner === me.slot)) stood.push(me.grounded);
      });
      expect(stood[0]).toBe(1);
    },
  );
});

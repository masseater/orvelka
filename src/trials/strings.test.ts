import { describe, expect, it } from "vite-plus/test";
import { len2, len3 } from "#/math.ts";
import {
  BTN,
  alive,
  courseOf,
  legOf,
  meleeOf,
  moveKey,
  packPad,
  planned,
  type Course,
  type Fighter,
} from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  isMelee,
  leaveOf,
  machineIndex,
  meleeBy,
  stretchOf,
  type MeleeDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, parse, rig } from "./drive.ts";
import { SCENES, faultsOf, perform, plansOf } from "./strings.ts";

const STRINGS = [...CARDS.values()].flatMap(({ def }): MeleeDef[] => (isMelee(def) ? [def] : []));

describe("格闘の段の定義", () => {
  it("軌道の点は、段の始まりから後へ順に並ぶ", () => {
    const wrong = STRINGS.flatMap((d) =>
      d.stages.map(
        (s, i) =>
          [`${d.id}#${i + 1}`, [1 - s.start, ...(s.path?.keys.map(([at]) => at) ?? [])]] as const,
      ),
    ).filter(([, at]) => at.some((n, i) => i > 0 && n <= at[i - 1]!));
    expect(wrong).toEqual([]);
  });

  it("次の段へは、当たりの判定が終わってから移る", () => {
    expect(
      STRINGS.flatMap((d) =>
        d.stages
          .filter((s) => leaveOf(s) < s.active || s.start + leaveOf(s) > s.total)
          .map((s) => `${d.id}#${d.stages.indexOf(s) + 1}`),
      ),
    ).toEqual([]);
  });

  it("段の動きは、その機体のダッシュの速さから決まる上限より速くならない", () => {
    const top = (d: MeleeDef, stage: number): number => {
      const [leg, s] = [legOf(d, stage), d.stages[stage]!];
      if (!leg) return 0;
      return Math.max(
        ...Array.from({ length: s.start + leaveOf(s) - 1 }, (_, i) => {
          const t = i + 1 - s.start;
          const [[x, z], [nx, nz]] = [t, t + 1].map((k) =>
            planned({ pathHeading: 0, meleeSide: 1 }, (t >= 0 && leg.freed) || leg, k),
          ) as [[number, number, number], [number, number, number]];
          return len2(nx - x, nz - z);
        }),
      );
    };
    expect(
      STRINGS.flatMap((d) =>
        d.stages.map((_, i) => [`${d.id}#${i + 1}`, top(d, i), d.pace] as const),
      ).filter(([, v, pace]) => v > pace),
    ).toEqual([]);
  });

  it("つかむ段と、つかんだまま斬る段だけが、掴みになる", () => {
    expect(
      STRINGS.flatMap((d) =>
        d.stages
          .filter(
            (s) =>
              (s.grip !== undefined) !== (s.hit === "hold") ||
              (s.end?.grip !== undefined) !== (s.end?.hit === "hold"),
          )
          .map((s) => `${d.id}#${d.stages.indexOf(s) + 1}`),
      ),
    ).toEqual([]);
  });

  it("強制ダウンの値を持つのは、最後の段だけ", () => {
    expect(
      STRINGS.flatMap((d) =>
        d.stages
          .slice(0, -1)
          .filter((s) => (s.end?.down ?? s.down) >= SYSTEM.damage.downLimit)
          .map((s) => `${d.id}#${d.stages.indexOf(s) + 1}`),
      ),
    ).toEqual([]);
  });
});

describe.each(MACHINES.map((m, i) => [m.id, i] as const))("%s の連続技", (_, machine) => {
  it.each(plansOf(machine).map((p) => [p.name, p] as const))(
    "%s は、締めるまで相手が抜けず、自分も1コマで飛ばない",
    (_name, plan) => {
      expect(faultsOf(plan)).toEqual([]);
    },
  );
});

describe("乱舞の動き", () => {
  const flurries = MACHINES.flatMap((_, i) => plansOf(i)).filter(
    (p) => p.name.endsWith(".super") || p.name.endsWith(".n1>rush"),
  );
  it("乱舞を持つのは、格闘と格闘寄りの機体と、帆を張った HALYARD だけ", () => {
    const close = MACHINES.filter((m) => ["melee", "duelist"].includes(m.kind)).map(
      (m) => `${m.id}.rush -1`,
    );
    expect(
      [...CARDS.values()]
        .filter((c) => c.key === "melee.rush")
        .map((c) => `${c.id} ${c.mode}`)
        .toSorted(),
    ).toEqual([...close, "halyard.rush 1"].toSorted());
  });
  it.each(flurries.map((p) => [p.name, p] as const))(
    "%s は、その場に立ったまま斬り続けず、敵のまわりを動く",
    (_, plan) => {
      expect(perform(plan, SCENES[0]!, false).walked).toBeGreaterThan(80);
    },
  );
  it.each(
    MACHINES.flatMap((m, i) =>
      flurries.some((p) => p.machine === i && p.root === "n") ? [[m.id, i] as const] : [],
    ),
  )(
    "%s の乱舞は、N格のどの段から出しても、同じ段から続く技の中で威力がいちばん高い",
    (_, machine) => {
      const strings = plansOf(machine)
        .filter((p) => p.root === "n" && p.legs.length <= 1)
        .map((p) => ({
          name: p.name,
          leave: p.legs[0]?.leave,
          dmg: perform(p, SCENES[0]!, false).dmg,
        }));
      const flurry = strings.filter((s) => s.name.endsWith(">rush"));
      expect(flurry.length).toBeGreaterThan(0);
      expect(
        flurry.flatMap((r) =>
          strings
            .filter((s) => s !== r && (s.leave ?? r.leave) === r.leave && s.dmg >= r.dmg)
            .map((s) => `${s.name} ${s.dmg} ≥ ${r.dmg}`),
        ),
      ).toEqual([]);
    },
  );
});

describe("敵が倒れたあとの連続技", () => {
  const [NONE, MASH] = [0, BTN.melee].map((btn) => packPad({ x: 0, y: 0, btn })) as [
    number,
    number,
  ];
  const midway = [...CARDS.values()].flatMap((c) =>
    isMelee(c.def) ? c.def.stages.slice(1).map((_, i) => [c.id, i + 1, c] as const) : [],
  );
  const slay = (
    c: MoveCard,
    stage: number,
    after = "",
  ): { me: Fighter; spot: [number, number]; stages: number[]; next: string[] } => {
    const r = rig([c.machine, null, 0, 0], { dist: 24 });
    const [me, foe] = r.w.fighters as [Fighter, Fighter];
    foe.hp = foe.hpMax = 9999;
    const words = parse(enter(me, c));
    for (let i = 0; i < 400 && alive(foe); i++) {
      if (meleeOf(me) === c.def && me.meleeStage === stage - 1 && me.meleePhase === 1) foe.hp = 1;
      r.step([words[i] ?? (i % 2 ? MASH : NONE), NONE, NONE, NONE]);
    }
    expect(alive(foe)).toBe(false);
    const spot: [number, number] = [me.x, me.z];
    const [stages, next] = [new Set<number>(), new Set<string>()];
    r.play([after], 60, () => {
      if (me.moveTarget === foe.slot) stages.add(me.meleeStage + 1);
      else if (moveKey(me)) next.add(`${moveKey(me)}>${me.moveTarget}`);
    });
    return { me, spot, stages: [...stages], next: [...next] };
  };
  it.each(midway)(
    "%s の%i段目で倒したら、続きの段を空振りせず、その場で斬り終える",
    (_, stage, c) => {
      const { me, spot, stages } = slay(c, stage);
      expect(stages).toEqual([stage]);
      expect(len2(me.x - spot[0], me.z - spot[1])).toBeLessThan(60);
    },
  );
  it.each(midway.filter(([, , c]) => c.key === "melee.n"))(
    "%s の%i段目で倒したあとも連打し続けると、倒れた敵へは出ず、狙いが移ってから次の敵へ出る",
    (_, stage, c) => {
      const { stages, next } = slay(c, stage, "5B*4 5*5 ".repeat(7).trim());
      expect([stages, next]).toEqual([[stage], [`${c.key}>3`]]);
    },
  );
  it("サーチを替えてから押した格闘と射撃は、斬り終えたあと、次の敵へ出る", () => {
    const next = (id: string, press: string): string[] =>
      slay(CARDS.get(id)!, 2, `5D 5 ${press}`).next;
    expect(
      ["fid.rush", "cutwater.n"].flatMap((id) => ["5B", "5S"].map((press) => next(id, press))),
    ).toEqual([["melee.n>3"], ["sub>3"], ["melee.n>3"], ["sub>3"]]);
  });
});

describe.each(MACHINES.map((m, i) => [m.id, i] as const))("%s の格闘の伸び", (_, machine) => {
  it.each([
    ["n", "5B"],
    ["f", "8B"],
    ["s", "6B"],
  ] as const)("%s は、決めた距離にいる敵まで届き、その先までは追わない", (key, press) => {
    const lands = (dist: number): boolean => {
      const r = rig([machine, null, 0, null], { dist });
      r.play([`${press} 5*110`]);
      return r.log.some((e) => e.t === "hit" && e.b === 0);
    };
    const reach = Math.min(stretchOf(meleeBy(machine, key)), MACHINES[machine]!.lock);
    expect([lands(reach - 2), lands(reach + 24)]).toEqual([true, false]);
  });
});

describe("段の先読み", () => {
  it("段の始まりに出した位置が、そのあとの動きと同じになる", () => {
    const r = rig([machineIndex("fender"), null, 5, null], { dist: 20 });
    const [me, foe] = r.w.fighters as [Fighter, Fighter];
    foe.hp = foe.hpMax = 9999;
    const courses: (Course & { from: number })[] = [];
    const off: number[] = [];
    r.play(["B 5*22 8B 5*240"], 0, (w) => {
      if (me.meleeKey === "rush" && me.meleePhase === 1 && courses.at(-1)?.stage !== me.meleeStage)
        courses.push({ ...courseOf(w, me)!, from: w.frame });
      const now = courses.at(-1);
      const at = me.meleeKey === "rush" ? now?.me[w.frame - now.from] : undefined;
      if (at) off.push(len3(at.x - me.x, at.y - me.y, at.z - me.z));
    });
    const last = courses.at(-1)!;
    expect(last).toMatchObject({ id: "fender.rush", last: true, stage: courses.length - 1 });
    expect(courses.every((c) => c.hits.length === 1)).toBe(true);
    expect(off.length).toBeGreaterThan(80);
    expect(Math.max(...off)).toBeLessThan(1e-9);
  });
});

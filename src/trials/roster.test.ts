import { describe, expect, test } from "vite-plus/test";
import { hasMech } from "#/mech/index.ts";
import { ST, isBlowOnly, rebound, type Fighter, type SimEvent } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  actionsOf,
  derived,
  fallsOf,
  finishes,
  forksOf,
  isMelee,
  machineIndex,
  trunk,
  unitsOf,
  variantsOf,
  type ActionDef,
  type Branch,
  type Escape,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";
import { close, opensAt, press, ready, rig, runway, until, type Rig } from "./drive.ts";

const cards = [...CARDS.values()];
const own = (m: number): MoveCard[] => cards.filter((c) => c.machine === m);
const act = (c: MoveCard): ActionDef => c.def as ActionDef;
const me = (r: Rig): Fighter => r.w.fighters.find((f) => f.slot === 0)!;

function trial(c: MoveCard, dist: number, foe = "5"): { hits: number; r: Rig } {
  const r = rig([c.machine, null, 0, null], { dist: dist + runway(c) });
  r.play([ready(me(r), c), undefined, foe], 250);
  return { hits: r.log.filter((e) => e.t === "hit" && e.b === 0).length, r };
}

describe("定義のつじつま", () => {
  test("技の名札は重ならず、レバー技は親の名前に向きを足したもの", () => {
    const defs = new Set(
      MACHINES.flatMap((m) => [
        ...actionsOf(m).flatMap((a) => (a ? [a, ...variantsOf(a).map(([, v]) => v)] : [])),
        ...Object.values(m.melee),
        ...m.branches.map((b) => b.to),
      ]),
    );
    expect(new Set([...defs].map((d) => d.id)).size).toBe(defs.size);
    for (const c of cards) {
      expect(c.id.startsWith(`${MACHINES[c.machine]!.id}.`), c.id).toBe(true);
      if (c.lever) expect(c.id.endsWith(`.${c.lever}`), c.id).toBe(true);
    }
  });
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s のキャンセル表と派生表は、実在する技だけを指す",
    (_, i) => {
      const keys = new Set(own(i).flatMap((c) => [c.key as string, trunk(c.key)]));
      for (const [from, , to] of MACHINES[i]!.routes)
        for (const k of [from, ...to])
          expect(
            k === "step" || k === "jump" || (k === "morph" && MACHINES[i]!.morph) || keys.has(k),
            `${from} > ${k}`,
          ).toBeTruthy();
      for (const b of MACHINES[i]!.branches)
        for (const from of b.from) {
          const roots = own(i).filter((c) => c.key === from);
          expect(roots.length, `${from} > ${b.to.id}`).toBeGreaterThan(0);
          for (const n of b.stages ?? [])
            expect(
              roots.every((c) => isMelee(c.def) && n <= c.def.stages.length),
              `${from} の${n}段目 > ${b.to.id}`,
            ).toBe(true);
        }
    },
  );
  test("同じ所から同じ入力で、二つの派生が重ならない", () => {
    const both = (p?: number, q?: number): boolean => p === undefined || q === undefined || p === q;
    const clash = (p: Branch, q: Branch): boolean =>
      p.press === q.press &&
      p.lever === q.lever &&
      both(p.mode, q.mode) &&
      !p.burst === !q.burst &&
      (!p.stages || !q.stages || p.stages.some((n) => q.stages!.includes(n)));
    for (const [i, m] of MACHINES.entries())
      for (const from of new Set(m.branches.flatMap((b) => b.from))) {
        const list = forksOf(i, from);
        expect(
          list.flatMap((p, k) =>
            list
              .slice(k + 1)
              .filter((q) => clash(p, q))
              .map((q) => `${from} > ${p.to.id} と ${q.to.id}`),
          ),
        ).toEqual([]);
      }
  });
  test("格闘からの派生は、どの機体でも入力どおりの型。外した機体は理由が書いてある", () => {
    const odd = MACHINES.filter((m) => {
      const list = m.branches.filter((b) => b.from.includes("melee.n"));
      const heaviestBlow = (d: Branch["to"]): number =>
        isMelee(d) ? Math.max(...d.stages.map((s) => s.dmg)) : 0;
      const fits = (b: Branch): boolean => {
        const d = b.to;
        if (b.press === "main")
          return (
            !isMelee(d) &&
            d.move === "stop" &&
            !d.mode &&
            d.spawns!.every((s) => !s.over) &&
            d.spawns!.reduce((n, s) => n + s.shot.down, 1.7) >= 5
          );
        if (!isMelee(d)) return false;
        const last = d.stages.at(-1)!;
        if (b.press === "spMelee")
          return list.every((q) => q === b || heaviestBlow(q.to) < heaviestBlow(d));
        if (b.lever === "fore")
          return (
            d.auto === true && d.stages.reduce((n, s) => n + (s.hits ?? 1), 0) > 3 && last.down >= 5
          );
        if (b.lever === "back") return d.stages.length === 1 && last.hit === "dust";
        return b.lever === "side" && last.path?.way === "through";
      };
      return !list.every(fits) || !list.some((b) => b.press === "main");
    });
    expect(odd.map((m) => m.name)).toEqual(
      MACHINES.filter((m) => m.character.exception).map((m) => m.name),
    );
  });
  test("得意と苦手は、相手の側から見ても同じ", () => {
    for (const m of MACHINES) {
      for (const k of m.character.beats)
        expect(MACHINES[machineIndex(k)]!.character.fears, `${m.id} beats ${k}`).toContain(m.id);
      for (const k of m.character.fears)
        expect(MACHINES[machineIndex(k)]!.character.beats, `${m.id} fears ${k}`).toContain(m.id);
      expect(m.character.beats.length, m.id).toBeGreaterThan(0);
      expect(m.character.fears.length, m.id).toBeGreaterThan(0);
    }
  });
  test("人の言葉で書いた特性は、数値と食い違わない", () => {
    const by = (f: (m: (typeof MACHINES)[number]) => number): string[] =>
      [...MACHINES].sort((p, q) => f(q) - f(p)).map((m) => m.id);
    const reach = (m: (typeof MACHINES)[number]): number =>
      Math.max(
        ...Object.values(m.melee).flatMap((d) => (isMelee(d) ? d.stages.map((s) => s.reach) : [])),
      );
    expect(by((m) => m.lock)[0]).toBe("bollard");
    expect(by((m) => m.lock).at(-1)).toBe("cutwater");
    expect(by((m) => m.hp).at(-1)).toBe("semaphore");
    expect(by(reach)[0]).toBe("harpoon");
    expect(MACHINES.filter((m) => m.cost === 2500).sort((p, q) => p.hp - q.hp)[0]!.id).toBe(
      "skipjack",
    );
    expect(forksOf(machineIndex("cutwater"), "melee.reel").map((b) => b.to.id)).toEqual(
      forksOf(machineIndex("cutwater"), "melee.n").map((b) => b.to.id),
    );
  });
  test("下書きの印は、モデルのない機体にだけ付く。支援機には使わない", () => {
    expect(MACHINES.filter((m) => m.draft).map((m) => m.id)).toEqual(
      MACHINES.filter((m) => !hasMech(m.id)).map((m) => m.id),
    );
    expect(
      MACHINES.flatMap((_, i) => unitsOf(i)).filter((id) => MACHINES[machineIndex(id)]?.draft),
    ).toEqual([]);
  });
  test("どの技にも、CPU が選ぶための使いどころがある", () => {
    for (const c of cards)
      if (
        !["melee", "counter", "super"].includes(c.weapon) &&
        !(derived(c) && c.forks.every((b) => (b.when ?? "hit") === "hit"))
      )
        expect(act(c).use, c.id).toBeDefined();
  });
});

describe("攻撃は当たる", () => {
  const attacks = cards.filter((c) => {
    if (isMelee(c.def) || c.weapon === "counter" || c.weapon === "super" || c.weapon === "branch")
      return false;
    const a = c.def;
    if (
      a.use!.for === "setup" ||
      a.use!.for === "cover" ||
      a.use!.for === "flee" ||
      a.use!.for === "power"
    )
      return false;
    return (
      a.blow !== undefined ||
      a.assist?.some((s) => s.blow ?? s.spawns) ||
      a.spawns?.some((s) => s.shot.dmg > 0 || s.shot.child)
    );
  });
  test.each(attacks.map((c) => [c.id, c] as const))(
    "%s は、使いどころの距離で立っている相手に当たる",
    (_, c) => {
      const [near, far] = act(c).use!.at;
      const limit = Math.min(far, MACHINES[c.machine]!.lock - 6);
      for (const k of [0.3, 0.55, 0.8])
        expect(
          trial(c, near + (limit - near) * k).hits,
          `${Math.round(near + (limit - near) * k)}m`,
        ).toBeGreaterThan(0);
    },
  );
  test.each(cards.filter(derived).map((c) => [c.id, c] as const))(
    "派生の %s は、元の技からつないで相手に当たる",
    (_, c) => {
      for (const dist of close(c) ? [14, 40] : [40]) {
        const { r } = trial(c, dist);
        expect(
          r.log.filter((e) => e.t === "hit" && e.b === 0 && e.s === c.id).length,
          `${dist}m`,
        ).toBeGreaterThan(0);
      }
    },
  );
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s の足が止まらない主射は、横へダッシュし続ける相手には当たらず、着地には当たる",
    (_, i) => {
      const c = own(i).find((q) => q.key === "main")!;
      expect(trial(c, 110, "6C 6 6C*230").hits).toBe(0);
      const landed = (wait: number): boolean => {
        const r = rig([i, null, 0, null], { dist: 100 });
        r.play([`5*${wait} ${ready(me(r), c)}`, undefined, "6C 6 6C*70 6"], 90);
        const hit = r.log.find((e) => e.t === "hit" && e.b === 0);
        return (
          hit !== undefined &&
          r.log.some(
            (e) =>
              e.t === "land" && e.a === 2 && e.f <= hit.f && hit.f <= e.f + SYSTEM.landing.overheat,
          )
        );
      };
      expect(Array.from({ length: 30 }, (_, k) => 40 + k * 3).some(landed)).toBe(true);
    },
  );
});

describe("キャンセル表のとおりに動く", () => {
  const rows = MACHINES.flatMap((m, i) =>
    m.routes.flatMap(([from, when, to, mode]) => {
      const froms = own(i).filter(
        (c) =>
          (c.key === from || trunk(c.key) === from) &&
          !isMelee(c.def) &&
          !finishes(c) &&
          (when !== "hit" || c.def.blow) &&
          (mode === undefined || c.mode < 0 || c.mode === mode),
      );
      const forked = (c: MoveCard, k: string): boolean =>
        forksOf(i, c.key).some(
          (b) =>
            b.press === trunk(k) &&
            (b.lever ?? "") === (k.split(".")[1] ?? "") &&
            (when !== "hit" || (b.when ?? "hit") !== "hit"),
        );
      const shut = (c: MoveCard, k: MoveKey | Escape): boolean =>
        m.routes.some(
          ([key, never, keys]) => key === c.key && never === "never" && keys.includes(k),
        );
      return froms.flatMap((c) =>
        to
          .filter(
            (k) =>
              k !== "jump" &&
              k !== c.key &&
              !shut(c, k) &&
              !forked(c, k) &&
              !(c.fly && k.startsWith("melee.")),
          )
          .map((k) => [c, when, k, mode ?? Math.max(0, c.mode)] as const),
      );
    }),
  );
  const target = (
    m: number,
    key: MoveKey | "step",
    mode: number,
    fly: boolean,
  ): MoveCard | undefined => {
    const list = own(m).filter((c) => c.mode < 0 || c.mode === mode);
    return (
      (fly && list.find((c) => c.key === `${key}.fly`)) ||
      list.find((c) => c.key === (key === "melee" ? "melee.n" : key))
    );
  };
  const OUT: Record<string, [script: string, event: SimEvent["t"]]> = {
    step: ["6 5 6", "step"],
    morph: ["5C*2 6C 5C 6C", "morph"],
  };
  const run = (
    from: MoveCard,
    key: MoveKey | "step",
    mode: number,
    wait: number,
    hit: boolean,
    dist = hit || close(from) ? 16 : 90,
  ): string => {
    const near = hit || close(from);
    const r = rig([from.machine, null, 0, null], { dist });
    const f = r.w.fighters[0]!;
    for (const q of near ? r.w.fighters : [f])
      Object.assign(q, { y: 60, grounded: 0, state: ST.fall });
    const start = from.weapon === "counter" ? "5" : ready(f, from);
    f.mode = mode;
    if (from.weapon === "counter") rebound(r.w, f, act(from));
    r.play([start]);
    for (let i = 0; i < 40 && f.action !== from.def; i++) r.play(["5"]);
    const fly = from.fly && act(from).move === "free";
    r.play([`${fly ? 8 : 5}*${wait}`]);
    for (let i = 0; i < 60 && ((hit && !f.hitsLanded) || f.hitstop); i++) r.play(["5"]);
    const held = f.mode;
    const away = OUT[key];
    if (away) {
      r.play([away[0]]);
      return r.log.some((e) => e.t === away[1]) ? "out" : "held";
    }
    const to = target(from.machine, key, held, fly) ?? target(from.machine, key, 1 - held, fly)!;
    r.play([press(key)], 1);
    return r.log.some((e) => e.t === "cancel" && e.s === to.id) ? "out" : "held";
  };
  test.each(rows.map(([c, when, k, mode]) => [`${c.id} > ${k}`, c, when, k, mode] as const))(
    "%s",
    (_, c, when, k, mode) => {
      const hit = when === "hit" || (when === "last" && isBlowOnly(act(c)));
      expect(
        (hit ? [16, 60] : [undefined]).map((dist) =>
          run(c, k as MoveKey, mode, opensAt(when, c) + 1, hit, dist),
        ),
      ).toContain("out");
    },
  );
  test("跳び上がって斬る後格闘は、どの機体のどの形態でも、主射を撃ってから続けられる", () => {
    const leapers = MACHINES.flatMap((m, i) =>
      isMelee(m.melee.b) || !m.melee.b.dive ? [] : m.modes.map((_, mode) => [i, mode] as const),
    );
    expect(new Set(leapers.map(([i]) => i)).size).toBeGreaterThan(3);
    for (const [i, mode] of leapers) {
      const c =
        own(i).find((q) => q.key === "main" && !q.fly && (q.mode < 0 || q.mode === mode)) ??
        own(i).find((q) => q.key === "main" && !q.fly)!;
      expect([c.id, mode, run(c, "melee.b", mode, opensAt("fire", c) + 1, false)]).toEqual([
        c.id,
        mode,
        "out",
      ]);
    }
  });
  test("表にないつなぎは出ない", () => {
    const r = rig([machineIndex("bollard"), null, 0, null], { dist: 90 });
    r.play(["S 5*20 A 5*2"]);
    expect(r.log.some((e) => e.t === "cancel")).toBe(false);
    expect(r.w.fighters[0]!.action?.id).toBe("bollard.sub");
  });

  test("FID は、格闘が当たればジャンプで抜けられる", () => {
    const go = (m: string): number => {
      const r = rig([machineIndex(m), null, 0, null], { dist: 16 });
      const f = r.w.fighters[0]!;
      r.play(["B"]);
      until(r, () => f.hitsLanded > 0);
      r.play([`5*${f.hitstop} C*6`]);
      return f.state;
    };
    expect(go("fid")).toBe(ST.rise);
    expect(go("halyard")).toBe(ST.act);
  });
});

describe("落ちる手", () => {
  test("BOLLARD と LIMPET には一つもなく、KEDGE は投錨のあいだ、換装からしか落ちられない", () => {
    const none = MACHINES.filter((_, i) => fallsOf(i).length === 0).map((m) => m.id);
    expect(none.sort()).toEqual(["bollard", "limpet"]);
    expect(fallsOf(machineIndex("kedge"), 1).map(([from, to]) => `${from.id} > ${to.id}`)).toEqual([
      "kedge.spmelee > kedge.main.a",
    ]);
  });
});

describe("チャージショットで打ち切る", () => {
  const shooters = MACHINES.map((m, i) => [m.name, i] as const);
  const cut = (m: number, key: string, wait: number, prep?: (f: Fighter) => void): boolean => {
    const r = rig([m, null, 0, null], { dist: key.startsWith("melee") ? 20 : 90 });
    const f = r.w.fighters[0]!;
    const c = own(m).find((q) => q.key === key)!;
    const cs = own(m).find((q) => q.key === "chargeShot")!;
    r.play([`${ready(f, c)} 5*${wait}`]);
    prep?.(f);
    const before = f.state;
    r.play([ready(f, cs)], 1);
    return (
      r.log.some((e) => e.t === "cancel" && e.v === 1 && e.s === cs.id) ||
      (before !== ST.act && f.action?.id === cs.id)
    );
  };
  test.each(shooters)("%s は、射撃、特殊、格闘の途中を、撃つ前からでも打ち切れる", (_, m) => {
    const rule = { ...SYSTEM.charge.cuts, ...MACHINES[m]!.actions.chargeShot.cuts };
    for (const key of ["main", "sub", "spShot", "spMelee", "melee.n"]) {
      const banned =
        rule[key as MoveKey] === "never" ||
        rule[key.split(".")[0] as MoveKey] === "never" ||
        own(m).find((q) => q.key === key)!.def.noDash === true;
      expect(cut(m, key, 3), key).toBe(!banned);
    }
  });
  test("覚醒技と盾は打ち切れない", () => {
    const m = machineIndex("halyard");
    expect(cut(m, "super", 6)).toBe(false);
    const r = rig([m, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    f.state = ST.guard;
    f.stateLength = 40;
    r.play(
      [
        ready(
          f,
          own(m).find((q) => q.key === "chargeShot")!,
        ),
      ],
      1,
    );
    expect(f.state).toBe(ST.guard);
  });
  test("飛び起きを打ち切ると、起き上がりの無敵が短くなる", () => {
    const m = machineIndex("halyard");
    const r = rig([m, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    f.state = ST.down;
    f.yellowLock = 1;
    r.play(["5*45 C 5*6"]);
    expect(f.state).toBe(ST.getUp);
    r.play(
      [
        ready(
          f,
          own(m).find((q) => q.key === "chargeShot")!,
        ),
      ],
      1,
    );
    expect(f.action?.id).toBe("halyard.cs");
    expect(f.invincibleLeft).toBeLessThanOrEqual(SYSTEM.react.wakeInvincibleAttack);
  });
  test("溜めは、離しても少しずつ減るだけ。盾のあいだは進まない", () => {
    const r = rig([0, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    const need = MACHINES[0]!.charge.shot;
    r.play(["A*61 5*5"]);
    expect(f.input.shotHold).toBe(61 - 5 * SYSTEM.charge.drain);
    r.play([`A*${need - 61 + 5 * SYSTEM.charge.drain - 1} 5`], 1);
    expect(f.action?.id).not.toBe("halyard.cs");
    r.play([`A*${SYSTEM.charge.drain * 2 + 1} 5`], 1);
    expect(f.action?.id).toBe("halyard.cs");
    const g = rig([0, null, 0, null], { dist: 90 });
    g.play(["A*40 2A 8A*20"]);
    expect(g.w.fighters[0]!.state).toBe(ST.guard);
    expect(g.w.fighters[0]!.input.shotHold).toBeLessThan(45);
  });
  test("打ち切って撃った弾に、つなぎの減衰はかからない", () => {
    const hit = (script: string): number => {
      const r = rig([0, null, 0, null], { dist: 90 });
      r.w.fighters[0]!.input.shotHold = MACHINES[0]!.charge.shot;
      r.play([script], 60);
      return r.log.find((e) => e.t === "hit" && e.s === "halyard.cs")!.v;
    };
    expect(hit("A 5")).toBe(hit("A SA 5"));
  });
});

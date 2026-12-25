import { describe, expect, test } from "vite-plus/test";
import { ST, firesAt, type SimEvent } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  type ActionDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { ready, rig, type Rig } from "./drive.ts";

const solo = (id: string): Rig =>
  rig([MACHINES.findIndex((m) => m.id === id), null, 0, null], { dist: 120 });
const card = (id: string) => {
  const c = CARDS.get(id)!;
  return { c, slot: c.slot, def: c.def as ActionDef };
};
const loaded = (id: string): Rig => {
  const r = solo(id);
  ready(r.w.fighters[0]!, card(`${id}.main`).c);
  return r;
};

const deeds = (r: Rig, from: number): string[] =>
  r.log
    .slice(from)
    .filter((e) => e.a === 0 && ["step", "dash", "jump", "charge"].includes(e.t))
    .map((e) => (e.t === "charge" ? e.s : e.t));

describe("弾倉", () => {
  const { slot, def } = card("halyard.main");
  const { max, reload } = def.ammo!;
  test("弾は撃った瞬間に減る。早いうちにダッシュで中断すれば減らない", () => {
    const left = (after: number): number[] => {
      const r = solo("halyard");
      r.play([`A 5*${after} 8C 8 8C 8*30`]);
      return [r.w.fighters[0]!.ammo[slot]!, r.log.filter((e) => e.t === "shoot").length];
    };
    expect(left(1)).toEqual([max, 0]);
    expect(left(def.start)).toEqual([max - 1, 1]);
  });
  test("動きで始まる技の弾は、動き出した時に減る", () => {
    const {
      c,
      slot: at,
      def: { glide, start, ammo },
    } = card("cutwater.spmelee");
    const r = solo("cutwater");
    const script = ready(r.w.fighters[0]!, c);
    r.w.fighters[0]!.ammo[at] = ammo!.max;
    const seen: number[] = [];
    r.play([script], start, (w) => seen.push(w.fighters[0]!.ammo[at]!));
    expect(glide!.from).toBeLessThan(start);
    expect(seen.indexOf(ammo!.max - 1)).toBe(glide!.from - 1);
  });
  test("1発ずつ戻る弾倉は、撃っている間も戻る", () => {
    const r = solo("halyard");
    const f = r.w.fighters[0]!;
    f.ammo[slot] = 3;
    r.play([Array.from({ length: 3 }, () => `A 5*${def.total}`).join(" ")]);
    expect(f.ammo[slot]).toBe(0);
    r.play([], reload - 3 * (def.total + 1));
    expect(r.log.filter((e) => e.t === "shoot")).toHaveLength(3);
    expect(f.ammo[slot]).toBe(1);
  });
  test("撃ち切ってから戻る弾倉は、撃ち終えてから戻り始める", () => {
    const {
      c,
      slot: at,
      def: { total },
    } = card("halyard.spshot");
    const r = solo("halyard");
    const f = r.w.fighters[0]!;
    const script = ready(f, c);
    f.ammo[at] = 1;
    r.play([script], total - 2);
    expect([f.ammo[at], f.reload[at]]).toEqual([0, 0]);
    r.play([], 20);
    expect(f.reload[at]).toBeGreaterThan(15);
  });
});

describe("押して装填する弾倉", () => {
  const { slot, def } = card("bollard.main");
  const { max, reload } = def.ammo!;
  const dry = (): Rig => {
    const r = solo("bollard");
    r.w.fighters[0]!.ammo[slot] = 0;
    return r;
  };
  test("撃ち切っても、押すまでは戻らない", () => {
    const r = dry();
    r.play([], 600);
    expect(r.w.fighters[0]!.ammo[slot]).toBe(0);
  });
  test("押すと詰め始め、決めたコマで全部戻る。移動しても止まらない", () => {
    const r = dry();
    const f = r.w.fighters[0]!;
    r.play([`5A 8C 8 8C 8*${reload}`]);
    expect(f.ammo[slot]).toBe(max);
    expect(r.log.filter((e) => e.t === "load").map((e) => e.v)).toEqual([0, 1]);
    expect(r.log.filter((e) => e.t === "empty")).toEqual([]);
  });
  test("ほかの武装を出すと止まり、押し直すと続きから進む", () => {
    const r = dry();
    const f = r.w.fighters[0]!;
    r.play(["5A 5*20 5S 5*90"]);
    const half = f.reload[slot]!;
    expect(f.ammo[slot]).toBe(0);
    expect(half).toBeGreaterThan(15);
    r.play([`5A 5*${reload - half + 2}`]);
    expect(f.ammo[slot]).toBe(max);
  });
  test("最後の1発のあとにもう一度押すと、残りの硬直を消して詰める", () => {
    const long = card("kedge.main.b");
    const r = solo("kedge");
    const f = r.w.fighters[0]!;
    f.mode = 1;
    f.ammo[long.slot] = 1;
    r.play(["5A 5*8 5A 5*14"]);
    expect(f.action).toBeNull();
    expect(f.loading).toBe(long.slot + 1);
    expect(r.log.filter((e) => e.t === "shoot")).toHaveLength(1);
    r.play([], long.def.ammo!.reload);
    expect(f.ammo[long.slot]).toBe(long.def.ammo!.max);
  });
});

describe("押しているあいだ撃ち続ける武装", () => {
  const loops = [...CARDS.values()].flatMap((c) =>
    isMelee(c.def) || !c.def.loop ? [] : [[c.id, c, c.def.loop] as const],
  );
  const volleys = (c: MoveCard, hands: string, frames: number): number => {
    const r = rig([c.machine, null, 0, null], { dist: 120 });
    const script = `${ready(r.w.fighters[0]!, c)} ${hands}`;
    r.play([script], frames);
    return new Set(
      r.log
        .filter((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith(`${c.id}|`))
        .map((e) => e.f),
    ).size;
  };
  test.each(loops)(
    "%s: 連打しているあいだも、押したままと同じように撃ち続ける。1回だけ押せば、決めた数で止まる",
    (_, c, { from, to, least = 1 }) => {
      const long = from + (to - from) * 4;
      const [held, mashed, tapped] = [`A*${long}`, "5*5 A*4 ".repeat(Math.ceil(long / 9)), "5"].map(
        (hands) => volleys(c, hands, 60),
      );
      expect(held).toBeGreaterThan(least);
      expect(mashed).toBeGreaterThanOrEqual(held!);
      expect(tapped).toBe(least);
    },
  );
});

describe("技で戻る弾", () => {
  test("積み替えると、銃の弾が全部戻る", () => {
    const { slot, def } = card("ballast.main");
    const r = solo("ballast");
    const f = r.w.fighters[0]!;
    f.ammo[slot] = 3;
    r.play(["5X 5*12"]);
    expect(f.ammo[slot]).toBe(def.ammo!.max);
  });
  test("格闘を当てると、1段ごとに戻る。空振りでは戻らない", () => {
    const { slot } = card("fid.main");
    const after = (dist: number): number => {
      const r = rig([MACHINES.findIndex((m) => m.id === "fid"), null, 0, null], { dist });
      const f = r.w.fighters[0]!;
      f.ammo[slot] = 0;
      r.play(["5B 5*20 5B 5*20"]);
      return f.ammo[slot]!;
    };
    expect(after(16)).toBe(2);
    expect(after(300)).toBe(0);
  });
  test("構えで弾を受けると戻る", () => {
    const { slot } = card("fender.main");
    const r = rig([MACHINES.findIndex((m) => m.id === "fender"), null, 0, null], { dist: 60 });
    const f = r.w.fighters[0]!;
    f.ammo[slot] = 0;
    r.play(["5*16 5Z 5*30", "", "5A 5*40"]);
    expect(r.log.filter((e) => e.t === "deflect" && e.a === 0).length).toBeGreaterThan(0);
    expect(f.ammo[slot]).toBe(2);
  });
});

describe("着地の硬直の間に押した操作", () => {
  const down = (early = ""): Rig => {
    const r = loaded("halyard");
    r.play(["5C*9 5*8"]);
    const f = r.w.fighters[0]!;
    while (f.state !== ST.land) {
      if (early && f.y < 6) {
        f.boost = 0;
        r.play([early]);
        early = "";
      } else r.play(["5"]);
    }
    return r;
  };
  const after = (r: Rig, script: string): number[] => {
    const f = r.w.fighters[0]!;
    r.play([script]);
    expect(f.state).toBe(ST.land);
    while (f.state === ST.land) r.play(["5"]);
    const seen: number[] = [];
    r.play([], 5, () => f.state !== seen.at(-1) && seen.push(f.state));
    return seen;
  };
  test("どれだけ早く押しても、解けた瞬間に出る", () => {
    expect(SYSTEM.landing.base).toBeGreaterThan(SYSTEM.input.buffer + 6);
    const first = (script: string): number => after(down(), script)[0]!;
    expect(["5", "6 5 6", "5C 5 5C", "5C", "5Z"].map(first)).toEqual([
      ST.ground,
      ST.step,
      ST.dash,
      ST.rise,
      ST.act,
    ]);
  });
  test("着地する前に押して出なかった操作は、解けたあとに出てこない", () => {
    expect(after(down("5C 5"), "5")).toEqual([ST.ground]);
  });
  test("ステップに続けて押したジャンプとダッシュは、空中と同じように、ステップの後に続けて出る", () => {
    expect(after(down(), "6 5 6 6*3 6C*3 6")).toEqual([ST.step, ST.rise]);
    expect(after(down(), "6 5 6 6*3 6C 6 6C 6")).toEqual([ST.step, ST.dash]);
  });
  test("ダッシュを急いでジャンプを3回以上押しても、ジャンプに変わらない", () => {
    expect(after(down(), "5C 5*4 5C 5*4 5C 5")).toEqual([ST.dash]);
    expect(after(down(), "5C 5*3 5C 5*3 5C 5*3 5C 5")).toEqual([ST.dash]);
  });
  test("移動に続けて押した攻撃は、移動を消さず、その後に続けて出る", () => {
    const out = (script: string): string[] => {
      const r = down();
      const from = r.log.length;
      after(r, script);
      return deeds(r, from);
    };
    expect(out("5C 5*4 5C 5*4 5A 5")).toEqual(["dash", "halyard.main"]);
    expect(out("6 5 6 6 6B 6")).toEqual(["step", "halyard.s"]);
    expect(out("5C 5*4 5A 5")).toEqual(["jump", "halyard.main"]);
  });
  test("レバーを入れて押した格闘は、続けてレバーなしで押しても変わらない", () => {
    const out = (script: string): string[] => {
      const r = down();
      const from = r.log.length;
      after(r, script);
      return deeds(r, from);
    };
    expect(out("6B 5*3 5B 5")).toEqual(["halyard.s"]);
    expect(out("6 5 6 6 6B 5*3 5B 5")).toEqual(["step", "halyard.s"]);
  });
  test("レバーを戻して押し直すのが遅ければ、押し直したほうが出る", () => {
    const { leanBuffer } = SYSTEM.input;
    const last = (gap: number): string => {
      const r = down("5");
      const from = r.log.length;
      after(r, `6B 5*${gap - 1} 5B 5`);
      return deeds(r, from).at(-1)!;
    };
    expect([last(leanBuffer), last(leanBuffer + 1)]).toEqual(["halyard.s", "halyard.n"]);
  });
  test("着地する前に押して出なかったダッシュは、着地してから押した攻撃を止めない", () => {
    const r = down("5C 5 5C 5");
    const from = r.log.length;
    after(r, "5A 5*12");
    expect(deeds(r, from)).toEqual(["halyard.main"]);
  });
});

describe("撃つ直前に押した移動", () => {
  const { firesAnywayWithin: within } = SYSTEM.input;
  const dash = "4C 4 4C*4";
  const step = "6 5 6*4";
  const run = (c: MoveCard, left: number, keys: string) => {
    const r = rig([c.machine, 0, 0, null], { dist: 120 });
    const f = r.w.fighters[0]!;
    r.play([ready(f, c)]);
    const stock = [...f.ammo];
    for (let i = 0; i < 60 && f.action !== c.def; i++) r.play(["5"]);
    const due = firesAt(c.def as ActionDef);
    r.play([`5*${due - f.moveFrame - left - 2} ${keys} 5*${due}`]);
    const at = (...kinds: SimEvent["t"][]): number =>
      r.log.find((e) => e.a === 0 && kinds.includes(e.t))?.f ?? -1;
    return {
      out: at("shoot", "call", "mode", "tow"),
      move: at("dash", "step"),
      kept: f.ammo.every((n, i) => n >= stock[i]!),
    };
  };
  const cards = [...CARDS.values()].filter(
    (c) => !isMelee(c.def) && !derived(c) && !c.fly && !c.def.noDash && !c.def.blow && !c.def.dive,
  );
  const lasts = (c: MoveCard): boolean => {
    const { spawns, assist, mode, aid } = c.def as ActionDef;
    return spawns ? spawns[0]!.shot.kind === "laser" : !assist && !mode && !aid;
  };
  const moves = (c: MoveCard): boolean =>
    (c.def as ActionDef).glide !== undefined || (c.def as ActionDef).evade !== undefined;
  const room = (c: MoveCard): number => firesAt(c.def as ActionDef) - 4;
  test.each(cards.filter((c) => !lasts(c)).map((c) => [c.id, c] as const))(
    "%s は、すぐにダッシュへ移りながら、決まったコマに出る",
    (_, c) => {
      const { out } = run(c, room(c), "5*3");
      expect(out).toBeGreaterThan(0);
      for (const left of [1, 4, within])
        if (left <= room(c))
          expect([left, run(c, left, dash)]).toMatchObject([left, { out, move: out - left + 1 }]);
      if (room(c) > within)
        expect(run(c, within + 1, dash)).toMatchObject({
          out: -1,
          move: out - within,
          kept: !moves(c) || expect.any(Boolean),
        });
    },
  );
  test.each(cards.filter(lasts).map((c) => [c.id, c] as const))(
    "動くと続かない %s は、ダッシュで止めれば、弾を使わない",
    (_, c) => {
      for (const left of [1, within])
        if (left <= room(c))
          expect(run(c, left, dash)).toMatchObject({
            out: -1,
            kept: !moves(c) || expect.any(Boolean),
          });
    },
  );
  test("どの機体の主射も、ステップしながら出て、続けて押した次の主射も出る", () => {
    for (const c of cards.filter(
      (q) => q.key === "main" && (q.def as ActionDef).move === "free" && !lasts(q),
    )) {
      const { out } = run(c, room(c), "5*3");
      const r = solo(MACHINES[c.machine]!.id);
      const f = r.w.fighters[0]!;
      r.play([`${ready(f, c)} 5*${firesAt(c.def as ActionDef) - 7} ${step} 6A*3 5*50`]);
      const seen = r.log.filter((e) => e.a === 0 && ["charge", "step"].includes(e.t));
      expect([c.id, seen.map((e) => e.t)]).toEqual([c.id, ["charge", "step", "charge"]]);
      expect(r.log.find((e) => e.a === 0 && e.t === "shoot")!.f, c.id).toBe(out);
    }
  });
});

describe("斬って止まっている間に押した操作", () => {
  const then = (lever: string, stage: number, script: string): string[] => {
    const r = rig([MACHINES.findIndex((m) => m.id === "halyard"), null, 0, null], { dist: 14 });
    const f = r.w.fighters[0]!;
    for (let i = 0; i < 200 && !(f.hitstop && f.meleeStage === stage); i++)
      r.play([i < 4 ? `${lever}B` : stage && i % 8 < 4 ? "5B" : "5"]);
    const from = r.log.length;
    r.play([script]);
    expect(f.hitstop).toBeGreaterThan(0);
    r.play([], f.hitstop + 14);
    return deeds(r, from);
  };
  test("ステップに続けて押した格闘は、次の段にならず、ステップの後に最初から出る", () => {
    expect(then("6", 0, "6 5 6 6B")).toEqual(["step", "halyard.s"]);
  });
  test("ダッシュに続けて押した射撃は、ダッシュの後に出る", () => {
    expect(then("5", 2, "5C 5 5C 5A 5")).toEqual(["dash", "halyard.main"]);
  });
  test("ジャンプと重ねて押す武装は、ジャンプを挟まずに出る", () => {
    expect(then("5", 2, "5C 5CB 5")).toEqual(then("5", 2, "5 5Z 5"));
  });
});

describe("1段で終わる格闘に続けて押した格闘", () => {
  const LUNGE = "8C 8 8C 8*8 8B";
  const { buffer } = SYSTEM.input;
  const names = MACHINES.map((m) => [m.name, m.id] as const);
  const single = names.filter(
    ([, id]) => MACHINES.find((m) => m.id === id)!.melee.d.stages.length === 1,
  );
  const swung = (id: string, dist: number, y = 0): Rig => {
    const r = rig([MACHINES.findIndex((m) => m.id === id), null, 0, null], { dist });
    if (y) Object.assign(r.w.fighters[0]!, { y, grounded: 0 });
    r.play([LUNGE]);
    for (let i = 0; i < 60 && r.w.fighters[0]!.meleePhase === 0; i++) r.play(["5"]);
    expect(r.w.fighters[0]!.meleeKey).toBe("d");
    return r;
  };
  test.each(single)(
    "%s: 当たる前に押しても、押したときのレバーのまま、当たったあとに出る",
    (_, id) => {
      const r = swung(id, 60);
      r.play(["6 6B 6 5*80"]);
      expect(
        r.w.fighters[0]!.hitsLanded + r.log.filter((e) => e.t === "hit" && e.a === 2).length,
      ).toBeGreaterThan(0);
      expect(deeds(r, 0).slice(-2)).toEqual([`${id}.d`, `${id}.s`]);
    },
  );
  test.each(names)(
    "%s: 宙で空振りすれば続かない。終わり際に押した分は、終わった瞬間に最初から出る",
    (_, id) => {
      const r = swung(id, 400, 80);
      const f = r.w.fighters[0]!;
      const { total } = MACHINES[f.machine]!.melee.d.stages[0]!;
      const rest = (): number => total - f.moveFrame;
      r.play([`6 6B 6 5*${rest() - buffer - 6}`]);
      expect(deeds(r, 0).slice(-1)).toEqual([`${id}.d`]);
      r.play([`6*${rest() - buffer + 2} 6B 6*${buffer + 2}`]);
      expect(deeds(r, 0).slice(-1)).toEqual([`${id}.s`]);
    },
  );
});

describe("2つの同時押し", () => {
  const out = (id: string, script: string): string => {
    const r = loaded(id);
    const f = r.w.fighters[0]!;
    r.play([script]);
    return f.action?.id ?? f.meleeKey;
  };
  test.each([
    ["5A", "5AB", "sub"],
    ["5B", "5AB", "sub"],
    ["5A", "5AC", "spshot"],
    ["5C", "5AC", "spshot"],
    ["5B", "5BC", "spmelee"],
    ["5C", "5BC", "spmelee"],
  ])("%s が3コマ早くても、%s は %s になる", (one, two, key) => {
    for (const late of [1, 2, 3])
      expect(out("halyard", `${one}*${late} ${two}*3`)).toBe(`halyard.${key}`);
  });
  test("それより遅れた2つ目は、先に出た動作を消さない", () => {
    expect(out("halyard", "5A*4 5AB*3")).toBe("halyard.main");
    expect(out("halyard", "5B*4 5AB*3")).toBe("n");
  });
});

describe("覚醒の3つ同時押し", () => {
  const out = (
    script: string,
    was: { ex?: number; burstLeft?: number; superUsed?: number } = {},
  ): string[] => {
    const r = solo("halyard");
    Object.assign(r.w.fighters[0]!, { ex: 100, ...was });
    r.play([`${script} 5*4`]);
    return r.log
      .filter((e) => e.a === 0 && ["burst", "super", "charge"].includes(e.t))
      .map((e) => (e.t === "charge" ? e.s : e.t));
  };
  const spread = (n: number, order = "CBA"): string => {
    const [a, b] = [Math.ceil(n / 2), Math.floor(n / 2)];
    return `5${order[0]}*${a} 5${order.slice(0, 2)}*${b} 5${order}`;
  };
  const sub = out("5S", { ex: 0 });
  test("使えるときは、どの順で押しても、決めた長さのずれまで読む", () => {
    const { burst, chord } = SYSTEM.input;
    expect(burst).toBeGreaterThan(chord);
    for (const order of ["CBA", "ACB", "BAC"]) {
      expect(out(spread(burst, order)), order).toContain("burst");
      expect(out(spread(burst + 1, order)), order).not.toContain("burst");
      expect(out(spread(burst, order), { ex: 0, burstLeft: 600 }), order).toContain("super");
    }
  });
  test("使えないときは、ジャンプのすぐあとの射撃と格闘の同時押しを、サブ射撃として読む", () => {
    expect(out(spread(5), { ex: 49 })).toContain(sub[0]);
    expect(out(spread(5), { ex: 0, burstLeft: 600, superUsed: 1 })).toContain(sub[0]);
  });
  test("ダッシュのすぐあとの同時押しは、使えるときもサブ射撃になる", () => {
    expect(out("5C 5 5C*2 5CAB")).toEqual(sub);
  });
});

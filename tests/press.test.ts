import { describe, expect, test } from "vitest";
import { CARDS, MACHINES, SYSTEM, type ActionDef } from "../src/tuning.ts";
import { type Rig, ST, ready, rig } from "./drive.ts";

const solo = (id: string): Rig => rig([MACHINES.findIndex((m) => m.id === id), null, 0, null], { dist: 120 });
const card = (id: string) => {
  const c = CARDS.get(id)!;
  return { c, slot: c.slot, def: c.def as ActionDef };
};

const deeds = (r: Rig, from: number): string[] =>
  r.log.slice(from).filter((e) => e.a === 0 && ["step", "dash", "jump", "charge"].includes(e.t)).map((e) => (e.t === "charge" ? e.s : e.t));

describe("弾倉", () => {
  const { slot, def } = card("halyard.main");
  const { max, reload } = def.ammo!;
  test("弾は撃った瞬間に減る。撃つ前にダッシュで中断すれば減らない", () => {
    const left = (after: number): number[] => {
      const r = solo("halyard");
      r.play([`A 5*${after} 8C 8 8C 8*30`]);
      return [r.w.fighters[0]!.ammo[slot]!, r.log.filter((e) => e.t === "shoot").length];
    };
    expect(left(def.start - 6)).toEqual([max, 0]);
    expect(left(def.start)).toEqual([max - 1, 1]);
  });
  test("動きで始まる技の弾は、動き出した時に減る", () => {
    const { c, slot: at, def: { glide, start, ammo } } = card("cutwater.spmelee");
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
    const { c, slot: at, def: { total } } = card("halyard.spshot");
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
    expect(f.act).toBeNull();
    expect(f.loading).toBe(long.slot + 1);
    expect(r.log.filter((e) => e.t === "shoot")).toHaveLength(1);
    r.play([], long.def.ammo!.reload);
    expect(f.ammo[long.slot]).toBe(long.def.ammo!.max);
  });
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
    const r = solo("halyard");
    r.play(["5C*9 5*8"]);
    const f = r.w.fighters[0]!;
    while (f.st !== ST.land) {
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
    expect(f.st).toBe(ST.land);
    while (f.st === ST.land) r.play(["5"]);
    const seen: number[] = [];
    r.play([], 5, () => f.st !== seen.at(-1) && seen.push(f.st));
    return seen;
  };
  test("どれだけ早く押しても、解けた瞬間に出る", () => {
    expect(SYSTEM.landing.base).toBeGreaterThan(SYSTEM.input.buffer + 6);
    const first = (script: string): number => after(down(), script)[0]!;
    expect(["5", "6 5 6", "5C 5 5C", "5C", "5Z"].map(first)).toEqual([ST.ground, ST.step, ST.dash, ST.rise, ST.act]);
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
  test("着地する前に押して出なかったダッシュは、着地してから押した攻撃を止めない", () => {
    const r = down("5C 5 5C 5");
    const from = r.log.length;
    after(r, "5A 5*12");
    expect(deeds(r, from)).toEqual(["halyard.main"]);
  });
});

describe("斬って止まっている間に押した操作", () => {
  const then = (lever: string, stage: number, script: string): string[] => {
    const r = rig([MACHINES.findIndex((m) => m.id === "halyard"), null, 0, null], { dist: 14 });
    const f = r.w.fighters[0]!;
    for (let i = 0; i < 200 && !(f.stop && f.mStage === stage); i++) r.play([i < 4 ? `${lever}B` : stage && i % 8 < 4 ? "5B" : "5"]);
    const from = r.log.length;
    r.play([script]);
    expect(f.stop).toBeGreaterThan(0);
    r.play([], 14);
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

describe("2つの同時押し", () => {
  const out = (id: string, script: string): string => {
    const r = solo(id);
    const f = r.w.fighters[0]!;
    r.play([script]);
    return f.act?.id ?? f.mk;
  };
  test.each([["5A", "5AB", "sub"], ["5B", "5AB", "sub"], ["5A", "5AC", "spshot"], ["5C", "5AC", "spshot"], ["5B", "5BC", "spmelee"], ["5C", "5BC", "spmelee"]])("%s が3コマ早くても、%s は %s になる", (one, two, key) => {
    for (const late of [1, 2, 3]) expect(out("halyard", `${one}*${late} ${two}*3`)).toBe(`halyard.${key}`);
  });
  test("それより遅れた2つ目は、先に出た動作を消さない", () => {
    expect(out("halyard", "5A*4 5AB*3")).toBe("halyard.main");
    expect(out("halyard", "5B*4 5AB*3")).toBe("n");
  });
});

describe("覚醒の3つ同時押し", () => {
  const out = (script: string, was: { ex?: number; burstLeft?: number; superUsed?: number } = {}): string[] => {
    const r = solo("halyard");
    Object.assign(r.w.fighters[0]!, { ex: 100, ...was });
    r.play([`${script} 5*4`]);
    return r.log.filter((e) => e.a === 0 && ["burst", "super", "charge"].includes(e.t)).map((e) => (e.t === "charge" ? e.s : e.t));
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

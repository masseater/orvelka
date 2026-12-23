import { describe, expect, test } from "vitest";
import { CARDS, MACHINES, SYSTEM, actionsOf, machineIndex, type ActionDef, type MoveCard, type MoveKey, type When } from "../src/tuning.ts";
import { ST, type Fighter } from "../src/sim/state.ts";
import { type Rig, rig } from "./drive.ts";

const KEY: Record<string, string> = { main: "A", sub: "S", spShot: "X", spMelee: "Z", melee: "B", super: "E" };
const LEAN: Record<string, string> = { fore: "8", side: "6", back: "2", n: "5", f: "8", s: "6", b: "2" };
const cards = [...CARDS.values()];
const own = (m: number): MoveCard[] => cards.filter((c) => c.machine === m);
const act = (c: MoveCard): ActionDef => c.def as ActionDef;
const charged = (c: MoveCard): boolean => c.weapon === "chargeShot" || c.weapon === "chargeMelee";

function ready(r: Rig, c: MoveCard, slot = 0): string {
  const f = r.w.fighters.find((q) => q.slot === slot)!;
  f.ammo = f.ammo.map(() => 9);
  if (c.mode > 0) f.mode = c.mode;
  if (c.weapon === "super") f.burstLeft = 900;
  if (charged(c)) {
    const need = MACHINES[c.machine]!.charge;
    if (c.weapon === "chargeShot") f.input.shotHold = need.shot;
    else f.input.meleeHold = need.melee;
    return c.weapon === "chargeShot" ? "A 5" : "B 5";
  }
  const [head, lean] = c.key.split(".");
  return `${lean ? LEAN[lean] : "5"}${KEY[head!]}`;
}

function trial(c: MoveCard, dist: number, foe = "5"): { hits: number; r: Rig } {
  const r = rig([c.machine, null, 0, null], { dist });
  r.play([ready(r, c), undefined, foe], 250);
  return { hits: r.log.filter((e) => e.t === "hit" && e.b === 0).length, r };
}

const steps = (when: When, from: MoveCard): number => {
  const a = act(from);
  if (typeof when === "number") return when;
  if (when === "last") return Math.max(a.start, ...(a.spawns ?? []).map((s) => s.at));
  return a.spawns?.[0]?.at ?? a.start;
};

describe("定義のつじつま", () => {
  test("技の名札は重ならず、レバー技は親の名前に向きを足したもの", () => {
    const ids = MACHINES.flatMap((m) => [...actionsOf(m).flatMap((a) => (a ? [a.id] : [])), ...Object.values(m.melee).map((d) => d.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of cards) {
      expect(c.id.startsWith(`${MACHINES[c.machine]!.id}.`), c.id).toBe(true);
      const lean = c.weapon === "melee" ? "" : c.key.split(".")[1];
      if (lean) expect(c.id.endsWith(`.${lean}`), c.id).toBe(true);
    }
  });
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s のキャンセル表は、実在する技だけを指す", (_, i) => {
    const keys = new Set(own(i).flatMap((c) => [c.key as string, c.key.split(".")[0]!]));
    for (const [from, , to] of MACHINES[i]!.routes) for (const k of [from, ...to]) expect(k === "step" || k === "jump" || keys.has(k), `${from} > ${k}`).toBe(true);
  });
  test("得意と苦手は、相手の側から見ても同じ", () => {
    for (const m of MACHINES) {
      for (const k of m.character.beats) expect(MACHINES[machineIndex(k)]!.character.fears, `${m.id} beats ${k}`).toContain(m.id);
      for (const k of m.character.fears) expect(MACHINES[machineIndex(k)]!.character.beats, `${m.id} fears ${k}`).toContain(m.id);
      expect(m.character.beats.length, m.id).toBeGreaterThan(0);
      expect(m.character.fears.length, m.id).toBeGreaterThan(0);
    }
  });
  test("人の言葉で書いた特性は、数値と食い違わない", () => {
    const by = (f: (m: (typeof MACHINES)[number]) => number): string[] => [...MACHINES].sort((p, q) => f(q) - f(p)).map((m) => m.id);
    const reach = (m: (typeof MACHINES)[number]): number => Math.max(...Object.values(m.melee).flatMap((d) => d.stages.map((s) => s.reach)));
    expect(by((m) => m.lock)[0]).toBe("bollard");
    expect(by((m) => m.lock).at(-1)).toBe("fid");
    expect(by((m) => m.hp).at(-1)).toBe("limpet");
    expect(by((m) => m.hop.glide * m.hop.keep)[0]).toBe("fid");
    expect(by(reach)[0]).toBe("harpoon");
    expect(MACHINES.filter((m) => m.cost === 2500).sort((p, q) => p.hp - q.hp)[0]!.id).toBe("sextant");
    expect(by((m) => m.routes.reduce((n, [from, when, to]) => n + (from.startsWith("melee") && when === "hit" ? to.length : 0), 0))[0]).toBe("cutwater");
  });
  test("どの技にも、CPU が選ぶための使いどころがある", () => {
    for (const c of cards) if (!["melee", "counter", "super"].includes(c.weapon)) expect(act(c).use, c.id).toBeDefined();
  });
});

describe("攻撃は当たる", () => {
  const attacks = cards.filter((c) => {
    if (c.weapon === "melee" || c.weapon === "counter" || c.weapon === "super") return false;
    const a = act(c);
    if (a.use!.for === "setup" || a.use!.for === "cover" || a.use!.for === "flee") return false;
    return a.blow !== undefined || a.assist?.some((s) => s.blow ?? s.spawns) || a.spawns?.some((s) => s.shot.dmg > 0 || s.shot.child);
  });
  test.each(attacks.map((c) => [c.id, c] as const))("%s は、使いどころの距離で立っている相手に当たる", (_, c) => {
    const [near, far] = act(c).use!.at;
    const limit = Math.min(far, MACHINES[c.machine]!.lock - 6);
    for (const k of [0.3, 0.55, 0.8]) expect(trial(c, near + (limit - near) * k).hits, `${Math.round(near + (limit - near) * k)}m`).toBeGreaterThan(0);
  });
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s の足が止まらない主射は、横へダッシュし続ける相手には当たらず、着地には当たる", (_, i) => {
    const c = own(i).find((q) => q.key === "main")!;
    expect(trial(c, 110, "6C 6 6C*230").hits).toBe(0);
  });
});

describe("キャンセル表のとおりに動く", () => {
  const rows = MACHINES.flatMap((m, i) => m.routes.flatMap(([from, when, to, mode]) => {
    const froms = own(i).filter((c) => (c.key === from || c.key.split(".")[0] === from) && c.weapon !== "melee" && (mode === undefined || c.mode < 0 || c.mode === mode));
    return froms.flatMap((c) => to.filter((k) => k !== "jump").map((k) => [c, when, k, mode ?? Math.max(0, c.mode)] as const));
  }));
  const target = (m: number, key: MoveKey | "step", mode: number): MoveCard | undefined => own(m).find((c) => (key === "melee" ? c.key === "melee.n" : c.key === key) && (c.mode < 0 || c.mode === mode));
  const run = (from: MoveCard, key: MoveKey | "step", mode: number, wait: number): string => {
    const r = rig([from.machine, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    f.y = 60;
    f.grounded = 0;
    f.st = ST.fall;
    const start = ready(r, from);
    f.mode = mode;
    r.play([`${start} 5*${Math.max(0, wait - 1)}`]);
    const held = f.mode;
    if (key === "step") r.play(["6 5 6"]);
    else {
      const to = target(from.machine, key, held) ?? target(from.machine, key, 1 - held)!;
      const lean = key.split(".")[1];
      r.play([key === "melee" ? "B" : `${lean ? LEAN[lean] : "5"}${KEY[key.split(".")[0]!]}`], 1);
      return r.log.some((e) => e.t === "cancel" && e.s === to.id) ? "out" : "held";
    }
    return r.log.some((e) => e.t === "step") ? "out" : "held";
  };
  test.each(rows.map(([c, when, k, mode]) => [`${c.id} > ${k}`, c, when, k, mode] as const))("%s", (_, c, when, k, mode) => {
    const at = when === "start" ? 1 : steps(when, c);
    expect(run(c, k as MoveKey, mode, at + 1)).toBe("out");
  });
  test("表にないつなぎは出ない", () => {
    const r = rig([machineIndex("bollard"), null, 0, null], { dist: 90 });
    r.play(["S 5*20 A 5*2"]);
    expect(r.log.some((e) => e.t === "cancel")).toBe(false);
    expect(r.w.fighters[0]!.act?.id).toBe("bollard.sub");
  });
  test("格闘が当たったあと、レバーを入れて押すと表の派生へ変わる。空振りなら変わらない", () => {
    const m = machineIndex("cutwater");
    const go = (dist: number): string => {
      const r = rig([m, null, 0, null], { dist });
      let seen = "";
      r.play(["B 5*14 8B 5*20"], 0, (w) => (seen += w.fighters[0]!.mk));
      return seen.includes("nf") ? "f" : "n";
    };
    expect(go(16)).toBe("f");
    expect(go(400)).toBe("n");
  });
  test("FID は、格闘が当たればジャンプで抜けられる", () => {
    const go = (m: string): number => {
      const r = rig([machineIndex(m), null, 0, null], { dist: 16 });
      r.play(["B 5*16 C*4"]);
      return r.w.fighters[0]!.st;
    };
    expect(go("fid")).toBe(ST.rise);
    expect(go("halyard")).toBe(ST.act);
  });
});

export const fallsOf = (m: number, mode = 0): string[] => {
  const free = new Set(own(m).filter((c) => act(c).move === "free" && (c.mode < 0 || c.mode === mode)).map((c) => c.key as string));
  return own(m).filter((c) => act(c).move === "stop" && c.weapon !== "melee" && c.weapon !== "counter" && (c.mode < 0 || c.mode === mode)).flatMap((c) =>
    MACHINES[m]!.routes.filter(([from, when, , k]) => when !== "never" && (from === c.key || from === c.key.split(".")[0]) && (k === undefined || k === mode)).flatMap(([, , to]) => to.filter((k) => free.has(k)).map((k) => `${c.key}>${k}`)));
};

describe("落ちる手", () => {
  test("BOLLARD と LIMPET には一つもなく、KEDGE は投錨のあいだだけない", () => {
    const none = MACHINES.filter((_, i) => fallsOf(i).length === 0).map((m) => m.id);
    expect(none.sort()).toEqual(["bollard", "limpet"]);
    expect(fallsOf(machineIndex("kedge"), 1)).toEqual([]);
  });
});

describe("チャージショットで打ち切る", () => {
  const shooters = MACHINES.map((m, i) => [m.name, i] as const);
  const cut = (m: number, key: string, wait: number, prep?: (f: Fighter) => void): boolean => {
    const r = rig([m, null, 0, null], { dist: key.startsWith("melee") ? 20 : 90 });
    const f = r.w.fighters[0]!;
    const c = own(m).find((q) => q.key === key)!;
    const cs = own(m).find((q) => q.key === "chargeShot")!;
    r.play([`${ready(r, c)} 5*${wait}`]);
    prep?.(f);
    const before = f.st;
    r.play([ready(r, cs)], 1);
    return r.log.some((e) => e.t === "cancel" && e.v === 1 && e.s === cs.id) || (before !== ST.act && f.act?.id === cs.id);
  };
  test.each(shooters)("%s は、射撃、特殊、格闘の途中を、撃つ前からでも打ち切れる", (_, m) => {
    const rule = { ...SYSTEM.charge.cuts, ...MACHINES[m]!.actions.chargeShot.cuts };
    for (const key of ["main", "sub", "spShot", "spMelee", "melee.n"]) {
      const banned = rule[key as MoveKey] === "never" || rule[key.split(".")[0] as MoveKey] === "never";
      expect(cut(m, key, 3), key).toBe(!banned);
    }
  });
  test("覚醒技、盾、着地の隙は打ち切れない", () => {
    const m = machineIndex("halyard");
    expect(cut(m, "super", 6)).toBe(false);
    for (const st of [ST.land, ST.guard]) {
      const r = rig([m, null, 0, null], { dist: 90 });
      const f = r.w.fighters[0]!;
      f.st = st;
      f.sd = 40;
      const cs = own(m).find((q) => q.key === "chargeShot")!;
      r.play([ready(r, cs)], 1);
      expect(f.st).toBe(st);
    }
  });
  test("飛び起きを打ち切ると、起き上がりの無敵が短くなる", () => {
    const m = machineIndex("halyard");
    const r = rig([m, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    f.st = ST.down;
    f.yellow = 1;
    r.play(["5*45 C 5*6"]);
    expect(f.st).toBe(ST.getUp);
    r.play([ready(r, own(m).find((q) => q.key === "chargeShot")!)], 1);
    expect(f.act?.id).toBe("halyard.cs");
    expect(f.inv).toBeLessThanOrEqual(SYSTEM.react.wakeInvincibleAttack);
  });
  test("溜めは、離しても少しずつ減るだけ。盾のあいだは進まない", () => {
    const r = rig([0, null, 0, null], { dist: 90 });
    const f = r.w.fighters[0]!;
    r.play(["A*61 5*5"]);
    expect(f.input.shotHold).toBe(61 - 5 * SYSTEM.charge.drain);
    r.play(["A*45 5"], 1);
    expect(f.act?.id).toBe("halyard.cs");
    const g = rig([0, null, 0, null], { dist: 90 });
    g.play(["A*40 2A 8A*20"]);
    expect(g.w.fighters[0]!.st).toBe(ST.guard);
    expect(g.w.fighters[0]!.input.shotHold).toBeLessThan(45);
  });
  test("打ち切って撃った弾に、つなぎの減衰はかからない", () => {
    const hit = (script: string): number => {
      const r = rig([0, null, 0, null], { dist: 90 });
      r.w.fighters[0]!.input.shotHold = 90;
      r.play([script], 60);
      return r.log.find((e) => e.t === "hit" && e.s === "halyard.cs")!.v;
    };
    expect(hit("A 5")).toBe(hit("A SA 5"));
  });
});

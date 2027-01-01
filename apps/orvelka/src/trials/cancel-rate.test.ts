import { describe, expect, test } from "vite-plus/test";
import { meleeOf, type Fighter } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  type MachineSpec,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";
import { inRow, parse, press, ready, rig } from "./drive.ts";

const CUT = SYSTEM.damage.cancelRate;
const DASH = "8C 8 8C 8 8 8";
const card = (id: string): MoveCard => CARDS.get(id)!;
const cardAt = (machine: number, key: string): MoveCard | undefined =>
  [...CARDS.values()].find(
    (c) =>
      c.machine === machine &&
      c.key === (key === "melee" ? "melee.n" : key) &&
      !c.fly &&
      c.mode <= 0,
  );
const current = (f: Fighter): string => (f.action ?? meleeOf(f))?.id ?? "";

function withRate<T>(m: MachineSpec, from: MoveCard, to: MoveCard, rate: number, run: () => T): T {
  const { rates } = m;
  m.rates = [[from.key as MoveKey, to.key as MoveKey, rate]];
  try {
    return run();
  } finally {
    if (rates) m.rates = rates;
    else delete m.rates;
  }
}

function chain(from: MoveCard, to: MoveCard, by = "") {
  const r = rig([from.machine, null, 0, null], { dist: 24 });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  foe.hp = foe.hpMax = 99999;
  const words = parse(ready(me, from));
  const out = { canceled: false, rate: 0, dealt: 0 };
  let dashed = !by;
  for (let t = 0; t < 400; t++) {
    me.ammo = me.ammo.map((n) => Math.max(n, 3));
    me.boost = SYSTEM.boostMax;
    if (!dashed && r.w.events.some((e) => e.t === "shoot")) {
      dashed = true;
      words.splice(0, Infinity, ...parse(by), ...parse(ready(me, to)));
    } else if (dashed && !out.rate && !words.length && current(me) === from.def.id)
      words.push(...parse(`${ready(me, to)} 5`));
    r.step([words.shift() ?? parse("5")[0]!]);
    if (!out.rate && current(me) === to.def.id) {
      out.rate = me.cancelRate;
      out.canceled = r.w.events.some((e) => e.t === "cancel");
      Object.assign(foe, { correction: 0, comboDamage: 0, downValue: 0 });
      r.w.shots = [];
      r.w.assists = [];
      continue;
    }
    const hit = out.rate && r.w.events.find((e) => e.t === "hit" && e.s === to.def.id);
    if (hit) return { ...out, dealt: hit.v };
  }
  return out;
}

function lowers(from: MoveCard, to: MoveCard): number {
  const cut = chain(from, to);
  if (!cut.canceled) return 0;
  const label = `${from.def.id} ${to.def.id}`;
  const full = withRate(MACHINES[from.machine]!, from, to, 1, () => chain(from, to));
  expect([cut.rate, full.rate], label).toEqual([CUT, 1]);
  expect(Math.abs(cut.dealt - full.dealt * CUT), label).toBeLessThanOrEqual(1);
  return full.dealt;
}

describe("キャンセル補正", () => {
  test.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s がキャンセルして出した武装は、射撃でも格闘でも、一律で威力が下がる",
    (_, i) => {
      const pairs = MACHINES[i]!.routes.flatMap(([from, when, list]) =>
        when === "never" ? [] : list.map((to) => [cardAt(i, from), cardAt(i, to)] as const),
      );
      const dealt = pairs.map(([from, to]) => (from && to && from !== to ? lowers(from, to) : 0));
      expect(Math.max(...dealt)).toBeGreaterThan(0);
    },
  );
  test.each([
    ["呼び出した僚機", "cutwater.sub", "cutwater.spshot.side"],
    ["チャージの割り込み", "cutwater.sub", "cutwater.cs"],
    ["突進", "davit.sub", "davit.spmelee"],
  ])("%sの威力も下がる", (_, from, to) => {
    expect(lowers(card(from), card(to))).toBeGreaterThan(0);
  });
  test("つなぎごとに書いた倍率が、一律の倍率より優先される", () => {
    const [main, sub, ally] = ["main", "sub", "spshot.side"].map((k) => card(`cutwater.${k}`));
    const m = MACHINES[sub!.machine]!;
    expect(withRate(m, sub!, ally!, 0.5, () => chain(sub!, ally!)).rate).toBe(0.5);
    expect(withRate(m, main!, ally!, 0.5, () => chain(sub!, ally!)).rate).toBe(CUT);
  });
  test("BD を挟んでつないだ武装には掛からない", () => {
    const got = chain(card("cutwater.sub"), card("cutwater.main"), DASH);
    expect(got).toMatchObject({ canceled: false, rate: 1 });
  });
  test("キャンセルを重ねても、1回分だけ掛かる", () => {
    const r = rig([card("cutwater.sub").machine, null, 0, null]);
    const me = r.w.fighters[0]!;
    const rates = new Map<string, number>();
    r.play([`${press("sub")} ${"6X 6 ".repeat(20)}${"5A 5 ".repeat(40)}`], 0, () => {
      me.ammo = me.ammo.map((n) => Math.max(n, 3));
      me.boost = SYSTEM.boostMax;
      if (me.action && !rates.has(me.action.id)) rates.set(me.action.id, me.cancelRate);
    });
    expect(Object.fromEntries(rates)).toEqual({
      "cutwater.sub": 1,
      "cutwater.spshot.side": CUT,
      "cutwater.main": CUT,
    });
  });
  test("同じ武装を続けて撃つ間は掛からない", () => {
    const undo = inRow("halyard.main", 3);
    const r = rig([card("halyard.main").machine, null, 0, null]);
    const me = r.w.fighters[0]!;
    const row: number[] = [];
    r.play(["5A 5 ".repeat(40)], 0, () => {
      row[me.timesInRow] = me.cancelRate;
    });
    undo();
    expect(row.slice(1, 4)).toEqual([1, 1, 1]);
  });
});

import { describe, expect, test } from "vite-plus/test";
import { signSvg } from "#/lettering/index.ts";
import { ST, bySlot } from "#/sim/index.ts";
import { close, ready, rig } from "#/trials/index.ts";
import {
  CARDS,
  MACHINES,
  SHAPED,
  actionsOf,
  isMelee,
  variantsOf,
  type ActionDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { formsOf, linesOf, stockOf, type Item } from "./stock.ts";

const LASTS = new Set(["mine", "wall", "drone", "fog", "pool"]);
const lasting = (c: MoveCard): boolean => {
  if (isMelee(c.def) || c.weapon === "super" || c.weapon === "counter") return false;
  return (
    !!c.def.assist ||
    !!c.def.mode?.frames ||
    !!c.def.spawns?.some((s) => LASTS.has(s.shot.kind) && s.shot.life >= 60)
  );
};
const sorted = <T>(list: readonly T[]): T[] =>
  list.toSorted((a, b) => (a < b ? -1 : a > b ? 1 : 0));

describe.each(MACHINES.map((m, i) => [m.name, i] as const))("%s の武装欄", (_, machine) => {
  const m = MACHINES[machine]!;
  const seat = (dist = 110) => {
    const r = rig([machine, null, machine ? 0 : 6, null], { dist });
    return { r, f: bySlot(r.w, 0)! };
  };

  test.each([
    ...m.modes.map((q, i) => [q.name, i, false] as const),
    ...(m.morph ? [[m.morph.name, 0, true] as const] : []),
  ])("%s のとき、使える武装と全部の弾倉とレバー技が、一度ずつ出る", (_name, mode, fly) => {
    const lines = linesOf(machine, mode, fly);
    const a = m.actions;
    const wing = fly ? m.morph!.arms : {};
    const now = [
      ...SHAPED.map((k) => wing[k] ?? a[k][mode] ?? a[k][0]),
      a.chargeShot,
      a.chargeMelee,
    ].filter((q): q is ActionDef => q !== undefined);
    expect(lines.map((l) => l.act.id)).toEqual(now.map((q) => q.id));
    const kept = actionsOf(m).flatMap((q, i) => (q?.ammo ? [i] : []));
    expect(
      sorted(lines.flatMap((l) => [l.slot, ...l.tabs.map((t) => t.slot)]).filter((i) => i >= 0)),
    ).toEqual(sorted(kept));
    for (const l of lines)
      expect(
        sorted([
          ...l.levers,
          ...l.tabs.flatMap((t) => (t.lever && t.mode === undefined ? [t.lever] : [])),
        ]),
        l.act.id,
      ).toEqual(sorted(variantsOf(l.act).map(([k]) => k)));
  });

  test("溜めは、弾があってもなくても溜まり具合が出る", () => {
    const { r, f } = seat();
    const by = (key: string): Item | undefined => stockOf(r.w, f).find((q) => q.line.key === key);
    for (const [key, hold, need] of [
      ["chargeShot", "shotHold", m.charge.shot],
      ["chargeMelee", "meleeHold", m.charge.melee],
    ] as const) {
      if (!m.actions[key]) continue;
      f.input[hold] = need / 2;
      expect(by(key)!.hold).toBeCloseTo(0.5);
      f.input[hold] = need;
      expect(by(key)!.hold).toBe(1);
    }
  });

  test("撃てば残りの弾が減り、待てば戻る途中が出る", () => {
    for (const l of linesOf(machine, 0)) {
      if (l.slot < 0) continue;
      const { r, f } = seat();
      if (l.act.ammo!.mode === "land") Object.assign(f, { y: 90, grounded: 0, state: ST.fall });
      const c = CARDS.get(l.act.id)!;
      const script = ready(f, c);
      f.ammo = actionsOf(m).map((q) => q?.ammo?.max ?? 0);
      r.play([script], l.act.start + 20);
      f.mode = 0;
      const now = stockOf(r.w, f).find((q) => q.line.key === l.key)!;
      expect(now.load!.count, l.act.id).toBeLessThan(l.act.ammo!.max);
      expect(now.load!.part, l.act.id).toBeLessThan(1);
    }
  });

  test.each(
    [...CARDS.values()]
      .filter((c) => c.machine === machine && lasting(c))
      .map((c) => [(c.def as ActionDef).label, c] as const),
  )("%s は、続いている間の残り時間が減っていくのが見える", (_name, c) => {
    const { r, f } = seat(close(c) ? 20 : 110);
    const seen: number[] = [];
    r.play([ready(f, c)], 120, (w) => {
      const q = stockOf(w, f).find((i) => i.out.length && i.line.kin.has(c.id));
      if (q) seen.push(q.out[0]!);
    });
    expect(seen.length).toBeGreaterThan(8);
    expect(seen.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(seen.at(-1)!).toBeLessThan(seen[0]!);
  });

  test("同時に並ぶ武装は、どれも違う絵になる", () => {
    const looks = [
      ...m.modes.map((_q, i) => [i, false] as const),
      ...(m.morph ? [[0, true] as const] : []),
    ];
    for (const [mode, fly] of looks) {
      const acts = linesOf(machine, mode, fly).flatMap((l) => [l.act, ...l.tabs.map((t) => t.act)]);
      const drawn = new Map([...new Set(acts)].map((a) => [a.id, signSvg(a)]));
      const twins = [...drawn].filter(([id, svg]) =>
        [...drawn].some(([q, s]) => q !== id && s === svg),
      );
      expect(twins.map(([id]) => id)).toEqual([]);
    }
  });

  test("形が2つ以上あれば、名前といまの形が出る", () => {
    const { f } = seat();
    const names = (fly: boolean): string[] => {
      f.state = fly ? ST.morph : ST.ground;
      return formsOf(f)
        .filter((s) => s.on)
        .map((s) => s.name);
    };
    const boat = m.morph ? [m.morph.name] : [];
    if (m.modes.length < 2) {
      expect([names(false), names(true)]).toEqual(m.morph ? [["人型"], boat] : [[], []]);
      return;
    }
    const wound = m.modes.findIndex(
      (_q, i) => i > 0 && [m.actions.main, m.actions.sub].flat().some((a) => a.mode?.wind === i),
    );
    m.modes.forEach((q, i) => {
      f.mode = i;
      const now = i === 0 && wound > 0 ? [] : [q.name];
      expect(names(false).slice(-1)).toEqual(now);
      expect(names(true)).toEqual([...names(false), ...boat]);
      expect(names(false).length).toBe(wound > 0 && i <= wound ? i : 1);
    });
  });
});

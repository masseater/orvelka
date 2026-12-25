import { describe, expect, it } from "vite-plus/test";
import { shotsOf, weigh, type Blow } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  derived,
  isMelee,
  machineIndex,
  type ActionDef,
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, rig } from "./drive.ts";

const mashed = (machine: number, first: string): Blow[] => {
  const r = rig([machine, null, 0, null], { dist: 24 });
  const felt: Blow[] = [];
  r.play([`${first}*2 5*4 ${"5B*2 5*4 ".repeat(40)}`], 0, (w) =>
    felt.push(...w.events.filter((e) => e.t === "hit" && e.b === 0).map((e) => weigh(w, e))),
  );
  return felt;
};
const strung = (machine: number, first: string): Blow[] => {
  const felt = mashed(machine, first);
  return felt.slice(0, felt.findIndex((b) => b.heft === "heavy") + 1);
};
const flurried = ({ machine, mode, id: source }: MoveCard): Blow[] => {
  const r = rig([machine, null, 0, null], { dist: 24 });
  r.w.fighters[0]!.mode = Math.max(0, mode);
  const felt: Blow[] = [];
  let fallen = false;
  r.play([`5B*2 5*4 ${"8B*2 8*4 ".repeat(50)}`], 0, (w) => {
    if (!fallen)
      felt.push(
        ...w.events
          .filter((e) => e.t === "hit" && e.b === 0 && e.s === source)
          .map((e) => weigh(w, e)),
      );
    fallen ||= w.events.some((e) => e.t === "forced");
  });
  return felt;
};
const [LONG, SHORT] = [(n: number): boolean => n > 1, (n: number): boolean => n === 1].map((fits) =>
  MACHINES.flatMap(({ id, melee: { n } }, i) =>
    isMelee(n) && fits(n.stages.length) ? [[id, i] as const] : [],
  ),
);
const crashing = [...CARDS.values()]
  .filter((c) => !derived(c) && c.weapon !== "counter" && !isMelee(c.def) && c.def.blow)
  .map((c) => [c.id, c] as const);
const barrages = [...CARDS.values()]
  .filter(({ weapon, def }) => weapon === "super" && !isMelee(def) && !def.blow)
  .map((c) => [c.id, c, Math.max(...shotsOf(c.def).map((s) => s.dmg))] as const)
  .filter(([, , most]) => most > 100);
const barraged = ({ machine, id: source }: MoveCard): Blow[] => {
  const r = rig([machine, null, 0, null], { dist: 60 });
  const [me, foe] = r.w.fighters;
  Object.assign(me!, { burstLeft: 900, superUsed: 0 });
  Object.assign(foe!, { hp: 9999, hpMax: 9999 });
  const felt: Blow[] = [];
  r.play(["5E*4 5*300"], 0, (w) =>
    felt.push(...w.events.filter((e) => e.t === "hit" && e.s === source).map((e) => weigh(w, e))),
  );
  return felt;
};
const landed = (source: string, v: number, corr: number, combo = v): Blow => {
  const { w } = rig([0, null, 0, null]);
  const foe = w.fighters[1]!;
  Object.assign(foe, { correction: corr, comboDamage: combo });
  return weigh(w, { t: "hit", a: foe.slot, b: 0, x: 0, y: 0, z: 0, v, s: source });
};

describe("当たりの重さ", () => {
  it.each(LONG!)(
    "%s の連続格闘は、補正で減っても、途中が軽く、締めの一撃がいちばん重い",
    (_, machine) => {
      const { n } = MACHINES[machine]!.melee;
      const felt = strung(machine, "5B").filter((b) => !b.shot);
      expect(isMelee(n) && felt.length).toBe(isMelee(n) && n.stages.length);
      expect(felt.map((b) => b.heft)).toEqual(
        felt.map((_b, i) => (i === felt.length - 1 ? "heavy" : i ? "light" : "plain")),
      );
      expect(felt.at(-1)!.might).toBe(Math.max(...felt.map((b) => b.might)));
      expect(felt.map((b) => b.climb)).toEqual(felt.map((_b, i) => i));
    },
  );
  it.each(SHORT!)("%s の1段だけの格闘は、続けて当てても、毎回同じ重さで数える", (_, machine) => {
    const felt = mashed(machine, "5B").filter((b) => !b.shot && b.climb === 0);
    expect(felt.length).toBeGreaterThan(1);
    expect(new Set(felt.map((b) => `${b.heft} ${b.might}`)).size).toBe(1);
    expect(felt.map((b) => b.heft)).not.toContain("heavy");
  });
  it.each([...CARDS.values()].filter((c) => c.key === "melee.rush").map((c) => [c.id, c] as const))(
    "%s は、斬っても撃っても、締めの一撃をいちばん重く数える",
    (_, c) => {
      const felt = flurried(c);
      expect(felt.length).toBeGreaterThan(3);
      expect(felt.at(-1)).toMatchObject({
        heft: "heavy",
        might: Math.max(...felt.map((b) => b.might)),
      });
    },
  );
  it.each(crashing)("%s は、風切りの知らせに、当たり始めるまでのコマ数を書く", (id, c) => {
    const { start, hits = 1, every = 0 } = (c.def as ActionDef).blow!;
    const r = rig([c.machine, null, 0, null], { dist: 300 });
    const f = r.w.fighters[0]!;
    const lands: number[] = [];
    r.play([enter(f, c)], 200, (w) =>
      lands.push(
        ...w.events.flatMap((e) => (e.t === "swing" && e.s === id ? [f.moveFrame + e.v] : [])),
      ),
    );
    expect(lands).toEqual(Array.from({ length: hits }, (_, k) => start + k * every));
  });
  it.each(crashing)(
    "%s は、覚醒で出が早くなっても、風切りの知らせから書いたコマ数で当たり始める",
    (id, c) => {
      const { start } = (c.def as ActionDef).blow!;
      const r = rig([c.machine, null, 0, null], { dist: 300 });
      const f = r.w.fighters[0]!;
      f.burstLeft = 999;
      const [told, came]: number[][] = [[], []];
      let n = 0;
      r.play([enter(f, c)], 200, (w) => {
        n++;
        for (const e of w.events) if (e.t === "swing" && e.s === id) told!.push(n + e.v);
        if (f.action?.id === id && f.moveFrame >= start) came!.push(n);
      });
      expect(told![0]).toBe(came![0]);
    },
  );
  it.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s の連続格闘は、どの段も、始まった時に、当たり始めるまでのコマ数を知らせる",
    (_, machine) => {
      const r = rig([machine, null, 0, null], { dist: 24 });
      const f = r.w.fighters[0]!;
      const { n } = MACHINES[machine]!.melee;
      const told: [stage: number, lands: number][] = [];
      r.play([`5B*2 5*4 ${"5B*2 5*4 ".repeat(20)}`], 0, (w) =>
        told.push(
          ...w.events.flatMap((e): [number, number][] =>
            e.t === "swing" && e.a === 0 && e.s === n.id ? [[f.meleeStage, f.moveFrame + e.v]] : [],
          ),
        ),
      );
      const stages = isMelee(n)
        ? n.stages.flatMap((s, i): [number, number][] => (s.reach ? [[i, s.start]] : []))
        : [];
      expect(told.slice(0, stages.length)).toEqual(stages);
    },
  );
  it("何度も当たる段は、最後に当たった分だけを重く数える", () => {
    const felt = mashed(machineIndex("kedge"), "6B").slice(0, 3);
    expect(felt.map((b) => b.heft)).toEqual(["light", "light", "plain"]);
  });
  it("格闘の途中に出す弾は、格闘の一撃ではなく、弾の威力で数える", () => {
    const shots = strung(machineIndex("semaphore"), "5B").filter((b) => b.shot);
    expect(new Set(shots.map((b) => b.heft))).toEqual(new Set(["light"]));
  });
  it("連続技の途中に当てた射撃を、補正で小さく数えない", () => {
    expect(landed("halyard.shot", 42, 0.9)).toMatchObject({ might: 105, climb: 0, heft: "heavy" });
    expect(landed("halyard.spmelee", 22, 0.15).heft).toBe("light");
  });
  it("連続技の合計が350を超えて、威力が4分の1になった弾を、小さく数えない", () => {
    expect(landed("capstan.super", 16, 0.66, 373)).toMatchObject({ might: 140, heft: "heavy" });
    expect(landed("capstan.super", 19, 0.56, 357)).toMatchObject({ might: 70, heft: "plain" });
  });
  it.each(barrages)("%s は、途中の弾を軽く、締めの一撃をいちばん重く数える", (_, c, last) => {
    const felt = barraged(c);
    expect(felt.at(-1)).toMatchObject({ might: last, heft: "heavy" });
    expect(felt.filter((b) => b.heft === "heavy" && b.might < last)).toEqual([]);
  });
});

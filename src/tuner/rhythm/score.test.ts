import { afterEach, describe, expect, it } from "vite-plus/test";
import { NEUTRAL, bySlot, replot, spec, stepWorld } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, type MeleeDef, type MoveCard } from "#/tuning/index.ts";
import { STYLES, beatOf, fit, gapsOf, scoreOf, tune, type Beat } from "./score.ts";

const MASH = " 5B 5*8".repeat(60);
const strings = MACHINES.flatMap((_, machine) =>
  [...CARDS.values()].filter(
    (c) =>
      c.machine === machine &&
      ["melee.n", "melee.f", "melee.s", "melee.d"].includes(c.key) &&
      isMelee(c.def) &&
      !c.def.stages.some((s) => s.spawns?.length),
  ),
).map((c) => ({ id: c.id, card: c, def: c.def as MeleeDef }));

function contacts({ card, def }: { card: MoveCard; def: MeleeDef }): number[] {
  const { w } = rig([card.machine, null, card.machine ? 0 : 6], { dist: 36 });
  const [me, foe] = [bySlot(w, 0)!, bySlot(w, 2)!];
  const got: number[] = [];
  let at = -1;
  for (const word of parse(`5*12 ${enter(me, card)}${def.auto ? "" : ` 5*7${MASH}`} 5*200`)) {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    foe.hp = foe.hpMax;
    if (me.meleePhase !== 1 || `${spec(me).id}.${me.meleeKey}` !== card.id) {
      if (at >= 0) return got;
      continue;
    }
    at++;
    if (w.events.some((e) => e.t === "hit" && e.a === foe.slot && e.s === card.id)) got.push(at);
  }
  return got;
}

describe("時間軸に描く当たりの時刻は、試合で当たる時刻と同じ", () => {
  it.each(strings)("$id", (c) => {
    const told = scoreOf(c.def.stages).bars.flatMap((b) => b.strikes.map((s) => s.at));
    expect(contacts(c)).toEqual(told);
  });
});

describe("時間軸で変えた値", () => {
  const { card, def } = strings.find((c) => c.id === "halyard.n")!;
  const game = structuredClone(def.stages);
  const put = (beat: (i: number, last: boolean, was: Beat) => Beat): void =>
    def.stages.forEach((s, i) => tune(s, beat(i, i === def.stages.length - 1, beatOf(s))));
  afterEach(() => {
    def.stages.forEach((s, i) => Object.assign(s, { freeze: undefined }, structuredClone(game[i])));
    replot(def);
  });

  it.each(STYLES)("$name の型を当てはめると、試合もその間で当たる", (style) => {
    put((i, last, was) => {
      const told = { ...was, ...style.beat(i, last) };
      for (const d of ["start", "stop", "freeze", "leave", "rest"] as const)
        told[d] = fit(def.stages[i]!, d, told[d]);
      return told;
    });
    replot(def);
    const score = scoreOf(def.stages);
    const got = contacts({ card, def });
    expect(got).toEqual(score.bars.flatMap((b) => b.strikes.map((s) => s.at)));
    expect(got.slice(1).map((v, i) => v - got[i]!)).toEqual(gapsOf(score));
  });

  it("踏み込みの道のりより短い溜めにはしない", () => {
    const stage = CARDS.get("cutwater.d")!.def as MeleeDef;
    const s = stage.stages[0]!;
    const run = Math.max(0, ...(s.path?.keys ?? []).map(([at]) => -at));
    expect(fit(s, "start", 0)).toBeGreaterThan(run);
  });
});

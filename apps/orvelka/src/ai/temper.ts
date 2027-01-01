import { spec, ST, type Fighter } from "#/sim/index.ts";
import type { Foe, Opening, Own, Sight } from "./eye.ts";
import type { Kit } from "./kit.ts";

export interface Temper {
  boldness: number;
  patience: number;
  repeats: number;
}

export interface Manner {
  since: number;
  state: Foe["state"];
  coveredAt: number;
  flight: number;
  landsBare: number;
}

const LANDS_BARE_AT_FIRST = 0.4;
const COVERS_LANDING: ReadonlySet<number> = new Set([ST.step, ST.stepEnd, ST.act, ST.guard]);
const AFLOAT: ReadonlySet<number> = new Set([
  ST.rise,
  ST.fall,
  ST.dash,
  ST.dashEnd,
  ST.step,
  ST.stepEnd,
  ST.act,
  ST.morph,
]);

const stranger = (foe: Foe): Manner => ({
  since: foe.since,
  state: foe.state,
  coveredAt: -999,
  flight: 0,
  landsBare: LANDS_BARE_AT_FIRST,
});

export function drawTemper(random: () => number): Temper {
  return {
    boldness: 0.6 + random() * 0.8,
    patience: 0.6 + random() * 0.8,
    repeats: 0.3 + random() * 0.7,
  };
}

export function watchManners(kit: Kit, frame: number, seen: Sight): void {
  const { manners } = kit.mind;
  const W = kit.weights.habit;
  for (const foe of seen.foes) {
    const was = manners.get(foe.slot) ?? stranger(foe);
    if (was.since === foe.since && manners.has(foe.slot)) continue;
    const coveredAt = COVERS_LANDING.has(foe.state) ? frame : was.coveredAt;
    const landed = foe.state === ST.land && was.state !== ST.land;
    const bare = frame - coveredAt > W.coversLandingWithin ? 1 : 0;
    manners.set(foe.slot, {
      since: foe.since,
      state: foe.state,
      coveredAt,
      flight: was.flight + (AFLOAT.has(foe.state) && !AFLOAT.has(was.state) ? 1 : 0),
      landsBare: was.landsBare + (landed ? (bare - was.landsBare) * W.remembersLanding : 0),
    });
  }
}

export function driftFocus(kit: Kit): void {
  const { mind, skill } = kit;
  const W = kit.weights.attention;
  if (mind.focusLeft > 0) return;
  const u = kit.random();
  mind.lapse = Math.min(1, u * u * (W.lapsesAtLeast + W.lapsesPerWaver * skill.wavers));
  mind.focusLeft = W.focusLasts + Math.floor(kit.random() * W.focusLastsSpread);
}

export function feelPressure(kit: Kit, me: Fighter, own: Own): void {
  const W = kit.weights.panic;
  const onTheBrink = own.gauge <= spec(me).cost && me.hp < me.hpMax * W.brinkBelowHp;
  kit.mind.pressure = Math.max(kit.panic, onTheBrink ? W.onTheBrink : 0);
}

export function blameHabit(kit: Kit, frame: number): void {
  const { mind, skill } = kit;
  if (
    frame - mind.steppedAt < kit.weights.habit.blamesStepWithin &&
    kit.random() < skill.learnsHabits
  )
    mind.favouriteSide = mind.favouriteSide > 0 ? -1 : 1;
}

export const flightOf = (kit: Kit, foe: Foe): string =>
  `${foe.slot}.${kit.mind.manners.get(foe.slot)?.flight ?? 0}`;

export function catchesLandingOf(kit: Kit, foe: Foe): number {
  const { skill } = kit;
  const bare = kit.mind.manners.get(foe.slot)?.landsBare ?? LANDS_BARE_AT_FIRST;
  const familiarity = (bare - LANDS_BARE_AT_FIRST) / (1 - LANDS_BARE_AT_FIRST);
  return (
    skill.catchesLandings *
    (1 + skill.learnsHabits * familiarity) *
    (1 - kit.mind.lapse * kit.weights.attention.lapseMisses)
  );
}

export const letsLandingPass = (kit: Kit, foe: Foe): boolean =>
  kit.decides(`let land ${flightOf(kit, foe)}`, kit.weights.attention.letsLandingPass);

export function guessLanding(kit: Kit, foe: Foe, opening: Opening | null): Opening | null {
  if (!opening?.isLanding) return opening;
  const off = Math.round(
    kit.misreads(`landing ${flightOf(kit, foe)}`, kit.skill.misjudgesLandingBy),
  );
  return opening.to + off > 0
    ? { from: Math.max(0, opening.from + off), to: opening.to + off, isLanding: true }
    : null;
}

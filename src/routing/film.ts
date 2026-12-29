import { isReacting, type Fighter } from "#/sim/index.ts";
import { phaseOf, type Phase } from "#/training/index.meter.ts";
import { ruleOf, type Rule } from "./change.ts";
import type { Card } from "./plan.ts";
import { playOut, type Beat, type Dodge, type Run, type Scene } from "./play.ts";

export interface Film extends Run {
  name: string;
  scene: Scene;
  rule: Rule | null;
  phases: Phase[];
  light: Phase[];
  shaken: boolean[];
  missed: Run["marks"];
}

const SHOT = 4;
const lightOf = ({ action, moveFrame }: Fighter): Phase =>
  !action || action.move !== "free"
    ? "free"
    : moveFrame < action.start
      ? "start"
      : moveFrame < action.start + SHOT
        ? "active"
        : "end";

export function filmOf(
  name: string,
  scene: Scene,
  rule: Rule | null,
  given?: readonly number[],
): Film {
  const phases: Phase[] = [];
  const light: Phase[] = [];
  const shaken: boolean[] = [];
  const run = playOut(scene, rule, given, ({ fighters: [me, foe] }) => {
    phases.push(phaseOf(me!));
    light.push(lightOf(me!));
    shaken.push(isReacting(foe!));
  });
  return { ...run, name, scene, rule, phases, light, shaken, missed: [] };
}

function lacking(film: Film, full: Film): Film {
  const left = film.marks.map((m) => m.what);
  const missed = full.marks.filter(({ what }) => {
    const at = left.indexOf(what);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return { ...film, missed };
}

const BRIDGE = 6;
const viaDash = ([first, next, ...rest]: readonly Beat[], on: "fire" | "last"): Beat[] => [
  first!,
  { do: "dash", on },
  { ...next!, on: BRIDGE },
  ...rest,
];

export interface Films {
  now: Film;
  dash: Film | null;
  plan: Film;
}

export function filmsOf(card: Card, dodge?: Dodge, rate?: number): Films {
  const { from, to, changes } = card;
  const scene: Scene = { ...card.scene, ...(dodge && { dodge }) };
  const rates = rate === undefined ? [] : ([[from, to, rate]] as const);
  const rule = changes.length || rates.length ? ruleOf(scene.machine, changes, rates) : null;
  if (card.sort !== "add") {
    const now = filmOf("前", scene, null);
    return { now, dash: null, plan: lacking(filmOf("今", scene, rule, now.words), now) };
  }
  const plan = filmOf("今", scene, rule);
  const last = card.changes.some((c) => c.when === "last");
  return {
    plan,
    now: lacking(filmOf("前", scene, null, plan.words), plan),
    dash: filmOf(
      "前、BD を挟む",
      { ...scene, beats: viaDash(scene.beats, last ? "last" : "fire") },
      null,
    ),
  };
}

const [TAIL, LEAST] = [24, 80];
export const lengthOf = (films: readonly Film[]): number => {
  const ends = films.flatMap((f) => [
    f.free,
    f.land,
    f.hits.at(-1)?.at ?? 0,
    f.marks.at(-1)?.at ?? 0,
  ]);
  const most = Math.min(...films.map((f) => f.phases.length));
  return Math.min(most, Math.max(LEAST, ...ends) + TAIL);
};

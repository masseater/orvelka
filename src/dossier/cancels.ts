import { cutAt, linksFrom, opensAt, seam, strikesAt, type Link } from "#/links.ts";
import {
  CARDS,
  MACHINES,
  derived,
  isMelee,
  type Escape,
  type MoveCard,
  type When,
} from "#/tuning/index.ts";

export type Way = Escape | "dash";

export interface Cancel {
  term: "hit" | "last" | "close" | number | null;
  until: number;
  stages: readonly number[];
  forms: readonly number[];
  burst: boolean;
  falls: boolean;
}

export interface Cancels {
  into: ReadonlyMap<string, Cancel>;
  ways: ReadonlyMap<Way, Cancel>;
}

const ANYTIME: Cancel = {
  term: null,
  until: Infinity,
  stages: [],
  forms: [],
  burst: false,
  falls: false,
};

function termOf({ def }: MoveCard, when: When): Cancel["term"] {
  if (when === "hit") return "hit";
  if (when === "last") {
    if (isMelee(def) || opensAt(def, when) === Infinity) return "close";
    return opensAt(def, when) > opensAt(def, "fire") ? "last" : null;
  }
  if (when === "fire") return isMelee(def) ? null : (def.opens ?? null);
  return typeof when === "number" && when !== strikesAt(def) ? when : null;
}

const formsOf = ({ machine, mode }: MoveCard): number =>
  mode < 0 ? MACHINES[machine]!.modes.length : 1;

function told(from: MoveCard, link: Link, to?: MoveCard): Cancel {
  const { when, until, fork, exit, modes } = link;
  const held = to === undefined || to.mode < 0;
  return {
    term: termOf(from, when),
    until,
    stages: fork?.stages ?? [],
    forms: held && modes.length < formsOf(from) ? modes : [],
    burst: fork?.burst === true,
    falls: exit === "fall",
  };
}

const sooner = (a: Cancel | undefined, b: Cancel): Cancel =>
  a && (a.term === null || a.term === "hit" || b.term === "close") ? a : b;

const known = new Map<string, Cancels>();
export function cancelsOf(c: MoveCard): Cancels {
  const had = known.get(c.id);
  if (had) return had;
  const into = new Map<string, Cancel>();
  const ways = new Map<Way, Cancel>();
  const free = !c.fly && c.weapon !== "counter";
  if (free && !c.def.noDash) ways.set("dash", ANYTIME);
  if (c.weapon === "melee" && ways.size) ways.set("step", ANYTIME);
  for (const link of free ? linksFrom(c) : [])
    if (link.exit === "leave") {
      const way = link.to as Escape;
      if (way !== "morph" || MACHINES[c.machine]!.morph)
        ways.set(way, sooner(ways.get(way), told(c, link)));
    } else for (const to of link.into) into.set(to.id, sooner(into.get(to.id), told(c, link, to)));
  for (const to of free ? CARDS.values() : [])
    if (to.machine === c.machine && !to.fly && !derived(to) && to !== c) {
      const when = cutAt(to, c);
      if (when !== "never")
        into.set(to.id, { ...ANYTIME, term: termOf(c, when), falls: seam(c, to) === "fall" });
    }
  const made = { into, ways };
  known.set(c.id, made);
  return made;
}

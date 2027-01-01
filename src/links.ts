import { firesAt, isBlowOnly, opensFrom, meleeOf, type Fighter } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SHAPED,
  SYSTEM,
  derived,
  forksOf,
  formAfter,
  isMelee,
  namesOf,
  trunk,
  turnsOf,
  type ActionDef,
  type Branch,
  type CutKey,
  type Cuts,
  type Escape,
  type Fork,
  type MeleeDef,
  type MoveCard,
  type MoveKey,
  type When,
} from "#/tuning/index.ts";

export type Exit = "leave" | "enter" | "fall";

interface Span {
  when: When;
  until: number;
}

export interface Link extends Span {
  to: MoveKey | Escape;
  modes: readonly number[];
  exit: Exit | null;
  into: readonly MoveCard[];
  fork: Fork | null;
}

export interface Arm {
  key: string;
  fork: Branch | null;
  modes: readonly number[];
  cards: readonly MoveCard[];
  links: readonly Link[];
}

const ORDER: readonly string[] = [
  "main",
  "sub",
  "spShot",
  "spMelee",
  "chargeShot",
  "chargeMelee",
  "step",
  "jump",
  "morph",
  "melee",
];
const CALM: ReadonlySet<string> = new Set(["step", "jump", "morph"]);

const cardsOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && c.weapon !== "counter");
function holds({ machine, weapon, mode: own }: MoveCard, mode: number): boolean {
  const button = SHAPED.find((k) => k === weapon);
  const spare = button !== undefined && !MACHINES[machine]!.actions[button][mode];
  return own < 0 || own === (spare ? 0 : mode);
}
const strikes = (d: ActionDef | MeleeDef): boolean => isMelee(d) || d.weapon === "melee";
const lands = (d: ActionDef | MeleeDef): boolean => isMelee(d) || d.blow !== undefined;
const moveOf = (d: ActionDef | MeleeDef): ActionDef["move"] | null => (isMelee(d) ? null : d.move);
export const running = (f: Fighter): MoveCard | null =>
  CARDS.get((meleeOf(f) ?? f.action)?.id ?? "") ?? null;
export function seam(from: MoveCard, to: MoveCard): Exit | null {
  if (derived(to)) return strikes(to.def) && !strikes(from.def) ? "enter" : null;
  if (trunk(to.key) === "melee") return "enter";
  return from.weapon !== "melee" && moveOf(from.def) === "stop" && moveOf(to.def) === "free"
    ? "fall"
    : null;
}

export function opensAt(def: ActionDef | MeleeDef, when: When): number {
  if (when === "start") return 0;
  if (typeof when === "number") return when;
  if (when === "hit" || when === "never") return Infinity;
  if (isMelee(def)) return when === "fire" ? def.stages[0]!.start : Infinity;
  if (when === "last" && isBlowOnly(def)) return Infinity;
  return when === "fire"
    ? opensFrom(def)
    : Math.max(opensFrom(def), ...(def.spawns ?? []).map((s) => s.at));
}
export const strikesAt = (def: ActionDef | MeleeDef): number =>
  isMelee(def) ? def.stages[0]!.start : firesAt(def);

const turned = (def: ActionDef | MeleeDef, mode: number): number =>
  isMelee(def) ? mode : formAfter(def, mode);

function spanOf(
  def: ActionDef | MeleeDef,
  when: When,
  mode: number,
  only: number | undefined,
  until = Infinity,
): Span | null {
  const next = turned(def, mode);
  if (only === undefined || (only === mode && only === next)) return { when, until };
  const swap = next === mode ? Infinity : (def as ActionDef).start;
  const ahead = opensAt(def, when) < swap;
  if (only === next) return { when: ahead ? swap : when, until };
  return only === mode && ahead ? { when, until: Math.min(until, swap - 1) } : null;
}

function covers(def: ActionDef | MeleeDef, a: Span, b: Span): boolean {
  const at = opensAt(def, b.when);
  return (
    a.until >= b.until &&
    (a.when === b.when ||
      (a.when === "hit" && at === Infinity) ||
      opensAt(def, a.when) <= (at === Infinity ? opensAt(def, "fire") : at))
  );
}

function turnsAt({ def, machine, key }: MoveCard, mode: number, when: When): ReadonlySet<string> {
  const closing = isMelee(def) ? def.stages.length - 1 : 0;
  const stages = when === "last" ? [closing] : [...Array(closing || 1).keys()];
  return new Set(stages.flatMap((i) => turnsOf(machine, mode, key, i).map((k) => `melee.${k}`)));
}

function linksAt(c: MoveCard, mode: number): Link[] {
  const { def, machine } = c;
  const turning = (to: string): boolean => c.weapon === "melee" && trunk(to) === "melee";
  const hides = (to: string, a: Span, b: Span): boolean =>
    covers(def, a, b) &&
    (!turning(to) || [...turnsAt(c, mode, b.when)].every((k) => turnsAt(c, mode, a.when).has(k)));
  const slash = c.weapon !== "melee" && strikes(def) && !def.noDash;
  const spans = new Map<MoveKey | Escape, Span[]>(
    slash ? [["step", [{ when: "start", until: Infinity }]]] : [],
  );
  const shut = new Set<string>();
  for (const [from, when, list, only] of def.noDash ? [] : MACHINES[machine]!.routes) {
    const span =
      namesOf(c.key).includes(from) && (when !== "hit" || lands(def))
        ? spanOf(def, when, mode, only)
        : null;
    if (!span) continue;
    for (const to of list) {
      const known = spans.get(to) ?? [];
      if (when === "never") shut.add(to);
      else if (!known.some((k) => hides(to, k, span)))
        spans.set(to, [...known.filter((k) => !hides(to, span, k)), span]);
    }
  }
  const next = turned(def, mode);
  const swap = next === mode ? 0 : (def as ActionDef).start;
  const modes = [mode];
  const routes = [...spans].flatMap(([to, list]): Link[] => {
    const early = list.some((span) => opensAt(def, span.when) < swap);
    const all = CALM.has(to)
      ? []
      : cardsOf(machine).filter(
          (k) =>
            !derived(k) &&
            (holds(k, next) || (early && holds(k, mode))) &&
            namesOf(k.key).includes(to) &&
            !namesOf(k.key).some((q) => shut.has(q)),
        );
    const wide = trunk(to) === to ? [] : (spans.get(trunk(to) as MoveKey) ?? []);
    return list
      .filter((span) => !wide.some((k) => hides(to, k, span)))
      .flatMap((span): Link[] => {
        const into = turning(to) ? all.filter((k) => turnsAt(c, mode, span.when).has(k.key)) : all;
        if (CALM.has(to) ? shut.has(to) : !into.length) return [];
        const exit = CALM.has(to) ? "leave" : (into.map((k) => seam(c, k)).find(Boolean) ?? null);
        return [{ ...span, to, modes, exit, into, fork: null }];
      });
  });
  const forks = forksOf(machine, c.key).flatMap((fork): Link[] => {
    const into = CARDS.get(fork.to.id)!;
    const span = spanOf(def, fork.when ?? "hit", mode, fork.mode, fork.until);
    return span ? [{ ...span, to: fork.key, modes, exit: seam(c, into), into: [into], fork }] : [];
  });
  return [...forks, ...routes];
}

const sign = (l: Link): string => [l.to, l.when, l.until, l.exit, l.fork?.to.id].join();
const rank = (l: Link): number => ORDER.indexOf(trunk(l.fork ? l.fork.press : l.to));

function linksOf(key: string, cards: readonly MoveCard[], modes: readonly number[]): Link[] {
  const all = modes.flatMap((mode) =>
    cards.filter((c) => c.key === key && holds(c, mode)).flatMap((c) => linksAt(c, mode)),
  );
  return [...Map.groupBy(all, sign).values()]
    .map((same) => ({
      ...same[0]!,
      modes: same.flatMap((l) => l.modes),
      into: [...new Set(same.flatMap((l) => l.into))],
    }))
    .sort((a, b) => rank(a) - rank(b));
}

function arm(machine: number, key: string): Arm {
  const cards = cardsOf(machine).filter((c) => c.key === key);
  const modes = MACHINES[machine]!.modes.flatMap((_, m) =>
    cards.some((c) => holds(c, m)) ? [m] : [],
  );
  return {
    key,
    fork: derived(cards[0]!) ? cards[0]!.forks[0]! : null,
    modes,
    cards,
    links: linksOf(key, cards, modes),
  };
}

const pick = (machine: number, wanted: (c: MoveCard) => boolean): Arm[] =>
  [
    ...new Set(
      cardsOf(machine)
        .filter(wanted)
        .map((c) => c.key),
    ),
  ].map((k) => arm(machine, k));

export function armsOf(machine: number): Arm[] {
  const list = pick(machine, (c) => c.weapon !== "super" && trunk(c.key) !== "melee");
  const after = (a: Arm): Arm[] => [
    a,
    ...list.filter((b) => b.fork?.from[0] === a.key).flatMap(after),
  ];
  return list.filter((a) => !a.fork).flatMap(after);
}

const CHARGED: ReadonlySet<string> = new Set(["chargeShot", "chargeMelee"]);
export function cutAt(charge: MoveCard, { key, def }: MoveCard): When {
  if (!CHARGED.has(charge.weapon) || def.noDash) return "never";
  const rule: Cuts = { ...SYSTEM.charge.cuts, ...(charge.def as ActionDef).cuts };
  return (
    rule[key as CutKey] ??
    rule[trunk(key) as CutKey] ??
    rule[isMelee(def) ? "melee" : def.assist ? "assist" : def.weapon] ??
    "never"
  );
}

export function cutBars(c: MoveCard): MoveCard[] | null {
  return CHARGED.has(c.weapon)
    ? cardsOf(c.machine).filter((k) => !k.def.noDash && cutAt(c, k) === "never")
    : null;
}

export const linksFrom = (c: MoveCard): Link[] =>
  linksOf(
    c.key,
    [c],
    MACHINES[c.machine]!.modes.flatMap((_, m) => (holds(c, m) ? [m] : [])),
  );

export interface Kin {
  strings: readonly Arm[];
  links: readonly Link[];
}

export function kinsOf(machine: number): { kins: Kin[]; shared: Link[] } {
  const all = pick(machine, (c) => c.weapon === "melee");
  const mark = (l: Link, a?: Arm): string =>
    `${sign(l)}@${a ? l.modes.filter((m) => a.modes.includes(m)) : l.modes}`;
  const loose = all.filter((a) => !a.cards[0]!.def.noDash);
  const knows = ({ cards: [c], modes, links }: Arm, s: Link): boolean => {
    const { def } = c!;
    const shape = s.modes.filter((m) => modes.includes(m));
    return (
      !shape.length ||
      (isMelee(def) && def.auto && trunk(s.to) === "melee") ||
      links.some(
        (l) => !l.fork && l.to === s.to && `${l.modes}` === `${shape}` && covers(def, l, s),
      )
    );
  };
  const shared = [
    ...new Map(
      all
        .flatMap((a) => a.links)
        .filter((l) => !l.fork && loose.every((a) => knows(a, l)))
        .map((l) => [mark(l), l]),
    ).values(),
  ];
  const own = (a: Arm): Link[] =>
    a.links.filter((l) => !shared.some((s) => mark(s, a) === mark(l)));
  const kins = [
    ...Map.groupBy(all, (a) =>
      own(a)
        .map((l) => mark(l))
        .join(),
    ).values(),
  ].map((strings) => ({ strings, links: own(strings[0]!) }));
  return {
    shared,
    kins: kins
      .map((k) => (k.links.length ? k : { ...k, strings: k.strings.filter((a) => !a.fork) }))
      .filter((k) => k.strings.length),
  };
}

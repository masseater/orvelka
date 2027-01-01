import { BTN, ST, bySlot, type World } from "#/sim/index.ts";
import {
  Bout,
  HERO,
  land,
  primed,
  push,
  seek,
  setting,
  squirm,
  still,
  struck,
  tokensOf,
  type Casting,
  type Move,
  type Spot,
  type Taste,
  type Token,
} from "#/sparring/index.ts";
import {
  CARDS,
  MACHINES,
  derived,
  isMelee,
  trunk,
  type BurstId,
  type MoveCard,
} from "#/tuning/index.ts";
import { LEAD, armory, type Scene } from "./arms.ts";

export type Kind = "arm" | "craft" | "branch" | "combo" | "super";
export interface Cut extends Scene {
  kind: Kind;
  live: boolean;
}

const BRANCHES = 4;
const REACH = [26, 40, 55] as const;
const DUEL = [40, 55, 70] as const;
const RUNWAY = [100, 130, 160] as const;

const cardOf = (id: string): MoveCard => CARDS.get(id)!;
const strikes = ({ def }: MoveCard): boolean => isMelee(def) || def.weapon === "melee";
const cuts = (m: Move): boolean => strikes(cardOf(m.id));
const swings = (c: MoveCard): boolean => trunk(c.key) === "melee";
const cardsOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter((c) => c.machine === machine);

function root(cast: Casting, spot: Spot, apart: number, tune: (w: World) => void = () => {}): Bout {
  const w = setting(cast, spot, apart);
  tune(w);
  const b = new Bout(w, squirm);
  b.wait(LEAD);
  return b;
}

const tempo = (b: Bout, from: number): number =>
  b.dealt / (b.last - from + 60) + new Set(struck(b).map((m) => m.id)).size * 0.1;

function best(roots: readonly Bout[], taste: Taste): Bout | null {
  return (
    roots
      .flatMap((r) => {
        const b = seek(r, taste);
        return b ? [{ b, v: tempo(b, r.at) }] : [];
      })
      .sort((p, q) => q.v - p.v)[0]?.b ?? null
  );
}

function settle(b: Bout): Bout {
  const c = b.copy();
  const { at } = c;
  c.held = 0;
  c.until((q) => !q.hero.action && !q.hero.meleeKey && q.at > at + 24, 110);
  return c;
}

function cutOf(kind: Kind, b: Bout, shown: Set<string>, live = false): Cut {
  const heads = [...new Set(struck(b).map((m) => m.id))];
  for (const id of heads) shown.add(id);
  return { kind, live, bout: settle(b), press: b.moves[0]!.at, last: b.last, heads, exit: null };
}

function branches(cast: Casting, spot: Spot, shown: Set<string>): Cut[] {
  const own = cardsOf(cast.machines[HERO]).filter((c) => swings(c) && !c.fly);
  const out: Cut[] = [];
  const lost = new Set<string>();
  const fresh = (list: readonly MoveCard[]): MoveCard[] =>
    list.filter((c) => !shown.has(c.id) && !lost.has(c.id));
  while (out.length < BRANCHES) {
    const wanted =
      fresh(own.filter(derived))[0] ??
      (out.length < 2 ? fresh(own.filter((c) => !derived(c)))[0] : undefined);
    if (!wanted) break;
    const mode = wanted.forks[0]?.mode ?? 0;
    const b = best(
      REACH.map((d) =>
        root(cast, spot, d, (w) => {
          bySlot(w, HERO)!.mode = mode;
        }),
      ),
      {
        shown,
        first: (m) => swings(cardOf(m.id)),
        long: 90,
        deep: 4,
        fresh: 60,
        need: (q) =>
          struck(q).some((m) => m.id === wanted.id) &&
          struck(q)
            .slice(1)
            .every((m) => m.by === "fork" || m.by === "chain"),
        avoid: new Set(["step", "dash", "route"]),
      },
    );
    if (b) out.push(cutOf("branch", b, shown));
    else lost.add(wanted.id);
  }
  return out;
}

const bites = (b: Bout): boolean =>
  struck(b).some((m, i, all) => i > 0 && m.by === "route" && cuts(m) && !cuts(all[i - 1]!));

function combos(cast: Casting, spot: Spot, shown: Set<string>): Cut[] {
  const used = new Set<string>();
  const out: Cut[] = [];
  const add = (b: Bout | null, live = false): boolean => {
    if (!b) return false;
    out.push(cutOf("combo", b, shown, live));
    for (const m of struck(b)) used.add(m.id);
    return true;
  };
  const free = (mode: number): Bout[] =>
    DUEL.map((d) =>
      root(cast, spot, d, (w) => {
        bySlot(w, HERO)!.mode = mode;
      }),
    );
  const from = {
    shown,
    used,
    first: (m: Move) => !cuts(m),
    avoid: new Set(["step"] as const),
    long: 170,
  };
  add(
    MACHINES[cast.machines[HERO]]!.modes.reduce(
      (b: Bout | null, _, mode) => b ?? best(free(mode), { ...from, need: bites }),
      null,
    ) ?? best(free(0), { ...from, need: (b) => struck(b).some(cuts) }),
  );
  const near = REACH.map((d) => root(cast, spot, d));
  add(
    best(near, {
      shown,
      used,
      first: cuts,
      need: (b) => b.moves.some((m) => m.by === "step"),
      long: 190,
    }),
  );
  if (cardsOf(cast.machines[HERO]).some((c) => c.weapon === "chargeShot")) {
    const held = REACH.map((d) =>
      root({ ...cast, whole: true }, spot, d, (w) => {
        primed(w, "shot");
      }),
    );
    add(
      best(held, {
        shown,
        used,
        first: cuts,
        need: (b) => b.moves.some((m) => m.by === "cut"),
        long: 190,
      }),
      true,
    );
  }
  return out;
}

const orders = <T>(list: readonly T[]): T[][] =>
  list.length
    ? list.flatMap((q) => [[q], ...orders(list.filter((o) => o !== q)).map((o) => [q, ...o])])
    : [];

function craft(cast: Casting, spot: Spot, shown: Set<string>): Cut[] {
  const wings = cardsOf(cast.machines[HERO]).filter((c) => c.fly);
  if (!wings.length) return [];
  const ids = new Set(wings.map((c) => c.id));
  let top: { b: Bout; v: number } | null = null;
  for (const apart of RUNWAY) {
    const b = new Bout(setting(cast, spot, apart), still);
    b.wait(LEAD);
    b.wait(3, { btn: BTN.jump, x: 0, y: 0 });
    for (const [t, y] of [
      [1, 1],
      [1, 0],
      [9, 1],
    ] as const)
      b.wait(t, { btn: BTN.jump, x: 0, y });
    b.lean = 1;
    if (!b.until((q) => q.moves.length > 0, 12)) continue;
    for (const pause of [6, 16, 26]) {
      for (const order of orders(wings)) {
        const c = b.copy();
        c.wait(pause);
        for (const w of order) {
          if (c.hero.state !== ST.morph || !c.begin(push(trunk(w.key) as "main", "fore"), 60))
            break;
          if (isMelee(w.def) || w.def.weapon === "melee")
            c.until((q) => q.blows.some((k) => k.id === w.id), 60);
          else c.wait(16);
        }
        c.wait(30);
        const flown = new Set(
          struck(c)
            .filter((m) => ids.has(m.id))
            .map((m) => m.id),
        ).size;
        const v =
          flown * 30 +
          new Set(c.blows.map((k) => k.id)).size * 40 +
          Math.min(120, c.dealt) * 0.3 -
          Math.max(0, c.last - b.at - 90) * 0.8;
        if (flown && c.blows.length && (!top || v > top.v)) top = { b: c, v };
      }
    }
  }
  return top ? [cutOf("craft", top.b, shown)] : [];
}

function finale(cast: Casting, spot: Spot, shown: Set<string>): Cut[] {
  const machine = cast.machines[HERO];
  const wrath: Token = (b) => b.begin(push("super"), 30);
  const roots = DUEL.map((d) => {
    const b = root(cast, spot, d, (w) => {
      bySlot(w, HERO)!.ex = 100;
    });
    b.begin(push("super"), 30);
    b.until((q) => q.hero.state !== ST.burst, 90);
    return b;
  });
  const last = cardsOf(machine).find((c) => c.weapon === "super")!.id;
  const need = (b: Bout): boolean => b.blows.at(-1)?.id === last;
  const b =
    best(roots, { shown, need, tokens: [...tokensOf(machine), wrath], long: 130, deep: 5 }) ??
    roots.map((r) => land(r, wrath)).find((q) => q && need(q));
  return b ? [cutOf("super", b, shown)] : [];
}

export function castOf(hero: number, foe: number, stage: number, whole = false): Casting {
  const mate = [0, 1, 2].find((m) => m !== hero && m !== foe)!;
  const own = cardsOf(hero);
  const burst: BurstId = own.filter(strikes).length > own.length / 2 ? 0 : 1;
  return { stage, machines: [hero, mate, foe, mate], burst, whole };
}

export function screenplay(cast: Casting, [here, there]: readonly [Spot, Spot]): Cut[] {
  const shown = new Set<string>();
  const arms = armory(cast, here, shown).map((s): Cut => ({ ...s, kind: "arm", live: false }));
  return [
    ...arms,
    ...craft(cast, here, shown),
    ...branches(cast, there, shown),
    ...combos(cast, there, shown),
    ...finale(cast, there, shown),
  ];
}

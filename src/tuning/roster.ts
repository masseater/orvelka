import {
  ballast,
  bollard,
  capstan,
  cutwater,
  davit,
  fender,
  fid,
  foghorn,
  fresnel,
  halyard,
  harpoon,
  kedge,
  limpet,
  outrigger,
  semaphore,
  sextant,
  skipjack,
} from "#/tuning/machines/index.ts";
import {
  LEVERS,
  SHAPED,
  namesOf,
  trunk,
  type ActionDef,
  type Branch,
  type Lever,
  type MachineSpec,
  type MeleeDef,
  type MeleeKey,
  type MeleeStage,
  type MoveKey,
  type Weapon,
} from "./moves.ts";
import { SYSTEM } from "./rules.ts";

export const MACHINES: readonly MachineSpec[] = [
  halyard,
  cutwater,
  bollard,
  kedge,
  fresnel,
  fid,
  sextant,
  harpoon,
  fender,
  foghorn,
  limpet,
  semaphore,
  ballast,
  skipjack,
  outrigger,
  capstan,
  davit,
];

export interface Fork extends Branch {
  key: MoveKey;
}

export interface MoveCard {
  id: string;
  base: string;
  machine: number;
  weapon: Weapon | "melee" | "counter" | "branch";
  key: MoveKey | "counter";
  lever?: Lever;
  mode: number;
  fly: boolean;
  slot: number;
  def: ActionDef | MeleeDef;
  forks: Branch[];
}

const tip = (id: string): string => id.slice(id.lastIndexOf(".") + 1);
export const isMelee = (d: ActionDef | MeleeDef): d is MeleeDef => "stages" in d;
export function formAfter(a: ActionDef, form: number): number {
  const q = a.mode;
  if (q?.toggle) return form ? 0 : 1;
  if (q?.wind) return form < q.wind ? form + 1 : form;
  if (q?.release) return form > 0 ? q.release : form;
  return q?.set ?? form;
}
export const variantsOf = (a: ActionDef | undefined): [Lever, ActionDef][] =>
  LEVERS.flatMap((k): [Lever, ActionDef][] => (a?.lever?.[k] ? [[k, a.lever[k]]] : []));

const FIXED = (m: MachineSpec): (ActionDef | undefined)[] => {
  const a = m.actions;
  return [
    a.main[0],
    a.main[1],
    a.sub[0],
    a.sub[1],
    a.spShot[0],
    a.spMelee[0],
    a.chargeShot,
    a.chargeMelee,
  ];
};
const LISTS = new Map(
  MACHINES.map((m) => {
    const base = FIXED(m);
    const acts = (list: readonly (ActionDef | MeleeDef)[]): ActionDef[] =>
      list.filter((d): d is ActionDef => !isMelee(d));
    const rest = acts([
      ...m.actions.main.slice(2),
      ...m.actions.sub.slice(2),
      ...m.actions.spShot.slice(1),
      ...m.actions.spMelee.slice(1),
      ...Object.values(m.morph?.arms ?? {}),
      ...Object.values(m.melee),
    ]);
    const more = [
      ...[...base, ...rest].flatMap((a) => variantsOf(a).map(([, v]) => v)),
      ...rest,
      ...acts(m.branches.map((b) => b.to)),
    ].filter((a) => a.ammo);
    return [m.id, [...base, ...new Set(more)]];
  }),
);
export const actionsOf = (m: MachineSpec): (ActionDef | undefined)[] => LISTS.get(m.id)!;

export const CARDS: ReadonlyMap<string, MoveCard> = new Map(
  MACHINES.flatMap((m, machine) => {
    const list = actionsOf(m);
    const at = (id: string | undefined): number =>
      list.findIndex((q) => q !== undefined && q.id === id);
    const slotOf = (a: ActionDef): number => at(a.ammo ? a.id : (a.feed ?? a.id));
    const out: MoveCard[] = [];
    const put = (weapon: Weapon, a: ActionDef | undefined, mode = -1): void => {
      if (!a) return;
      const slot = slotOf(a);
      out.push({
        id: a.id,
        base: a.id,
        machine,
        weapon,
        key: weapon,
        mode,
        fly: false,
        slot,
        def: a,
        forks: [],
      });
      for (const [k, v] of variantsOf(a))
        out.push({
          id: v.id,
          base: a.id,
          machine,
          weapon,
          key: `${weapon}.${k}`,
          lever: k,
          mode,
          fly: false,
          slot: v.ammo || v.feed ? slotOf(v) : slot,
          def: v,
          forks: [],
        });
    };
    const a = m.actions;
    for (const k of SHAPED) a[k].forEach((q, i) => put(k, q, a[k].length > 1 ? i : -1));
    put("chargeShot", a.chargeShot);
    put("chargeMelee", a.chargeMelee);
    if (isMelee(a.super))
      out.push({
        id: a.super.id,
        base: a.super.id,
        machine,
        weapon: "super",
        key: "super",
        mode: -1,
        fly: false,
        slot: -1,
        def: a.super,
        forks: [],
      });
    else put("super", a.super);
    for (const d of [m.counterBack, m.counterShot])
      if (d)
        out.push({
          id: d.id,
          base: d.id,
          machine,
          weapon: "counter",
          key: "counter",
          mode: -1,
          fly: false,
          slot: -1,
          def: d,
          forks: [],
        });
    const strike = (name: string, d: ActionDef | MeleeDef, fly = false): void => {
      out.push({
        id: d.id,
        base: d.id,
        machine,
        weapon: "melee",
        key: `melee.${name}`,
        mode: -1,
        fly,
        slot: isMelee(d) ? -1 : slotOf(d),
        def: d,
        forks: [],
      });
    };
    for (const k of Object.keys(m.melee) as MeleeKey[]) strike(k, m.melee[k]);
    const { melee, ...arms } = m.morph?.arms ?? {};
    for (const [k, d] of Object.entries(arms) as [Weapon, ActionDef][]) {
      const like = out.find((c) => c.key === k)!;
      out.push({
        id: d.id,
        base: like.id,
        machine,
        weapon: k,
        key: `${k}.fly`,
        mode: -1,
        fly: true,
        slot: d.ammo || d.feed ? slotOf(d) : like.slot,
        def: d,
        forks: [],
      });
    }
    if (melee) strike("fly", melee, true);
    for (const b of m.branches) {
      const had = out.find((c) => c.id === b.to.id);
      if (had) {
        had.forks.push(b);
        continue;
      }
      const { to } = b;
      const rooted = { id: to.id, machine, mode: b.mode ?? -1, fly: false, def: to, forks: [b] };
      if (isMelee(to))
        out.push({ ...rooted, base: to.id, weapon: "melee", key: `melee.${tip(to.id)}`, slot: -1 });
      else {
        const like = out.find((c) => c.key === b.press && (c.mode < 0 || c.mode === (b.mode ?? 0)));
        out.push({
          ...rooted,
          base: like?.id ?? to.id,
          weapon: "branch",
          key: `${trunk(b.from[0]!)}.${tip(to.id)}` as MoveKey,
          slot: at(to.ammo ? to.id : to.feed),
        });
      }
    }
    return out.map((c): [string, MoveCard] => [c.id, c]);
  }),
);

export const derived = (c: MoveCard): boolean =>
  c.weapon === "branch" ||
  (c.weapon === "melee" && !c.fly && !(tip(c.key) in MACHINES[c.machine]!.melee));
export const finishes = (c: MoveCard): boolean => c.weapon === "branch" && trunk(c.key) === "melee";
export const bladed = (id: string): boolean => {
  const d = CARDS.get(id)?.def;
  return d !== undefined && (isMelee(d) || d.blow !== undefined);
};
export const unitsOf = (machine: number): string[] => [
  ...new Set(
    [...CARDS.values()].flatMap((c) =>
      c.machine === machine && !isMelee(c.def) ? (c.def.assist?.map((q) => q.unit) ?? []) : [],
    ),
  ),
];

const MELEES: readonly ReadonlyMap<string, MeleeDef>[] = MACHINES.map(
  (_, i) =>
    new Map(
      [...CARDS.values()].flatMap((c): [string, MeleeDef][] =>
        c.machine === i && isMelee(c.def) ? [[tip(c.key), c.def]] : [],
      ),
    ),
);
export const meleeBy = (machine: number, name: string): MeleeDef => MELEES[machine]!.get(name)!;

const FORKS: readonly ReadonlyMap<string, readonly Fork[]>[] = MACHINES.map((m) => {
  const all = m.branches.map((b): Fork => ({ ...b, key: CARDS.get(b.to.id)!.key as MoveKey }));
  return new Map(all.flatMap((b) => b.from).map((k) => [k, all.filter((b) => b.from.includes(k))]));
});
export const forksOf = (machine: number, key: string): readonly Fork[] =>
  FORKS[machine]!.get(key) ?? [];
const midway = (d: MeleeDef, stage: number): boolean =>
  d.stages.length === 1 || stage + 1 < d.stages.length;
export const forkAt = (d: MeleeDef, { stages }: Branch, stage: number): boolean =>
  stages?.includes(stage + 1) ?? midway(d, stage);

const TURNS: Partial<Record<MeleeKey, Lever>> = { f: "fore", s: "side", b: "back" };
export const stays = (
  d: MeleeDef | undefined,
  from: string,
  stage: number,
  to: MeleeKey,
): boolean => {
  if (d === undefined) return false;
  if (d.auto || d.noDash) return true;
  if (!midway(d, stage)) return false;
  return to === from || (d.stages.length > 1 && (to === "n" || (from === "d" && to === "f")));
};
const fells = (d: MeleeDef | undefined, stage: number): boolean =>
  d !== undefined &&
  stage + 1 === d.stages.length &&
  d.stages[stage]!.down >= SYSTEM.damage.downLimit;

export function turnsOf(machine: number, mode: number, key: string, stage: number): MeleeKey[] {
  const d = MELEES[machine]!.get(tip(key));
  if (fells(d, stage)) return [];
  const own = <T extends { mode?: number }>({ mode: only }: T): boolean =>
    only === undefined || only === mode;
  const taken = forksOf(machine, key).filter(
    (b) => b.press === "melee" && own(b) && (!d || forkAt(d, b, stage)),
  );
  const rows = MACHINES[machine]!.routes.filter(
    ([from, when, , only]) =>
      (from === key || from === "melee") &&
      own({ mode: only }) &&
      (when !== "last" || !d || stage + 1 === d.stages.length),
  );
  return (["n", "f", "s", "b"] as const).filter((k) => {
    const list = rows.filter(([, , to]) => to.includes("melee") || to.includes(`melee.${k}`));
    return (
      list.length > 0 &&
      list.every(([, when]) => when !== "never") &&
      !stays(d, tip(key), stage, k) &&
      !taken.some((b) => !b.lever || b.lever === TURNS[k])
    );
  });
}

export function fallsOf(machine: number, mode = 0): [MoveCard, MoveCard][] {
  const list = (move: "free" | "stop", at: number): MoveCard[] =>
    [...CARDS.values()].filter(
      (c) =>
        c.machine === machine &&
        !c.fly &&
        c.weapon !== "melee" &&
        c.weapon !== "counter" &&
        !finishes(c) &&
        (c.mode < 0 || c.mode === at) &&
        (c.def as ActionDef).move === move,
    );
  return list("stop", mode).flatMap((from) => {
    const next = formAfter(from.def as ActionDef, mode);
    const rows = MACHINES[machine]!.routes.filter(
      ([key, , , only]) => namesOf(from.key).includes(key) && (only === undefined || only === next),
    );
    return list("free", next)
      .filter((to) => {
        const whens = rows
          .filter(([, when, keys]) =>
            when === "never"
              ? keys.some((k) => namesOf(to.key).includes(k))
              : keys.includes(to.key as MoveKey),
          )
          .map(([, when]) => when);
        return (
          to.weapon !== "branch" &&
          whens.some((when) => when !== "never" && when !== "hit") &&
          !whens.includes("never")
        );
      })
      .map((to): [MoveCard, MoveCard] => [from, to]);
  });
}

export const HEAVY: Record<string, MeleeStage> = Object.fromEntries(
  [...CARDS.values()].flatMap((c): [string, MeleeStage][] =>
    "blow" in c.def && c.def.blow ? [[c.id, c.def.blow]] : [],
  ),
);

export const machineIndex = (id: string): number => MACHINES.findIndex((m) => m.id === id);

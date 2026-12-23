import { CMD, type ActionDef, type Branch, type Cmd, type Lever, type MachineSpec, type MeleeDef, type MeleeKey, type MeleeStage, type MoveKey, type Weapon } from "./moves.ts";
import { bollard } from "./machines/bollard.ts";
import { cutwater } from "./machines/cutwater.ts";
import { fender } from "./machines/fender.ts";
import { fid } from "./machines/fid.ts";
import { foghorn } from "./machines/foghorn.ts";
import { fresnel } from "./machines/fresnel.ts";
import { halyard } from "./machines/halyard.ts";
import { harpoon } from "./machines/harpoon.ts";
import { kedge } from "./machines/kedge.ts";
import { limpet } from "./machines/limpet.ts";
import { semaphore } from "./machines/semaphore.ts";
import { sextant } from "./machines/sextant.ts";

export const MACHINES: readonly MachineSpec[] = [halyard, cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore];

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
  slot: number;
  def: ActionDef | MeleeDef;
  forks: Branch[];
}

const WEAPONS: readonly [Weapon, Cmd][] = [
  ["main", CMD.main], ["sub", CMD.sub], ["spShot", CMD.spShot], ["spMelee", CMD.spMelee], ["chargeShot", CMD.chargeShot], ["chargeMelee", CMD.chargeMelee], ["super", CMD.burst],
];
export const COMMAND = Object.fromEntries(WEAPONS) as Record<Weapon, Cmd>;
export const LEVERS: readonly Lever[] = ["fore", "side", "back"];
export const trunk = (key: string): string => key.split(".")[0]!;
const tip = (id: string): string => id.slice(id.lastIndexOf(".") + 1);
export const isMelee = (d: ActionDef | MeleeDef): d is MeleeDef => "stages" in d;
export const variantsOf = (a: ActionDef | undefined): [Lever, ActionDef][] => LEVERS.flatMap((k): [Lever, ActionDef][] => (a?.lever?.[k] ? [[k, a.lever[k]]] : []));

const FIXED = (m: MachineSpec): (ActionDef | undefined)[] => {
  const a = m.actions;
  return [a.main[0], a.main[1], a.sub[0], a.sub[1], a.spShot, a.spMelee, a.chargeShot, a.chargeMelee];
};
const LISTS = new Map(MACHINES.map((m) => {
  const base = FIXED(m);
  const forks = m.branches.map((b) => b.to).filter((d): d is ActionDef => !isMelee(d));
  const more = [...base.flatMap((a) => variantsOf(a).map(([, v]) => v)), ...forks].filter((a) => a.ammo);
  return [m.id, [...base, ...new Set(more)]];
}));
export const actionsOf = (m: MachineSpec): (ActionDef | undefined)[] => LISTS.get(m.id)!;

export const CARDS: ReadonlyMap<string, MoveCard> = new Map(MACHINES.flatMap((m, machine) => {
  const list = actionsOf(m);
  const slotOf = (a: ActionDef): number => list.findIndex((q) => q?.id === a.id);
  const out: MoveCard[] = [];
  const put = (weapon: Weapon, a: ActionDef | undefined, mode = -1): void => {
    if (!a) return;
    out.push({ id: a.id, base: a.id, machine, weapon, key: weapon, mode, slot: slotOf(a), def: a, forks: [] });
    for (const [k, v] of variantsOf(a)) out.push({ id: v.id, base: a.id, machine, weapon, key: `${weapon}.${k}`, lever: k, mode, slot: v.ammo ? slotOf(v) : slotOf(a), def: v, forks: [] });
  };
  const a = m.actions;
  a.main.forEach((q, i) => put("main", q, a.main.length > 1 ? i : -1));
  a.sub.forEach((q, i) => put("sub", q, a.sub.length > 1 ? i : -1));
  put("spShot", a.spShot);
  put("spMelee", a.spMelee);
  put("chargeShot", a.chargeShot);
  put("chargeMelee", a.chargeMelee);
  put("super", a.super);
  if (m.counterBack) out.push({ id: m.counterBack.id, base: m.counterBack.id, machine, weapon: "counter", key: "counter", mode: -1, slot: -1, def: m.counterBack, forks: [] });
  for (const k of Object.keys(m.melee) as MeleeKey[]) out.push({ id: m.melee[k].id, base: m.melee[k].id, machine, weapon: "melee", key: `melee.${k}`, mode: -1, slot: -1, def: m.melee[k], forks: [] });
  for (const b of m.branches) {
    const had = out.find((c) => c.id === b.to.id);
    if (had) {
      had.forks.push(b);
      continue;
    }
    const { to } = b;
    const rooted = { id: to.id, machine, mode: b.mode ?? -1, def: to, forks: [b] };
    if (isMelee(to)) out.push({ ...rooted, base: to.id, weapon: "melee", key: `melee.${tip(to.id)}`, slot: -1 });
    else {
      const like = out.find((c) => c.key === b.press && (c.mode < 0 || c.mode === (b.mode ?? 0)));
      out.push({ ...rooted, base: like?.id ?? to.id, weapon: "branch", key: `${trunk(b.from[0]!)}.${tip(to.id)}` as MoveKey, slot: list.findIndex((q) => q !== undefined && q.id === (to.ammo ? to.id : to.feed)) });
    }
  }
  return out.map((c): [string, MoveCard] => [c.id, c]);
}));

export const derived = (c: MoveCard): boolean => c.weapon === "branch" || (c.weapon === "melee" && !(tip(c.key) in MACHINES[c.machine]!.melee));
export const bladed = (id: string): boolean => {
  const d = CARDS.get(id)?.def;
  return d !== undefined && (isMelee(d) || d.blow !== undefined);
};
export const unitsOf = (machine: number): string[] => [...new Set([...CARDS.values()].flatMap((c) => (c.machine === machine && !isMelee(c.def) ? (c.def.assist?.map((q) => q.unit) ?? []) : [])))];

const MELEES: readonly ReadonlyMap<string, MeleeDef>[] = MACHINES.map((_, i) =>
  new Map([...CARDS.values()].flatMap((c): [string, MeleeDef][] => (c.machine === i && isMelee(c.def) ? [[tip(c.key), c.def]] : []))));
export const meleeBy = (machine: number, name: string): MeleeDef => MELEES[machine]!.get(name)!;

const FORKS: readonly ReadonlyMap<string, readonly Fork[]>[] = MACHINES.map((m) => {
  const all = m.branches.map((b): Fork => ({ ...b, key: CARDS.get(b.to.id)!.key as MoveKey }));
  return new Map(all.flatMap((b) => b.from).map((k) => [k, all.filter((b) => b.from.includes(k))]));
});
export const forksOf = (machine: number, key: string): readonly Fork[] => FORKS[machine]!.get(key) ?? [];

export function fallsOf(machine: number, mode = 0): [MoveCard, MoveCard][] {
  const list = (move: "free" | "stop", at: number): MoveCard[] => [...CARDS.values()].filter((c) =>
    c.machine === machine && c.weapon !== "melee" && c.weapon !== "counter" && (c.mode < 0 || c.mode === at) && (c.def as ActionDef).move === move);
  return list("stop", mode).flatMap((from) => {
    const turn = (from.def as ActionDef).mode;
    const next = turn?.toggle ? 1 - mode : (turn?.set ?? mode);
    return list("free", next).filter((to) => to.weapon !== "branch" && MACHINES[machine]!.routes.some(([k, when, keys, only]) =>
      when !== "never" && (k === from.key || k === trunk(from.key)) && keys.includes(to.key as MoveKey) && (only === undefined || only === next))).map((to): [MoveCard, MoveCard] => [from, to]);
  });
}

export const HEAVY: Record<string, MeleeStage> = Object.fromEntries([...CARDS.values()].flatMap((c): [string, MeleeStage][] => ("blow" in c.def && c.def.blow ? [[c.id, c.def.blow]] : [])));

export const machineIndex = (id: string): number => MACHINES.findIndex((m) => m.id === id);

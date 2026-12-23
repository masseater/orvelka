import { CMD, type ActionDef, type Cmd, type Lever, type MachineSpec, type MeleeDef, type MeleeKey, type MeleeStage, type MoveKey, type Weapon } from "./moves.ts";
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

export interface MoveCard {
  id: string;
  base: string;
  machine: number;
  weapon: Weapon | "melee" | "counter";
  key: MoveKey | "counter";
  mode: number;
  slot: number;
  def: ActionDef | MeleeDef;
}

const WEAPONS: readonly [Weapon, Cmd][] = [
  ["main", CMD.main], ["sub", CMD.sub], ["spShot", CMD.spShot], ["spMelee", CMD.spMelee], ["chargeShot", CMD.chargeShot], ["chargeMelee", CMD.chargeMelee], ["super", CMD.burst],
];
export const COMMAND = Object.fromEntries(WEAPONS) as Record<Weapon, Cmd>;
export const LEVERS: readonly Lever[] = ["fore", "side", "back"];
export const variantsOf = (a: ActionDef | undefined): [Lever, ActionDef][] => LEVERS.flatMap((k): [Lever, ActionDef][] => (a?.lever?.[k] ? [[k, a.lever[k]]] : []));

const FIXED = (m: MachineSpec): (ActionDef | undefined)[] => {
  const a = m.actions;
  return [a.main[0], a.main[1], a.sub[0], a.sub[1], a.spShot, a.spMelee, a.chargeShot, a.chargeMelee];
};
const LISTS = new Map(MACHINES.map((m) => {
  const base = FIXED(m);
  return [m.id, [...base, ...base.flatMap((a) => variantsOf(a).filter(([, v]) => v.ammo).map(([, v]) => v))]];
}));
export const actionsOf = (m: MachineSpec): (ActionDef | undefined)[] => LISTS.get(m.id)!;

export const CARDS: ReadonlyMap<string, MoveCard> = new Map(MACHINES.flatMap((m, machine) => {
  const list = actionsOf(m);
  const slotOf = (a: ActionDef): number => list.findIndex((q) => q?.id === a.id);
  const out: MoveCard[] = [];
  const put = (weapon: Weapon, a: ActionDef | undefined, mode = -1): void => {
    if (!a) return;
    out.push({ id: a.id, base: a.id, machine, weapon, key: weapon, mode, slot: slotOf(a), def: a });
    for (const [k, v] of variantsOf(a)) out.push({ id: v.id, base: a.id, machine, weapon, key: `${weapon}.${k}` as MoveKey, mode, slot: v.ammo ? slotOf(v) : slotOf(a), def: v });
  };
  const a = m.actions;
  a.main.forEach((q, i) => put("main", q, a.main.length > 1 ? i : -1));
  a.sub.forEach((q, i) => put("sub", q, a.sub.length > 1 ? i : -1));
  put("spShot", a.spShot);
  put("spMelee", a.spMelee);
  put("chargeShot", a.chargeShot);
  put("chargeMelee", a.chargeMelee);
  put("super", a.super);
  if (m.counterBack) out.push({ id: m.counterBack.id, base: m.counterBack.id, machine, weapon: "counter", key: "counter", mode: -1, slot: -1, def: m.counterBack });
  for (const k of Object.keys(m.melee) as MeleeKey[]) out.push({ id: m.melee[k].id, base: m.melee[k].id, machine, weapon: "melee", key: `melee.${k}`, mode: -1, slot: -1, def: m.melee[k] });
  return out.map((c): [string, MoveCard] => [c.id, c]);
}));

export function fallsOf(machine: number, mode = 0): [MoveCard, MoveCard][] {
  const list = [...CARDS.values()].filter((c) => c.machine === machine && c.weapon !== "melee" && c.weapon !== "counter" && (c.mode < 0 || c.mode === mode));
  const of = (move: "free" | "stop"): MoveCard[] => list.filter((c) => (c.def as ActionDef).move === move);
  return of("stop").flatMap((from) => of("free").filter((to) => MACHINES[machine]!.routes.some(([k, when, keys, only]) =>
    when !== "never" && (k === from.key || k === from.weapon) && keys.includes(to.key as MoveKey) && (only === undefined || only === mode))).map((to): [MoveCard, MoveCard] => [from, to]));
}

export const HEAVY: Record<string, MeleeStage> = Object.fromEntries([...CARDS.values()].flatMap((c): [string, MeleeStage][] => ("blow" in c.def && c.def.blow ? [[c.id, c.def.blow]] : [])));

export const machineIndex = (id: string): number => MACHINES.findIndex((m) => m.id === id);

import { BTN } from "../sim/input.ts";
import { CARDS, MACHINES, SYSTEM, fallsOf, isMelee, swarms, trunk, type ActionDef, type Aim, type Button, type Lever, type MeleeKey, type MoveCard, type MoveKey, type Weapon } from "../tuning.ts";
import { land, prospect, strokeOf } from "./combo.ts";

export interface Play {
  id: string;
  key: MoveKey;
  weapon: Weapon | "branch" | "melee";
  def: ActionDef;
  aim: Aim;
  near: number;
  far: number;
  weight: number;
  btn: number;
  lean: Lever | undefined;
  slot: number;
  charged: boolean;
  lead: number;
  pace: number;
  spent: number;
  power: number;
  drops: string[];
  links: string[];
  over: boolean;
  stays: boolean;
}

export interface Chop {
  key: MeleeKey;
  x: 0 | 1;
  y: -1 | 0 | 1;
  approach: number;
  speed: number;
  reach: number;
  first: number;
  power: number;
}

export const BUTTONS: Record<Weapon | Button, number> = { main: BTN.shot, sub: BTN.sub, spShot: BTN.spShot, spMelee: BTN.spMelee, chargeShot: BTN.shot, chargeMelee: BTN.melee, super: BTN.burst, melee: BTN.melee };
const INSTANT = 1e6;

function flight(a: ActionDef): { lead: number; pace: number } {
  const q = a.assist?.[0];
  if (q) {
    const lead = a.start + SYSTEM.assist.come;
    if (q.blow) return { lead: lead + q.blow.start, pace: q.speed! };
    const first = q.spawns?.[0];
    return first ? { lead: lead + first.at, pace: first.shot.speed } : { lead, pace: INSTANT };
  }
  if (a.dive) return { lead: a.dive.from + 1, pace: a.dive.speed };
  if (a.blow) return { lead: a.blow.start, pace: INSTANT };
  const s = a.spawns?.[0];
  if (!s) return { lead: a.start, pace: INSTANT };
  if (s.over) return { lead: s.at + (s.over - SYSTEM.body.center) / s.shot.speed, pace: INSTANT };
  if (s.shot.kind === "lob") return { lead: s.at + SYSTEM.shot.loft, pace: INSTANT };
  return { lead: s.at, pace: Math.max(0.1, s.shot.speed) };
}

function spentAt(a: ActionDef): number {
  if (a.spawns?.[0]?.shot.kind === "laser") return a.total;
  if (a.dive) return a.dive.from + 1;
  if (a.barrier) return Math.min(a.total, a.barrier.to);
  const shots = (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
  return Math.max(shots, a.blow ? a.blow.start + a.blow.active : 0, a.glide ? a.glide.to : 0) + 1;
}

function powerOf(a: ActionDef): number {
  const s = a.spawns ?? [];
  if (s[0]?.shot.kind === "laser") return s[0].shot.dmg * 5;
  return Math.max(a.blow?.dmg ?? 0, a.assist?.[0]?.blow?.dmg ?? 0, s.reduce((n, q) => n + q.shot.dmg, 0) * (s.length > 2 ? 0.6 : 1));
}

const over = (a: ActionDef): boolean => a.spawns?.some((s) => s.over !== undefined || s.shot.kind === "lob" || swarms(s.shot) || s.shot.kind === "drone") ?? false;

const stays = (a: ActionDef): boolean => a.spawns?.some((s) => s.shot.kind === "drone" || s.shot.kind === "fog" || s.shot.kind === "wall") || a.assist?.some((q) => q.style === "follow" || q.style === "guard") || false;

export const PLAYS: ReadonlyMap<string, Play> = new Map([...CARDS.values()].flatMap((c): [string, Play][] => {
  const { def } = c;
  if (isMelee(def) || c.weapon === "counter") return [];
  const next = new Set(MACHINES[c.machine]!.routes.filter(([from, when]) => when !== "never" && (from === c.key || from === trunk(c.key))).flatMap(([, , to]) => to as string[]));
  const links = [...CARDS.values()].filter((q) => q.machine === c.machine && !["melee", "counter", "super", "branch"].includes(q.weapon) && (next.has(q.key) || next.has(q.weapon))).map((q) => q.id);
  if (next.has("melee")) links.push("melee");
  const drops = MACHINES[c.machine]!.modes.flatMap((_, mode) => (c.mode < 0 || c.mode === mode ? fallsOf(c.machine, mode) : [])).filter(([from]) => from.id === c.id).map(([, to]) => to.id);
  return [[c.id, {
    id: c.id, key: c.key as MoveKey, weapon: c.weapon, def, aim: def.use?.for ?? "punish", near: def.use?.at[0] ?? 0, far: def.use?.at[1] ?? 999, weight: def.use?.weight ?? 0,
    btn: BUTTONS[c.weapon === "branch" ? c.forks[0]!.press : c.weapon], lean: c.lever ?? c.forks[0]?.lever ?? (c.weapon === "melee" && !c.fly ? "back" : undefined), slot: c.slot, charged: c.weapon === "chargeShot" || c.weapon === "chargeMelee",
    ...flight(def), spent: spentAt(def), power: powerOf(def), drops: [...new Set(drops)], links, over: over(def), stays: stays(def),
  }]];
}));

const listed = (c: MoveCard): boolean => !["counter", "super", "branch"].includes(c.weapon) && PLAYS.has(c.id);
export const BOOK: readonly (readonly (readonly Play[])[])[] = MACHINES.map((m, machine) => m.modes.map((_, mode) =>
  [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && listed(c) && (c.mode < 0 || c.mode === mode)).map((c) => PLAYS.get(c.id)!)));
export const WINGS: readonly (readonly Play[])[] = MACHINES.map((_, machine) => [...CARDS.values()].filter((c) => c.machine === machine && c.fly && listed(c)).map((c) => PLAYS.get(c.id)!));

const LEVER: Record<MeleeKey, [0 | 1, -1 | 0 | 1]> = { n: [0, 0], f: [0, 1], s: [1, 0], b: [0, -1], d: [0, 1] };
const CALM = 1e6;
const FRESH = { corr: 0, down: 0, taken: 0, hp: CALM, at: 0, gain: 0 };
export const CHOPS: readonly (readonly Chop[])[] = MACHINES.map((m, machine) => (Object.keys(m.melee) as MeleeKey[]).flatMap((key) => {
  const d = m.melee[key];
  if (!isMelee(d)) return [];
  return [{
    key, x: LEVER[key][0], y: LEVER[key][1], approach: d.approach, speed: d.speed, reach: d.rush * d.speed + d.approach, first: d.stages[0]!.start,
    power: prospect(machine, 0, false, `melee.${key}`, 0, land(strokeOf(d), FRESH, CALM), CALM, SYSTEM.boostMax),
  }];
}));

import { firesAt, gives } from "../sim/cancel.ts";
import { BTN } from "../sim/input.ts";
import { CARDS, MACHINES, SYSTEM, fallsOf, isMelee, stretchOf, swarms, trunk, type ActionDef, type Aim, type Button, type Lever, type MeleeDef, type MeleeKey, type MoveCard, type MoveKey, type ShotSpec, type Weapon } from "../tuning.ts";
import { land, prospect, strokeOf } from "./combo.ts";

export interface Travel {
  lead: number;
  pace: number;
  skip: number;
}

export interface Play extends Travel {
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
  swift: Travel;
  spent: number;
  power: number;
  drops: string[];
  links: string[];
  over: boolean;
  stays: boolean;
  nose: number;
  relayed: boolean;
  recall: boolean;
  hollow: boolean;
  worn: ShotSpec["kind"] | undefined;
  towed: boolean;
  toss: number;
  round: boolean;
  tough: boolean;
  escort: number;
  early: number;
}

export interface Chop {
  key: MeleeKey | "fly";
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
const HOVER = { lift: 5, to: 8 };
const VOLLEY = 6;
const ROUND = 3;
const CREEP = 0.1;

export const spreads = (s: ShotSpec): boolean => s.speed < CREEP && s.grow !== undefined;
export const widest = (s: ShotSpec): number => s.radius + (s.grow ?? 0) * s.life;

function flight(a: ActionDef, limp = false): Travel {
  const skip = 4;
  const q = a.assist?.[0];
  if (q) {
    const lead = a.start + SYSTEM.assist.come;
    const first = q.spawns?.[0];
    if (first) return { lead: lead + first.at, pace: first.shot.speed, skip };
    return q.blow ? { lead: lead + q.blow.start, pace: q.speed!, skip } : { lead, pace: INSTANT, skip };
  }
  if (a.dive) {
    const { lift, to } = a.glide ?? HOVER;
    return { lead: a.dive.from + Math.max(1, Math.round((lift * to / 2 - SYSTEM.melee.tall) / a.dive.sink)), pace: INSTANT, skip };
  }
  if (a.blow) return limp && a.glide?.toward === "enemy" ? { lead: a.blow.start, pace: a.glide.speed, skip: a.blow.reach + a.glide.speed * (a.blow.start - a.glide.from) } : { lead: a.blow.start, pace: INSTANT, skip };
  const s = a.spawns?.[0];
  if (!s) return { lead: a.start, pace: INSTANT, skip };
  if (s.over) return { lead: s.at + (s.over - SYSTEM.body.center) / s.shot.speed, pace: INSTANT, skip };
  const { kind, phases, child, relay, seek = 0, delay = 0, speed, grow } = s.shot;
  if (kind === "lob") return { lead: s.at + SYSTEM.shot.loft, pace: INSTANT, skip };
  if (phases?.some((p) => p.seek)) return { lead: s.at + (limp ? 0 : phases.at(-1)!.from), pace: phases.at(-1)!.speed, skip };
  if (kind === "drone" && child?.dmg && !relay) {
    const due = limp ? Math.min(delay, SYSTEM.shot.drone.eager) : delay;
    return { lead: s.at + due + seek / child.speed, pace: child.speed, skip: seek + speed * due };
  }
  return { lead: s.at, pace: Math.max(CREEP, spreads(s.shot) ? grow! : speed), skip };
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
  if (a.loop) return s[0]!.shot.dmg * s.length * Math.min(a.loop.max ?? VOLLEY, VOLLEY) * 0.6;
  return Math.max(a.blow?.dmg ?? 0, a.assist?.[0]?.blow?.dmg ?? 0, s.reduce((n, q) => n + q.shot.dmg, 0) * (s.length > 2 ? 0.6 : 1));
}

const relaysOf = (s: ShotSpec): readonly string[] => [...(s.relay ?? []), ...(s.leave ? relaysOf(s.leave) : [])];
const RELAYS = new Set([...CARDS.values()].flatMap((c) => (isMelee(c.def) ? [] : (c.def.spawns ?? []).flatMap((s) => relaysOf(s.shot)))));

const empty = (a: ActionDef): boolean => !(a.spawns ?? a.blow ?? a.glide ?? a.dive ?? a.assist ?? a.mode ?? a.barrier);

const wornOf = ({ spawns }: ActionDef): ShotSpec["kind"] | undefined => spawns?.find((s) => s.shot.cling === "owner")?.shot.kind;

const tossOf = ({ spawns }: ActionDef): number => (spawns?.[0]?.shot.kind === "lob" ? spawns[0].shot.speed * 2 : 0);

const over = (a: ActionDef): boolean => a.spawns?.some((s) => s.over !== undefined || s.shot.kind === "lob" || swarms(s.shot) || s.shot.kind === "drone") ?? false;

const stays = (a: ActionDef): boolean => a.spawns?.some((s) => ["drone", "fog", "wall", "pool"].includes(s.shot.kind)) || a.assist?.some((q) => q.style === "follow" || q.style === "guard") || false;

const escort = ({ glide: g }: ActionDef): number => (g?.toward === "ally" ? (g.to - g.from) * g.speed : INSTANT);

const early = (a: ActionDef): number => (!a.loop && gives(a) && spentAt(a) === firesAt(a) + 1 ? SYSTEM.input.poise : 0);

const round = (a: ActionDef): boolean => a.counter !== undefined || a.barrier?.around === true || (a.blow?.arc ?? 0) >= ROUND || a.spawns?.some((s) => s.shot.speed < CREEP) === true;

const tough = (a: ActionDef): boolean => a.armor !== undefined && a.armor.to >= flight(a).lead;

export const PLAYS: ReadonlyMap<string, Play> = new Map([...CARDS.values()].flatMap((c): [string, Play][] => {
  const { def } = c;
  if (isMelee(def) || c.weapon === "counter") return [];
  const next = new Set(MACHINES[c.machine]!.routes.filter(([from, when]) => when !== "never" && (from === c.key || from === trunk(c.key))).flatMap(([, , to]) => to as string[]));
  const links = [...CARDS.values()].filter((q) => q.machine === c.machine && !["counter", "super", "branch"].includes(q.weapon) && (next.has(q.key) || (q.weapon !== "melee" && next.has(q.weapon)))).map((q) => q.id);
  if (next.has("melee")) links.push("melee");
  const drops = MACHINES[c.machine]!.modes.flatMap((_, mode) => (c.mode < 0 || c.mode === mode ? fallsOf(c.machine, mode) : [])).filter(([from]) => from.id === c.id).map(([, to]) => to.id);
  return [[c.id, {
    id: c.id, key: c.key as MoveKey, weapon: c.weapon, def, aim: def.use?.for ?? "punish", near: def.use?.at[0] ?? 0, far: def.use?.at[1] ?? 999, weight: def.use?.weight ?? 0,
    btn: BUTTONS[c.weapon === "branch" ? c.forks[0]!.press : c.weapon], lean: c.lever ?? c.forks[0]?.lever ?? (c.weapon === "melee" && !c.fly ? "back" : undefined), slot: c.slot, charged: c.weapon === "chargeShot" || c.weapon === "chargeMelee",
    ...flight(def), swift: flight(def, true), spent: spentAt(def), power: powerOf(def), drops: [...new Set(drops)], links, over: over(def), stays: stays(def),
    nose: def.spawns?.[0]?.nose ?? Math.PI, relayed: RELAYS.has(c.id), recall: RELAYS.has(c.id) && (def.use?.for === "setup" || def.use?.for === "power") && !powerOf(def), worn: wornOf(def), towed: def.spawns?.some((s) => s.shot.rope) === true, hollow: RELAYS.has(c.id) && empty(def), toss: tossOf(def), round: round(def), tough: tough(def), escort: escort(def), early: early(def),
  }]];
}));

const listed = (c: MoveCard): boolean => !["counter", "super", "branch"].includes(c.weapon) && PLAYS.has(c.id);
export const BOOK: readonly (readonly (readonly Play[])[])[] = MACHINES.map((m, machine) => m.modes.map((_, mode) =>
  [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && listed(c) && (c.mode < 0 || c.mode === mode)).map((c) => PLAYS.get(c.id)!)));
export const WINGS: readonly (readonly Play[])[] = MACHINES.map((_, machine) => [...CARDS.values()].filter((c) => c.machine === machine && c.fly && listed(c)).map((c) => PLAYS.get(c.id)!));

export const LEVER: Record<MeleeKey, [0 | 1, -1 | 0 | 1]> = { n: [0, 0], f: [0, 1], s: [1, 0], b: [0, -1], d: [0, 1] };
const CALM = 1e6;
const FRESH = { corr: 0, down: 0, taken: 0, hp: CALM, at: 0, gain: 0 };
export const CHOPS: readonly (readonly Chop[])[] = MACHINES.map((m, machine) => ([...Object.entries(m.melee), ["fly", m.morph?.arms.melee]] as [Chop["key"], ActionDef | MeleeDef | undefined][]).flatMap(([key, d]) => {
  if (!d || !isMelee(d)) return [];
  const [x, y] = key === "fly" ? LEVER.n : LEVER[key];
  return [{
    key, x, y, approach: d.approach, speed: d.speed, reach: stretchOf(d), first: d.stages[0]!.start,
    power: prospect(machine, 0, false, `melee.${key}`, 0, land(strokeOf(d), FRESH, CALM), CALM, SYSTEM.boostMax),
  }];
}));

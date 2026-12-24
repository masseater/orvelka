import { pile } from "../sim/hit.ts";
import { CARDS, MACHINES, SYSTEM, finishes, forkAt, forksOf, isMelee, leaveOf, meleeBy, trunk, turnsOf, type ActionDef, type Fells, type Fork, type MeleeDef, type MeleeKey, type MeleeStage } from "../tuning.ts";

export interface Blow {
  at: number;
  dmg: number;
  corr: number;
  down: number;
  fells?: Fells | undefined;
}
export interface Stroke {
  blows: readonly Blow[];
  free: number;
  bound: boolean;
}
export interface Wound {
  corr: number;
  down: number;
  taken: number;
  hp: number;
  at: number;
  gain: number;
}
export interface Way {
  key: string;
  stage: number;
  stroke: Stroke;
  boost: number;
  fork?: Fork;
  turn?: MeleeKey;
  step?: boolean;
}

const D = SYSTEM.damage;
const FINISH = 150;
const FELL = 25;
const CAUGHT = 90;
const TIRED = 40;
const LOOK = 3;

const holdOf = (s: MeleeStage): number => s.stop ?? SYSTEM.react.hitstop;

function cutsOf(s: MeleeStage, from = 0): Blow[] {
  const n = s.reach > 0 ? (s.hits ?? 1) : 0;
  return Array.from({ length: n }, (_, i) => {
    const q = i === n - 1 ? { ...s, ...s.end } : s;
    return { at: from + s.start + i * ((s.every ?? 0) + holdOf(s)), dmg: q.dmg, corr: q.corr, down: q.down, fells: q.fells };
  });
}

export function countedHits(d: ActionDef | MeleeDef, stage: number): readonly Blow[] {
  const s = isMelee(d) ? d.stages[stage]! : d.blow;
  return s?.reach ? cutsOf(s) : strokeOf(d, stage).blows;
}

function blowsOf(s: MeleeStage, from: number): Blow[] {
  return [...cutsOf(s, from), ...(s.spawns ?? []).filter((q) => q.shot.dmg > 0).map((q) => ({ at: from + s.start + q.at + 2, dmg: q.shot.dmg, corr: q.shot.corr, down: q.shot.down, fells: q.shot.fells }))].toSorted((a, b) => a.at - b.at);
}

function melee(d: MeleeDef, from: number, count: number): Stroke {
  const blows: Blow[] = [];
  let t = 0;
  let rest = 0;
  for (const s of d.stages.slice(from, from + count)) {
    blows.push(...blowsOf(s, t));
    t += s.start + leaveOf(s) + holdOf(s) * (s.hits ?? 1);
    rest = d.noDash ? s.total - s.start - leaveOf(s) : 0;
  }
  return { blows, free: t + rest, bound: d.noDash === true };
}

function action(a: ActionDef): Stroke {
  const blows = a.blow ? blowsOf(a.blow, 0) : (a.spawns ?? []).filter((s) => s.shot.dmg > 0).map((s) => ({ at: s.at + 2, dmg: s.shot.dmg, corr: s.shot.corr, down: s.shot.down, fells: s.shot.fells }));
  return { blows, free: a.noDash ? a.total : blows.reduce((n, b) => Math.max(n, b.at), a.start) + 2, bound: a.noDash === true };
}

const KNOWN = new Map<string, Stroke>();
export function strokeOf(d: ActionDef | MeleeDef, stage = 0): Stroke {
  const id = `${d.id}|${stage}`;
  const had = KNOWN.get(id);
  if (had) return had;
  const s = isMelee(d) ? melee(d, stage, d.auto ? d.stages.length : 1) : action(d);
  KNOWN.set(id, s);
  return s;
}

export const lastStage = (d: ActionDef | MeleeDef): number => (isMelee(d) ? (d.auto ? d.stages.length - 1 : 0) : 0);

export function land(s: Stroke, v: Wound, calm: number): Wound {
  let { corr, down, taken, hp, gain } = v;
  let at = v.at + s.free;
  for (const b of s.blows) {
    if (down >= D.downLimit || hp <= 0) break;
    const safe = calm / (calm + v.at + b.at);
    let dmg = b.dmg * Math.max(D.floor, 1 - corr);
    const room = Math.max(0, D.bigThreshold - taken);
    if (dmg > room) dmg = room + (dmg - room) * D.bigRate;
    gain += Math.min(dmg, hp) * safe;
    hp -= dmg;
    taken += dmg;
    corr = Math.min(1 - D.floor, corr + b.corr);
    down = pile(down, b.down, b.fells);
    if (hp > 0 && down < D.downLimit) continue;
    gain += (hp > 0 ? FELL : FINISH) * safe;
    at = v.at + (s.bound ? s.free : b.at + 2);
  }
  return { corr, down, taken, hp, gain, at };
}

export const settled = (v: Wound, calm: number, boost: number): number => v.gain - CAUGHT * (1 - calm / (calm + v.at)) - (boost < SYSTEM.boostMax * 0.12 ? TIRED : 0);

const STEP = SYSTEM.boost.step + SYSTEM.boost.meleeSwing;
const LAG = { step: SYSTEM.input.chord + 10, turn: 2 };
export const later = (s: Stroke, by: number): Stroke => ({ ...s, blows: s.blows.map((b) => ({ ...b, at: b.at + by })), free: s.free + by });
const LAST = new Set([...CARDS.values()].filter(finishes).map((c) => `${c.machine}|${c.key}`));

export function turnsFrom(machine: number, mode: number, key: string, stage: number): readonly MeleeKey[] {
  if (key.startsWith("melee.") && meleeBy(machine, key.slice(6))) return turnsOf(machine, mode, key, stage);
  const root = LAST.has(`${machine}|${key}`) ? key : trunk(key);
  const to = MACHINES[machine]!.routes.flatMap(([from, when, list, form]): readonly string[] => (when === "hit" && (from === key || from === root) && (form === undefined || form === mode) ? list : []));
  return (["n", "f", "s", "b"] as const).filter((k) => key !== `melee.${k}` && (to.includes("melee") || to.includes(`melee.${k}`)));
}

export function waysFrom(machine: number, mode: number, burst: boolean, key: string, stage: number, boost: number): Way[] {
  const out: Way[] = [];
  const name = key.startsWith("melee.") ? key.slice(6) : "";
  const d = name ? meleeBy(machine, name) : undefined;
  const more = d !== undefined && stage + 1 < d.stages.length;
  if (d && more && !d.auto) out.push({ key, stage: stage + 1, stroke: strokeOf(d, stage + 1), boost: boost - SYSTEM.boost.meleeSwing });
  for (const b of forksOf(machine, key)) {
    if ((b.mode !== undefined && b.mode !== mode) || (b.burst && !burst) || (d && !forkAt(d, b, stage))) continue;
    out.push({ key: b.key, stage: lastStage(b.to), stroke: strokeOf(b.to), boost: boost - (isMelee(b.to) ? SYSTEM.boost.meleeSwing : 0), fork: b });
  }
  for (const turn of turnsFrom(machine, mode, key, stage)) {
    const to = MACHINES[machine]!.melee[turn];
    if (isMelee(to)) out.push({ key: `melee.${turn}`, stage: 0, stroke: later(strokeOf(to), LAG.turn), boost: boost - SYSTEM.boost.meleeSwing, turn });
  }
  if (d && boost > STEP) for (const turn of ["n", "f"] as const) out.push({ key: `melee.${turn}`, stage: 0, stroke: later(strokeOf(meleeBy(machine, turn)), LAG.step), boost: boost - STEP, turn, step: true });
  return out;
}

export function prospect(machine: number, mode: number, burst: boolean, key: string, stage: number, v: Wound, calm: number, boost: number, deep = LOOK): number {
  let top = settled(v, calm, boost);
  if (!deep || v.down >= D.downLimit || v.hp <= 0) return top;
  for (const n of waysFrom(machine, mode, burst, key, stage, boost)) top = Math.max(top, prospect(machine, mode, burst, n.key, n.stage, land(n.stroke, v, calm), calm, n.boost, deep - 1));
  return top;
}

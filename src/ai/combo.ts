import { pile } from "../sim/hit.ts";
import { SYSTEM, forksOf, isMelee, leaveOf, meleeBy, type ActionDef, type Fells, type Fork, type MeleeDef, type MeleeStage } from "../tuning.ts";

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
  step?: "n" | "f";
}

const D = SYSTEM.damage;
const FINISH = 150;
const FELL = 25;
const CAUGHT = 90;
const TIRED = 40;
const LOOK = 3;

const holdOf = (s: MeleeStage): number => s.stop ?? SYSTEM.react.hitstop;

function blowsOf(s: MeleeStage, from: number): Blow[] {
  const n = s.reach > 0 ? (s.hits ?? 1) : 0;
  const cuts = Array.from({ length: n }, (_, i) => {
    const q = i === n - 1 ? { ...s, ...s.end } : s;
    return { at: from + s.start + i * ((s.every ?? 0) + holdOf(s)), dmg: q.dmg, corr: q.corr, down: q.down, fells: q.fells };
  });
  return [...cuts, ...(s.spawns ?? []).filter((q) => q.shot.dmg > 0).map((q) => ({ at: from + s.start + q.at + 2, dmg: q.shot.dmg, corr: q.shot.corr, down: q.shot.down, fells: q.shot.fells }))].toSorted((a, b) => a.at - b.at);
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
const LAG = SYSTEM.input.chord + 10;
const later = (s: Stroke): Stroke => ({ ...s, blows: s.blows.map((b) => ({ ...b, at: b.at + LAG })), free: s.free + LAG });

export function waysFrom(machine: number, mode: number, burst: boolean, key: string, stage: number, boost: number): Way[] {
  const out: Way[] = [];
  const name = key.startsWith("melee.") ? key.slice(6) : "";
  const d = name ? meleeBy(machine, name) : undefined;
  const more = d !== undefined && stage + 1 < d.stages.length;
  if (d && more && !d.auto) out.push({ key, stage: stage + 1, stroke: strokeOf(d, stage + 1), boost: boost - SYSTEM.boost.meleeSwing });
  for (const b of forksOf(machine, key)) {
    if ((b.mode !== undefined && b.mode !== mode) || (b.burst && !burst) || (d && (b.stages ? !b.stages.includes(stage + 1) : !more))) continue;
    out.push({ key: b.key, stage: lastStage(b.to), stroke: strokeOf(b.to), boost: boost - (isMelee(b.to) ? SYSTEM.boost.meleeSwing : 0), fork: b });
  }
  if (d && boost > STEP) for (const k of ["n", "f"] as const) out.push({ key: `melee.${k}`, stage: 0, stroke: later(strokeOf(meleeBy(machine, k))), boost: boost - STEP, step: k });
  return out;
}

export function prospect(machine: number, mode: number, burst: boolean, key: string, stage: number, v: Wound, calm: number, boost: number, deep = LOOK): number {
  let top = settled(v, calm, boost);
  if (!deep || v.down >= D.downLimit || v.hp <= 0) return top;
  for (const n of waysFrom(machine, mode, burst, key, stage, boost)) top = Math.max(top, prospect(machine, mode, burst, n.key, n.stage, land(n.stroke, v, calm), calm, n.boost, deep - 1));
  return top;
}

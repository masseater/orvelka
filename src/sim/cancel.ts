import { CARDS, SYSTEM, finishes, forkAt, forksOf, trunk, type ActionDef, type Button, type CutKey, type Cuts, type Escape, type Fork, type Lever, type MeleeStage, type MoveKey, type When } from "../tuning.ts";
import { ST, type Fighter, burstOf, fixed, meleeOf, spec, stageOf } from "./state.ts";

export function moveKey(f: Fighter): string {
  const def = f.act ?? meleeOf(f);
  return def ? CARDS.get(def.id)!.key : "";
}

export const leanOf = (x: number, y: number): Lever | undefined => (x !== 0 ? "side" : y > 0 ? "fore" : y < 0 ? "back" : undefined);

export const firesAt = (a: ActionDef): number => a.spawns?.[0]?.at ?? a.start;
export const steadiesAt = (a: ActionDef): number => (a.steady === undefined ? Infinity : firesAt(a) - a.steady);
export const steadied = ({ act: a, af }: Fighter): boolean => a !== null && af >= steadiesAt(a);
const lastAt = (a: ActionDef): number => (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
export const crashes = (a: ActionDef): boolean => a.blow !== undefined && !a.spawns;
export const gives = (a: ActionDef): boolean => !a.blow && !a.dive && (a.spawns ? a.spawns[0]!.shot.kind !== "laser" : (a.assist ?? a.mode ?? a.aid) !== undefined);
export const poised = ({ act: a, af, rounds }: Fighter): boolean => a !== null && !rounds && af < firesAt(a) && af >= firesAt(a) - SYSTEM.input.firesAnywayWithin && gives(a);
export const emptied = (a: ActionDef, af: number): boolean => af > Math.max(lastAt(a), a.glide?.to ?? 0, a.blow ? a.blow.start + a.blow.active : 0);

const tempoOf = (f: Fighter): number => (f.burstLeft > 0 ? SYSTEM.melee.burstTempo : 1);
export const strikesIn = (f: Fighter, s: MeleeStage): number => Math.round(s.start * tempoOf(f));

export function beat(f: Fighter): { at: number; link: number; past: number; end: number } {
  const s = stageOf(f)!;
  const tempo = tempoOf(f);
  const at = strikesIn(f, s);
  const past = at + (s.leave === undefined ? s.active : Math.round(s.leave * tempo));
  return { at, link: closing(f) ? past : Math.min(past, at + Math.min(s.active, SYSTEM.melee.linkAfter)), past, end: Math.round(s.total * tempo) };
}

const closing = (f: Fighter): boolean => !f.mk || f.mStage === meleeOf(f)!.stages.length - 1;
export const hefty = (f: Fighter): boolean => ["hard", "bounce"].includes(stageOf(f)!.hit) || (f.mStage > 0 && closing(f));

function reached(f: Fighter, when: When): boolean {
  if (when === "start") return true;
  if (when === "never") return false;
  if (f.mk) {
    if (f.mPhase !== 1) return false;
    const b = beat(f);
    if (when === "hit") return f.mHits > 0 && f.af >= b.link;
    if (when === "last") return f.mHits > 0 && closing(f) && f.af >= b.past;
    return f.af >= (when === "fire" ? b.at : when);
  }
  if (!f.act) return true;
  if (when === "hit" || (when === "last" && crashes(f.act))) return f.mHits > 0;
  return f.af >= (when === "fire" ? firesAt(f.act) : when === "last" ? lastAt(f.act) : when);
}

export const striking = (f: Fighter): boolean => f.mk !== "" || (f.act !== null && crashes(f.act));
const swungBy = ({ act, af }: Fighter): boolean => act?.blow !== undefined && af >= act.blow.start + act.blow.active;
export const missed = (f: Fighter): boolean => f.mHits === 0 && (f.mk ? f.mPhase === 1 && f.af >= beat(f).past : swungBy(f));

function routed(f: Fighter, to: MoveKey | Escape, holds: (when: When) => boolean): boolean {
  const from = moveKey(f);
  const root = f.act && finishes(CARDS.get(f.act.id)!) ? from : trunk(from);
  let some = false;
  for (const [key, when, list, mode] of spec(f).routes) {
    if (key !== from && key !== root) continue;
    if (mode !== undefined && mode !== f.mode) continue;
    if (!list.some((k) => k === to || k === trunk(to))) continue;
    if (when === "never") return false;
    some ||= holds(when);
  }
  return some;
}
export const routeOpen = (f: Fighter, to: MoveKey | Escape): boolean => routed(f, to, (when) => reached(f, when));
export const routeLive = (f: Fighter, to: MoveKey | Escape): boolean => routed(f, to, (when) => (when !== "hit" && when !== "last") || (!missed(f) && (when === "hit" || closing(f))));

export function burstOpen(f: Fighter, press: string): boolean {
  const b = burstOf(f);
  if (!b || f.act?.weapon !== "shot" || f.af < firesAt(f.act)) return false;
  return press === "melee" ? b.shotToMelee : b.shotChain && (press === "main" || press === "sub" || press === "spShot");
}

function stance(f: Fighter): CutKey[] {
  if (f.st === ST.land) return ["land"];
  if (f.st === ST.getUp) return f.rainbow ? ["popUp"] : [];
  if (f.st === ST.guard) return ["guard"];
  if (f.st === ST.ukemi) return ["ukemi"];
  const key = moveKey(f);
  return [key, trunk(key), f.act?.assist ? "assist" : (f.act?.weapon ?? "melee")] as CutKey[];
}

export function cutOpen(f: Fighter, a: ActionDef): boolean {
  if (fixed(f)) return false;
  const rule: Cuts = { ...SYSTEM.charge.cuts, ...a.cuts };
  for (const k of stance(f)) {
    const when = rule[k];
    if (when !== undefined) return reached(f, when);
  }
  return false;
}

export function forksNow(f: Fighter): readonly Fork[] {
  const d = meleeOf(f);
  return forksOf(f.machine, moveKey(f)).filter((b) => (b.mode === undefined || b.mode === f.mode) && (!b.burst || f.burstLeft > 0) && (!d || forkAt(d, b, f.mStage)));
}

export function forkFor(f: Fighter, press: Button, x: number, y: number): Fork | undefined {
  const list = forksNow(f).filter((b) => b.press === press);
  const lean = leanOf(x, y);
  return (lean && list.find((b) => b.lever === lean)) || list.find((b) => !b.lever);
}

export function forkLive(f: Fighter, b: Fork): boolean {
  return (b.until === undefined || f.af <= b.until) && ((b.when ?? "hit") !== "hit" || !missed(f));
}

export function forkOpen(f: Fighter, b: Fork): boolean {
  return (b.until === undefined || f.af <= b.until) && reached(f, b.when ?? "hit");
}

import { CARDS, SYSTEM, forksOf, trunk, type ActionDef, type Button, type CutKey, type Cuts, type Escape, type Fork, type Lever, type MoveKey, type When } from "../tuning.ts";
import { ST, type Fighter, burstOf, fixed, meleeOf, spec, stageOf } from "./state.ts";

export function moveKey(f: Fighter): string {
  if (f.mk) return `melee.${f.mk}`;
  return f.act ? CARDS.get(f.act.id)!.key : "";
}

export const leanOf = (x: number, y: number): Lever | undefined => (x !== 0 ? "side" : y > 0 ? "fore" : y < 0 ? "back" : undefined);

export const firesAt = (a: ActionDef): number => a.spawns?.[0]?.at ?? a.start;
const lastAt = (a: ActionDef): number => (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
const gives = (a: ActionDef): boolean => !a.blow && !a.dive && (a.spawns ? a.spawns[0]!.shot.kind !== "laser" : (a.assist ?? a.mode ?? a.aid) !== undefined);
export const poised = ({ act: a, af, rounds }: Fighter): boolean => a !== null && !rounds && af < firesAt(a) && af >= firesAt(a) - SYSTEM.input.poise && gives(a);
export const emptied = (a: ActionDef, af: number): boolean => af > Math.max(lastAt(a), a.glide?.to ?? 0, a.blow ? a.blow.start + a.blow.active : 0);

export function beat(f: Fighter): { at: number; link: number; past: number; end: number } {
  const s = stageOf(f)!;
  const tempo = f.burstLeft > 0 ? SYSTEM.melee.tempo : 1;
  const at = Math.round(s.start * tempo);
  const past = at + (s.leave === undefined ? s.active : Math.round(s.leave * tempo));
  return { at, link: Math.min(past, at + Math.min(s.active, SYSTEM.melee.link)), past, end: Math.round(s.total * tempo) };
}

function reached(f: Fighter, when: When): boolean {
  if (when === "start") return true;
  if (when === "never") return false;
  if (f.mk) {
    if (f.mPhase !== 1) return false;
    if (when === "hit") return f.mHits > 0;
    const b = beat(f);
    if (when === "last") return f.mStage === meleeOf(f)!.stages.length - 1 && f.af >= b.past;
    return f.af >= (when === "fire" ? b.at : when);
  }
  if (!f.act) return true;
  if (when === "hit") return f.mHits > 0;
  return f.af >= (when === "fire" ? firesAt(f.act) : when === "last" ? lastAt(f.act) : when);
}

export const missed = (f: Fighter): boolean => f.mk !== "" && f.mPhase === 1 && f.mHits === 0 && f.af >= beat(f).past;

export function routeOpen(f: Fighter, to: MoveKey | Escape, opens = reached): boolean {
  const from = moveKey(f);
  let open = false;
  for (const [key, when, list, mode] of spec(f).routes) {
    if (key !== from && key !== trunk(from)) continue;
    if (mode !== undefined && mode !== f.mode) continue;
    if (!list.some((k) => k === to || k === trunk(to))) continue;
    if (when === "never") return false;
    open ||= opens(f, when);
  }
  return open;
}
export const routeLive = (f: Fighter, to: MoveKey): boolean => !missed(f) && routeOpen(f, to, () => true);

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
  const last = meleeOf(f)?.stages.length ?? 0;
  return forksOf(f.machine, moveKey(f)).filter((b) => (b.mode === undefined || b.mode === f.mode) && (!b.burst || f.burstLeft > 0) &&
    (!f.mk || (b.stages ? b.stages.includes(f.mStage + 1) : f.mStage + 1 < last)));
}

export function forkFor(f: Fighter, press: Button, x: number, y: number): Fork | undefined {
  const list = forksNow(f).filter((b) => b.press === press);
  const lean = leanOf(x, y);
  return (lean && list.find((b) => b.lever === lean)) || list.find((b) => !b.lever);
}

export function forkLive(f: Fighter, b: Fork): boolean {
  if (b.until !== undefined && f.af > b.until) return false;
  return (b.when ?? "hit") !== "hit" || !missed(f);
}

export function forkOpen(f: Fighter, b: Fork): boolean {
  if (b.until !== undefined && f.af > b.until) return false;
  const when = b.when ?? "hit";
  return reached(f, when) && (when !== "hit" || !f.mk || f.af >= beat(f).link);
}

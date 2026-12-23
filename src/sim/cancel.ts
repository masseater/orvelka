import { CARDS, SYSTEM, type ActionDef, type CutKey, type Cuts, type Escape, type MoveKey, type When } from "../tuning.ts";
import { ST, type Fighter, spec } from "./state.ts";

const trunk = (key: string): string => key.split(".")[0]!;

export function moveKey(f: Fighter): string {
  if (f.mk) return `melee.${f.mk}`;
  return f.act ? CARDS.get(f.act.id)!.key : "";
}

export const firesAt = (a: ActionDef): number => a.spawns?.[0]?.at ?? a.start;
const lastAt = (a: ActionDef): number => (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);

function reached(f: Fighter, when: When): boolean {
  if (when === "start") return true;
  if (when === "never") return false;
  if (f.mk) {
    if (f.mPhase !== 1) return false;
    if (when === "hit") return f.mHits > 0;
    const m = spec(f).melee[f.mk];
    const s = m.stages[f.mStage]!;
    if (when === "last") return f.mStage === m.stages.length - 1 && f.af >= s.start + s.active;
    return f.af >= (when === "fire" ? s.start : when);
  }
  if (!f.act) return true;
  if (when === "hit") return f.mHits > 0;
  return f.af >= (when === "fire" ? firesAt(f.act) : when === "last" ? lastAt(f.act) : when);
}

export function routeOpen(f: Fighter, to: MoveKey | Escape): boolean {
  const from = moveKey(f);
  let open = false;
  for (const [key, when, list, mode] of spec(f).routes) {
    if (key !== from && key !== trunk(from)) continue;
    if (mode !== undefined && mode !== f.mode) continue;
    if (!list.some((k) => k === to || k === trunk(to))) continue;
    if (when === "never") return false;
    open ||= reached(f, when);
  }
  return open;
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
  const rule: Cuts = { ...SYSTEM.charge.cuts, ...a.cuts };
  for (const k of stance(f)) {
    const when = rule[k];
    if (when !== undefined) return reached(f, when);
  }
  return false;
}

import {
  beamOf,
  SYSTEM,
  untechable,
  type ActionDef,
  type MeleeStage,
  type When,
} from "#/tuning/index.ts";
import { meleeOf, stageOf, type Fighter } from "./state.ts";

export const firesAt = (a: ActionDef): number => a.spawns?.[0]?.at ?? a.start;
export const beams = ({ action: a, moveFrame }: Fighter): boolean => {
  const beam = a ? beamOf(a) : undefined;
  return beam !== undefined && moveFrame < beam.at + beam.shot.life;
};
export const steadiesAt = (a: ActionDef): number =>
  a.steady === undefined ? Infinity : firesAt(a) - a.steady;
export const steadied = ({ action: a, moveFrame }: Fighter): boolean =>
  a !== null && moveFrame >= steadiesAt(a);
const lastShotAt = (a: ActionDef): number =>
  (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
export const isBlowOnly = (a: ActionDef): boolean => a.blow !== undefined && !a.spawns;
export const firesOnRelease = (a: ActionDef): boolean =>
  !a.blow &&
  !a.dive &&
  (a.spawns ? a.spawns[0]!.shot.kind !== "laser" : (a.assist ?? a.mode ?? a.aid) !== undefined);
export const aboutToFire = ({ action: a, moveFrame, rounds }: Fighter): boolean =>
  a !== null &&
  !rounds &&
  moveFrame < firesAt(a) &&
  moveFrame >= firesAt(a) - SYSTEM.input.firesAnywayWithin &&
  firesOnRelease(a);
export const allReleased = (a: ActionDef, af: number): boolean =>
  af > Math.max(lastShotAt(a), a.glide?.to ?? 0, a.blow ? a.blow.start + a.blow.active : 0);

const meleeTempo = (f: Fighter): number => (f.burstLeft > 0 ? SYSTEM.melee.burstTempo : 1);
export const strikeFrame = (f: Fighter, s: MeleeStage): number =>
  Math.round(s.start * meleeTempo(f));

export function stageTiming(f: Fighter): { at: number; link: number; past: number; end: number } {
  const s = stageOf(f)!;
  const tempo = meleeTempo(f);
  const at = strikeFrame(f, s);
  const past = at + (s.leave === undefined ? s.active : Math.round(s.leave * tempo));
  return {
    at,
    link: onLastStage(f) ? past : Math.min(past, at + Math.min(s.active, SYSTEM.melee.linkAfter)),
    past,
    end: Math.round(s.total * tempo),
  };
}

export const onLastStage = (f: Fighter): boolean =>
  !f.meleeKey || f.meleeStage === meleeOf(f)!.stages.length - 1;
export const closes = (f: Fighter): boolean =>
  onLastStage(f) || (f.foeFell > 0 && !meleeOf(f)!.auto);
export const isHeavyStage = (f: Fighter): boolean =>
  untechable(stageOf(f)!.hit) || (f.meleeStage > 0 && onLastStage(f));

export function reached(f: Fighter, when: When): boolean {
  if (when === "start") return true;
  if (when === "never") return false;
  if (f.meleeKey) {
    if (f.meleePhase !== 1) return false;
    const b = stageTiming(f);
    if (when === "hit") return f.hitsLanded > 0 && f.moveFrame >= b.link;
    if (when === "last") return f.hitsLanded > 0 && closes(f) && f.moveFrame >= b.past;
    return f.moveFrame >= (when === "fire" ? b.at : when);
  }
  if (!f.action) return true;
  if (when === "hit" || (when === "last" && isBlowOnly(f.action))) return f.hitsLanded > 0;
  return (
    f.moveFrame >=
    (when === "fire" ? firesAt(f.action) : when === "last" ? lastShotAt(f.action) : when)
  );
}

export const isStriking = (f: Fighter): boolean =>
  f.meleeKey !== "" || (f.action !== null && isBlowOnly(f.action));
const blowIsOver = ({ action, moveFrame }: Fighter): boolean =>
  action?.blow !== undefined && moveFrame >= action.blow.start + action.blow.active;
export const missed = (f: Fighter): boolean =>
  f.hitsLanded === 0 &&
  (f.meleeKey ? f.meleePhase === 1 && f.moveFrame >= stageTiming(f).past : blowIsOver(f));

export const reaimsEachShot = ({ action: a, timesInRow }: Fighter): boolean =>
  a !== null && (a.rehome === true || (a.inRow !== undefined && timesInRow > 1));

export const finalHitOf = (f: Fighter, s: MeleeStage, at: number): MeleeStage =>
  s.hits && (f.hitsLanded === s.hits - 1 || f.moveFrame + s.every! >= at + s.active)
    ? { ...s, ...s.end }
    : s;

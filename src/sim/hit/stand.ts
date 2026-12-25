import { emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";

export const onLastStand = (w: World, f: Fighter): boolean =>
  w.gauge[f.team as 0 | 1] <= spec(f).cost;

export const standing = (f: Fighter): boolean => f.standLeft > 0;

export function makeStand(w: World, f: Fighter): void {
  if (f.stood || !onLastStand(w, f)) return;
  const { frames, shell } = SYSTEM.stand;
  Object.assign(f, { stood: 1, standLeft: frames, shell });
  emit(w, "stand", f, shell);
}

export function breakStand(f: Fighter): void {
  f.standLeft = 0;
  f.shell = 0;
}

export function soak(w: World, f: Fighter, dmg: number): number {
  const taken = Math.min(f.shell, dmg);
  if (!taken) return dmg;
  f.shell -= taken;
  emit(w, "soak", f, f.shell);
  return dmg - taken;
}

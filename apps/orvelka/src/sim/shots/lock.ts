import { len2, len3 } from "#/math.ts";
import { alive, limp } from "#/sim/condition.ts";
import { burstOf, bySlot, spec, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";

const inFog = (s: Shot, x: number, y: number, z: number): boolean =>
  len2(x - s.x, z - s.z) < s.spec.radius && Math.abs(y - s.y) < SYSTEM.fog.tall;

export function hiddenByFog(w: World, t: Fighter, x: number, y: number, z: number): boolean {
  if (len2(t.x - x, t.z - z) <= SYSTEM.fog.clear) return false;
  return w.shots.some(
    (s) =>
      s.spec.kind === "fog" &&
      !s.dead &&
      s.team === t.team &&
      (inFog(s, t.x, t.y, t.z) || inFog(s, x, y, z)),
  );
}

export interface Lock {
  target: Fighter | undefined;
  dist: number;
  red: boolean;
}

export function lockOn(w: World, f: Fighter, t: Fighter | undefined): Lock {
  if (!t) return { target: undefined, dist: 999, red: false };
  const dx = t.x - f.x;
  const dy = t.y - f.y;
  const dz = t.z - f.z;
  const flat = len2(dx, dz);
  const limit = spec(f).lock + (burstOf(f)?.lockBonus ?? 0);
  const steep =
    !limp(t) && Math.abs(dy) > flat * SYSTEM.lock.steep && len3(dx, dy, dz) > SYSTEM.lock.near;
  return {
    target: t,
    dist: len3(dx, dy, dz),
    red: alive(t) && len3(dx, dy, dz) <= limit && !steep && !hiddenByFog(w, t, f.x, f.y, f.z),
  };
}

export const lockState = (w: World, f: Fighter): Lock => lockOn(w, f, bySlot(w, f.target));

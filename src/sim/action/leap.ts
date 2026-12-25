import { atan2 } from "#/math.ts";
import { limpOrLying } from "#/sim/condition.ts";
import { aimAt, facing, speedRate } from "#/sim/move/index.ts";
import { fallSpot, goalOf } from "#/sim/shots/index.ts";
import { groundAt } from "#/sim/stage.ts";
import { bySlot, type Fighter, type Spot, type World } from "#/sim/state.ts";
import {
  SYSTEM,
  leapFrames,
  leapShare,
  leapStep,
  type ActionDef,
  type Leaping,
} from "#/tuning/index.ts";

function landingSpot(w: World, f: Fighter, a: ActionDef, now: Leaping): Spot {
  const foe = f.tracking ? bySlot(w, f.moveTarget) : undefined;
  return foe && limpOrLying(foe)
    ? fallSpot(w, foe, leapFrames(a, 0, f.y - groundAt(w.stage, foe.x, foe.z, foe.y), now))
    : goalOf(w, f);
}

export function leapPace(
  w: World,
  f: Fighter,
  a: ActionDef,
  now: Leaping,
): [rate: number, share: number] {
  const rate = speedRate(f) * (f.hitsLanded > 0 ? SYSTEM.dive.afterHit : 1);
  const spot = landingSpot(w, f, a, now);
  const [dx, dz, gap] = [spot.x - f.x, spot.z - f.z, a.dive!.gap ?? SYSTEM.dive.gap];
  const [ahead, aside] = [dx * f.dirX + dz * f.dirZ, Math.abs(dx * f.dirZ - dz * f.dirX)];
  if (a.glide?.toward === "lever" && (ahead < 0 || aside > gap)) return [rate, 1];
  return [rate, leapShare(a, now, ahead - gap, f.y - spot.y, rate)];
}

export function leap(w: World, f: Fighter, a: ActionDef, was: number): void {
  const foe = bySlot(w, f.moveTarget);
  if (f.tracking && !(foe && limpOrLying(foe))) {
    if (foe) aimAt(f, foe);
    f.tracking = 0;
  }
  const now = { at: f.moveFrame - 1, vy: f.vy };
  if (a.glide?.toward !== "lever" && (f.tracking || was < (a.glide ?? a.dive!).from)) {
    const { x, z } = landingSpot(w, f, a, now);
    const b = facing(f, x, z);
    f.dirX = b.fx;
    f.dirZ = b.fz;
  }
  const [rate, share] = leapPace(w, f, a, now);
  const v = leapStep(a, now, share) * rate;
  f.vx = f.dirX * v;
  f.vz = f.dirZ * v;
  f.vy = now.vy;
  f.yaw = atan2(f.dirX, f.dirZ);
  f.grounded = 0;
}

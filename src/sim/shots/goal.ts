import { atan2, len3 } from "#/math.ts";
import { alive, heartOf, limp, limpOrLying } from "#/sim/condition.ts";
import { groundAt, surfaceAt } from "#/sim/stage.ts";
import { ST, bySlot, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { flung } from "#/sim/thrown.ts";
import { SYSTEM, aimTurnOf, type ShotSpec } from "#/tuning/index.ts";

export interface Goal {
  slot: number;
  live: boolean;
  track: boolean;
  x: number;
  y: number;
  z: number;
  heart: number;
  vx: number;
  vz: number;
  met?: true;
}

export type Prey = Pick<Goal, "x" | "y" | "z" | "heart">;

export function goalAt(slot: number, t: Fighter | undefined, track: boolean): Goal {
  const live = t !== undefined && alive(t);
  return {
    slot,
    live,
    track: track && live,
    x: t?.x ?? 0,
    y: t?.y ?? 0,
    z: t?.z ?? 0,
    heart: heartOf(t),
    vx: t?.vx ?? 0,
    vz: t?.vz ?? 0,
  };
}

export function goalOf(
  w: World,
  f: Fighter,
  turn = f.action ? aimTurnOf(f.action) : Infinity,
): Goal {
  const t = bySlot(w, f.moveTarget);
  const g = goalAt(f.moveTarget, t, f.tracking === 1);
  const at = { x: f.aimX, y: f.aimY, z: f.aimZ };
  if (!f.tracking) return { ...g, ...at, track: false, vx: 0, vz: 0 };
  return turn === Infinity || (t && limpOrLying(t)) ? g : { ...g, ...at };
}

export function ledBy(g: Goal, from: Mark, { leads, speed }: ShotSpec): Goal {
  if (!leads || !g.track) return g;
  const ahead = (leads * len3(g.x - from.x, g.y - from.y, g.z - from.z)) / speed;
  return { ...g, x: g.x + g.vx * ahead, z: g.z + g.vz * ahead };
}

export const bearing = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  atan2(b.x - a.x, b.z - a.z);

export const limpTarget = (w: World, g: Goal): Fighter | undefined => {
  const t = g.track ? bySlot(w, g.slot) : undefined;
  return t && limp(t) ? t : undefined;
};

const preyOf = (t: Fighter): Prey => ({ x: t.x, y: t.y, z: t.z, heart: heartOf(t) });

export function fallSpot(w: World, t: Fighter, frames: number): Prey {
  const at = flung(w.stage, t, frames);
  const floor = groundAt(w.stage, at.x, at.z, t.y);
  return {
    ...at,
    y: Math.max(at.y, floor),
    heart: t.state === ST.knock && at.y <= floor ? SYSTEM.body.lying : heartOf(t),
  };
}

export function interceptFall(w: World, t: Fighter, from: Mark, pace: number): Prey {
  let at = preyOf(t);
  for (let i = 0; i < 3; i++)
    at = fallSpot(
      w,
      t,
      Math.min(
        SYSTEM.shot.lobFrames,
        Math.round(len3(at.x - from.x, at.y + at.heart - from.y, at.z - from.z) / pace),
      ),
    );
  return at;
}

export function interceptPoint(w: World, g: Goal, frames: number): Prey {
  const t = limpTarget(w, g);
  if (t) return fallSpot(w, t, frames);
  const lead = g.track ? frames * SYSTEM.shot.leadShare : 0;
  return { x: g.x + g.vx * lead, y: g.y, z: g.z + g.vz * lead, heart: g.heart };
}

export const preyAt = (w: World, g: Goal, from: Mark, pace: number): Prey => {
  const t = g.met ? undefined : limpTarget(w, g);
  return t && pace ? interceptFall(w, t, from, pace) : g;
};
export const levelOf = (w: World, { mirror }: ShotSpec, { x, y, z, heart }: Prey): number =>
  mirror ? 2 * surfaceAt(w.stage, x, z) - y - heart : y + heart;

export interface Mark {
  x: number;
  y: number;
  z: number;
}

const lureOf = (lures: readonly Shot[], s: Shot): Shot | undefined =>
  lures.find((q) => !q.dead && q.owner === s.target && q.team !== s.team);

export function aimPoint(w: World, lures: readonly Shot[], s: Shot, t: Fighter): Mark {
  const lure = lureOf(lures, s);
  if (lure) return lure;
  const pace = len3(s.vx, s.vy, s.vz);
  const { x, y, z, heart } =
    s.spec.kind !== "laser" && limp(t) && pace > 0 ? interceptFall(w, t, s, pace) : preyOf(t);
  return { x, y: y + heart, z };
}

export function sway({ vx, vy, vz }: Fighter, from: Mark, at: Mark): number {
  const [dx, dy, dz] = [at.x - from.x, at.y - from.y, at.z - from.z];
  return (
    len3(vy * dz - vz * dy, vz * dx - vx * dz, vx * dy - vy * dx) /
    Math.max(1, dx * dx + dy * dy + dz * dz)
  );
}

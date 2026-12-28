import { atan2, clamp, cos, len2, len3, mixv, sin, wrap } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { segmentHit } from "#/sim/stage.ts";
import { allyOf, type Fighter, type Pose, type World } from "#/sim/state.ts";
import { SYSTEM, reachOf, trained, type Spawn } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { segToBody, segToPole } from "./collide.ts";
import { bearing, levelOf, preyAt, type Goal } from "./goal.ts";

export function muzzle(o: Pose, from: Readonly<V3>): V3 {
  const s = sin(o.yaw);
  const c = cos(o.yaw);
  return [o.x - c * from[0] + s * from[2], o.y + from[1], o.z + s * from[0] + c * from[2]];
}

export const isDetached = (f: Fighter, sp: Spawn): boolean => sp.away !== undefined && f.mode === 1;
export const muzzleOffset = (f: Fighter, sp: Spawn): Readonly<V3> =>
  isDetached(f, sp) ? sp.away! : sp.from;

export function detachedAt(
  w: World,
  f: Fighter,
  away: Readonly<V3>,
  g: { live: boolean; x: number; z: number },
): V3 {
  const core: V3 = [f.x, f.y + away[1], f.z];
  const at = muzzle({ x: f.x, y: f.y, z: f.z, yaw: g.live ? bearing(f, g) : f.yaw }, away);
  const t = segmentHit(w.stage, ...core, ...at);
  return t < 0 ? at : mixv(core, at, Math.max(0, t - 1 / len2(away[0], away[2])));
}

export function clearMuzzle(
  w: World,
  f: Fighter,
  o: Pose,
  [right, height, front]: Readonly<V3>,
  rise = 0,
): V3 {
  const up = height < SYSTEM.body.stepUp ? SYSTEM.body.center : height;
  const core: V3 = [o.x, o.y + up, o.z];
  const root = muzzle(o, [right, up, 0]);
  const tip = muzzle(o, [right, up + front * sin(rise), front * cos(rise)]);
  const wide = Math.abs(right);
  const clear = wide + SYSTEM.shot.wingGap;
  const wing =
    clear > SYSTEM.body.radius
      ? segmentHit(w.stage, ...core, ...mixv(core, root, clear / wide))
      : -1;
  let t = segmentHit(w.stage, ...root, ...tip);
  for (const v of w.fighters) {
    if (v.team === f.team || !alive(v)) continue;
    const near = rise
      ? segToBody(...root, ...tip, v)
      : segToPole(...root, ...tip, v.x, v.z, tip[1] - 1, tip[1] + 1);
    const touch = Math.max(0, near.t - SYSTEM.body.hurt / Math.max(0.001, Math.abs(front)));
    if (near.d <= SYSTEM.body.hurt + wide && (t < 0 || touch < t)) t = touch;
  }
  const at =
    wing >= 0
      ? mixv(core, root, Math.max(0, wing * clear - SYSTEM.shot.wingGap) / wide)
      : t < 0
        ? tip
        : mixv(root, tip, t);
  return [at[0], at[1] + height - up, at[2]];
}

export function spawnAt(
  w: World,
  f: Fighter,
  sp: Spawn,
  o: Pose,
  side: number,
  g: Goal,
): { at: V3; yaw: number } {
  const [right, up, front] = muzzleOffset(f, sp);
  const from: V3 = [right * side, up, front];
  if (sp.place === "ally") {
    const m = allyOf(w, f);
    const c = m && alive(m) ? m : f;
    const yaw = g.live ? bearing(c, g) : c.yaw;
    return { at: muzzle({ x: c.x, y: c.y, z: c.z, yaw }, from), yaw };
  }
  if (sp.place === "toward" && g.live) {
    const yaw = bearing(o, g);
    const far = Math.max(1, len2(g.x - o.x, g.z - o.z));
    const reach = Math.min(from[2], far);
    return {
      at: muzzle({ x: o.x, y: o.y + ((g.y - o.y) * reach) / far, z: o.z, yaw }, [
        from[0],
        from[1],
        reach,
      ]),
      yaw,
    };
  }
  return {
    at: isDetached(f, sp) ? detachedAt(w, f, from, g) : clearMuzzle(w, f, o, from),
    yaw: o.yaw,
  };
}

export const swings = (f: Fighter, sp: Spawn): boolean => trained(sp) && !isDetached(f, sp);
export const shinesOnTheMove = (f: Fighter, sp: Spawn): boolean =>
  sp.shot.kind === "laser" && f.action?.move === "free" && !f.turnedAround;

function yawToAim(o: Pose, right: number, g: Pick<Goal, "x" | "z">): number {
  const q = clamp(right / Math.max(0.001, len2(g.x - o.x, g.z - o.z)), -0.9, 0.9);
  return bearing(o, g) + atan2(q, Math.sqrt(1 - q * q));
}

export function trainGun(
  w: World,
  f: Fighter,
  sp: Spawn,
  g: Goal,
): { at: V3; yaw: number; goal: Goal } {
  const { x, y, z } = f;
  const [aside, up, front] = sp.from;
  const right = aside * f.side;
  const prey = preyAt(w, g, { x, y: y + up, z }, sp.shot.speed);
  const reach = reachOf(f.action);
  const side = f.turnedAround ? Infinity : reach.side;
  const yaw = f.yaw + clamp(wrap(yawToAim(f, right, prey) - f.yaw), -side, side);
  const gun = { x, y, z, yaw };
  const root = muzzle(gun, [right, up, 0]);
  const [flat, high] = [
    len2(prey.x - root[0], prey.z - root[2]),
    levelOf(w, sp.shot, prey) - root[1],
  ];
  const rise = clamp(atan2(high, flat), -reach.down, reach.up);
  const far = Math.max(front + 1, len3(flat, high, 0));
  const [tx, tz] = [root[0] + sin(yaw) * cos(rise) * far, root[2] + cos(yaw) * cos(rise) * far];
  const goal = { ...g, x: tx, z: tz, heart: prey.heart, met: true as const };
  goal.y = root[1] + sin(rise) * far - prey.heart;
  if (sp.shot.mirror) goal.y = levelOf(w, sp.shot, goal) - prey.heart;
  return { at: clearMuzzle(w, f, gun, [right, up, front], rise), yaw, goal };
}

export function withinNose(g: Goal, at: Readonly<V3>, yaw: number, nose: number): Goal {
  const off = wrap(atan2(g.x - at[0], g.z - at[2]) - yaw);
  if (Math.abs(off) <= nose) return g;
  const far = len2(g.x - at[0], g.z - at[2]);
  const way = yaw + clamp(off, -nose, nose);
  return { ...g, x: at[0] + sin(way) * far, z: at[2] + cos(way) * far, vx: 0, vz: 0 };
}

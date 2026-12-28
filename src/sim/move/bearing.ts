import { PI, atan2, clamp, cos, len2, len3, sin, turnTo, wrap } from "#/math.ts";
import { goalOf } from "#/sim/shots/index.ts";
import { bySlot, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM, reachOf, trains } from "#/tuning/index.ts";

interface Basis {
  fx: number;
  fz: number;
  rx: number;
  rz: number;
}

export function facing(f: Fighter, x: number, z: number): Basis {
  const [dx, dz] = [x - f.x, z - f.z];
  const d = len2(dx, dz);
  const [fx, fz] = d > 0.5 ? [dx / d, dz / d] : [sin(f.yaw), cos(f.yaw)];
  return { fx, fz, rx: -fz, rz: fx };
}

export function basis(w: World, f: Fighter): Basis {
  const { x, z } = bySlot(w, f.target) ?? f;
  return facing(f, x, z);
}

export function toGoal(w: World, f: Fighter): Basis {
  const { x, z } = goalOf(w, f);
  return facing(f, x, z);
}

export function lever(w: World, f: Fighter, x = f.input.x, y = f.input.y): [number, number] {
  if (!x && !y) return [0, 0];
  const b = basis(w, f);
  const l = len2(x, y);
  return [(b.fx * y + b.rx * x) / l, (b.fz * y + b.rz * x) / l];
}

export function aimAt(f: Fighter, t: Fighter): void {
  f.aimX = t.x;
  f.aimY = t.y;
  f.aimZ = t.z;
}

const GIMBAL = { side: Infinity, up: Infinity, down: Infinity };

export function followWithAim(f: Fighter, t: Fighter, turn: number): void {
  const reach = f.action && trains(f.action) ? reachOf(f.action) : GIMBAL;
  const side = f.turnedAround ? Infinity : reach.side;
  const [tx, ty, tz] = [t.x - f.x, t.y - f.y, t.z - f.z];
  const [ax, ay, az] = [f.aimX - f.x, f.aimY - f.y, f.aimZ - f.z];
  const far = len3(tx, ty, tz);
  const [from, to] = [wrap(atan2(ax, az) - f.yaw), wrap(atan2(tx, tz) - f.yaw)];
  const goal = clamp(to, -side, side);
  const across = side < PI ? goal - clamp(from, -side, side) : wrap(goal - from);
  const low = atan2(ay, len2(ax, az));
  const climb = clamp(atan2(ty, len2(tx, tz)), -reach.down, reach.up) - low;
  const off = len2(across * cos(low), climb);
  if (off <= turn && goal === to && climb + low === atan2(ty, len2(tx, tz))) return aimAt(f, t);
  const k = off > turn ? turn / off : 1;
  const [yaw, rise] = [f.yaw + goal - across * (1 - k), low + climb * k];
  f.aimX = f.x + sin(yaw) * cos(rise) * far;
  f.aimY = f.y + sin(rise) * far;
  f.aimZ = f.z + cos(yaw) * cos(rise) * far;
}

export function aimStraight(f: Fighter, far: number): void {
  f.aimX = f.x + sin(f.yaw) * far;
  f.aimY = f.y;
  f.aimZ = f.z + cos(f.yaw) * far;
}

export function turnToTarget(w: World, f: Fighter): void {
  const b = basis(w, f);
  f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), SYSTEM.move.stopTurn);
}

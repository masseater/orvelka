import { atan2, cos, len2, len3, sin, turnTo } from "#/math.ts";
import { goalOf } from "#/sim/shots/index.ts";
import { bySlot, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";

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

export function followWithAim(f: Fighter, t: Fighter, turn: number): void {
  const [ax, ay, az] = [f.aimX - f.x, f.aimY - f.y, f.aimZ - f.z];
  const [tx, ty, tz] = [t.x - f.x, t.y - f.y, t.z - f.z];
  const [far, near] = [len3(tx, ty, tz), len3(ax, ay, az)];
  const across = len3(ay * tz - az * ty, az * tx - ax * tz, ax * ty - ay * tx);
  const off = atan2(across, ax * tx + ay * ty + az * tz);
  if (off <= turn || across === 0) return aimAt(f, t);
  const [keep, gain] = [(sin(off - turn) * far) / (sin(off) * near), sin(turn) / sin(off)];
  f.aimX = f.x + ax * keep + tx * gain;
  f.aimY = f.y + ay * keep + ty * gain;
  f.aimZ = f.z + az * keep + tz * gain;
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

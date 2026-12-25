import { cos, len2, sin } from "#/math.ts";
import type { Fighter } from "#/sim/index.ts";
import type { Weights } from "#/tuning/index.ts";
import type { X, Y } from "./buttons.ts";
import type { Foe, Threat } from "./eye.ts";

export const DIRECTIONS: readonly (readonly [X, Y])[] = [
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [0, 1],
  [1, -1],
  [-1, -1],
  [0, -1],
];
export const STRAIGHT_DIRECTIONS = DIRECTIONS.filter(([x, y]) => !x || !y);

export interface Axes {
  forwardX: number;
  forwardZ: number;
  rightX: number;
  rightZ: number;
}

export function axesToward(me: Fighter, foe: Foe | undefined): Axes {
  const dx = foe ? foe.x - me.x : 0;
  const dz = foe ? foe.z - me.z : 0;
  const d = len2(dx, dz);
  const [fx, fz] = d > 0.5 ? [dx / d, dz / d] : [sin(me.yaw), cos(me.yaw)];
  return { forwardX: fx, forwardZ: fz, rightX: -fz, rightZ: fx };
}

export function distanceFromPath(
  a: { x: number; z: number },
  x: number,
  z: number,
  p: { x: number; z: number },
): number {
  const [ux, uz] = [x - a.x, z - a.z];
  const k = Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / Math.max(1, ux * ux + uz * uz));
  return k > 0 ? len2(a.x + ux * k - p.x, a.z + uz * k - p.z) : Infinity;
}

function crossesBeam(
  threat: Threat,
  a: { x: number; z: number },
  x: number,
  z: number,
  near: number,
): boolean {
  const l = Math.max(0.01, len2(threat.vx, threat.vz));
  const [ux, uz] = [threat.vx / l, threat.vz / l];
  if ((x - threat.x) * ux + (z - threat.z) * uz < 0) return false;
  const was = (a.x - threat.x) * uz - (a.z - threat.z) * ux;
  const now = (x - threat.x) * uz - (z - threat.z) * ux;
  return Math.abs(now) < near || was * now < 0;
}

export function hazardOf(
  threat: Threat,
  a: Fighter,
  x: number,
  z: number,
  W: Weights["heading"],
): number {
  if (threat.kind === "beam")
    return crossesBeam(threat, a, x, z, threat.radius + W.hazardMargin) ? W.crossesMineOrBeam : 0;
  if (threat.kind === "trap")
    return len2(threat.x - a.x, threat.z - a.z) >= threat.radius &&
      distanceFromPath(a, x, z, threat) < threat.radius
      ? W.crossesTrap
      : 0;
  return threat.kind === "mine" &&
    a.y - threat.y < threat.radius + W.hazardMargin &&
    distanceFromPath(a, x, z, threat) < threat.radius + W.hazardMargin
    ? W.crossesMineOrBeam
    : 0;
}

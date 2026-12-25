import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Take } from "./camera.ts";

export interface Pane {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Lens {
  least: number;
  most: number;
}

const RAD = Math.PI / 180;
const TURNS = 5;
const ZOOMS = 6;
const NEAREST = 0.5;
const STILL = 2e-4;
const SNUG = 2e-3;

const tangent = (fov: number): number => Math.tan((fov * RAD) / 2);

export const widened = (fov: number, aspect: number, k = 1): number =>
  Math.min(92, (Math.atan(tangent(fov) * Math.max(1, 1.7778 / aspect) ** k) * 2) / RAD);

const NARROW = { below: 1.2, by: 1.12 };
export const roomier = (fov: number, aspect: number): number =>
  fov * (aspect < NARROW.below ? NARROW.by : 1);

interface Spread {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function spread(eye: Vector3, points: readonly Vector3[], yaw: number, pitch: number): Spread {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const s = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
  for (const p of points) {
    const [x, y, z] = [p.x - eye.x, p.y - eye.y, p.z - eye.z];
    const out = x * sy + z * cy;
    const deep = Math.max(NEAREST, out * cp + y * sp);
    const [across, up] = [(z * sy - x * cy) / deep, (y * cp - out * sp) / deep];
    s.left = Math.min(s.left, across);
    s.right = Math.max(s.right, across);
    s.top = Math.max(s.top, up);
    s.bottom = Math.min(s.bottom, up);
  }
  return s;
}

function middle(points: readonly Vector3[]): Vector3 {
  const [lo, hi] = [new Vector3(1e9, 1e9, 1e9), new Vector3(-1e9, -1e9, -1e9)];
  for (const p of points) {
    lo.min(p);
    hi.max(p);
  }
  return lo.add(hi).multiplyScalar(0.5);
}

const swerve = (a: number, b: number, want: number): number =>
  ((a + b) / 2 - want) / (1 + (a * a + b * b) / 2);

export function aim(
  eye: Vector3,
  points: readonly Vector3[],
  pane: Pane,
  fov: number,
  aspect: number,
): { look: Vector3; over: number } {
  const tall = tangent(fov);
  const wide = tall * aspect;
  const to = middle(points).sub(eye);
  let yaw = Math.atan2(to.x, to.z);
  let pitch = Math.atan2(to.y, Math.hypot(to.x, to.z));
  const across = (pane.left + pane.right - 1) * wide;
  const up = (1 - pane.top - pane.bottom) * tall;
  let s = spread(eye, points, yaw, pitch);
  for (let n = 0; n < TURNS; n++) {
    const [turn, tilt] = [swerve(s.left, s.right, across), swerve(s.top, s.bottom, up)];
    if (Math.abs(turn) + Math.abs(tilt) < STILL) break;
    yaw -= turn;
    pitch = clamp(pitch + tilt, -1.4, 1.4);
    s = spread(eye, points, yaw, pitch);
  }
  const far = to.length();
  return {
    look: new Vector3(
      eye.x + Math.sin(yaw) * Math.cos(pitch) * far,
      eye.y + Math.sin(pitch) * far,
      eye.z + Math.cos(yaw) * Math.cos(pitch) * far,
    ),
    over: Math.max(
      (s.right - s.left) / (2 * wide * (pane.right - pane.left)),
      (s.top - s.bottom) / (2 * tall * (pane.bottom - pane.top)),
    ),
  };
}

export function zoom(
  eye: Vector3,
  points: readonly Vector3[],
  pane: Pane,
  { least, most }: Lens,
  aspect: number,
): { fov: number; over: number } {
  const [lo, hi] = [tangent(least), tangent(most)];
  let fov = most;
  let { over } = aim(eye, points, pane, fov, aspect);
  for (let n = 0; n < ZOOMS && Math.abs(over - 1) > SNUG; n++) {
    const closer = (Math.atan(clamp(tangent(fov) * over, lo, hi)) * 2) / RAD;
    if (Math.abs(closer - fov) < SNUG) break;
    fov = closer;
    ({ over } = aim(eye, points, pane, fov, aspect));
  }
  return { fov, over };
}

export type Path = (k: number, away: number) => Vector3;

const AWAY = 1.08;
const STEPS = 12;

export interface Fit {
  away: number;
  fov: number;
}

export function fitted(
  path: Path,
  points: readonly Vector3[],
  pane: Pane,
  lens: Lens,
  aspect: number,
): Fit {
  let away = 1;
  let end = zoom(path(1, away), points, pane, lens, aspect);
  for (let n = 0; n < STEPS && end.over > 1.01; n++)
    end = zoom(path(1, (away *= AWAY)), points, pane, lens, aspect);
  return { away, fov: end.fov };
}

export function shoot(
  path: Path,
  k: number,
  { away, fov }: Fit,
  points: readonly Vector3[],
  pane: Pane,
  aspect: number,
): Take {
  const eye = path(k, away);
  return { eye, look: aim(eye, points, pane, fov, aspect).look, fov, roll: 0 };
}

export function placed(
  { eye, look, fov }: Pick<Take, "eye" | "look" | "fov">,
  points: readonly Vector3[],
  aspect: number,
): Pane {
  const to = look.clone().sub(eye);
  const tall = tangent(fov);
  const s = spread(eye, points, Math.atan2(to.x, to.z), Math.atan2(to.y, Math.hypot(to.x, to.z)));
  const [x, y] = [
    (v: number): number => (v / (tall * aspect) + 1) / 2,
    (v: number): number => (1 - v / tall) / 2,
  ];
  return { left: x(s.left), right: x(s.right), top: y(s.top), bottom: y(s.bottom) };
}

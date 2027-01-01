import { atan2, clamp, cos, len2, len3, sin, turnTo } from "#/math.ts";
import { groundAt, segmentHit } from "#/sim/stage.ts";
import type { Shot, World } from "#/sim/state.ts";
import { SYSTEM, swarms, type Phase, type ShotSpec } from "#/tuning/index.ts";
import { bearing, type Mark } from "./goal.ts";

export type Flight = Pick<Shot, "spec" | "tracking" | "age" | "x" | "y" | "z" | "vx" | "vy" | "vz">;
export const radiusOf = (s: Pick<Shot, "spec" | "age">): number =>
  s.spec.radius + (s.spec.grow ?? 0) * s.age;

export const phaseOf = (s: Pick<Shot, "spec" | "age">): Phase | undefined =>
  s.spec.phases?.findLast((p) => s.age >= p.from);
export const homingRate = (s: Pick<Shot, "spec" | "age">): number =>
  phaseOf(s)?.home ?? s.spec.home;

export function accelerate(s: Flight): boolean {
  const p = phaseOf(s);
  if (!p) return false;
  const k = 1 + (p.speed / len3(s.vx, s.vy, s.vz) - 1) * SYSTEM.shot.phaseSurge;
  s.vx *= k;
  s.vy *= k;
  s.vz *= k;
  return p.seek === true && s.age === p.from;
}

export const isCurling = (s: ShotSpec): boolean => s.kind === "fin" || swarms(s);
export const finalDart = ({ phases }: ShotSpec): Phase | undefined =>
  phases?.some((p) => p.seek) ? phases.at(-1) : undefined;
export const headStart = ({ kind, delay = 0, life }: ShotSpec): number =>
  kind === "drone" && delay < life ? Math.max(0, delay - SYSTEM.shot.drone.limpDelay) : 0;

function arcRate(s: Flight, x: number, y: number, z: number): number {
  const v = len3(s.vx, s.vy, s.vz);
  const dx = x - s.x;
  const dy = y - s.y;
  const dz = z - s.z;
  const far = Math.max(0.001, len3(dx, dy, dz));
  const along = (dx * s.vx + dy * s.vy + dz * s.vz) / (far * v);
  if (along <= 0) return homingRate(s);
  return Math.min(
    homingRate(s),
    (2 * v * Math.sqrt(Math.max(0, 1 - along * along)) * SYSTEM.shot.tighten) / far,
  );
}

const framesTo = (s: Flight, to: Mark): number =>
  ((to.x - s.x) * s.vx + (to.z - s.z) * s.vz) / (s.vx * s.vx + s.vz * s.vz);
const riseTo = (up: number, frames: number): number =>
  up / frames + (SYSTEM.shot.skim.gravity * (frames + 1)) / 2;

export function bounceOn(s: Flight, to?: Mark): void {
  const { speed, home, hop = SYSTEM.shot.skim.hop, soar = 0 } = s.spec;
  const way = atan2(s.vx, s.vz);
  const a = to ? turnTo(way, bearing(s, to), home) : way;
  [s.vx, s.vy, s.vz] = [sin(a) * speed, hop, cos(a) * speed];
  if (!to || to.y - s.y <= SYSTEM.shot.skim.reach) return;
  const frames = framesTo(s, to);
  const reaches = (n: number): boolean => n > 0 && riseTo(to.y - s.y, n) <= soar;
  if (reaches(frames) && !reaches(frames - (2 * hop) / SYSTEM.shot.skim.gravity))
    s.vy = Math.max(hop, riseTo(to.y - s.y, frames));
}

export function leapOver(w: World, s: Shot, to?: Mark): number {
  const { gravity, leap } = SYSTEM.shot.skim;
  const hop = s.vy;
  const frames = to ? framesTo(s, to) : 0;
  let { x, y, z } = s;
  let v = hop;
  for (let n = 1, end = frames > 0 ? Math.min(leap.sight, frames) : leap.sight; n <= end; n++) {
    v -= gravity;
    const t = segmentHit(w.stage, x, y, z, x + s.vx, y + v, z + s.vz);
    const k = t < 0 ? 1 : t;
    x += s.vx * k;
    y += v * k;
    z += s.vz * k;
    if (t < 0) continue;
    if (v >= 0 || y - groundAt(w.stage, x, z, y + 1) >= 0.5) {
      const top = groundAt(w.stage, x + s.vx * 0.2, z + s.vz * 0.2, s.y + leap.height);
      const wait = n - 1 + k;
      return top > y
        ? clamp(
            (top + leap.spare - s.y) / Math.max(1, wait) + (gravity * (wait + 1)) / 2,
            hop,
            leap.most,
          )
        : hop;
    }
    end = Math.min(end, n + leap.early);
    y += 0.2;
    v = s.spec.hop ?? SYSTEM.shot.skim.hop;
  }
  return hop;
}

export function steer(s: Flight, tx: number, ty: number, tz: number, rate: number): number {
  const v = len3(s.vx, s.vy, s.vz);
  const dx = tx - s.x;
  const dy = ty - s.y;
  const dz = tz - s.z;
  const d = Math.max(0.001, len3(dx, dy, dz));
  const cx = s.vx / v;
  const cy = s.vy / v;
  const cz = s.vz / v;
  const ex = dx / d - cx;
  const ey = dy / d - cy;
  const ez = dz / d - cz;
  const e = len3(ex, ey, ez);
  const k = e < 1e-9 ? 0 : Math.min(1, rate / e);
  let nx = cx + ex * k;
  let ny = cy + ey * k;
  let nz = cz + ez * k;
  const n = Math.max(1e-6, len3(nx, ny, nz));
  nx /= n;
  ny /= n;
  nz /= n;
  s.vx = nx * v;
  s.vy = ny * v;
  s.vz = nz * v;
  return cx * (dx / d) + cy * (dy / d) + cz * (dz / d);
}

function tilt(s: Flight, at: Mark, rate: number): void {
  const flat = len2(s.vx, s.vz);
  const v = len2(flat, s.vy);
  const now = atan2(s.vy, flat);
  const rise = now + clamp(atan2(at.y - s.y, len2(at.x - s.x, at.z - s.z)) - now, -rate, rate);
  const k = (v * cos(rise)) / Math.max(1e-6, flat);
  [s.vx, s.vy, s.vz] = [s.vx * k, v * sin(rise), s.vz * k];
}

export function homeIn(
  s: Flight,
  at: Mark,
  rate = s.spec.kind === "fin" && !s.spec.phases ? arcRate(s, at.x, at.y, at.z) : homingRate(s),
): number {
  if (s.spec.tilt) tilt(s, at, s.spec.tilt);
  return steer(s, at.x, at.y, at.z, rate);
}

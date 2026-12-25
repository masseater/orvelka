import { clamp, cos, len3, sin } from "#/math.ts";
import { hurtAssist, hurtShot } from "#/sim/hit/index.ts";
import { ST, type Assist, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { SYSTEM, type ShotSpec } from "#/tuning/index.ts";
import { radiusOf } from "./flight.ts";

export function segToPole(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  x: number,
  z: number,
  low: number,
  top: number,
): { d: number; t: number } {
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const len = Math.max(low + 0.01, top) - low;
  const wx = ax - x;
  const wy = ay - low;
  const wz = az - z;
  const a = ux * ux + uy * uy + uz * uz;
  const b = uy * len;
  const c = len * len;
  const d = ux * wx + uy * wy + uz * wz;
  const e = len * wy;
  const den = a * c - b * b;
  let s = den > 1e-9 ? clamp((b * e - c * d) / den, 0, 1) : 0;
  let t = clamp((b * s + e) / c, 0, 1);
  s = a > 1e-9 ? clamp((b * t - d) / a, 0, 1) : 0;
  t = clamp((b * s + e) / c, 0, 1);
  const px = wx + ux * s;
  const py = wy + uy * s - len * t;
  const pz = wz + uz * s;
  return { d: len3(px, py, pz), t: s };
}

export type Body = Pick<Fighter, "state" | "x" | "y" | "z">;
export const segToBody = (
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  f: Body,
): { d: number; t: number } =>
  f.state === ST.down
    ? segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 1, f.y + 2)
    : segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 2.4, f.y + SYSTEM.body.height - 2.2);

function enterSphere(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  x: number,
  y: number,
  z: number,
  r: number,
): number {
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const wx = ax - x;
  const wy = ay - y;
  const wz = az - z;
  const c = wx * wx + wy * wy + wz * wz - r * r;
  if (c <= 0) return 0;
  const a = ux * ux + uy * uy + uz * uz;
  const b = ux * wx + uy * wy + uz * wz;
  const q = b * b - a * c;
  if (a < 1e-9 || b >= 0 || q < 0) return -1;
  const t = (-b - Math.sqrt(q)) / a;
  return t <= 1 ? t : -1;
}

export const wallHeight = (s: ShotSpec): number => s.tall ?? SYSTEM.shot.wallTall;

function wallHit(
  o: Shot,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const sn = sin(o.length);
  const cs = cos(o.length);
  const da = (ax - o.x) * sn + (az - o.z) * cs;
  const db = (bx - o.x) * sn + (bz - o.z) * cs;
  if ((da > 0 && db > 0) || (da < 0 && db < 0)) return -1;
  const t = da === db ? 0 : da / (da - db);
  const x = ax + (bx - ax) * t - o.x;
  const z = az + (bz - az) * t - o.z;
  const side = x * cs - z * sn;
  const y = ay + (by - ay) * t - o.y;
  return Math.abs(side) <= o.spec.radius && y >= -1 && y <= wallHeight(o.spec) ? t : -1;
}

export interface Block {
  t: number;
  wall?: Shot;
  unit?: Assist;
  dome?: Fighter;
}

const domeOf = (v: Fighter): number =>
  v.action?.barrier?.dome &&
  v.moveFrame >= v.action.barrier.from &&
  v.moveFrame <= v.action.barrier.to
    ? v.action.barrier.dome
    : 0;

export function firstObstacle(
  w: World,
  s: Shot,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  graze: boolean,
): Block | null {
  let best: Block | null = null;
  const keep = (b: Block): void => {
    if (b.t >= 0 && (!best || b.t < best.t)) best = b;
  };
  for (const v of w.fighters)
    if (v.team !== s.team && domeOf(v))
      keep({
        t: enterSphere(ax, ay, az, bx, by, bz, v.x, v.y + SYSTEM.body.center, v.z, domeOf(v)),
        dome: v,
      });
  const touched = (id: number): boolean => {
    const bit = 1 << (4 + (id % 26));
    if (s.spec.kind !== "laser" && s.hitMask & bit) return true;
    s.hitMask |= bit;
    return false;
  };
  const through = s.spec.pierce === true || s.spec.kind === "laser";
  for (const q of w.shots) {
    if (q.dead || (q.team === s.team && (q.bearer < 0 || q.bearer === s.owner))) continue;
    if (q.bearer >= 0 && q.spec.kind === "wall") {
      if (!s.spec.unblockable)
        keep({
          t: enterSphere(
            ax,
            ay,
            az,
            bx,
            by,
            bz,
            q.x,
            q.y + SYSTEM.body.center,
            q.z,
            q.spec.radius + radiusOf(s),
          ),
          wall: q,
        });
    } else if (q.spec.kind === "wall") keep({ t: wallHit(q, ax, ay, az, bx, by, bz), wall: q });
    else if (q.spec.kind === "drone" && q.hp > 0) {
      const t = enterSphere(ax, ay, az, bx, by, bz, q.x, q.y, q.z, q.spec.radius + radiusOf(s));
      if (t < 0) continue;
      if (!through) keep({ t, wall: q });
      else if (graze && !touched(q.id)) hurtShot(w, q, s.spec.dmg);
    }
  }
  for (const q of w.assists) {
    if (q.team === s.team || q.state !== "work") continue;
    const small = q.machine < 0;
    const r = segToPole(
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      q.x,
      q.z,
      small ? q.y : q.y + 2.4,
      small ? q.y : q.y + SYSTEM.assist.height - 2.2,
    );
    if (r.d > radiusOf(s) + (q.spec.shield ? SYSTEM.assist.shield : SYSTEM.assist.radius)) continue;
    if (q.spec.shield || !through) keep({ t: r.t, unit: q });
    else if (graze && !touched(q.id)) hurtAssist(w, q, s.spec.dmg);
  }
  return best;
}

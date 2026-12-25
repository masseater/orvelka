import { DEG, TAU, clamp, cos, len2, sin, wrap } from "#/math.ts";
import { groundAt, pushOut, segmentHit } from "#/sim/stage.ts";
import type { Fighter, Spot, World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { trace, type Leg } from "./plot.ts";

const SECTOR = TAU / SYSTEM.melee.path.sectors;
const AROUND = Array.from({ length: SYSTEM.melee.path.sectors }, (_, i) => wrap(i * SECTOR));
const INDEX = AROUND.map((_, i) => i);
const AHEAD = [2, 4];

function room(w: World, from: Spot, x: number, z: number): number {
  const r = len2(x, z);
  const y = from.y + SYSTEM.melee.path.eyeHeight;
  const past = 1 + SYSTEM.melee.path.wallGap / r;
  const k = segmentHit(w.stage, from.x, y, from.z, from.x + x * past, y, from.z + z * past, true);
  const far = w.stage.half - SYSTEM.body.radius;
  const edge = Math.min(
    ...[
      [from.x, x],
      [from.z, z],
    ].map(([at, go]) =>
      Math.abs(at! + go!) > far ? clamp(((go! < 0 ? -far : far) - at!) / go!, 0, 1) : 1,
    ),
  );
  return Math.min(edge * r, k < 0 ? r : clamp(k * past * r - SYSTEM.melee.path.wallGap, 0, r));
}
const aimOf = ({ aimX: x, aimY: y, aimZ: z }: Fighter): Spot => ({ x, y, z });
export const roomAhead = (w: World, f: Fighter, far: number): number =>
  room(w, f, sin(f.yaw) * far, cos(f.yaw) * far);

export function planned(
  f: Pick<Fighter, "pathHeading" | "meleeSide">,
  leg: Leg,
  at: number,
): [x: number, z: number, up: number] {
  const [turn, out, up] = trace(leg, at);
  const a = f.pathHeading + f.meleeSide * turn * DEG;
  const near =
    leg.beside && Math.abs(out) < SYSTEM.melee.path.besideWidth
      ? 1 - (out * out) / (SYSTEM.melee.path.besideWidth * SYSTEM.melee.path.besideWidth)
      : 0;
  const wide = f.meleeSide * SYSTEM.melee.path.beside * near * near;
  return [sin(a) * out + cos(a) * wide, cos(a) * out - sin(a) * wide, up];
}

const swerved = (x: number, z: number, turn: number, k = 1): [x: number, z: number] => [
  (x * cos(turn) + z * sin(turn)) * k,
  (z * cos(turn) - x * sin(turn)) * k,
];

function swing(free: readonly number[], need: number, from: number, to: number): number {
  const near = wrap(to - from);
  const round = near - (near < 0 ? -TAU : TAU);
  const shut = (way: number): number => {
    const [low, high] = way < 0 ? [from + way, from] : [from, from + way];
    let n = 0;
    for (let i = Math.floor(low / SECTOR) + 1; i * SECTOR < high; i++)
      if (
        free[
          ((i % SYSTEM.melee.path.sectors) + SYSTEM.melee.path.sectors) % SYSTEM.melee.path.sectors
        ]! < need
      )
        n++;
    return n;
  };
  return shut(round) < shut(near) ? round : near;
}

function heave(w: World, f: Fighter, leg: Leg, at: number): number {
  const rise = (k: number, now: number): number => {
    const [x, z, up] = planned(f, leg, k);
    const [dx, dz] = swerved(x, z, f.pathSwerve);
    return Math.max(
      0,
      groundAt(w.stage, f.aimX + dx, f.aimZ + dz, f.aimY + SYSTEM.melee.path.eyeHeight) -
        f.aimY -
        Math.max(up, now),
    );
  };
  const [, , now] = planned(f, leg, at);
  const soon = Math.max(...AHEAD.map((k) => rise(at < 0 ? Math.min(at + k, 0) : at + k, now)));
  const drop =
    at < 0
      ? Math.max(SYSTEM.melee.path.dropMax, (f.pathLift - rise(0, -Infinity)) / -at)
      : SYSTEM.melee.path.dropMax;
  return Math.max(
    rise(at, now),
    f.pathLift + clamp(soon - f.pathLift, -drop, SYSTEM.melee.path.hopMax),
  );
}

export function steer(w: World, f: Fighter, leg: Leg, at: number): void {
  f.pathLift = heave(w, f, leg, at);
  const [x, z] = planned(f, leg, at);
  const r = len2(x, z);
  if (r <= SYSTEM.melee.path.wallGap) return;
  const aim = aimOf(f);
  const look = (turn: number): number => room(w, aim, ...swerved(x, z, turn));
  const ahead = look(0);
  if (ahead >= r && !f.pathSwerve && !f.pathPull) return;
  const berth = Math.min(r, SYSTEM.melee.path.minRoom);
  const free = AROUND.map((a, i) => (i ? look(a) : ahead));
  const cost = (i: number): number =>
    Math.abs(AROUND[i]!) +
    SYSTEM.melee.path.swerveCost * Math.abs(swing(free, berth, f.pathSwerve, AROUND[i]!));
  const best = (need: number): number | undefined => {
    const open = INDEX.filter((i) => free[i]! >= need);
    return open.length ? open.reduce((p, q) => (cost(q) < cost(p) ? q : p)) : undefined;
  };
  const whole = ahead >= r ? 0 : best(r);
  let goal = AROUND[whole ?? best(berth) ?? 0]!;
  let shut = goal - (goal < 0 ? -SECTOR : SECTOR);
  for (let i = 0; goal && i < SYSTEM.melee.path.halvings; i++) {
    const mid = (shut + goal) / 2;
    if (look(mid) >= (whole === undefined ? berth : r)) goal = mid;
    else shut = mid;
  }
  if (goal !== f.pathSwerve)
    f.pathSwerve = wrap(
      f.pathSwerve +
        clamp(
          swing(free, berth, f.pathSwerve, goal),
          -SYSTEM.melee.path.swerveMax,
          SYSTEM.melee.path.swerveMax,
        ),
    );
  f.pathPull += clamp(
    r - look(f.pathSwerve) - f.pathPull,
    -SYSTEM.melee.path.pullMax,
    SYSTEM.melee.path.pullMax,
  );
}

export function spotAt(w: World, f: Fighter, leg: Leg, at: number): Spot {
  const [x, z, up] = planned(f, leg, at);
  const r = len2(x, z);
  const [dx, dz] =
    r > SYSTEM.melee.path.wallGap
      ? swerved(x, z, f.pathSwerve, Math.max(SYSTEM.melee.path.wallGap, r - f.pathPull) / r)
      : [x, z];
  const eye = f.aimY + SYSTEM.melee.path.eyeHeight;
  const p = { x: f.aimX + dx, y: eye, z: f.aimZ + dz, vx: 0, vy: 0, vz: 0 };
  pushOut(w.stage, p);
  return {
    x: p.x,
    y: Math.max(f.aimY + up + f.pathLift, groundAt(w.stage, p.x, p.z, eye)),
    z: p.z,
  };
}

export function strideOf(w: World, f: Fighter): number {
  const { vx, vy, vz } = f;
  const p = { x: f.x + vx, y: f.y + vy, z: f.z + vz, vx, vy, vz };
  pushOut(w.stage, p);
  return len2(p.x - f.x, p.z - f.z);
}

export function openSide(w: World, f: Fighter): 1 | -1 {
  const [a, aim] = [f.pathHeading, aimOf(f)];
  const free = (side: 1 | -1): number =>
    room(
      w,
      aim,
      cos(a) * side * SYSTEM.melee.path.releaseRoom,
      -sin(a) * side * SYSTEM.melee.path.releaseRoom,
    );
  return free(-1) > free(1) ? -1 : 1;
}

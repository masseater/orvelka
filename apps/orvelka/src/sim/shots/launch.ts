import { atan2, clamp, cos, len2, len3, sin } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { groundAt } from "#/sim/stage.ts";
import {
  allyOf,
  bySlot,
  emit,
  nextId,
  type Fighter,
  type Pose,
  type Shot,
  type World,
} from "#/sim/state.ts";
import { SYSTEM, trained, trains, type Cling, type ShotSpec, type Spawn } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { finalDart, headStart, isCurling, leapOver } from "./flight.ts";
import {
  bearing,
  goalOf,
  interceptPoint,
  ledBy,
  levelOf,
  limpTarget,
  preyAt,
  type Goal,
} from "./goal.ts";
import { shinesOnTheMove, spawnAt, trainGun, withinNose } from "./muzzle.ts";

export const turnsBody = (f: Fighter, sp: Spawn): boolean =>
  sp.shot.kind === "laser" &&
  !shinesOnTheMove(f, sp) &&
  !!f.action?.spawns?.every((q) => q === sp || q.shot.kind !== "laser");
export const facesFoe = ({ action: a, turnedAround }: Fighter): boolean =>
  a !== null && (a.face === "follow" || turnedAround === 1 || (a.face === "snap" && trains(a)));
export const poseFacing = ({ x, y, z }: Pose, yaw: number): Pose => ({ x, y, z, yaw });

interface Gun {
  at: V3;
  yaw: number;
  yawOff: number;
  pitchOff: number;
  goal: Goal;
  body: number;
}

function gunOf(w: World, f: Fighter, sp: Spawn, g: Goal, unit?: Pose): Gun {
  const side = unit ? 1 : f.side;
  const off = { yawOff: (sp.yaw ?? 0) * side, pitchOff: sp.pitch ?? 0 };
  if (!unit && g.live && trained(sp)) {
    const gun = trainGun(w, f, sp, g);
    return { ...gun, ...off, body: turnsBody(f, sp) ? gun.yaw : f.yaw };
  }
  const { at, yaw } = spawnAt(w, f, sp, unit ?? f, side, g);
  const goal = sp.nose !== undefined && g.live ? withinNose(g, at, yaw, sp.nose) : g;
  return { at, yaw, ...off, goal, body: f.yaw };
}

export function aimFor(w: World, f: Fighter, sp: Spawn): { goal: Goal; yaw: number } {
  const goal = ledBy(goalOf(w, f), f, sp.shot);
  const turns = facesFoe(f) && goal.slot >= 0;
  return { goal, yaw: turns ? bearing(f, goal) : f.yaw };
}

export function lineOfFire(w: World, f: Fighter, sp: Spawn): { at: V3; way: V3; far: number } {
  const { goal, yaw } = aimFor(w, f, sp);
  const gun = gunOf(w, { ...f, yaw }, sp, goal);
  const { dx, dy, dz, far } = courseOf(w, sp.shot, gun);
  return { at: gun.at, way: [dx, dy, dz], far };
}

export function fire(
  w: World,
  f: Fighter,
  sp: Spawn,
  source: string,
  rate: number,
  g: Goal,
  unit?: Pose,
): void {
  if (sp.over) return dropFromAbove(w, f, sp, source, rate, g);
  const { at, yaw, yawOff, pitchOff, goal, body } = gunOf(w, f, sp, g, unit);
  f.yaw = body;
  const shot = launch(w, f, sp.shot, at, yaw, yawOff, pitchOff, source, rate, goal);
  if (unit) return;
  if (sp.shot.kind === "laser") shot.spawnIndex = f.action?.spawns?.indexOf(sp) ?? 0;
}

export const nextChild = ({ spec: { child, shots = 1 }, hits }: Shot): ShotSpec | undefined =>
  hits < shots - 1 ? child : (child?.last ?? child);

export function releaseChild(w: World, f: Fighter, s: Shot, g: Goal): void {
  const { child, shots = 1, look, life } = s.spec;
  const next = nextChild(s)!;
  s.hits++;
  if (g.live) s.length = bearing(s, g);
  launch(w, f, next, [s.x, s.y, s.z], s.length, 0, 0, s.source, s.damageRate, g);
  if (s.hits < shots) return;
  if (child!.look === look) s.dead = 1;
  else s.age = Math.max(s.age, life - 20);
}

export function relay(w: World, f: Fighter, source: string, g: Goal): void {
  let wait = 0;
  for (const s of w.shots) {
    const { child, shots = 1, every = 0 } = s.spec;
    if (
      s.dead ||
      s.fuse ||
      s.owner !== f.slot ||
      !child ||
      !s.spec.relay?.includes(source) ||
      s.hits >= shots
    )
      continue;
    if (wait) [s.fuse, s.target] = [wait + 1, g.slot];
    else releaseChild(w, f, s, g);
    wait += every;
  }
}

export function addShot(
  w: World,
  f: Fighter,
  s: ShotSpec,
  source: string,
  rate: number,
  at: { x: number; y: number; z: number },
  o: Partial<Shot>,
): Shot {
  const { x, y, z } = at;
  const shot: Shot = {
    id: nextId(f),
    spec: s,
    owner: f.slot,
    team: f.team,
    target: -1,
    tracking: 0,
    lostFor: 0,
    x,
    y,
    z,
    prevX: x,
    prevY: y,
    prevZ: z,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    dead: 0,
    hitMask: 0,
    hits: 0,
    hp: s.hp ?? 0,
    damageRate: rate,
    length: 0,
    source,
    spawnIndex: 0,
    mirroredLength: 0,
    fuse: 0,
    bearer: -1,
    ...o,
  };
  w.shots.push(shot);
  return shot;
}

export function stickToBearer(w: World, s: Shot): void {
  const v = bySlot(w, s.bearer);
  if (!v || !alive(v)) {
    s.dead = 1;
    return;
  }
  s.x = v.x;
  s.y = s.spec.kind === "pool" ? groundAt(w.stage, v.x, v.z, v.y + 4) : v.y;
  s.z = v.z;
}

function bearerOf(w: World, f: Fighter, cling: Cling | undefined): number {
  if (!cling || cling === "foe") return -1;
  const m = cling === "ally" ? allyOf(w, f) : undefined;
  return m && alive(m) ? m.slot : f.slot;
}

const fuseOf = (w: World, g: Goal, { blast }: ShotSpec, frames: number): number =>
  blast && limpTarget(w, g)?.grounded === 0 ? frames : 0;

function dropFromAbove(
  w: World,
  f: Fighter,
  sp: Spawn,
  source: string,
  rate: number,
  g: Goal,
): void {
  const T = Math.round(sp.over! / sp.shot.speed);
  const at = g.live
    ? interceptPoint(w, g, T)
    : { x: f.x + sin(f.yaw) * 60, y: f.y, z: f.z + cos(f.yaw) * 60 };
  const [x, y, z] = [at.x + sp.from[0], at.y + sp.over!, at.z + sp.from[2]];
  const { id } = addShot(
    w,
    f,
    sp.shot,
    source,
    rate,
    { x, y, z },
    { target: g.slot, vy: -sp.shot.speed, fuse: fuseOf(w, g, sp.shot, T) },
  );
  emit(w, "shoot", f, 1, `${source}|${sp.shot.look}`, id, { x, y, z });
}

function maxCurl(s: Pick<ShotSpec, "home" | "speed">, far: number): number {
  const q = Math.min(1, (far * s.home) / (2 * s.speed));
  return atan2(q, Math.sqrt(1 - q * q)) * SYSTEM.shot.curlShare;
}

interface Course {
  dx: number;
  dy: number;
  dz: number;
  far: number;
  yawOff: number;
  q: Pick<Goal, "x" | "y" | "z" | "heart">;
  t: Fighter | undefined;
  dart: ReturnType<typeof finalDart> | undefined;
}

function courseOf(
  w: World,
  s: ShotSpec,
  { at, yaw, yawOff, pitchOff, goal: g }: Omit<Gun, "body">,
): Course {
  let dx = sin(yaw);
  let dy = 0;
  let dz = cos(yaw);
  let far = 0;
  const t = limpTarget(w, g);
  const dart = t && finalDart(s);
  const q = preyAt(w, g, { x: at[0], y: at[1], z: at[2] }, s.run ?? (dart ?? s).speed);
  if (g.live) {
    dx = q.x - at[0];
    dy = levelOf(w, s, q) - at[1];
    dz = q.z - at[2];
    far = Math.max(0.001, len3(dx, dy, dz));
    dx /= far;
    dy /= far;
    dz /= far;
  }
  if (g.live && (dart ?? (isCurling(s) && !s.phases)) && (yawOff || pitchOff)) {
    const k = Math.min(1, maxCurl(dart ?? s, far) / len2(yawOff, pitchOff));
    yawOff *= k;
    pitchOff *= k;
  }
  if (yawOff || pitchOff) {
    const flat = Math.max(0.0001, len2(dx, dz));
    const a = atan2(dx, dz) + yawOff;
    const rise = atan2(dy, flat);
    const e = (s.phases && !dart ? Math.max(0, rise) : rise) + pitchOff;
    dx = sin(a) * cos(e);
    dz = cos(a) * cos(e);
    dy = sin(e);
  }
  return { dx, dy, dz, far, yawOff, q, t, dart };
}

export function launch(
  w: World,
  f: Fighter,
  s: ShotSpec,
  at: Readonly<V3>,
  yaw: number,
  yawOff: number,
  pitchOff: number,
  source: string,
  rate: number,
  g: Goal,
): Shot {
  const { lobFrames, lobFramesMin } = SYSTEM.shot;
  const course = courseOf(w, s, { at, yaw, yawOff, pitchOff, goal: g });
  const { dx, dy, dz, far, q, t, dart } = course;
  const { speed } = dart ?? s;
  const shot = addShot(
    w,
    f,
    s,
    source,
    rate,
    { x: at[0], y: at[1], z: at[2] },
    {
      target: g.slot,
      tracking: g.track ? 1 : 0,
      vx: dx * speed,
      vy: dy * speed,
      vz: dz * speed,
      age: dart?.from ?? (t ? headStart(s) : 0),
    },
  );
  if (s.kind === "lob") {
    const T = t
      ? clamp(len2(g.x - at[0], g.z - at[2]) / s.speed / 2, lobFramesMin, lobFrames)
      : lobFrames;
    const to = g.live
      ? interceptPoint(w, g, T)
      : { x: at[0] + sin(yaw) * 120, y: 0, z: at[2] + cos(yaw) * 120, heart: g.heart };
    const a = atan2(to.x - at[0], to.z - at[2]) + course.yawOff;
    const d = len2(to.x - at[0], to.z - at[2]);
    shot.vx = (sin(a) * d) / T;
    shot.vz = (cos(a) * d) / T;
    shot.vy =
      ((t ? to.y + to.heart : groundAt(w.stage, to.x, to.z, 60)) - at[1]) / T +
      0.5 * SYSTEM.shot.gravity * T;
    shot.fuse = fuseOf(w, g, s, Math.round(T));
  } else if (s.kind === "drone" || s.kind === "wall" || s.kind === "fog" || s.kind === "pool") {
    const flat = (s.run ?? 0) / Math.max(0.0001, len2(dx, dz));
    shot.vx = dx * flat;
    shot.vy = 0;
    shot.vz = dz * flat;
    if (s.kind === "wall" || s.kind === "pool") shot.y = groundAt(w.stage, at[0], at[2], at[1] + 4);
    shot.length = s.kind === "wall" && s.run ? atan2(dx, dz) : yaw;
    shot.bearer = bearerOf(w, f, s.cling);
    if (shot.bearer >= 0) stickToBearer(w, shot);
  } else if (s.kind === "laser") {
    shot.vx = dx;
    shot.vy = dy;
    shot.vz = dz;
  } else if (s.kind === "skim") {
    const to = { x: q.x, y: q.y + q.heart, z: q.z };
    const n = len2(q.x - at[0], q.z - at[2]) / speed;
    const passesOver =
      at[1] - to.y - (SYSTEM.shot.skim.gravity * n * (n + 1)) / 2 > 2 * SYSTEM.body.hurt;
    const floats = t
      ? !t.grounded
      : s.soar !== undefined && to.y - groundAt(w.stage, q.x, q.z, q.y) > SYSTEM.shot.skim.reach;
    if (g.live && (passesOver || floats))
      shot.vy += (SYSTEM.shot.skim.gravity * (far / speed + 1)) / 2;
    else {
      const flat = speed / Math.max(0.0001, len2(dx, dz));
      [shot.vx, shot.vy, shot.vz] = [dx * flat, 0, dz * flat];
      shot.vy = leapOver(w, shot, g.live ? to : undefined);
    }
  }
  emit(
    w,
    "shoot",
    f,
    0,
    `${source}|${s.look}`,
    shot.id,
    shot.bearer < 0 ? { x: at[0], y: at[1], z: at[2] } : shot,
  );
  return shot;
}

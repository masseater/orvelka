import { type Cling, type Fells, type Phase, REACTIONS, SYSTEM, type ShotSpec, type Spawn, launches, swarms } from "../tuning.ts";
import { steadied } from "./cancel.ts";
import { atan2, clamp, cos, len2, len3, sin, turnTo, wrap } from "./math.ts";
import { hurtAssist, hurtShot, type Hit, type Pose } from "./hit.ts";
import { flung, limp, limpOrLying } from "./rouse.ts";
import { groundAt, segmentHit, surfaceAt } from "./stage.ts";
import { ST, type Assist, type Fighter, type Shot, type World, alive, allyOf, burstOf, bySlot, emit, heartOf, nextId, serial, spec } from "./state.ts";
import { erode } from "./walls.ts";

const { drone: DRONE, mine: MINE, boomerang: BOOMERANG, skim: SKIM, pool: POOL, roll: WALL } = SYSTEM.shot;
export const LASER_TICK = 3;

export type Flight = Pick<Shot, "spec" | "track" | "age" | "x" | "y" | "z" | "vx" | "vy" | "vz">;
export const reachOf = (s: Pick<Shot, "spec" | "age">): number => s.spec.radius + (s.spec.grow ?? 0) * s.age;

const phaseOf = (s: Pick<Shot, "spec" | "age">): Phase | undefined => s.spec.phases?.findLast((p) => s.age >= p.from);
export const homeOf = (s: Pick<Shot, "spec" | "age">): number => phaseOf(s)?.home ?? s.spec.home;

export function stoke(s: Flight): boolean {
  const p = phaseOf(s);
  if (!p) return false;
  const k = 1 + (p.speed / len3(s.vx, s.vy, s.vz) - 1) * SYSTEM.shot.phaseSurge;
  s.vx *= k;
  s.vy *= k;
  s.vz *= k;
  return p.seek === true && s.age === p.from;
}

const inFog = (s: Shot, x: number, y: number, z: number): boolean => len2(x - s.x, z - s.z) < s.spec.radius && Math.abs(y - s.y) < SYSTEM.fog.tall;

export function veiled(w: World, t: Fighter, x: number, y: number, z: number): boolean {
  if (len2(t.x - x, t.z - z) <= SYSTEM.fog.clear) return false;
  return w.shots.some((s) => s.spec.kind === "fog" && !s.dead && s.team === t.team && (inFog(s, t.x, t.y, t.z) || inFog(s, x, y, z)));
}

export interface Lock {
  target: Fighter | undefined;
  dist: number;
  red: boolean;
}

export function lockOn(w: World, f: Fighter, t: Fighter | undefined): Lock {
  if (!t) return { target: undefined, dist: 999, red: false };
  const dx = t.x - f.x;
  const dy = t.y - f.y;
  const dz = t.z - f.z;
  const flat = len2(dx, dz);
  const limit = spec(f).lock + (burstOf(f)?.lockBonus ?? 0);
  const steep = !limp(t) && Math.abs(dy) > flat * SYSTEM.lock.steep && len3(dx, dy, dz) > SYSTEM.lock.near;
  return { target: t, dist: len3(dx, dy, dz), red: alive(t) && len3(dx, dy, dz) <= limit && !steep && !veiled(w, t, f.x, f.y, f.z) };
}

export const lockState = (w: World, f: Fighter): Lock => lockOn(w, f, bySlot(w, f.target));

export interface Goal {
  slot: number;
  live: boolean;
  track: boolean;
  x: number; y: number; z: number;
  heart: number;
  vx: number; vz: number;
}

type Prey = Pick<Goal, "x" | "y" | "z" | "heart">;

export function goalAt(slot: number, t: Fighter | undefined, track: boolean): Goal {
  const live = t !== undefined && alive(t);
  return { slot, live, track: track && live, x: t?.x ?? 0, y: t?.y ?? 0, z: t?.z ?? 0, heart: heartOf(t), vx: t?.vx ?? 0, vz: t?.vz ?? 0 };
}

export function goalOf(w: World, f: Fighter, still = steadied(f)): Goal {
  const t = bySlot(w, f.mark);
  const g = goalAt(f.mark, t, f.actTrack === 1);
  return f.actTrack && (!still || (t && limpOrLying(t))) ? g : { ...g, track: false, x: f.aimX, y: f.aimY, z: f.aimZ, vx: 0, vz: 0 };
}

export const bearing = (a: { x: number; z: number }, b: { x: number; z: number }): number => atan2(b.x - a.x, b.z - a.z);

type Point = [number, number, number];

export function muzzle(o: Pose, from: Readonly<Point>): Point {
  const s = sin(o.yaw);
  const c = cos(o.yaw);
  return [o.x - c * from[0] + s * from[2], o.y + from[1], o.z + s * from[0] + c * from[2]];
}

const parted = (f: Fighter, sp: Spawn): boolean => sp.away !== undefined && f.mode === 1;
const mouth = (f: Fighter, sp: Spawn): Readonly<Point> => (parted(f, sp) ? sp.away! : sp.from);

const along = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function floatAt(w: World, f: Fighter, away: Readonly<Point>, g: { live: boolean; x: number; z: number }): Point {
  const core: Point = [f.x, f.y + away[1], f.z];
  const at = muzzle({ x: f.x, y: f.y, z: f.z, yaw: g.live ? bearing(f, g) : f.yaw }, away);
  const t = segmentHit(w.stage, ...core, ...at);
  return t < 0 ? at : along(core, at, Math.max(0, t - 1 / len2(away[0], away[2])));
}

function barrel(w: World, f: Fighter, o: Pose, from: Point): Point {
  const up = from[1] < SYSTEM.body.stepUp ? SYSTEM.body.center : from[1];
  const core: Point = [o.x, o.y + up, o.z];
  const root = muzzle(o, [from[0], up, 0]);
  const tip = muzzle(o, [from[0], up, from[2]]);
  const wide = Math.abs(from[0]);
  const clear = wide + SYSTEM.shot.wingGap;
  const wing = clear > SYSTEM.body.radius ? segmentHit(w.stage, ...core, ...along(core, root, clear / wide)) : -1;
  let t = segmentHit(w.stage, ...root, ...tip);
  for (const v of w.fighters) {
    if (v.team === f.team || !alive(v)) continue;
    const near = segToPole(...root, ...tip, v.x, v.z, tip[1] - 1, tip[1] + 1);
    const touch = Math.max(0, near.t - BODY / Math.max(0.001, Math.abs(from[2])));
    if (near.d <= BODY + wide && (t < 0 || touch < t)) t = touch;
  }
  const at = wing >= 0 ? along(core, root, Math.max(0, wing * clear - SYSTEM.shot.wingGap) / wide) : t < 0 ? tip : along(root, tip, t);
  return [at[0], o.y + from[1], at[2]];
}

function seat(w: World, f: Fighter, sp: Spawn, o: Pose, side: number, g: Goal): { at: Point; yaw: number } {
  const [right, up, front] = mouth(f, sp);
  const from: Point = [right * side, up, front];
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
    return { at: muzzle({ x: o.x, y: o.y + ((g.y - o.y) * reach) / far, z: o.z, yaw }, [from[0], from[1], reach]), yaw };
  }
  return { at: parted(f, sp) ? floatAt(w, f, from, g) : barrel(w, f, o, from), yaw: o.yaw };
}

const turns = (f: Fighter, sp: Spawn): boolean => sp.shot.kind === "laser" && !!f.act?.spawns?.every((q) => q === sp || q.shot.kind !== "laser");

function sight(o: Pose, right: number, g: Goal): number {
  const q = clamp(right / Math.max(0.001, len2(g.x - o.x, g.z - o.z)), -0.9, 0.9);
  return bearing(o, g) + atan2(q, Math.sqrt(1 - q * q));
}

function ahead(g: Goal, at: Readonly<Point>, yaw: number, nose: number): Goal {
  const off = wrap(atan2(g.x - at[0], g.z - at[2]) - yaw);
  if (Math.abs(off) <= nose) return g;
  const far = len2(g.x - at[0], g.z - at[2]);
  const way = yaw + clamp(off, -nose, nose);
  return { ...g, x: at[0] + sin(way) * far, z: at[2] + cos(way) * far, vx: 0, vz: 0 };
}

export function fire(w: World, f: Fighter, sp: Spawn, source: string, rate: number, g: Goal, unit?: Pose): void {
  if (sp.over) return strike(w, f, sp, source, rate, g);
  const side = unit ? 1 : f.side;
  if (!unit && g.live && !sp.nose && turns(f, sp)) f.yaw = sight(f, mouth(f, sp)[0] * side, g);
  const { at, yaw } = seat(w, f, sp, unit ?? f, side, g);
  const goal = sp.nose !== undefined && g.live ? ahead(g, at, yaw, sp.nose) : g;
  const shot = launch(w, f, sp.shot, at, yaw, (sp.yaw ?? 0) * side, sp.pitch ?? 0, source, rate, goal);
  if (unit) return;
  if (sp.shot.kind === "laser") shot.spot = f.act?.spawns?.indexOf(sp) ?? 0;
}

function release(w: World, f: Fighter, s: Shot, g: Goal): void {
  const { child, shots = 1, look, life } = s.spec;
  s.hits++;
  if (g.live) s.length = bearing(s, g);
  launch(w, f, child!, [s.x, s.y, s.z], s.length, 0, 0, s.source, s.rate, g);
  if (s.hits < shots) return;
  if (child!.look === look) s.dead = 1;
  else s.age = Math.max(s.age, life - 20);
}

export function relay(w: World, f: Fighter, source: string, g: Goal): void {
  let wait = 0;
  for (const s of w.shots) {
    const { child, shots = 1, every = 0 } = s.spec;
    if (s.dead || s.fuse || s.owner !== f.slot || !child || !s.spec.relay?.includes(source) || s.hits >= shots) continue;
    if (wait) [s.fuse, s.target] = [wait + 1, g.slot];
    else release(w, f, s, g);
    wait += every;
  }
}

function place(w: World, f: Fighter, s: ShotSpec, source: string, rate: number, at: { x: number; y: number; z: number }, o: Partial<Shot>): Shot {
  const { x, y, z } = at;
  const shot: Shot = {
    id: nextId(f), spec: s, owner: f.slot, team: f.team, target: -1, track: 0, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0,
    age: 0, dead: 0, hitMask: 0, hits: 0, hp: s.hp ?? 0, rate, length: 0, source, spot: 0, after: 0, fuse: 0, on: -1, ...o,
  };
  w.shots.push(shot);
  return shot;
}

function follow(w: World, s: Shot): void {
  const v = bySlot(w, s.on);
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

const limpOf = (w: World, g: Goal): Fighter | undefined => {
  const t = g.track ? bySlot(w, g.slot) : undefined;
  return t && limp(t) ? t : undefined;
};

const preyOf = (t: Fighter): Prey => ({ x: t.x, y: t.y, z: t.z, heart: heartOf(t) });

export function drop(w: World, t: Fighter, frames: number): Prey {
  const at = flung(w.stage, t, frames);
  const floor = groundAt(w.stage, at.x, at.z, t.y);
  return { ...at, y: Math.max(at.y, floor), heart: t.st === ST.knock && at.y <= floor ? SYSTEM.body.lying : heartOf(t) };
}

function due(w: World, t: Fighter, from: Mark, pace: number): Prey {
  let at = preyOf(t);
  for (let i = 0; i < 3; i++) at = drop(w, t, Math.min(SYSTEM.shot.lobFrames, Math.round(len3(at.x - from.x, at.y + at.heart - from.y, at.z - from.z) / pace)));
  return at;
}

function meet(w: World, g: Goal, frames: number): Prey {
  const t = limpOf(w, g);
  if (t) return drop(w, t, frames);
  const lead = g.track ? frames * SYSTEM.shot.leadShare : 0;
  return { x: g.x + g.vx * lead, y: g.y, z: g.z + g.vz * lead, heart: g.heart };
}

const fuseOf = (w: World, g: Goal, { blast }: ShotSpec, frames: number): number => (blast && limpOf(w, g)?.grounded === 0 ? frames : 0);

function strike(w: World, f: Fighter, sp: Spawn, source: string, rate: number, g: Goal): void {
  const T = Math.round(sp.over! / sp.shot.speed);
  const at = g.live ? meet(w, g, T) : { x: f.x + sin(f.yaw) * 60, y: f.y, z: f.z + cos(f.yaw) * 60 };
  const [x, y, z] = [at.x + sp.from[0], at.y + sp.over!, at.z + sp.from[2]];
  const { id } = place(w, f, sp.shot, source, rate, { x, y, z }, { target: g.slot, vy: -sp.shot.speed, fuse: fuseOf(w, g, sp.shot, T) });
  emit(w, "shoot", f, 1, `${source}|${sp.shot.look}`, id, { x, y, z });
}

const curls = (s: ShotSpec): boolean => s.kind === "fin" || swarms(s);
const dartOf = ({ phases }: ShotSpec): Phase | undefined => (phases?.some((p) => p.seek) ? phases.at(-1) : undefined);
const eager = ({ kind, delay = 0, life }: ShotSpec): number => (kind === "drone" && delay < life ? Math.max(0, delay - DRONE.limpDelay) : 0);

function reachable(s: Pick<ShotSpec, "home" | "speed">, far: number): number {
  const q = Math.min(1, (far * s.home) / (2 * s.speed));
  return atan2(q, Math.sqrt(1 - q * q)) * SYSTEM.shot.curlShare;
}

function arcRate(s: Flight, x: number, y: number, z: number): number {
  const v = len3(s.vx, s.vy, s.vz);
  const dx = x - s.x;
  const dy = y - s.y;
  const dz = z - s.z;
  const far = Math.max(0.001, len3(dx, dy, dz));
  const along = (dx * s.vx + dy * s.vy + dz * s.vz) / (far * v);
  if (along <= 0) return homeOf(s);
  return Math.min(homeOf(s), (2 * v * Math.sqrt(Math.max(0, 1 - along * along)) * SYSTEM.shot.tighten) / far);
}

const framesTo = (s: Flight, to: Mark): number => ((to.x - s.x) * s.vx + (to.z - s.z) * s.vz) / (s.vx * s.vx + s.vz * s.vz);
const riseTo = (up: number, frames: number): number => up / frames + (SKIM.gravity * (frames + 1)) / 2;

export function skip(s: Flight, to?: Mark): void {
  const { speed, home, hop = SKIM.hop, soar = 0 } = s.spec;
  const way = atan2(s.vx, s.vz);
  const a = to ? turnTo(way, bearing(s, to), home) : way;
  [s.vx, s.vy, s.vz] = [sin(a) * speed, hop, cos(a) * speed];
  if (!to || to.y - s.y <= SKIM.reach) return;
  const frames = framesTo(s, to);
  const reaches = (n: number): boolean => n > 0 && riseTo(to.y - s.y, n) <= soar;
  if (reaches(frames) && !reaches(frames - (2 * hop) / SKIM.gravity)) s.vy = Math.max(hop, riseTo(to.y - s.y, frames));
}

function leapOf(w: World, s: Shot, to?: Mark): number {
  const { gravity, leap } = SKIM;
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
      return top > y ? clamp((top + leap.spare - s.y) / Math.max(1, wait) + (gravity * (wait + 1)) / 2, hop, leap.most) : hop;
    }
    end = Math.min(end, n + leap.early);
    y += 0.2;
    v = s.spec.hop ?? SKIM.hop;
  }
  return hop;
}

export function launch(w: World, f: Fighter, s: ShotSpec, at: Readonly<Point>, yaw: number, yawOff: number, pitchOff: number, source: string, rate: number, g: Goal): Shot {
  let dx = sin(yaw);
  let dy = 0;
  let dz = cos(yaw);
  let far = 0;
  const { lobFrames, lobFramesMin } = SYSTEM.shot;
  const t = limpOf(w, g);
  const dart = t && dartOf(s);
  const { speed } = dart ?? s;
  const pace = s.run ?? speed;
  const q = t && pace ? due(w, t, { x: at[0], y: at[1], z: at[2] }, pace) : g;
  if (g.live) {
    dx = q.x - at[0];
    dy = (s.mirror ? 2 * surfaceAt(w.stage, q.x, q.z) - q.y - q.heart : q.y + q.heart) - at[1];
    dz = q.z - at[2];
    far = Math.max(0.001, len3(dx, dy, dz));
    dx /= far;
    dy /= far;
    dz /= far;
  }
  if (g.live && (dart ?? (curls(s) && !s.phases)) && (yawOff || pitchOff)) {
    const k = Math.min(1, reachable(dart ?? s, far) / len2(yawOff, pitchOff));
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
  const shot = place(w, f, s, source, rate, { x: at[0], y: at[1], z: at[2] }, { target: g.slot, track: g.track ? 1 : 0, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: dart?.from ?? (t ? eager(s) : 0) });
  if (s.kind === "lob") {
    const T = t ? clamp(len2(g.x - at[0], g.z - at[2]) / s.speed / 2, lobFramesMin, lobFrames) : lobFrames;
    const to = g.live ? meet(w, g, T) : { x: at[0] + sin(yaw) * 120, y: 0, z: at[2] + cos(yaw) * 120, heart: g.heart };
    const a = atan2(to.x - at[0], to.z - at[2]) + yawOff;
    const d = len2(to.x - at[0], to.z - at[2]);
    shot.vx = (sin(a) * d) / T;
    shot.vz = (cos(a) * d) / T;
    shot.vy = ((t ? to.y + to.heart : groundAt(w.stage, to.x, to.z, 60)) - at[1]) / T + 0.5 * SYSTEM.shot.gravity * T;
    shot.fuse = fuseOf(w, g, s, Math.round(T));
  } else if (s.kind === "drone" || s.kind === "wall" || s.kind === "fog" || s.kind === "pool") {
    const flat = (s.run ?? 0) / Math.max(0.0001, len2(dx, dz));
    shot.vx = dx * flat; shot.vy = 0; shot.vz = dz * flat;
    if (s.kind === "wall" || s.kind === "pool") shot.y = groundAt(w.stage, at[0], at[2], at[1] + 4);
    shot.length = s.kind === "wall" && s.run ? atan2(dx, dz) : yaw;
    shot.on = bearerOf(w, f, s.cling);
    if (shot.on >= 0) follow(w, shot);
  } else if (s.kind === "laser") {
    shot.vx = dx; shot.vy = dy; shot.vz = dz;
  } else if (s.kind === "skim") {
    const to = { x: q.x, y: q.y + q.heart, z: q.z };
    const n = len2(q.x - at[0], q.z - at[2]) / speed;
    const passesOver = at[1] - to.y - (SKIM.gravity * n * (n + 1)) / 2 > 2 * BODY;
    const floats = t ? !t.grounded : s.soar !== undefined && to.y - groundAt(w.stage, q.x, q.z, q.y) > SKIM.reach;
    if (g.live && (passesOver || floats)) shot.vy += (SKIM.gravity * (far / speed + 1)) / 2;
    else {
      const flat = speed / Math.max(0.0001, len2(dx, dz));
      [shot.vx, shot.vy, shot.vz] = [dx * flat, 0, dz * flat];
      shot.vy = leapOf(w, shot, g.live ? to : undefined);
    }
  }
  emit(w, "shoot", f, 0, `${source}|${s.look}`, shot.id, shot.on < 0 ? { x: at[0], y: at[1], z: at[2] } : shot);
  return shot;
}

function steer(s: Flight, tx: number, ty: number, tz: number, rate: number): number {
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

export const homing = (s: Flight, at: Mark, rate = s.spec.kind === "fin" && !s.spec.phases ? arcRate(s, at.x, at.y, at.z) : homeOf(s)): number => steer(s, at.x, at.y, at.z, rate);

function segToPole(ax: number, ay: number, az: number, bx: number, by: number, bz: number, x: number, z: number, low: number, top: number): { d: number; t: number } {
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

export type Body = Pick<Fighter, "st" | "x" | "y" | "z">;
export const segToBody = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, f: Body): { d: number; t: number } =>
  f.st === ST.down ? segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 1, f.y + 2) : segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 2.4, f.y + SYSTEM.body.height - 2.2);

function entry(ax: number, ay: number, az: number, bx: number, by: number, bz: number, x: number, y: number, z: number, r: number): number {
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

const BODY = SYSTEM.body.hurt;

const FIXED: readonly string[] = ["mine", "fog", "pool"];
const ticks = ({ spec, age }: Shot): boolean => spec.kind === "laser" && age + (spec.every ?? LASER_TICK) <= spec.life;

function coming(s: Shot, v: Fighter): boolean {
  const { kind, child, shots = 1, life, blast = 0 } = s.spec;
  if (child) return s.hits < shots;
  if (kind === "laser") return ticks(s);
  if (FIXED.includes(kind) || s.hitMask & (1 << v.slot)) return false;
  const [dx, dz] = [v.x - s.x, v.z - s.z];
  const wide = reachOf(s) + blast + BODY;
  const pace = len2(s.vx, s.vz);
  if (pace < 0.05) return s.vy < 0 && s.y > v.y && len2(dx, dz) <= wide;
  const along = (dx * s.vx + dz * s.vz) / pace;
  const turn = s.track ? Math.min(1, (along * homeOf(s)) / (2 * pace)) : 0;
  return along > 0 && s.age + along / pace <= life && Math.abs(dx * s.vz - dz * s.vx) / pace <= wide + along * turn;
}

export const inbound = (w: World, owner: number, source: string, v: Fighter, but?: Shot): boolean =>
  w.shots.some((s) => s !== but && !s.dead && s.owner === owner && s.source === source && coming(s, v));

function sealed(w: World, s: Shot, v: Fighter): Fells | undefined {
  if (s.spec.fells !== "must" || launches(s.spec.hit)) return s.spec.fells;
  const o = bySlot(w, s.owner)!;
  const queued = o.act?.id === s.source && o.act.spawns?.some((sp) => sp.at > o.af && !FIXED.includes(sp.shot.kind));
  return queued || ticks(s) || inbound(w, s.owner, s.source, v, s) ? "never" : "must";
}

function hitOf(w: World, s: Shot, v: Fighter, x: number, y: number, z: number, scale = 1): Hit {
  const a = bySlot(w, s.owner)!;
  const plumb = len2(s.vx, s.vz) < 0.05;
  const above = plumb && s.vy < -1;
  const from = above ? a : s;
  const dx = plumb ? v.x - from.x : s.vx;
  const dz = plumb ? v.z - from.z : s.vz;
  const l = Math.max(0.001, len2(dx, dz));
  const [push, lift] = REACTIONS[s.spec.hit].launch;
  return {
    victim: v, attacker: a, dmg: s.spec.dmg * scale * (v.team === s.team ? SYSTEM.damage.onAlly : 1), corr: s.spec.corr, down: s.spec.down, hit: s.spec.hit, fells: sealed(w, s, v), flinch: s.spec.flinch ?? 1, slow: s.spec.slow ?? 0, unblockable: s.spec.unblockable,
    fromX: v.x - (dx / l) * 20, fromZ: v.z - (dz / l) * 20, above, dirX: dx / l, dirZ: dz / l, push, lift, held: s.spec.kind === "laser", melee: false, rate: s.rate, heavy: false, remote: false, source: s.source, shot: serial(s.id), x, y, z,
  };
}

export const tallOf = (s: ShotSpec): number => s.tall ?? SYSTEM.shot.wallTall;

function wallHit(o: Shot, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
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
  return Math.abs(side) <= o.spec.radius && y >= -1 && y <= tallOf(o.spec) ? t : -1;
}

interface Block {
  t: number;
  wall?: Shot;
  unit?: Assist;
  dome?: Fighter;
}

const domeOf = (v: Fighter): number => (v.act?.barrier?.dome && v.af >= v.act.barrier.from && v.af <= v.act.barrier.to ? v.act.barrier.dome : 0);

function obstacle(w: World, s: Shot, ax: number, ay: number, az: number, bx: number, by: number, bz: number, graze: boolean): Block | null {
  let best: Block | null = null;
  const keep = (b: Block): void => {
    if (b.t >= 0 && (!best || b.t < best.t)) best = b;
  };
  for (const v of w.fighters) if (v.team !== s.team && domeOf(v)) keep({ t: entry(ax, ay, az, bx, by, bz, v.x, v.y + SYSTEM.body.center, v.z, domeOf(v)), dome: v });
  const touched = (id: number): boolean => {
    const bit = 1 << (4 + (id % 26));
    if (s.spec.kind !== "laser" && s.hitMask & bit) return true;
    s.hitMask |= bit;
    return false;
  };
  const through = s.spec.pierce === true || s.spec.kind === "laser";
  for (const q of w.shots) {
    if (q.dead || (q.team === s.team && (q.on < 0 || q.on === s.owner))) continue;
    if (q.on >= 0 && q.spec.kind === "wall") {
      if (!s.spec.unblockable) keep({ t: entry(ax, ay, az, bx, by, bz, q.x, q.y + SYSTEM.body.center, q.z, q.spec.radius + reachOf(s)), wall: q });
    } else if (q.spec.kind === "wall") keep({ t: wallHit(q, ax, ay, az, bx, by, bz), wall: q });
    else if (q.spec.kind === "drone" && q.hp > 0) {
      const t = entry(ax, ay, az, bx, by, bz, q.x, q.y, q.z, q.spec.radius + reachOf(s));
      if (t < 0) continue;
      if (!through) keep({ t, wall: q });
      else if (graze && !touched(q.id)) hurtShot(w, q, s.spec.dmg);
    }
  }
  for (const q of w.assists) {
    if (q.team === s.team || q.state !== "work") continue;
    const small = q.machine < 0;
    const r = segToPole(ax, ay, az, bx, by, bz, q.x, q.z, small ? q.y : q.y + 2.4, small ? q.y : q.y + SYSTEM.assist.height - 2.2);
    if (r.d > reachOf(s) + (q.spec.shield ? SYSTEM.assist.shield : SYSTEM.assist.radius)) continue;
    if (q.spec.shield || !through) keep({ t: r.t, unit: q });
    else if (graze && !touched(q.id)) hurtAssist(w, q, s.spec.dmg);
  }
  return best;
}

const wears = ({ spec: { dmg }, owner, source }: Shot): { harm: number; by: number; source: string } => ({ harm: dmg, by: owner, source });

export const armourOf = (w: World, v: Fighter): Shot | undefined => w.shots.find((q) => q.on === v.slot && q.spec.kind === "wall" && q.team === v.team && !q.dead);

function blast(w: World, s: Shot, hits: Hit[]): void {
  emit(w, "blast", null, s.spec.blast ?? 0, s.spec.look, s.owner, s);
  const r = s.spec.blast ?? 0;
  if (!r) return;
  erode(w, s, s, r, wears(s));
  for (const v of w.fighters) {
    if (v.slot === s.owner || s.hitMask & (1 << v.slot)) continue;
    const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
    if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= r + BODY) {
      s.hitMask |= 1 << v.slot;
      const armour = armourOf(w, v);
      if (armour) hurtShot(w, armour, v.team === s.team ? 0 : s.spec.dmg);
      else hits.push(hitOf(w, s, v, s.x, s.y, s.z));
    }
  }
  for (const q of w.assists) {
    if (q.team === s.team || q.state !== "work") continue;
    if (len3(q.x - s.x, clamp(s.y, q.y, q.y + SYSTEM.assist.height) - s.y, q.z - s.z) <= r + SYSTEM.assist.radius) hurtAssist(w, q, s.spec.dmg * SYSTEM.assist.blast);
  }
  for (const q of w.shots) if (q.team !== s.team && q.spec.kind === "drone" && len3(q.x - s.x, q.y - s.y, q.z - s.z) <= r + q.spec.radius) hurtShot(w, q, s.spec.dmg);
}

interface Mark {
  x: number; y: number; z: number;
}

const lureOf = (lures: readonly Shot[], s: Shot): Shot | undefined => lures.find((q) => !q.dead && q.owner === s.target && q.team !== s.team);

function markOf(w: World, lures: readonly Shot[], s: Shot, t: Fighter): Mark {
  const lure = lureOf(lures, s);
  if (lure) return lure;
  const pace = len3(s.vx, s.vy, s.vz);
  const { x, y, z, heart } = s.spec.kind !== "laser" && limp(t) && pace > 0 ? due(w, t, s, pace) : preyOf(t);
  return { x, y: y + heart, z };
}

function sway({ vx, vy, vz }: Fighter, from: Mark, at: Mark): number {
  const [dx, dy, dz] = [at.x - from.x, at.y - from.y, at.z - from.z];
  return len3(vy * dz - vz * dy, vz * dx - vx * dz, vx * dy - vy * dx) / Math.max(1, dx * dx + dy * dy + dz * dz);
}

function stepLaser(w: World, s: Shot, hits: Hit[], lures: readonly Shot[]): void {
  const o = bySlot(w, s.owner)!;
  if (s.age > s.spec.life || !o.act || o.act.id !== s.source || o.st === ST.dead) {
    s.dead = 1;
    return;
  }
  const sp = o.act.spawns![s.spot]!;
  const [right, up, front] = mouth(o, sp);
  const from: Point = [right * o.side, up, front];
  [s.x, s.y, s.z] = parted(o, sp) ? floatAt(w, o, from, goalOf(w, o)) : barrel(w, o, o, from);
  const t = bySlot(w, s.target);
  if (t && s.track) {
    const m = markOf(w, lures, s, t);
    steer(s, m.x, s.spec.mirror ? 2 * surfaceAt(w.stage, m.x, m.z) - m.y : m.y, m.z, s.spec.home + sway(o, s, m));
  }
  if (s.spec.bend && o.input.x) {
    const flat = len2(s.vx, s.vz);
    const a = atan2(s.vx, s.vz) - o.input.x * s.spec.bend;
    s.vx = sin(a) * flat;
    s.vz = cos(a) * flat;
  }
  if (turns(o, sp)) o.yaw = atan2(s.vx, s.vz);
  const long = Math.min(SYSTEM.shot.laserLength, s.length + s.after + s.spec.speed);
  const tick = s.age % (s.spec.every ?? LASER_TICK) === 0;
  const near = ray(w, s, { x: s.x, y: s.y, z: s.z }, s.vy, long, tick);
  s.length = near.long;
  s.after = 0;
  let far: Ray | undefined;
  if (s.spec.mirror && !near.stop && near.long < long - 0.01 && s.vy < 0 && near.y - surfaceAt(w.stage, near.x, near.z) < 0.5) {
    s.px = near.x;
    s.py = near.y + 0.2;
    s.pz = near.z;
    far = ray(w, s, { x: s.px, y: s.py, z: s.pz }, -s.vy, long - near.long, tick);
    s.after = far.long;
  }
  if (!tick) return;
  erode(w, s, near, s.spec.radius, wears(s));
  if (far) erode(w, near, far, s.spec.radius, wears(s));
  for (const v of w.fighters) {
    if (v.slot === s.owner) continue;
    const reach = s.spec.radius + BODY;
    if (segToBody(s.x, s.y, s.z, near.x, near.y, near.z, v).d <= reach || (far && segToBody(s.px, s.py, s.pz, far.x, far.y, far.z, v).d <= reach)) {
      hits.push(hitOf(w, s, v, v.x, v.y + heartOf(v), v.z));
    }
  }
}

interface Ray {
  long: number;
  x: number; y: number; z: number;
  stop: Block | null;
}

function ray(w: World, s: Shot, a: { x: number; y: number; z: number }, vy: number, reach: number, tick: boolean): Ray {
  let long = reach;
  const block = segmentHit(w.stage, a.x, a.y, a.z, a.x + s.vx * long, a.y + vy * long, a.z + s.vz * long);
  if (block >= 0) long *= block;
  const stop = obstacle(w, s, a.x, a.y, a.z, a.x + s.vx * long, a.y + vy * long, a.z + s.vz * long, tick);
  if (stop) long *= stop.t;
  const end = { x: a.x + s.vx * long, y: a.y + vy * long, z: a.z + s.vz * long };
  if (stop && tick) struck(w, s, stop, end);
  return { long, ...end, stop };
}

function struck(w: World, s: Shot, b: Block, at: { x: number; y: number; z: number }): void {
  if (b.wall) {
    hurtShot(w, b.wall, b.wall.team === s.team ? 0 : s.spec.dmg);
    if (b.wall.on >= 0) emit(w, "deflect", bySlot(w, b.wall.on)!, 0, "", s.owner, at);
  }
  if (b.unit) hurtAssist(w, b.unit, s.spec.dmg);
  if (b.dome) emit(w, "deflect", b.dome, 0, "", s.owner, at);
}

function stepDrone(w: World, s: Shot): void {
  const o = bySlot(w, s.owner)!;
  const d = s.spec;
  if (s.age > d.life) {
    s.dead = 1;
    return;
  }
  const foe = bySlot(w, s.target);
  if (!foe || !alive(foe)) s.target = o.target;
  if (s.fuse && --s.fuse === 0) {
    const { target, red } = lockOn(w, o, bySlot(w, s.target));
    return release(w, o, s, goalAt(s.target, target, red));
  }
  const prey = d.wary && s.age > (d.delay ?? 0) ? closest(w, s, d.wary) : null;
  if (prey) return release(w, o, s, goalAt(prey.slot, prey, true));
  if (d.wary && !d.seek) return;
  const own = d.around === "owner";
  const near = d.seek && s.age <= (d.park ?? d.life) ? (own ? o : bySlot(w, s.target)) : undefined;
  if (near && alive(near)) {
    const a = near.yaw + ((serial(s.id) * 5) % 8) * 0.785398 + s.age * DRONE.spin;
    const gx = near.x + sin(a) * d.seek! - s.x;
    const gy = near.y + DRONE.height + ((serial(s.id) * 3) % 5) * DRONE.layer - s.y;
    const gz = near.z + cos(a) * d.seek! - s.z;
    const far = Math.max(0.01, len3(gx, gy, gz));
    const v = Math.min(d.speed, far * DRONE.rate);
    const k = own ? 1 : 0;
    s.vx += ((gx / far) * v + o.vx * k - s.vx) * DRONE.grip;
    s.vy += ((gy / far) * v + o.vy * k - s.vy) * DRONE.grip;
    s.vz += ((gz / far) * v + o.vz * k - s.vz) * DRONE.grip;
    if (!own) s.length = atan2(near.x - s.x, near.z - s.z);
  } else if (!d.run) {
    s.vx *= DRONE.drag;
    s.vy *= DRONE.drag;
    s.vz *= DRONE.drag;
  } else if (segmentHit(w.stage, s.x, s.y, s.z, s.x + s.vx, s.y, s.z + s.vz) >= 0) {
    s.vx = 0;
    s.vz = 0;
  }
  s.x += s.vx;
  s.y += s.vy;
  s.z += s.vz;
  const at = s.age - (d.delay ?? 0);
  if (!d.wary && at >= 0 && at % (d.every ?? 40) === 0 && s.hits < (d.shots ?? 1) && d.child) {
    s.hits++;
    const lock = lockOn(w, o, bySlot(w, s.target));
    if (lock.target && alive(lock.target)) {
      s.length = bearing(s, lock.target);
      launch(w, o, d.child, [s.x, s.y, s.z], s.length, 0, 0, s.source, s.rate, goalAt(s.target, lock.target, lock.red));
    }
  }
}

function closest(w: World, s: Shot, sight: number): Fighter | null {
  let best: Fighter | null = null;
  let far = sight;
  for (const v of w.fighters) {
    if (v.team === s.team || !alive(v)) continue;
    const d = len2(v.x - s.x, v.z - s.z);
    if (d < far) {
      far = d;
      best = v;
    }
  }
  return best;
}

function crawl(w: World, s: Shot, speed: number): void {
  const best = closest(w, s, MINE.sight);
  const floor = groundAt(w.stage, s.x, s.z, s.y + 3) + MINE.rest;
  s.vy = clamp(floor - s.y, -0.7, 0.7);
  if (!best) return;
  const k = speed / Math.max(1, len2(best.x - s.x, best.z - s.z));
  s.vx += ((best.x - s.x) * k - s.vx) * 0.2;
  s.vz += ((best.z - s.z) * k - s.vz) * 0.2;
}

function wet(w: World, s: Shot): void {
  for (const v of w.fighters) {
    if (v.team === s.team || !alive(v) || len2(v.x - s.x, v.z - s.z) > s.spec.radius || Math.abs(v.y - s.y) > POOL.tall) continue;
    v.slow = Math.max(v.slow, s.spec.slow ?? 0);
  }
}

function roll(w: World, s: Shot, hits: Hit[]): void {
  const { radius, run = 0 } = s.spec;
  const [x, z] = [s.x + s.vx, s.z + s.vz];
  const blocked = run > 0 && segmentHit(w.stage, s.x, s.y + WALL.eye, s.z, x, s.y + WALL.eye, z) >= 0;
  if (blocked) erode(w, { x: s.x, y: s.y + WALL.eye, z: s.z }, { x, y: s.y + WALL.eye, z }, 0, wears(s));
  if (s.age > s.spec.life || blocked) {
    s.dead = 1;
    emit(w, "fizzle", null, 0, "wall", s.owner, s);
    return;
  }
  if (!run) return;
  s.x = x;
  s.z = z;
  s.y = Math.max(groundAt(w.stage, x, z, s.y + 4), s.y - WALL.fall);
  const [sn, cs] = [sin(s.length), cos(s.length)];
  for (const v of w.fighters) {
    if (v.slot === s.owner || s.hitMask & (1 << v.slot) || !alive(v) || v.inv > 0 || v.yellow) continue;
    const [dx, dz] = [v.x - x, v.z - z];
    if (Math.abs(dx * sn + dz * cs) > BODY + run || Math.abs(dx * cs - dz * sn) > radius + BODY || v.y - s.y > tallOf(s.spec) || v.y + SYSTEM.body.height < s.y) continue;
    s.hitMask |= 1 << v.slot;
    hits.push(hitOf(w, s, v, v.x, v.y + SYSTEM.body.center, v.z));
  }
}

function remain(w: World, s: Shot, caught?: Fighter): void {
  const { leave } = s.spec;
  if (!leave) return;
  const left = place(w, bySlot(w, s.owner)!, leave, s.source, s.rate, { x: s.x, y: groundAt(w.stage, s.x, s.z, s.y) + MINE.rest, z: s.z }, { target: s.target, length: atan2(s.vx, s.vz) });
  if (leave.cling === "foe" && caught) left.on = caught.slot;
}

function burst(w: World, s: Shot, hits: Hit[], struck?: Fighter): void {
  const n = hits.length;
  if (s.spec.blast) blast(w, s, hits);
  remain(w, s, struck ?? hits[n]?.victim);
}

function tug(w: World, s: Shot, i: number): void {
  const { gravity, keep, floor } = SYSTEM.shot.rope;
  const o = bySlot(w, s.owner)!;
  let lead = { x: o.x, y: o.y + SYSTEM.body.center, z: o.z };
  for (let k = i - 1; k >= 0; k--) {
    const q = w.shots[k]!;
    if (q.dead || q.owner !== s.owner || q.source !== s.source || !q.spec.rope) continue;
    lead = q;
    break;
  }
  const rope = s.spec.rope!;
  let [x, y, z] = [s.x + s.vx * keep, s.y + s.vy * keep - gravity, s.z + s.vz * keep];
  const far = len3(x - lead.x, y - lead.y, z - lead.z);
  const k = Math.min(1, rope / Math.max(0.001, far));
  [x, y, z] = [lead.x + (x - lead.x) * k, lead.y + (y - lead.y) * k, lead.z + (z - lead.z) * k];
  y = Math.max(y, groundAt(w.stage, x, z, y + 3) + floor);
  [s.vx, s.vy, s.vz] = [x - s.x, y - s.y, z - s.z];
}

const FELLED: ReadonlySet<number> = new Set([ST.knock, ST.down, ST.dead]);
const keeperOf = (w: World, { on, owner, spec: { cling } }: Shot): Fighter => bySlot(w, on >= 0 && cling !== "foe" ? on : owner)!;
function recalled(w: World, s: Shot): boolean {
  const { until } = s.spec;
  if (!until || s.age > (dartOf(s.spec)?.from ?? Infinity)) return false;
  const { st } = keeperOf(w, s);
  return FELLED.has(st) || (until === "stun" && st === ST.stun);
}

function retrack(w: World, s: Shot): void {
  s.track = 1;
  emit(w, "seek", bySlot(w, s.owner)!, 0, `${s.source}|${s.spec.look}`, s.id, s);
}

export function stepShots(w: World): Hit[] {
  const hits: Hit[] = [];
  const lures = w.shots.filter((s) => s.spec.lure);
  const n = w.shots.length;
  for (let i = 0; i < n; i++) {
    const s = w.shots[i]!;
    if (s.dead) continue;
    s.age++;
    const d = s.spec;
    if (recalled(w, s)) {
      s.dead = 1;
      emit(w, "recall", bySlot(w, s.owner)!, d.until === "stun" ? 1 : 0, `${s.source}|${d.look}`, s.id, s);
      continue;
    }
    if (d.kind === "laser") {
      stepLaser(w, s, hits, lures);
      continue;
    }
    if (d.kind === "drone") {
      stepDrone(w, s);
      continue;
    }
    if (d.kind === "fog" || d.kind === "pool") {
      if (s.age > d.life) s.dead = 1;
      else if (s.on >= 0) follow(w, s);
      if (!s.dead && d.kind === "pool") wet(w, s);
      continue;
    }
    if (d.kind === "wall") {
      if (s.on >= 0) follow(w, s);
      if (!s.dead) roll(w, s, hits);
      continue;
    }
    if (s.age > d.life) {
      s.dead = 1;
      if (d.kind === "mine") blast(w, s, hits);
      remain(w, s);
      continue;
    }
    const t = bySlot(w, s.target);
    if (stoke(s) && t && alive(t)) retrack(w, s);
    const mark = s.track && t ? markOf(w, lures, s, t) : undefined;
    if (d.kind === "mine") {
      if (d.rope) tug(w, s, i);
      else {
        s.vx *= MINE.drag;
        s.vy *= MINE.sink;
        s.vz *= MINE.drag;
      }
      if (d.crawl && s.age > MINE.wake) crawl(w, s, d.crawl);
      if (s.age > MINE.arm) {
        for (const v of w.fighters) {
          if (v.team === s.team || !alive(v) || v.yellow || v.inv > 0) continue;
          const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
          if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= d.radius) {
            s.dead = 1;
            break;
          }
        }
        if (s.dead) {
          blast(w, s, hits);
          continue;
        }
      }
    } else if (d.kind === "lob") {
      s.vy -= SYSTEM.shot.gravity;
    } else if (d.kind === "skim") {
      s.vy -= SKIM.gravity;
    } else if (d.kind === "boomerang") {
      const o = bySlot(w, s.owner)!;
      if (s.age === BOOMERANG.turn) {
        s.hitMask = 0;
        s.vx = -s.vx; s.vy = -s.vy; s.vz = -s.vz;
      }
      if (s.age >= BOOMERANG.turn) {
        steer(s, o.x, o.y + 12, o.z, BOOMERANG.steer);
        if (len3(o.x - s.x, o.y + 12 - s.y, o.z - s.z) < BOOMERANG.catch) {
          s.dead = 1;
          continue;
        }
      } else if (mark) steer(s, mark.x, mark.y, mark.z, d.home);
    } else if (mark && veiled(w, t!, s.x, s.y, s.z)) s.track = 0;
    else if (mark) {
      const facing = homing(s, mark);
      const lose = swarms(d) ? SYSTEM.shot.missile : SYSTEM.shot.lose;
      if (facing < lose.facing && s.age - (phaseOf(s)?.from ?? 0) > lose.after) s.track = 0;
    }
    s.px = s.x; s.py = s.y; s.pz = s.z;
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    if (d.rope) continue;
    let stopAt = segmentHit(w.stage, s.px, s.py, s.pz, s.x, s.y, s.z);
    if (d.kind === "mine") {
      if (stopAt >= 0) {
        s.x = s.px; s.y = s.py; s.z = s.pz;
        s.vx = 0; s.vy = 0; s.vz = 0;
      }
      continue;
    }
    let stop = obstacle(w, s, s.px, s.py, s.pz, s.x, s.y, s.z, true);
    if (stop && (stopAt < 0 || stop.t < stopAt)) stopAt = stop.t;
    else stop = null;
    let best: { v: Fighter; t: number } | null = null;
    for (const v of w.fighters) {
      if (v.slot === s.owner || s.hitMask & (1 << v.slot) || !alive(v) || v.inv > 0 || v.yellow) continue;
      const r = segToBody(s.px, s.py, s.pz, s.x, s.y, s.z, v);
      if (r.d > reachOf(s) + BODY || (stopAt >= 0 && r.t > stopAt)) continue;
      if (d.pierce) {
        s.hitMask |= 1 << v.slot;
        hits.push(hitOf(w, s, v, s.px + s.vx * r.t, s.py + s.vy * r.t, s.pz + s.vz * r.t));
      } else if (!best || r.t < best.t) best = { v, t: r.t };
    }
    if (best) {
      const k = best.t;
      s.x = s.px + s.vx * k; s.y = s.py + s.vy * k; s.z = s.pz + s.vz * k;
      s.dead = 1;
      s.hitMask |= 1 << best.v.slot;
      hits.push(hitOf(w, s, best.v, s.x, s.y, s.z));
      burst(w, s, hits, best.v);
      continue;
    }
    if (s.fuse && s.age >= s.fuse) {
      s.dead = 1;
      burst(w, s, hits);
      continue;
    }
    if (stopAt >= 0) {
      if (d.kind === "boomerang" && s.age >= BOOMERANG.turn) continue;
      s.x = s.px + s.vx * stopAt; s.y = s.py + s.vy * stopAt; s.z = s.pz + s.vz * stopAt;
      if (d.kind === "boomerang") {
        s.age = BOOMERANG.turn - 1;
        if (!stop) erode(w, s, s, reachOf(s), wears(s));
        continue;
      }
      if (d.kind === "skim" && !stop && s.vy < 0 && s.hits < (d.hops ?? 0) && s.y - groundAt(w.stage, s.x, s.z, s.y + 1) < 0.5) {
        s.hits++;
        s.y += 0.2;
        if (d.renew && !s.track && t && alive(t)) retrack(w, s);
        const to = s.track && t ? markOf(w, lures, s, t) : undefined;
        skip(s, to);
        s.vy = leapOf(w, s, to);
        emit(w, "wall", null, 1, d.look, s.owner, s);
        continue;
      }
      s.dead = 1;
      if (stop) struck(w, s, stop, s);
      else if (!d.blast) erode(w, s, s, reachOf(s), wears(s));
      if (stop?.dome || (stop?.wall?.on ?? -1) >= 0) {
        remain(w, s);
        continue;
      }
      if (!d.blast) emit(w, "wall", null, 0, d.look, s.owner, s);
      burst(w, s, hits);
    }
  }
  return hits;
}

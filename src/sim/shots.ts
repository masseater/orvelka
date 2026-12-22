import { SYSTEM, type ShotSpec, type Spawn } from "../tuning.ts";
import { atan2, clamp, cos, len2, len3, sin } from "./math.ts";
import { applyHit, type Hit } from "./hit.ts";
import { groundAt, segmentHit } from "./stage.ts";
import { ST, type Fighter, type Shot, type World, alive, burstOf, bySlot, emit, spec } from "./state.ts";

export function lockState(w: World, f: Fighter): { target: Fighter | undefined; dist: number; red: boolean } {
  const t = bySlot(w, f.target);
  if (!t) return { target: undefined, dist: 999, red: false };
  const dx = t.x - f.x;
  const dy = t.y - f.y;
  const dz = t.z - f.z;
  const flat = len2(dx, dz);
  const limit = spec(f).lock + (burstOf(f)?.lockBonus ?? 0);
  const steep = Math.abs(dy) > flat * 1.6 && len3(dx, dy, dz) > 14;
  return { target: t, dist: len3(dx, dy, dz), red: alive(t) && len3(dx, dy, dz) <= limit && !steep };
}

export function muzzle(f: Fighter, from: [number, number, number]): [number, number, number] {
  const s = sin(f.yaw);
  const c = cos(f.yaw);
  return [f.x - c * from[0] + s * from[2], f.y + from[1], f.z + s * from[0] + c * from[2]];
}

export function fire(w: World, f: Fighter, sp: Spawn, source: string, rate: number, track: boolean): void {
  const at = muzzle(f, sp.from);
  launch(w, f, sp.shot, at, sp.yaw ?? 0, sp.pitch ?? 0, source, rate, track);
}

function launch(w: World, f: Fighter, s: ShotSpec, at: [number, number, number], yawOff: number, pitchOff: number, source: string, rate: number, track: boolean): void {
  const t = bySlot(w, f.target);
  let dx = sin(f.yaw);
  let dy = 0;
  let dz = cos(f.yaw);
  const aim = t && alive(t);
  if (aim) {
    dx = t.x - at[0];
    dy = t.y + SYSTEM.body.center - at[1];
    dz = t.z - at[2];
    const l = Math.max(0.001, len3(dx, dy, dz));
    dx /= l;
    dy /= l;
    dz /= l;
  }
  if (yawOff || pitchOff) {
    const flat = Math.max(0.0001, len2(dx, dz));
    const a = atan2(dx, dz) + yawOff;
    const e = atan2(dy, flat) + pitchOff;
    dx = sin(a) * cos(e);
    dz = cos(a) * cos(e);
    dy = sin(e);
  }
  const shot: Shot = {
    id: w.nextShot++, spec: s, owner: f.slot, team: f.team, target: f.target, track: track && aim ? 1 : 0,
    x: at[0], y: at[1], z: at[2], px: at[0], py: at[1], pz: at[2], vx: dx * s.speed, vy: dy * s.speed, vz: dz * s.speed,
    age: 0, dead: 0, hitMask: 0, hits: 0, hp: s.hp ?? 0, rate, length: 0, source, tick: 0,
  };
  if (s.kind === "lob") {
    const T = 72;
    const g = 0.09;
    const gx = aim ? t.x + (track ? t.vx * 16 : 0) : at[0] + sin(f.yaw) * 120;
    const gz = aim ? t.z + (track ? t.vz * 16 : 0) : at[2] + cos(f.yaw) * 120;
    const a = atan2(gx - at[0], gz - at[2]) + yawOff;
    const d = len2(gx - at[0], gz - at[2]);
    shot.vx = (sin(a) * d) / T;
    shot.vz = (cos(a) * d) / T;
    const floor = groundAt(w.stage, gx, gz, 60);
    shot.vy = (floor - at[1]) / T + 0.5 * g * T;
  } else if (s.kind === "drone" || s.kind === "wall") {
    shot.vx = 0; shot.vy = 0; shot.vz = 0;
    if (s.kind === "wall") shot.y = groundAt(w.stage, at[0], at[2], f.y + 4);
    shot.length = f.yaw;
  } else if (s.kind === "laser") {
    shot.vx = dx; shot.vy = dy; shot.vz = dz;
  }
  w.shots.push(shot);
  emit(w, "shoot", f, 0, `${source}|${s.look}`, shot.id, { x: at[0], y: at[1], z: at[2] });
}

function steer(s: Shot, tx: number, ty: number, tz: number, rate: number): number {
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

export function segToBody(ax: number, ay: number, az: number, bx: number, by: number, bz: number, f: Fighter): { d: number; t: number } {
  const top = f.y + SYSTEM.body.height - 2.2;
  const low = f.st === ST.down ? f.y + 1 : f.y + 2.4;
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const len = Math.max(low + 0.01, f.st === ST.down ? low + 1 : top) - low;
  const wx = ax - f.x;
  const wy = ay - low;
  const wz = az - f.z;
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

const BODY = 2.7;

function hitOf(w: World, s: Shot, v: Fighter, x: number, y: number, z: number, scale = 1): Hit {
  const a = bySlot(w, s.owner)!;
  let dx = s.vx;
  let dz = s.vz;
  if (len2(dx, dz) < 0.05) {
    dx = v.x - s.x;
    dz = v.z - s.z;
  }
  const l = Math.max(0.001, len2(dx, dz));
  return {
    victim: v, attacker: a, dmg: s.spec.dmg * scale, corr: s.spec.corr, down: s.spec.down, hit: s.spec.hit, flinch: s.spec.flinch ?? 1,
    fromX: v.x - (dx / l) * 20, fromZ: v.z - (dz / l) * 20, dirX: dx / l, dirZ: dz / l, push: 0, lift: 0, melee: false, rate: s.rate, heavy: false, source: s.source, x, y, z,
  };
}

const blocks = (o: Shot, s: Shot): boolean => o.spec.kind === "wall" && o.team !== s.team && !o.dead;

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
  return Math.abs(side) <= o.spec.radius && y >= -1 && y <= 21 ? t : -1;
}

function blast(w: World, s: Shot, hits: Hit[]): void {
  emit(w, "blast", null, s.spec.blast ?? 0, s.spec.look, s.owner, s);
  const r = s.spec.blast ?? 0;
  if (!r) return;
  for (const v of w.fighters) {
    if (v.team === s.team || s.hitMask & (1 << v.slot)) continue;
    const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
    if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= r + BODY) {
      s.hitMask |= 1 << v.slot;
      hits.push(hitOf(w, s, v, s.x, s.y, s.z));
    }
  }
}

function stepLaser(w: World, s: Shot, hits: Hit[]): void {
  const o = bySlot(w, s.owner)!;
  if (s.age > s.spec.life || !o.act || o.act.id !== s.source || o.st === ST.dead) {
    s.dead = 1;
    return;
  }
  const sp = o.act.spawns![0]!;
  [s.x, s.y, s.z] = muzzle(o, sp.from);
  const t = bySlot(w, s.target);
  if (t && s.track) steer(s, t.x, t.y + SYSTEM.body.center, t.z, s.spec.home);
  o.yaw = atan2(s.vx, s.vz);
  s.length = Math.min(430, s.length + s.spec.speed);
  let ex = s.x + s.vx * s.length;
  let ey = s.y + s.vy * s.length;
  let ez = s.z + s.vz * s.length;
  const block = segmentHit(w.stage, s.x, s.y, s.z, ex, ey, ez);
  if (block >= 0) s.length *= block;
  for (const q of w.shots) {
    if (!blocks(q, s)) continue;
    const k = wallHit(q, s.x, s.y, s.z, s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length);
    if (k >= 0) {
      s.length *= k;
      if (s.age % (s.spec.every ?? 3) === 0) q.hp -= s.spec.dmg;
    }
  }
  ex = s.x + s.vx * s.length;
  ey = s.y + s.vy * s.length;
  ez = s.z + s.vz * s.length;
  if (s.age % (s.spec.every ?? 3) !== 0) return;
  for (const v of w.fighters) {
    if (v.team === s.team) continue;
    const r = segToBody(s.x, s.y, s.z, ex, ey, ez, v);
    if (r.d <= s.spec.radius + BODY) hits.push(hitOf(w, s, v, v.x, v.y + SYSTEM.body.center, v.z));
  }
}

function stepDrone(w: World, s: Shot): void {
  const o = bySlot(w, s.owner)!;
  const d = s.spec;
  if (s.age > d.life) {
    s.dead = 1;
    return;
  }
  const at = s.age - (d.delay ?? 0);
  if (at >= 0 && at % (d.every ?? 40) === 0 && s.hits < (d.shots ?? 1) && d.child) {
    s.hits++;
    const lock = lockState(w, o);
    if (lock.target && alive(lock.target)) {
      s.length = atan2(lock.target.x - s.x, lock.target.z - s.z);
      launch(w, o, d.child, [s.x, s.y, s.z], 0, 0, s.source, s.rate, lock.red);
    }
  }
}

export function stepShots(w: World): Hit[] {
  const hits: Hit[] = [];
  const n = w.shots.length;
  for (let i = 0; i < n; i++) {
    const s = w.shots[i]!;
    if (s.dead) continue;
    s.age++;
    const d = s.spec;
    if (d.kind === "laser") {
      stepLaser(w, s, hits);
      continue;
    }
    if (d.kind === "drone") {
      stepDrone(w, s);
      continue;
    }
    if (d.kind === "wall") {
      if (s.age > d.life || s.hp <= 0) {
        s.dead = 1;
        emit(w, "fizzle", null, 0, "wall", s.owner, s);
      }
      continue;
    }
    if (s.age > d.life) {
      s.dead = 1;
      if (d.kind === "mine") blast(w, s, hits);
      continue;
    }
    const t = bySlot(w, s.target);
    if (d.kind === "mine") {
      s.vx *= 0.93; s.vy *= 0.9; s.vz *= 0.93;
      if (s.age > 24) {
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
      s.vy -= 0.09;
    } else if (d.kind === "boomerang") {
      const o = bySlot(w, s.owner)!;
      const turnAt = 34;
      if (s.age === turnAt) {
        s.hitMask = 0;
        s.vx = -s.vx; s.vy = -s.vy; s.vz = -s.vz;
      }
      if (s.age >= turnAt) {
        steer(s, o.x, o.y + 12, o.z, 0.2);
        if (len3(o.x - s.x, o.y + 12 - s.y, o.z - s.z) < 7) {
          s.dead = 1;
          continue;
        }
      } else if (s.track && t) steer(s, t.x, t.y + SYSTEM.body.center, t.z, d.home);
    } else if (s.track && t && (d.kind !== "fin" || s.age > 16)) {
      const facing = steer(s, t.x, t.y + SYSTEM.body.center, t.z, d.home);
      if (d.look !== "missile" && facing < 0.12 && s.age > 30) s.track = 0;
      if (d.look === "missile" && facing < -0.35 && s.age > 45) s.track = 0;
    }
    s.px = s.x; s.py = s.y; s.pz = s.z;
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    let stopAt = segmentHit(w.stage, s.px, s.py, s.pz, s.x, s.y, s.z);
    let wall: Shot | null = null;
    for (const q of w.shots) {
      if (!blocks(q, s)) continue;
      const k = wallHit(q, s.px, s.py, s.pz, s.x, s.y, s.z);
      if (k >= 0 && (stopAt < 0 || k < stopAt)) {
        stopAt = k;
        wall = q;
      }
    }
    if (d.kind === "mine") {
      if (stopAt >= 0) {
        s.x = s.px; s.y = s.py; s.z = s.pz;
        s.vx = 0; s.vy = 0; s.vz = 0;
      }
      continue;
    }
    let best: { v: Fighter; t: number } | null = null;
    for (const v of w.fighters) {
      if (v.team === s.team || s.hitMask & (1 << v.slot) || !alive(v) || v.inv > 0 || v.yellow) continue;
      const r = segToBody(s.px, s.py, s.pz, s.x, s.y, s.z, v);
      if (r.d > d.radius + BODY || (stopAt >= 0 && r.t > stopAt)) continue;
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
      if (d.blast) blast(w, s, hits);
      continue;
    }
    if (stopAt >= 0) {
      if (d.kind === "boomerang") {
        if (s.age < 34) s.age = 33;
        continue;
      }
      s.x = s.px + s.vx * stopAt; s.y = s.py + s.vy * stopAt; s.z = s.pz + s.vz * stopAt;
      s.dead = 1;
      if (wall) wall.hp -= d.dmg;
      if (d.blast) blast(w, s, hits);
      else emit(w, "wall", null, 0, d.look, s.owner, s);
    }
  }
  return hits;
}

export function resolveHits(w: World, hits: Hit[]): void {
  for (const h of hits) {
    const r = applyHit(w, h);
    if (r === "guard" && h.melee) {
      h.attacker.st = ST.recoil;
      h.attacker.sf = 0;
      h.attacker.sd = SYSTEM.react.guardRecoil;
      h.attacker.act = null;
      h.attacker.mk = "";
      h.attacker.vx = -h.dirX * 0.7;
      h.attacker.vz = -h.dirZ * 0.7;
    }
    if (r === "hit" && h.melee) h.attacker.stop = Math.max(h.attacker.stop, h.heavy ? SYSTEM.react.heavyHitstop : SYSTEM.react.hitstop);
  }
}

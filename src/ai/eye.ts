import { SYSTEM, leaveOf } from "../tuning.ts";
import { len2, len3 } from "../sim/math.ts";
import { braced, facingError, shielded, walled } from "../sim/hit.ts";
import { type Climb, climbOf } from "../sim/lift.ts";
import { reachOf } from "../sim/shots.ts";
import { groundAt } from "../sim/stage.ts";
import { ST, type Assist, type Fighter, type World, aimedAt, bySlot, meleeOf, spec } from "../sim/state.ts";
import { PLAYS } from "./book.ts";

export interface Foe {
  slot: number;
  machine: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  st: number;
  left: number;
  rush: number;
  out: number;
  wall: boolean;
  trap: boolean;
  hp: number;
  target: number;
  lock: number;
  climb: Climb;
  slip: number;
  skims: boolean;
}
export interface Threat {
  id: number;
  kind: "shot" | "beam" | "mine" | "rush";
  target: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number;
  due: number;
  past: number;
}
export interface Sight {
  foes: Foe[];
  threats: Threat[];
  gauge: number;
}

export interface Gap {
  from: number;
  to: number;
  soft: boolean;
}

const HELPLESS: ReadonlySet<number> = new Set([ST.land, ST.stagger, ST.stun, ST.recoil, ST.slide]);
const LINGER = 8;

function busyFor(f: Fighter): number {
  if (f.st !== ST.act) return f.sd - f.sf;
  if (!f.act) return 24;
  return (f.act.noDash ? f.act.total : Math.min(f.act.total, (PLAYS.get(f.act.id)?.spent ?? f.act.total) + LINGER)) - f.af;
}

const closing = (a: { x: number; z: number }, b: { x: number; z: number }, near: number, speed: number): number => Math.max(0, len2(a.x - b.x, a.z - b.z) - near) / speed;

type Blade = Pick<Threat, "due" | "past" | "r">;

function bladeOf(w: World, f: Fighter): Blade {
  const t = bySlot(w, aimedAt(f));
  const d = meleeOf(f);
  if (d) {
    const s = d.stages[f.mStage]!;
    const due = f.mPhase === 0 ? (t ? closing(t, f, d.approach, d.speed) : d.rush) + s.start : s.start - f.af;
    return { due, past: due + (s.spawns ? leaveOf(s) : s.active), r: s.path && f.mPhase ? SYSTEM.melee.path.near : s.reach };
  }
  const b = f.act?.blow;
  return b ? { due: b.start - f.af, past: b.start + b.active - f.af, r: b.reach } : { due: 0, past: f.act!.total - f.af, r: 0 };
}

function hornOf(w: World, q: Assist): Blade {
  const t = bySlot(w, q.target);
  const b = q.spec.blow!;
  const due = q.phase === 0 ? (t ? closing(t, q, q.spec.approach!, q.spec.speed!) : q.spec.stay) + b.start : b.start - q.af;
  return { due, past: due + b.active, r: b.reach };
}

export function look(w: World, me: Fighter): Sight {
  const foes: Foe[] = [];
  const threats: Threat[] = [];
  for (const f of w.fighters) {
    if (f.team === me.team) continue;
    const swinging = f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee");
    const angle = facingError(f, me.x, me.z);
    const shield = shielded(f, angle);
    foes.push({
      slot: f.slot, machine: f.machine, x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, st: f.st, left: busyFor(f), rush: swinging ? 1 : 0,
      out: f.st === ST.dead || f.st === ST.enter || f.yellow || f.inv > 0 || f.st === ST.getUp ? 1 : 0, hp: f.hp, target: aimedAt(f), lock: spec(f).lock, climb: climbOf(spec(f), f.mode),
      wall: shield || walled(f, angle), trap: shield || braced(f), slip: f.act?.evade ? Math.max(0, f.act.evade.to - f.af) : 0,
      skims: f.skips > 0,
    });
    if (swinging) threats.push({ id: -1 - f.slot, kind: "rush", target: aimedAt(f), x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, ...bladeOf(w, f) });
  }
  for (const s of w.shots) {
    const k = s.spec.kind;
    if (s.team === me.team || k === "drone" || k === "wall" || k === "fog" || k === "pool") continue;
    threats.push({ id: s.id, kind: k === "mine" ? "mine" : k === "laser" ? "beam" : "shot", target: s.target, x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, r: reachOf(s), due: 0, past: 0 });
  }
  for (const q of w.assists) {
    if (q.team !== me.team && q.spec.style === "rush" && q.state === "work") threats.push({ id: q.id, kind: "rush", target: q.target, x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, ...hornOf(w, q) });
  }
  return { foes, threats, gauge: w.gauge[(1 - me.team) as 0 | 1] };
}

export interface Life {
  cost: number;
  full: number;
  hp: number;
}

export function toll(gauge: number, first: Life, other: Life): number {
  const left = gauge - first.cost;
  if (left <= 0) return first.hp;
  const back = { ...first, hp: Math.ceil(first.full * Math.min(1, left / first.cost)) };
  return first.hp + Math.min(toll(left, back, other), toll(left, other, back));
}

export function stamina(gauge: number, a: Life, b: Life, shares: readonly number[]): { most: number; share: number } {
  let best = { most: -1, share: 0.5 };
  for (const share of shares) {
    const first = a.hp / share <= b.hp / (1 - share);
    const [q, part, o] = first ? [a, share, b] : [b, 1 - share, a];
    const taken = q.hp / part;
    const left = gauge - q.cost;
    let most = taken;
    if (left > 0) {
      const back = { ...q, hp: Math.ceil(q.full * Math.min(1, left / q.cost)) };
      const rest = { ...o, hp: Math.max(1, o.hp - taken * (1 - part)) };
      most += first ? stamina(left, back, rest, shares).most : stamina(left, rest, back, shares).most;
    }
    if (most > best.most + 1e-6) best = { most, share };
  }
  return best;
}

export function landsIn(w: World, f: Foe): number {
  let y = f.y - groundAt(w.stage, f.x, f.z, f.y);
  let v = Math.min(0, f.vy);
  let n = f.st === ST.dashEnd || f.st === ST.stepEnd || f.st === ST.ukemi ? Math.max(0, f.left) : 0;
  while (y > 0 && n < 90) {
    v = Math.max(-f.climb.sink, v - f.climb.gravity);
    y += v;
    n++;
  }
  return n;
}

export function gapOf(w: World, f: Foe, lag: number, me: number): Gap | null {
  if (f.out) return null;
  if (HELPLESS.has(f.st)) return f.left - lag > 1 ? { from: 0, to: f.left - lag, soft: false } : null;
  if (f.st === ST.act) {
    if (f.rush && f.target !== me) return { from: 0, to: Math.max(26, f.left - lag), soft: false };
    return f.left - lag > 6 ? { from: Math.max(0, f.slip - lag), to: f.left - lag, soft: false } : null;
  }
  if (f.st === ST.knock) return { from: 0, to: 18, soft: false };
  if (f.st !== ST.fall && f.st !== ST.dashEnd && f.st !== ST.stepEnd && f.st !== ST.ukemi) return null;
  if (f.st !== ST.ukemi && (f.vy > 0.1 || f.skims)) return null;
  const at = landsIn(w, f) - lag;
  const to = at + SYSTEM.landing.base + 4;
  return to > 2 ? { from: Math.max(0, at), to, soft: true } : null;
}

export function miss(t: Threat, me: Fighter, lag: number): { at: number; off: number; dx: number; dz: number } {
  const cy = me.y + SYSTEM.body.center;
  if (t.kind === "beam") {
    const l = Math.max(0.01, len3(t.vx, t.vy, t.vz));
    const along = ((me.x - t.x) * t.vx + (cy - t.y) * t.vy + (me.z - t.z) * t.vz) / l;
    const dx = t.x + (t.vx / l) * along - me.x;
    const dy = t.y + (t.vy / l) * along - cy;
    const dz = t.z + (t.vz / l) * along - me.z;
    return { at: along > 0 ? 0 : -99, off: len3(dx, dy, dz) - t.r, dx, dz };
  }
  const x = t.x + t.vx * lag;
  const y = t.y + t.vy * lag;
  const z = t.z + t.vz * lag;
  const v2 = t.vx * t.vx + t.vy * t.vy + t.vz * t.vz || 1;
  const at = ((me.x - x) * t.vx + (cy - y) * t.vy + (me.z - z) * t.vz) / v2;
  const dx = x + t.vx * at - me.x - me.vx * at;
  const dy = y + t.vy * at - cy - me.vy * at;
  const dz = z + t.vz * at - me.z - me.vz * at;
  return { at, off: len3(dx, dy, dz) - t.r, dx, dz };
}

export function pressed(sight: Sight, slot: number, x: number, z: number, lag: number, rush = true): boolean {
  return sight.threats.some((t) => {
    if (t.target !== slot || t.kind === "mine" || (t.kind === "rush" && !rush)) return false;
    const dx = x - t.x - t.vx * lag;
    const dz = z - t.z - t.vz * lag;
    if (t.kind === "rush") return len2(dx, dz) < 70;
    return len2(dx, dz) < 120 && dx * t.vx + dz * t.vz > 0;
  });
}

export const watched = (sight: Sight, me: Fighter): boolean =>
  sight.foes.some((f) => f.target === me.slot && !f.out && !HELPLESS.has(f.st) && f.st !== ST.knock && f.st !== ST.down && len2(f.x - me.x, f.z - me.z) < f.lock);

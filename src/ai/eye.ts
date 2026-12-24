import { type ShotSpec, SYSTEM, leaveOf, runFor } from "../tuning.ts";
import { DUTY } from "../sim/assist.ts";
import { dashCost } from "../sim/fighter.ts";
import { braced, facingError, shielded, walled } from "../sim/hit.ts";
import { type Climb, climbOf } from "../sim/legs.ts";
import { atan2, len2, len3 } from "../sim/math.ts";
import { helpless } from "../sim/rouse.ts";
import { armourOf, homeOf, lockState, reachOf, veiled } from "../sim/shots.ts";
import { groundAt } from "../sim/stage.ts";
import { ST, type Assist, type Fighter, type Shot, type World, aimedAt, allyOf, bySlot, meleeOf, spec } from "../sim/state.ts";
import { PLAYS, spreads, widest } from "./book.ts";
import type { Wound } from "./combo.ts";

export interface Shape {
  slot: number;
  machine: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  st: Fighter["st"];
  sf: number;
  doing: string;
  left: number;
  rush: number;
  out: number;
  wall: boolean;
  trap: boolean;
  hard: boolean;
  clad: boolean;
  veiled: boolean;
  hp: number;
  wound: Wound;
  target: number;
  lock: number;
  climb: Climb;
  slip: number;
  skims: boolean;
  burn: number;
}
export interface Foe extends Shape {
  since: number;
  tank: number;
}
export interface Threat {
  id: number;
  by: number;
  source: string;
  kind: "shot" | "beam" | "mine" | "lurk" | "gun" | "rush" | "pulse";
  target: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number;
  home: number;
  hold: number;
  lunge: number;
  due: number;
  past: number;
  since: number;
}
export type Mate = Pick<Fighter, "slot" | "machine" | "x" | "y" | "z" | "st" | "grounded" | "yellow" | "boost" | "hp" | "target" | "order"> & { cutting: number };
export interface Own {
  purse: number;
  ex: number;
  red: boolean;
  yaw: number;
  led: boolean | undefined;
  shots: readonly string[];
  relays: readonly { id: string; dmg: number }[];
  crew: boolean;
  ray: { x: number; z: number; yaw: number; turn: number } | undefined;
}
export interface View<F extends Shape = Shape> {
  foes: F[];
  threats: Threat[];
  mate: Mate | undefined;
  gauge: number;
  own: Own;
}
export interface Sight extends View<Foe> {
  lag: number;
}
export type Place = Pick<World, "frame" | "stage">;

export interface Gap {
  from: number;
  to: number;
  soft: boolean;
}

const GLIMPSE = 12;
const SOON = 20;
const HELPLESS: ReadonlySet<number> = new Set([ST.land, ST.stagger, ST.stun, ST.recoil, ST.slide]);
const LINGER = 8;

const B = SYSTEM.boost;
function burnOf(f: Fighter): number {
  switch (f.st) {
    case ST.dash: return f.sf === 1 ? dashCost(f) : f.sf > B.cruiseStart ? B.cruisePerFrame : 0;
    case ST.step: return f.sf === 1 ? B.step : 0;
    case ST.rise: return SYSTEM.boostMax / B.riseFrames;
    case ST.act: return f.mk ? B.meleeRushDrain : B.stopActionDrain;
    case ST.morph: return spec(f).morph!.drain;
    case ST.ground: case ST.land: case ST.down: case ST.getUp: case ST.enter: return -SYSTEM.boostMax;
    default: return 0;
  }
}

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
    const due = f.mPhase === 0 ? runFor(d, (t ? len2(t.x - f.x, t.z - f.z) : d.stretch) - d.approach, 1, f.mPace) + s.start : s.start - f.af;
    return { due, past: due + (s.spawns ? leaveOf(s) : s.active), r: s.path && f.mPhase ? SYSTEM.melee.path.near : s.reach };
  }
  const b = f.act?.blow;
  return b ? { due: b.start - f.af, past: b.start + b.active - f.af, r: b.reach } : { due: 0, past: f.act!.total - f.af, r: 0 };
}

function hornOf(w: World, q: Assist): Blade {
  const t = bySlot(w, q.target);
  const b = q.spec.blow!;
  const due = q.phase === DUTY.blow ? b.start - q.af : (t ? closing(t, q, q.spec.approach!, q.spec.speed!) : q.spec.stay) + b.start + (q.phase === DUTY.open ? q.spec.opens! - q.af : 0);
  return { due, past: due + b.active, r: b.reach };
}

function lungeOf({ spec: { phases }, age, track, vx, vy, vz }: Shot): Pick<Threat, "hold" | "lunge"> {
  const v = len3(vx, vy, vz);
  const next = phases?.find((p) => p.from > age && p.speed > v * 2) ?? phases?.findLast((p) => p.from <= age && p.speed > v * 1.1);
  return track && next ? { hold: Math.max(0, next.from - age), lunge: next.speed } : { hold: 0, lunge: 0 };
}

export function volley({ child, relay, delay = 0, every = 40, shots = 1 }: ShotSpec, age: number): Pick<Threat, "due" | "past" | "r"> | undefined {
  const fired = age < delay ? 0 : Math.floor((age - delay) / every) + 1;
  return child?.dmg && !relay && fired < shots ? { due: delay + fired * every - age, past: delay + (shots - 1) * every - age, r: child.speed * GLIMPSE } : undefined;
}

function shotOf(s: Shot): Threat {
  const { kind: k, wary, delay = 0 } = s.spec;
  const flat = { id: s.id, by: s.owner, source: s.source, target: s.target, x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, due: 0, since: 0 };
  if (wary) return { ...flat, kind: "lurk", target: -1, r: wary, home: 0, hold: 0, lunge: 0, due: Math.max(0, delay - s.age), past: 0 };
  if (k === "drone") return { ...flat, kind: "gun", home: 0, hold: 0, lunge: 0, ...volley(s.spec, s.age)! };
  return spreads(s.spec)
    ? { ...flat, kind: "pulse", r: widest(s.spec), home: 0, hold: 0, lunge: 0, past: s.spec.life - s.age }
    : { ...flat, kind: k === "mine" || (k === "shot" && !s.spec.speed) ? "mine" : k === "laser" ? "beam" : "shot", r: reachOf(s), home: s.track ? homeOf(s) : 0, ...lungeOf(s), past: 0 };
}

const cutting = (f: Fighter): number => (f.mHits + f.mStage > 0 && (f.mk !== "" || f.act?.weapon === "melee") ? f.mark : -1);
const mateOf = (f: Fighter): Mate => ({ slot: f.slot, machine: f.machine, x: f.x, y: f.y, z: f.z, st: f.st, grounded: f.grounded, yellow: f.yellow, boost: f.boost, hp: f.hp, target: f.target, order: f.order, cutting: cutting(f) });

function ledBy({ st, act, input }: Fighter): boolean | undefined {
  if (st === ST.morph) return true;
  if (act) return false;
  if (st === ST.dash || ((st === ST.ground || st === ST.rise) && (input.x !== 0 || input.y !== 0))) return true;
  return st <= ST.land || st === ST.slide ? undefined : false;
}

function ownOf(w: World, me: Fighter): Own {
  const shots = w.shots.filter((s) => s.owner === me.slot && !s.dead);
  const beam = shots.find((s) => s.spec.bend);
  return {
    purse: w.gauge[me.team as 0 | 1], ex: me.ex, red: me.mark >= 0 ? me.red === 1 : lockState(w, me).red, yaw: me.yaw, led: ledBy(me),
    shots: shots.map((s) => s.source), relays: shots.flatMap((s) => (s.hits < (s.spec.shots ?? 1) ? (s.spec.relay ?? []).map((id) => ({ id, dmg: s.spec.child!.dmg })) : [])), crew: w.assists.some((q) => q.owner === me.slot && q.state !== "go"),
    ray: beam && { x: beam.x - me.x, z: beam.z - me.z, yaw: atan2(beam.vx, beam.vz), turn: me.input.x * beam.spec.bend! },
  };
}

export function look(w: World, me: Fighter): View {
  const foes: Shape[] = [];
  const threats: Threat[] = [];
  const mate = allyOf(w, me);
  for (const f of w.fighters) {
    if (f.team === me.team) continue;
    const doing = meleeOf(f)?.id ?? f.act?.id ?? "";
    const swinging = f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee");
    const angle = facingError(f, me.x, me.z);
    const shield = shielded(f, angle);
    foes.push({
      slot: f.slot, machine: f.machine, x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, st: f.st, sf: f.sf, doing, left: busyFor(f), rush: swinging ? 1 : 0,
      out: f.st === ST.dead || f.st === ST.enter || f.yellow || f.inv > 0 || f.st === ST.getUp ? 1 : 0, hp: f.hp, wound: { corr: f.corr, down: f.downValue, taken: f.taken, hp: f.yellow ? 0 : f.hp, at: 0, gain: 0 }, target: aimedAt(f), lock: spec(f).lock, climb: climbOf(spec(f), f.mode),
      wall: shield || walled(f, angle), trap: shield || braced(f), hard: helpless(f), clad: armourOf(w, f) !== undefined, veiled: veiled(w, f, me.x, me.y, me.z), slip: f.act?.evade?.to ?? 0,
      skims: f.skips > 0, burn: burnOf(f) / SYSTEM.boostMax,
    });
    if (swinging) threats.push({ id: -1 - f.slot, by: f.slot, source: doing, kind: "rush", target: aimedAt(f), x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, home: 0, hold: 0, lunge: 0, since: 0, ...bladeOf(w, f) });
  }
  for (const s of w.shots) {
    const k = s.spec.kind;
    if (s.team === me.team || (k === "drone" && !s.spec.wary && !volley(s.spec, s.age)) || (k === "wall" && !s.spec.dmg) || k === "fog" || k === "pool") continue;
    threats.push(shotOf(s));
  }
  for (const q of w.assists) {
    if (q.team !== me.team && q.spec.style === "rush" && q.state === "work") threats.push({ id: q.id, by: q.owner, source: q.source, kind: "rush", target: q.target, x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, home: 0, hold: 0, lunge: 0, since: 0, ...hornOf(w, q) });
  }
  return { foes, threats, mate: mate && mateOf(mate), gauge: w.gauge[(1 - me.team) as 0 | 1], own: ownOf(w, me) };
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

export function landsIn(w: Place, f: Foe): number {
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

export function gapOf(w: Place, f: Foe, me: number): Gap | null {
  if (f.out) return null;
  if (HELPLESS.has(f.st)) return f.left > 1 ? { from: 0, to: f.left, soft: false } : null;
  if (f.st === ST.act) {
    if (f.rush && f.target !== me) return { from: 0, to: Math.max(26, f.left), soft: false };
    return f.left > 6 ? { from: f.slip, to: f.left, soft: false } : null;
  }
  if (f.st === ST.knock) return { from: 0, to: Math.max(18, f.left), soft: false };
  if (f.st !== ST.fall && f.st !== ST.dashEnd && f.st !== ST.stepEnd && f.st !== ST.ukemi) return null;
  if (f.st !== ST.ukemi && (f.vy > 0.1 || f.skims)) return null;
  const at = landsIn(w, f);
  return { from: at, to: at + SYSTEM.landing.base + 4, soft: true };
}

export function miss(t: Threat, me: Fighter): { at: number; off: number; dx: number; dz: number } {
  const cy = me.y + SYSTEM.body.center;
  if (t.kind === "beam") {
    const l = Math.max(0.01, len3(t.vx, t.vy, t.vz));
    const along = ((me.x - t.x) * t.vx + (cy - t.y) * t.vy + (me.z - t.z) * t.vz) / l;
    const dx = t.x + (t.vx / l) * along - me.x;
    const dy = t.y + (t.vy / l) * along - cy;
    const dz = t.z + (t.vz / l) * along - me.z;
    return { at: along > 0 ? t.due : -99, off: len3(dx, dy, dz) - t.r, dx, dz };
  }
  if (t.lunge) return { at: t.hold + len3(me.x - t.x, cy - t.y, me.z - t.z) / t.lunge, off: -t.r, dx: 0, dz: 0 };
  const v2 = t.vx * t.vx + t.vy * t.vy + t.vz * t.vz || 1;
  const at = ((me.x - t.x) * t.vx + (cy - t.y) * t.vy + (me.z - t.z) * t.vz) / v2;
  const dx = t.x + t.vx * at - me.x - me.vx * at;
  const dy = t.y + t.vy * at - cy - me.vy * at;
  const dz = t.z + t.vz * at - me.z - me.vz * at;
  const bend = 0.5 * Math.sqrt(v2) * t.home * at * at;
  return { at, off: Math.max(0, len3(dx, dy, dz) - bend) - t.r, dx, dz };
}

export function pressed(sight: Sight, slot: number, x: number, z: number, rush = true): boolean {
  return sight.threats.some((t) => {
    if (t.kind === "pulse") return t.past > 0 && len2(x - t.x, z - t.z) < t.r;
    if (t.target !== slot || t.kind === "mine" || (t.kind === "rush" && !rush)) return false;
    if (t.kind === "beam" && t.due > 0) return true;
    const dx = x - t.x;
    const dz = z - t.z;
    if (t.kind === "gun") return t.past > 0 && t.due < SOON && len2(dx, dz) < t.r;
    if (t.kind === "rush") return len2(dx, dz) < 70;
    return len2(dx, dz) < 120 && dx * t.vx + dz * t.vz > 0;
  });
}

export const watched = (sight: Sight, me: Fighter, from = 0): boolean => sight.foes.some((f) => {
  const d = len2(f.x - me.x, f.z - me.z);
  return f.target === me.slot && !f.out && !HELPLESS.has(f.st) && f.st !== ST.knock && f.st !== ST.down && d >= from && d < f.lock;
});

export const nears = (f: Foe, me: Fighter): boolean => {
  const [dx, dz] = [me.x - f.x, me.z - f.z];
  return f.vx * dx + f.vz * dz > 0.7 * Math.max(1, len2(dx, dz));
};

import { SYSTEM, charges, leaveOf, windup, type MeleeDef } from "../tuning.ts";
import { DEG, TAU, clamp, cos, len2, sin, wrap } from "./math.ts";
import { groundAt, pushOut, segmentHit } from "./stage.ts";
import { type Fighter, type World, meleeOf } from "./state.ts";
import { beat } from "./cancel.ts";

type Row = readonly [at: number, turn: number, out: number, up: number];
export interface Leg {
  rows: readonly Row[];
  bends: readonly Row[];
  hit: number;
  beside: boolean;
  last: boolean;
  freed?: Leg;
}
export interface Spot {
  x: number;
  y: number;
  z: number;
}

const P = SYSTEM.melee.path;
const SECTOR = TAU / P.sectors;
const AROUND = Array.from({ length: P.sectors }, (_, i) => wrap(i * SECTOR));
const INDEX = AROUND.map((_, i) => i);
const AHEAD = [2, 4];
const LEGS = new WeakMap<MeleeDef, readonly (Leg | undefined)[]>();
const CHANNELS = [1, 2, 3] as const;

const slope = (a: Row, b: Row, k: number): number => (b[k]! - a[k]!) / (b[0] - a[0]);

function bendAt(rows: readonly Row[], i: number, k: number): number {
  if (i === rows.length - 1) return 0;
  const ahead = slope(rows[i]!, rows[i + 1]!, k);
  if (i === 0) return ahead;
  const behind = slope(rows[i - 1]!, rows[i]!, k);
  if (ahead * behind <= 0) return 0;
  const near = rows[i]![0] - rows[i - 1]![0];
  const far = rows[i + 1]![0] - rows[i]![0];
  const [p, q] = [2 * far + near, far + 2 * near];
  return (p + q) / (p / behind + q / ahead);
}

type Raw = Omit<Leg, "bends" | "freed"> & { freed?: Raw };
const curved = ({ freed, ...leg }: Raw): Leg => ({
  ...leg, bends: leg.rows.map((r, i): Row => [r[0], ...CHANNELS.map((k) => bendAt(leg.rows, i, k)) as [number, number, number]]), ...(freed ? { freed: curved(freed) } : {}),
});

function plot(d: MeleeDef): (Leg | undefined)[] {
  let rows: Row[] = [];
  let hit = 0;
  const legs = d.stages.map((s, i): Raw | undefined => {
    if (!s.path) {
      rows = [];
      return undefined;
    }
    const straight = s.path.way === "through" && s.path.keys[0]![0] >= 0 && charges(d);
    const [, turn, out, up] = rows.at(-1) ?? [0, 0, straight ? windup(d) : d.hold, 0];
    if (d.auto && rows.length) hit += leaveOf(d.stages[i - 1]!) + s.start;
    else {
      rows = [[1 - s.start, turn, out, up]];
      hit = 0;
    }
    const leg: Raw = { rows, hit, beside: s.path.way === "through", last: i === d.stages.length - 1 };
    const held = s.grip ? undefined : d.stages[i - 1]?.grip;
    for (const [at, ...spot] of s.path.keys) if (!held || at <= 0) rows.push([hit + at, ...spot]);
    if (!held) return leg;
    rows = [[0, 0, len2(held.at[0], held.at[2]), -held.at[1]], ...s.path.keys.filter(([at]) => at > 0)];
    hit = 0;
    return { ...leg, freed: { ...leg, rows, hit } };
  });
  return legs.map((leg) => leg && curved(leg));
}

export function legOf(d: MeleeDef, stage: number): Leg | undefined {
  const had = LEGS.get(d);
  if (had) return had[stage];
  const legs = plot(d);
  LEGS.set(d, legs);
  return legs[stage];
}

export function trace({ rows, bends, hit }: Leg, at: number): [turn: number, out: number, up: number] {
  const t = clamp(hit + at, rows[0]![0], rows.at(-1)![0]);
  const i = Math.max(1, rows.findIndex((r) => r[0] >= t));
  const [a, b] = [rows[i - 1]!, rows[i]!];
  const h = b[0] - a[0];
  const u = (t - a[0]) / h;
  const v = 1 - u;
  return CHANNELS.map((k) => v * v * (1 + 2 * u) * a[k] + u * u * (1 + 2 * v) * b[k] + u * v * h * (v * bends[i - 1]![k] - u * bends[i]![k])) as [number, number, number];
}

function room(w: World, from: Spot, x: number, z: number): number {
  const r = len2(x, z);
  const y = from.y + P.eyeHeight;
  const past = 1 + P.wallGap / r;
  const k = segmentHit(w.stage, from.x, y, from.z, from.x + x * past, y, from.z + z * past, true);
  const far = w.stage.half - SYSTEM.body.radius;
  const edge = Math.min(...[[from.x, x], [from.z, z]].map(([at, go]) => (Math.abs(at! + go!) > far ? clamp(((go! < 0 ? -far : far) - at!) / go!, 0, 1) : 1)));
  return Math.min(edge * r, k < 0 ? r : clamp(k * past * r - P.wallGap, 0, r));
}
const aimOf = ({ aimX: x, aimY: y, aimZ: z }: Fighter): Spot => ({ x, y, z });
export const roomAhead = (w: World, f: Fighter, far: number): number => room(w, f, sin(f.yaw) * far, cos(f.yaw) * far);

export function planned(f: Pick<Fighter, "mTurn" | "mSide">, leg: Leg, at: number): [x: number, z: number, up: number] {
  const [turn, out, up] = trace(leg, at);
  const a = f.mTurn + f.mSide * turn * DEG;
  const near = leg.beside && Math.abs(out) < P.besideWidth ? 1 - (out * out) / (P.besideWidth * P.besideWidth) : 0;
  const wide = f.mSide * P.beside * near * near;
  return [sin(a) * out + cos(a) * wide, cos(a) * out - sin(a) * wide, up];
}

const swerved = (x: number, z: number, turn: number, k = 1): [x: number, z: number] => [(x * cos(turn) + z * sin(turn)) * k, (z * cos(turn) - x * sin(turn)) * k];

function swing(free: readonly number[], need: number, from: number, to: number): number {
  const near = wrap(to - from);
  const round = near - (near < 0 ? -TAU : TAU);
  const shut = (way: number): number => {
    const [low, high] = way < 0 ? [from + way, from] : [from, from + way];
    let n = 0;
    for (let i = Math.floor(low / SECTOR) + 1; i * SECTOR < high; i++) if (free[((i % P.sectors) + P.sectors) % P.sectors]! < need) n++;
    return n;
  };
  return shut(round) < shut(near) ? round : near;
}

function heave(w: World, f: Fighter, leg: Leg, at: number): number {
  const rise = (k: number, now: number): number => {
    const [x, z, up] = planned(f, leg, k);
    const [dx, dz] = swerved(x, z, f.mShun);
    return Math.max(0, groundAt(w.stage, f.aimX + dx, f.aimZ + dz, f.aimY + P.eyeHeight) - f.aimY - Math.max(up, now));
  };
  const [, , now] = planned(f, leg, at);
  const soon = Math.max(...AHEAD.map((k) => rise(at < 0 ? Math.min(at + k, 0) : at + k, now)));
  const drop = at < 0 ? Math.max(P.dropMax, (f.mLift - rise(0, -Infinity)) / -at) : P.dropMax;
  return Math.max(rise(at, now), f.mLift + clamp(soon - f.mLift, -drop, P.hopMax));
}

export function steer(w: World, f: Fighter, leg: Leg, at: number): void {
  f.mLift = heave(w, f, leg, at);
  const [x, z] = planned(f, leg, at);
  const r = len2(x, z);
  if (r <= P.wallGap) return;
  const aim = aimOf(f);
  const look = (turn: number): number => room(w, aim, ...swerved(x, z, turn));
  const ahead = look(0);
  if (ahead >= r && !f.mShun && !f.mCut) return;
  const berth = Math.min(r, P.minRoom);
  const free = AROUND.map((a, i) => (i ? look(a) : ahead));
  const cost = (i: number): number => Math.abs(AROUND[i]!) + P.swerveCost * Math.abs(swing(free, berth, f.mShun, AROUND[i]!));
  const best = (need: number): number | undefined => {
    const open = INDEX.filter((i) => free[i]! >= need);
    return open.length ? open.reduce((p, q) => (cost(q) < cost(p) ? q : p)) : undefined;
  };
  const whole = ahead >= r ? 0 : best(r);
  let goal = AROUND[whole ?? best(berth) ?? 0]!;
  let shut = goal - (goal < 0 ? -SECTOR : SECTOR);
  for (let i = 0; goal && i < P.halvings; i++) {
    const mid = (shut + goal) / 2;
    if (look(mid) >= (whole === undefined ? berth : r)) goal = mid;
    else shut = mid;
  }
  if (goal !== f.mShun) f.mShun = wrap(f.mShun + clamp(swing(free, berth, f.mShun, goal), -P.swerveMax, P.swerveMax));
  f.mCut += clamp(r - look(f.mShun) - f.mCut, -P.pullMax, P.pullMax);
}

export function spotAt(w: World, f: Fighter, leg: Leg, at: number): Spot {
  const [x, z, up] = planned(f, leg, at);
  const r = len2(x, z);
  const [dx, dz] = r > P.wallGap ? swerved(x, z, f.mShun, Math.max(P.wallGap, r - f.mCut) / r) : [x, z];
  const eye = f.aimY + P.eyeHeight;
  const p = { x: f.aimX + dx, y: eye, z: f.aimZ + dz, vx: 0, vy: 0, vz: 0 };
  pushOut(w.stage, p);
  return { x: p.x, y: Math.max(f.aimY + up + f.mLift, groundAt(w.stage, p.x, p.z, eye)), z: p.z };
}

export function strideOf(w: World, f: Fighter): number {
  const { vx, vy, vz } = f;
  const p = { x: f.x + vx, y: f.y + vy, z: f.z + vz, vx, vy, vz };
  pushOut(w.stage, p);
  return len2(p.x - f.x, p.z - f.z);
}

function spunAt(f: Fighter, frame: number): number {
  const { stages } = meleeOf(f)!;
  const spin = stages[f.mStage]!.path?.spin ?? 0;
  const { at, past } = beat(f);
  if (!stages[f.mStage - 1]?.path?.spin) return spin * TAU * clamp(frame / past, 0, 1) * clamp(frame / past, 0, 1);
  const rate = spin / at;
  const rest = Math.ceil(spin) - spin + 1;
  const slowing = clamp(((frame - at) * rate) / (2 * rest), 0, 1);
  return (Math.min(frame, at) * rate + rest * slowing * (2 - slowing)) * TAU;
}
export const turnsAt = (f: Fighter, frame: number): number => spunAt(f, frame) / TAU;
export const spinOf = (w: World, f: Fighter): number => (f.mPhase === 1 && meleeOf(f)?.stages[f.mStage]!.path?.spin && !spilled(w, f) ? f.mSide * (spunAt(f, f.af) - spunAt(f, f.af - 1)) : 0);

export const holds = (w: World, f: Fighter): boolean => w.fighters.some((v) => v.gripBy === f.slot);
export function spilled(w: World, f: Fighter): boolean {
  const d = meleeOf(f)!;
  return !holds(w, f) && (f.af > beat(f).at ? d.stages[f.mStage]!.grip !== undefined && f.mHits > 0 : legOf(d, f.mStage)?.freed !== undefined);
}

export function openSide(w: World, f: Fighter): 1 | -1 {
  const [a, aim] = [f.mTurn, aimOf(f)];
  const free = (side: 1 | -1): number => room(w, aim, cos(a) * side * P.releaseRoom, -sin(a) * side * P.releaseRoom);
  return free(-1) > free(1) ? -1 : 1;
}

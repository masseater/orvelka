import { SYSTEM, leaveOf, type MeleeDef } from "../tuning.ts";
import { DEG, PI, clamp, cos, len2, sin } from "./math.ts";
import { groundAt, pushOut, segmentHit } from "./stage.ts";
import type { Fighter, World } from "./state.ts";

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
const BERTHS = Array.from({ length: P.berths }, (_, i) => ((i + 1) * PI) / P.berths);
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
    const [, turn, out, up] = rows.at(-1) ?? [0, 0, d.hold, 0];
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

function room(w: World, f: Fighter, x: number, z: number): number {
  const r = len2(x, z);
  const y = f.aimY + P.eye;
  const k = segmentHit(w.stage, f.aimX, y, f.aimZ, f.aimX + x, y, f.aimZ + z, true);
  const far = w.stage.half - SYSTEM.body.radius;
  const edge = Math.min(...[[f.aimX, x], [f.aimZ, z]].map(([from, go]) => (Math.abs(from! + go!) > far ? clamp(((go! < 0 ? -far : far) - from!) / go!, 0, 1) : 1)));
  return Math.min(edge * r, k < 0 ? r : Math.max(0, k * r - P.clear));
}

function clear(w: World, f: Fighter, x: number, z: number): [x: number, z: number] {
  const r = len2(x, z);
  if (r <= P.clear) return [x, z];
  const berth = Math.min(r, P.berth);
  const at = (turn: number, k = 1): [number, number] => [(x * cos(turn) + z * sin(turn)) * k, (z * cos(turn) - x * sin(turn)) * k];
  const free = (turn: number): number => room(w, f, ...at(turn));
  let turn = 0;
  if (free(0) < berth) {
    const sides = BERTHS.flatMap((a) => [f.mSide * a, -f.mSide * a]);
    const whole = sides.find((a) => free(a) >= r);
    const need = whole === undefined ? berth : r;
    turn = whole ?? sides.find((a) => free(a) >= berth) ?? 0;
    let shut = turn - (turn < 0 ? -PI : PI) / P.berths;
    for (let i = 0; turn && i < P.halve; i++) {
      const mid = (shut + turn) / 2;
      if (free(mid) >= need) turn = mid;
      else shut = mid;
    }
  }
  return at(turn, free(turn) / r);
}

export function spotAt(w: World, f: Fighter, leg: Leg, at: number): Spot {
  const [turn, out, up] = trace(leg, at);
  const a = f.mTurn + f.mSide * turn * DEG;
  const near = leg.beside && Math.abs(out) < P.width ? 1 - (out * out) / (P.width * P.width) : 0;
  const wide = f.mSide * P.beside * near * near;
  const [dx, dz] = clear(w, f, sin(a) * out + cos(a) * wide, cos(a) * out - sin(a) * wide);
  const eye = f.aimY + P.eye;
  const p = { x: f.aimX + dx, y: eye, z: f.aimZ + dz, vx: 0, vy: 0, vz: 0 };
  pushOut(w.stage, p);
  return { x: p.x, y: Math.max(f.aimY + up, groundAt(w.stage, p.x, p.z, eye)), z: p.z };
}

export function openSide(w: World, f: Fighter): 1 | -1 {
  const a = f.mTurn;
  const free = (side: 1 | -1): number => room(w, f, cos(a) * side * P.room, -sin(a) * side * P.room);
  return free(-1) > free(1) ? -1 : 1;
}

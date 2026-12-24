import { SYSTEM, leaveOf, type MeleeDef } from "../tuning.ts";
import { DEG, clamp, cos, len2, sin } from "./math.ts";
import { groundAt, segmentHit } from "./stage.ts";
import type { Fighter, World } from "./state.ts";

type Row = readonly [at: number, turn: number, out: number, up: number];
export interface Leg {
  rows: readonly Row[];
  bends: readonly Row[];
  hit: number;
  beside: boolean;
  last: boolean;
}
export interface Spot {
  x: number;
  y: number;
  z: number;
}

const P = SYSTEM.melee.path;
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

function plot(d: MeleeDef): (Leg | undefined)[] {
  const legs: (Omit<Leg, "bends"> | undefined)[] = [];
  let rows: Row[] = [];
  let hit = 0;
  d.stages.forEach((s, i) => {
    if (!s.path) {
      rows = [];
      return legs.push(undefined);
    }
    const [, turn, out, up] = rows.at(-1) ?? [0, 0, d.hold, 0];
    if (d.auto && rows.length) hit += leaveOf(d.stages[i - 1]!) + s.start;
    else {
      rows = [[1 - s.start, turn, out, up]];
      hit = 0;
    }
    for (const [at, ...spot] of s.path.keys) rows.push([hit + at, ...spot]);
    return legs.push({ rows, hit, beside: s.path.way === "through", last: i === d.stages.length - 1 });
  });
  return legs.map((leg) => leg && { ...leg, bends: leg.rows.map((r, i): Row => [r[0], ...CHANNELS.map((k) => bendAt(leg.rows, i, k)) as [number, number, number]]) });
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

export function room(w: World, f: Fighter, x: number, z: number): number {
  const r = len2(x - f.aimX, z - f.aimZ);
  const y = f.aimY + SYSTEM.body.vault;
  const k = segmentHit(w.stage, f.aimX, y, f.aimZ, x, y, z, true);
  return k < 0 ? r : Math.max(0, k * r - P.clear);
}

export function spotAt(w: World, f: Fighter, leg: Leg, at: number): Spot {
  const [turn, out, up] = trace(leg, at);
  const a = f.mTurn + f.mSide * turn * DEG;
  const near = leg.beside && Math.abs(out) < P.width ? 1 - (out * out) / (P.width * P.width) : 0;
  const wide = f.mSide * P.beside * near * near;
  let x = f.aimX + sin(a) * out + cos(a) * wide;
  let z = f.aimZ + cos(a) * out - sin(a) * wide;
  const r = len2(x - f.aimX, z - f.aimZ);
  if (r > P.clear) {
    const k = room(w, f, x, z) / r;
    x = f.aimX + (x - f.aimX) * k;
    z = f.aimZ + (z - f.aimZ) * k;
  }
  return { x, y: Math.max(f.aimY + up, groundAt(w.stage, x, z, f.aimY + SYSTEM.body.vault)), z };
}

export function openSide(w: World, f: Fighter): 1 | -1 {
  const a = f.mTurn;
  const free = (side: 1 | -1): number => room(w, f, f.aimX + cos(a) * side * P.room, f.aimZ - sin(a) * side * P.room);
  return free(-1) > free(1) ? -1 : 1;
}

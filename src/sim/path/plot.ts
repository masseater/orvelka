import { clamp, len2 } from "#/math.ts";
import { charges, leaveOf, windup, type MeleeDef } from "#/tuning/index.ts";

type Row = readonly [at: number, turn: number, out: number, up: number];
export interface Leg {
  rows: readonly Row[];
  bends: readonly Row[];
  hit: number;
  beside: boolean;
  last: boolean;
  freed?: Leg;
}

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
  ...leg,
  bends: leg.rows.map((r, i): Row => [
    r[0],
    ...(CHANNELS.map((k) => bendAt(leg.rows, i, k)) as [number, number, number]),
  ]),
  ...(freed ? { freed: curved(freed) } : {}),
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
    const leg: Raw = {
      rows,
      hit,
      beside: s.path.way === "through",
      last: i === d.stages.length - 1,
    };
    const held = s.grip ? undefined : d.stages[i - 1]?.grip;
    for (const [at, ...spot] of s.path.keys) if (!held || at <= 0) rows.push([hit + at, ...spot]);
    if (!held) return leg;
    rows = [
      [0, 0, len2(held.at[0], held.at[2]), -held.at[1]],
      ...s.path.keys.filter(([at]) => at > 0),
    ];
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

export const replot = (d: MeleeDef): void => void LEGS.delete(d);

export function trace(
  { rows, bends, hit }: Leg,
  at: number,
): [turn: number, out: number, up: number] {
  const t = clamp(hit + at, rows[0]![0], rows.at(-1)![0]);
  const i = Math.max(
    1,
    rows.findIndex((r) => r[0] >= t),
  );
  const [a, b] = [rows[i - 1]!, rows[i]!];
  const h = b[0] - a[0];
  const u = (t - a[0]) / h;
  const v = 1 - u;
  return CHANNELS.map(
    (k) =>
      v * v * (1 + 2 * u) * a[k] +
      u * u * (1 + 2 * v) * b[k] +
      u * v * h * (v * bends[i - 1]![k] - u * bends[i]![k]),
  ) as [number, number, number];
}

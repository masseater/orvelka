import type { Spread } from "./field.ts";

export interface Knob {
  id: string;
  name: string;
  unit: string;
  help: string;
  min: number;
  max: number;
  step: number;
  fine?: true;
  own?: true;
  idle?: (target: number) => boolean;
  to: (raw: number, target: number) => number;
  from: (shown: number, target: number) => number;
  get: (target: number) => number | undefined;
  set: (raw: number | undefined, target: number) => void;
}
export type Values = Record<string, number>;
export interface Group {
  id: string;
  name: string;
  map?: {
    x: string;
    y: string;
    ends: Spread["ends"];
    crowd?: number;
  };
  knobs: readonly Knob[];
  presets?: readonly { name: string; at: Values | ((target: number) => Values) }[];
}

export type Way = Pick<Knob, "to" | "from">;
export type Source = Pick<Knob, "get" | "set">;
export type Span = readonly [min: number, max: number, by: number];

export const same: Way = { to: (v) => v, from: (v) => v };
export const times = (k: number): Way => ({ to: (v) => v * k, from: (v) => v / k });
export const knob = (
  id: string,
  name: string,
  unit: string,
  [min, max, by]: Span,
  spot: Source,
  way: Way,
  help: string,
): Knob => ({ id, name, unit, help, min, max, step: by, ...spot, ...way });
export const fine = (k: Knob): Knob => ({ ...k, fine: true });

const around = (v: number): Span => {
  const by = Math.min(1, 10 ** (Math.floor(Math.log10(Math.abs(v) || 1)) - 1));
  const far = Number((Math.ceil((Math.abs(v) || 1 / 3) * (3 / by)) * by).toFixed(6));
  return v < 0 ? [-far, 0, by] : [0, far, by];
};
type Numeric<O> = { [K in keyof O]: O[K] extends number ? K : never }[keyof O] & string;
interface Shape {
  span?: Span;
  way?: Way;
  help?: string;
}
export function dial<O extends object>(
  owner: O,
  key: Numeric<O>,
  name: string,
  unit = "",
  { span, way = same, help = "" }: Shape = {},
): Knob {
  const spot = owner as Record<string, number>;
  return knob(
    key,
    name,
    unit,
    span ?? around(way.to(spot[key]!, 0)),
    { get: () => spot[key], set: (v) => void (spot[key] = v!) },
    way,
    help,
  );
}

export const digits = ({ step }: Pick<Knob, "step">): number =>
  Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));

export const settled = (k: Knob, v: number): number =>
  Math.min(k.max, Math.max(k.min, Math.round(v / k.step) * k.step));

export interface Sheet {
  groups: readonly Group[];
  common: Group | undefined;
  knobs: readonly Knob[];
  live: Values;
  read: () => Values;
  borrows: (target: number) => number;
  knobOf: (id: string) => Knob;
  keyOf: (id: string, target: number) => string;
  shown: (id: string, v: Values, target: number) => number;
  write: (v: Values) => void;
}

interface Terms {
  borrows?: (target: number) => number;
  common?: Omit<Group, "id">;
}
export function sheet(
  groups: readonly Group[],
  targets: readonly string[],
  { borrows = (target) => target, common }: Terms = {},
): Sheet {
  const all = common && { id: "common", ...common };
  const knobs = [...groups, ...(all ? [all] : [])].flatMap((g) => g.knobs);
  const byId = new Map(knobs.map((k) => [k.id, k]));
  const spots = (k: Knob): number[] => (k.own ? targets.map((_, i) => i) : [0]);
  const knobOf = (id: string): Knob => byId.get(id)!;
  const keyOf = (id: string, target: number): string =>
    knobOf(id).own ? `${id}@${targets[target]!}` : id;
  const read = (): Values =>
    Object.fromEntries(
      knobs.flatMap((k) =>
        spots(k).flatMap((target) => {
          const v = k.get(target);
          return v === undefined ? [] : [[keyOf(k.id, target), v]];
        }),
      ),
    );
  const raw = (id: string, v: Values, target: number): number =>
    v[keyOf(id, target)] ?? v[keyOf(id, borrows(target))]!;
  const live = read();
  const laid: Partial<Values> = { ...live };
  return {
    groups,
    common: all,
    knobs,
    live,
    read,
    borrows,
    knobOf,
    keyOf,
    shown: (id, v, target) => knobOf(id).to(raw(id, v, target), target),
    write: (v) => {
      for (const k of knobs)
        for (const target of spots(k)) {
          const key = keyOf(k.id, target);
          if (laid[key] === v[key]) continue;
          k.set(v[key], target);
          laid[key] = v[key];
        }
    },
  };
}

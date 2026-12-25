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
export interface Group {
  id: string;
  name: string;
  map?: { x: string; y: string; ends: Spread["ends"]; crowd?: number };
  knobs: readonly Knob[];
  presets: readonly { name: string; at: Record<string, number> }[];
}
export type Values = Record<string, number>;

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

export const settled = (k: Knob, v: number): number =>
  Math.min(k.max, Math.max(k.min, Math.round(v / k.step) * k.step));

export interface Sheet {
  groups: readonly Group[];
  knobs: readonly Knob[];
  live: Values;
  knobOf: (id: string) => Knob;
  keyOf: (id: string, target: number) => string;
  shown: (id: string, v: Values, target: number) => number;
  write: (v: Values) => void;
}

export function sheet(
  groups: readonly Group[],
  targets: readonly string[],
  borrows: (target: number) => number = (target) => target,
): Sheet {
  const knobs = groups.flatMap((g) => g.knobs);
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
  return {
    groups,
    knobs,
    live: read(),
    knobOf,
    keyOf,
    shown: (id, v, target) => knobOf(id).to(raw(id, v, target), target),
    write: (v) => {
      for (const k of knobs) for (const target of spots(k)) k.set(v[keyOf(k.id, target)], target);
    },
  };
}

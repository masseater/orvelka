import { clamp } from "#/math.ts";
import { SYSTEM, leaveOf, type MeleeStage } from "#/tuning/index.ts";

export const DIALS = ["start", "stop", "freeze", "leave", "rest"] as const;
export type Dial = (typeof DIALS)[number];
export type Beat = Record<Dial, number>;

export interface Strike {
  at: number;
  stop: number;
  freeze: number;
  dmg: number;
}
export interface Bar {
  from: number;
  strikes: Strike[];
  past: number;
  to: number;
}
export interface Score {
  bars: Bar[];
  total: number;
}

export const SPAN: Record<Dial, readonly [number, number]> = {
  start: [4, 60],
  stop: [0, 30],
  freeze: [0, 30],
  leave: [2, 48],
  rest: [12, 80],
};

export const beatOf = (s: MeleeStage): Beat => ({
  start: s.start,
  stop: s.end?.stop ?? s.stop,
  freeze: s.end?.freeze ?? s.freeze ?? 0,
  leave: leaveOf(s),
  rest: s.total - s.start,
});

const spread = (s: MeleeStage): number => ((s.hits ?? 1) - 1) * (s.every ?? 0);
const held = (s: MeleeStage, stop: number): number =>
  s.far ? Math.round(stop * SYSTEM.react.stop.afar) : stop;

export function fit(s: MeleeStage, dial: Dial, v: number): number {
  const [least, most] = SPAN[dial];
  const run = Math.max(0, ...(s.path?.keys ?? []).map(([at]) => -at));
  const floor =
    dial === "start"
      ? Math.max(least, run + 2)
      : dial === "leave" || dial === "rest"
        ? Math.max(least, spread(s) + 1)
        : least;
  return Math.round(clamp(v, floor, most));
}

export function tune(s: MeleeStage, b: Beat): void {
  const was = leaveOf(s);
  s.start = b.start;
  s.total = b.start + b.rest;
  s.leave = b.leave;
  Object.assign(s.end ?? s, { stop: b.stop, freeze: b.freeze });
  if (s.path)
    s.path = {
      ...s.path,
      keys: s.path.keys.map((k) => (k[0] === was ? [b.leave, k[1], k[2], k[3]] : k)),
    };
}

export function scoreOf(stages: readonly MeleeStage[]): Score {
  let t = 0;
  const bars = stages.map((s, i): Bar => {
    const from = t;
    const [hits, every] = [s.hits ?? 1, s.every ?? 0];
    let now = from + s.start;
    const strikes = Array.from({ length: hits }, (_, n): Strike => {
      const q = n === hits - 1 ? { ...s, ...s.end } : s;
      const at = now;
      now += held(s, q.stop) + (n < hits - 1 ? every : 0);
      return { at, stop: q.stop, freeze: q.freeze ?? 0, dmg: q.dmg };
    });
    const past = now + Math.max(0, leaveOf(s) - spread(s));
    t = i === stages.length - 1 ? now + Math.max(0, s.total - s.start - spread(s)) : past;
    return { from, strikes, past, to: t };
  });
  return { bars, total: t };
}

export const gapsOf = ({ bars }: Score): number[] =>
  bars.slice(1).map((b, i) => b.strikes[0]!.at - bars[i]!.strikes.at(-1)!.at);

export interface Style {
  name: string;
  beat(i: number, last: boolean): Partial<Beat>;
}
export const STYLES: readonly Style[] = [
  {
    name: "切り抜け",
    beat: (_, last) => ({ start: 22, stop: last ? 16 : 11, freeze: last ? 8 : 4, leave: 15 }),
  },
  {
    name: "重い一撃",
    beat: (_, last) =>
      last ? { start: 34, stop: 22, freeze: 0, rest: 36 } : { start: 15, stop: 8, leave: 7 },
  },
  {
    name: "飛び込み",
    beat: (i, last) => ({ start: i ? 16 : 26, stop: last ? 17 : 11, freeze: 0, leave: 8 }),
  },
  {
    name: "タメて三つ",
    beat: (i, last) => ({ start: [12, 12, 28][Math.min(i, 2)]!, stop: last ? 18 : 6, leave: 7 }),
  },
  {
    name: "連撃と締め",
    beat: (_, last) =>
      last ? { start: 24, stop: 19, rest: 34 } : { start: 8, stop: 3, freeze: 0, leave: 5 },
  },
];

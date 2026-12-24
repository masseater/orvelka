import type { Cut, Kind } from "./script.ts";

export interface Score {
  start: number;
  bar: number;
  hot: readonly [number, number];
}

export interface Shot {
  kind: Kind | "enter" | "face" | "win";
  cut: Cut | null;
  at: number;
  frames: number;
  from: number;
  beats: number;
}

export const FPS = 60;
export const ENTER = { beats: 8, land: 2, click: 5 } as const;
const FACES = [2, 2] as const;
const WIN = 8;
const PRE = 12;
const REST: Record<Kind, number> = { arm: 20, craft: 30, branch: 28, combo: 34, super: 40 };
const LEAST: Record<Kind, number> = { arm: 4, craft: 6, branch: 4, combo: 6, super: 8 };

const even = (n: number): number => Math.ceil(n / 2 - 1e-6) * 2;

function measure(cut: Cut, beat: number): { beats: number; from: number } {
  const { kind, press, last, bout } = cut;
  const sync = kind === "arm" ? (bout.blows.find((b) => b.at >= press)?.at ?? press) : last;
  const lead = Math.ceil((PRE + sync - press) / beat - 1e-6) * beat;
  return { beats: Math.max(LEAST[kind], even((lead + last - sync + REST[kind]) / beat)), from: Math.max(0, Math.round(sync - lead)) };
}

export const beatOf = ({ bar }: Score): number => (bar / 4) * FPS;

export function edit(cuts: readonly Cut[], score: Score, only: readonly string[] = []): Shot[] {
  const beat = beatOf(score);
  const whole: Omit<Shot, "at" | "frames">[] = [
    { kind: "enter", cut: null, beats: ENTER.beats, from: 0 },
    ...FACES.map((beats, i) => ({ kind: "face" as const, cut: null, beats, from: Math.round((ENTER.beats + i * beats) * beat) })),
    ...cuts.map((cut) => ({ kind: cut.kind, cut, ...measure(cut, beat) })),
    { kind: "win", cut: null, beats: WIN, from: 0 },
  ];
  const turn = whole.findIndex((s) => s.kind === "combo");
  if (turn > 0 && whole.slice(0, turn).reduce((n, s) => n + s.beats, 0) % 4) whole[turn - 1]!.beats += 2;
  const list = only.length ? whole.filter((s) => only.some((q) => q === s.kind || s.cut?.heads.includes(q))) : whole;
  let sum = 0;
  return list.map((s) => {
    const at = Math.round(sum * beat);
    sum += s.beats;
    return { ...s, at, frames: Math.round(sum * beat) - at };
  });
}

export function cueIn(shots: readonly Shot[], { start, bar, hot }: Score): number {
  const lead = shots.slice(0, Math.max(0, shots.findIndex((s) => s.kind === "combo"))).reduce((n, s) => n + s.beats, 0) / 4;
  return Math.max(start, hot[0] - lead * bar);
}

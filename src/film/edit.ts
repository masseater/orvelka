import type { Cut, Kind } from "./script.ts";

export interface Score {
  start: number;
  bar: number;
  hot: readonly [number, number];
}

export interface Clip {
  kind: Kind | "enter" | "face" | "win";
  cut: Cut | null;
  at: number;
  frames: number;
  from: number;
  beats: number;
  alone: boolean;
}

export const FPS = 60;
export const ENTER = { beats: 8, land: 2 } as const;
const FACES = [2, 2] as const;
const WIN = 8;
const FLARE = 2;
const PRE = 12;
const REST: Record<Kind, number> = { arm: 20, craft: 30, branch: 28, combo: 34, super: 40 };
const LEAST: Record<Kind, number> = { arm: 4, craft: 6, branch: 4, combo: 6, super: 8 };

const even = (n: number): number => Math.ceil(n / 2 - 1e-6) * 2;

function measure(cut: Cut, beat: number): { beats: number; from: number } {
  const { kind, press, last, bout } = cut;
  const sync = kind === "arm" ? (bout.blows.find((b) => b.at >= press)?.at ?? press) : last;
  const lead = Math.ceil((PRE + sync - press) / beat - 1e-6) * beat;
  return {
    beats: Math.max(LEAST[kind], even((lead + last - sync + REST[kind]) / beat)),
    from: Math.max(0, Math.round(sync - lead)),
  };
}

export const beatOf = ({ bar }: Score): number => (bar / 4) * FPS;

type Plot = Omit<Clip, "at" | "frames">;

const still = (kind: "enter" | "face" | "win", beats: number, from: number): Plot => ({
  kind,
  cut: null,
  beats,
  from,
  alone: true,
});
function clipsOf(cut: Cut, beat: number): Plot[] {
  const { beats, from } = measure(cut, beat);
  const whole = { kind: cut.kind, cut, beats, from, alone: false };
  return cut.kind === "super"
    ? [
        { ...whole, beats: FLARE, alone: true },
        { ...whole, beats: beats - FLARE, from: from + Math.round(FLARE * beat) },
      ]
    : [whole];
}

export function edit(cuts: readonly Cut[], score: Score, only: readonly string[] = []): Clip[] {
  const beat = beatOf(score);
  const whole = [
    still("enter", ENTER.beats, 0),
    ...FACES.map((beats, i) => still("face", beats, Math.round((ENTER.beats + i * beats) * beat))),
    ...cuts.flatMap((cut) => clipsOf(cut, beat)),
    still("win", WIN, 0),
  ];
  const turn = whole.findIndex((s) => s.kind === "combo");
  if (turn > 0 && whole.slice(0, turn).reduce((n, s) => n + s.beats, 0) % 4)
    whole[turn - 1]!.beats += 2;
  const list = only.length
    ? whole.filter((s) => only.some((q) => q === s.kind || s.cut?.heads.includes(q)))
    : whole;
  let sum = 0;
  return list.map((s) => {
    const at = Math.round(sum * beat);
    sum += s.beats;
    return { ...s, at, frames: Math.round(sum * beat) - at };
  });
}

export function cueIn(clips: readonly Clip[], { start, bar, hot }: Score): number {
  const lead =
    clips
      .slice(
        0,
        Math.max(
          0,
          clips.findIndex((s) => s.kind === "combo"),
        ),
      )
      .reduce((n, s) => n + s.beats, 0) / 4;
  return Math.max(start, hot[0] - lead * bar);
}

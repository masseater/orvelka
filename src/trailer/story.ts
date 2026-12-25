import { OPENING, SIGN, VERDICT } from "#/camera/index.ts";
import { FPS } from "#/film/index.ts";
import { words } from "#/words.ts";
import { TOGETHER } from "./campaigns.ts";
import { OPENER, PACE, SHOWCASES } from "./showcase.ts";
import type { Take } from "./take.ts";

export type Sign = { from: number; until: number } & (
  | { kind: "tagline" }
  | { kind: "line"; text: string; split: boolean }
  | { kind: "gauge"; side: 0 | 1 }
  | { kind: "machine"; id: string }
  | { kind: "trait"; id: string; text: string }
  | { kind: "card" }
);

export interface Cut {
  role: string;
  act: "clip" | "opening" | "roster" | "debut" | "finale" | "card";
  at: number;
  frames: number;
  from: number;
  go: number;
  near: number;
  stick: boolean;
  signs: readonly Sign[];
}

export interface Tempo {
  bar: number;
  chord: number;
}

export interface Score {
  start: number;
  bar: number;
  hot: readonly [number, number] | null;
}

export interface Passage {
  from: number;
  at: number;
  until: number;
}

const HOOK = 6;
const OPEN = 16;
const LINEUP = 4;
const FINALE = 64;
const LINGER = 186;
const LESSONS = [
  { role: "landing", hit: 4, text: words("着地を取る", "Punish the landing") },
  { role: "dodge", hit: 2, text: words("ステップで誘導を切る", "Step to break homing") },
  { role: "chain", hit: 6, text: words("格闘をステップでつなぐ", "Link melee with steps") },
] as const;
const COMPANY: Record<keyof typeof TOGETHER, string> = {
  pair: words("画面分割でふたり", "Two players, split screen"),
  rescue: words("部屋をつくって通信対戦", "Open a room, play online"),
};
const AIM = words("戦力6000を先に削りきれ", "Drain 6000 first to win");
const LEAD = 12;
export const beatOf = ({ bar }: Tempo): number => (bar * FPS) / 4;
export const musicFrom = (tempo: Tempo): number =>
  Math.round((OPENER.beats + HOOK) * beatOf(tempo));

export function arrange({ start, hot }: Score, begin: number, end: number): readonly Passage[] {
  const [from, to] = hot!;
  const encore = begin + to - start;
  return [
    { from: start, at: begin, until: encore },
    { from, at: encore, until: end },
  ];
}

export function storyboard(takes: Readonly<Record<string, Take>>, tempo: Tempo): Cut[] {
  const beat = beatOf(tempo);
  const go = Math.round(OPEN * beat);
  const cuts: Cut[] = [];
  let beats = 0;
  const add = (
    role: string,
    act: Cut["act"],
    many: number,
    from: (frames: number) => number,
    signs: (frames: number) => readonly Sign[],
    { stick = false, near = 0 } = {},
  ): void => {
    const at = Math.round(beats * beat);
    beats += many;
    const frames = Math.round(beats * beat) - at;
    cuts.push({ role, act, at, frames, from: from(frames), go, near, stick, signs: signs(frames) });
  };
  const clip = (
    role: string,
    many: number,
    hit: number,
    signs: (frames: number) => readonly Sign[],
    how?: { stick?: boolean; near?: number },
  ): void => add(role, "clip", many, () => takes[role]!.at - Math.round(hit * beat), signs, how);
  const line =
    (text: string, { from = LEAD, split = false } = {}) =>
    (until: number): Sign[] => [{ kind: "line", text, split, from, until }];

  const still = (): number => 0;

  clip("strike", OPENER.beats, OPENER.lands, () => [], { near: Math.round(OPENER.beats * beat) });
  clip("hook", HOOK, 2, () => [], { stick: true });
  add("comeback", "opening", OPEN + 8, still, (frames) => [
    { kind: "tagline", from: LEAD, until: Math.round((go * SIGN) / OPENING.full) },
    ...line(AIM, { from: go + 44 })(frames),
  ]);
  for (const { role, hit, text } of LESSONS) clip(role, 8, hit, line(text), { stick: true });
  add("roster", "roster", LINEUP, still, () => []);
  SHOWCASES.forEach(({ id, line }) => {
    add(id, "debut", PACE.enters, still, (until) => [{ kind: "machine", id, from: 0, until }]);
    clip(id, PACE.fights, PACE.lands, (until) => [
      { kind: "trait", id, text: line, from: 2, until },
    ]);
  });
  for (const [role, text] of Object.entries(COMPANY))
    clip(role, 8, 5, line(text, { split: role === "pair" }));
  add(
    "comeback",
    "finale",
    FINALE,
    (frames) => takes["comeback"]!.frames - (frames - VERDICT),
    () => [
      { kind: "gauge", side: 0, from: 6, until: 170 },
      { kind: "gauge", side: 1, from: 4, until: 84 },
    ],
  );
  const last = cuts.at(-1)!;
  last.frames += Math.round(tempo.chord * FPS);
  cuts.push({
    role: "card",
    act: "card",
    at: last.at + last.frames,
    frames: LINGER,
    from: 0,
    go: 0,
    near: 0,
    stick: false,
    signs: [{ kind: "card", from: 0, until: LINGER }],
  });
  return cuts;
}

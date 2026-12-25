import { OPENING, VERDICT } from "#/camera/index.ts";
import { FPS } from "#/film/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";
import { ROSTER, TOGETHER } from "./campaigns.ts";
import type { Take } from "./take.ts";

export type Sign = { from: number; until: number } & (
  | { kind: "tagline" }
  | { kind: "line"; text: string; split: boolean }
  | { kind: "gauge"; side: 0 | 1 }
  | { kind: "machine"; id: string; order: number }
  | { kind: "card" }
);

export interface Cut {
  role: string;
  act: "clip" | "opening" | "finale" | "card";
  at: number;
  frames: number;
  from: number;
  go: number;
  stick: boolean;
  signs: readonly Sign[];
}

export interface Tempo {
  bar: number;
  chord: number;
}

const HOOK = 6;
const OPEN = 16;
const FINALE = 64;
const LINGER = 264;
const LESSONS = [
  { role: "landing", hit: 4, text: "着地を取る" },
  { role: "dodge", hit: 2, text: "ステップで誘導を切る" },
  { role: "chain", hit: 6, text: "格闘をステップでつなぐ" },
] as const;
const COMPANY = {
  pair: "画面分割でふたり",
  rescue: "部屋をつくって通信対戦",
} as const satisfies Record<keyof typeof TOGETHER, string>;
const LEAD = 12;
const paceOf = (id: string, order: number): number => {
  const { cost } = MACHINES[machineIndex(id)]!;
  return cost < 2000 ? 1.5 : cost < 3000 || order > 1 ? 2 : 3;
};

export const beatOf = ({ bar }: Tempo): number => (bar * FPS) / 4;
export const musicFrom = (tempo: Tempo): number => Math.round(HOOK * beatOf(tempo));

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
    stick = false,
  ): void => {
    const at = Math.round(beats * beat);
    beats += many;
    const frames = Math.round(beats * beat) - at;
    cuts.push({ role, act, at, frames, from: from(frames), go, stick, signs: signs(frames) });
  };
  const clip = (
    role: string,
    many: number,
    hit: number,
    signs: (frames: number) => readonly Sign[],
    stick = false,
  ): void => add(role, "clip", many, () => takes[role]!.at - Math.round(hit * beat), signs, stick);
  const line =
    (text: string, { from = LEAD, split = false } = {}) =>
    (until: number): Sign[] => [{ kind: "line", text, split, from, until }];

  clip("hook", HOOK, 2, () => [], true);
  add(
    "comeback",
    "opening",
    OPEN + 8,
    () => 0,
    (frames) => [
      { kind: "tagline", from: LEAD, until: Math.round((go * 112) / OPENING.full) },
      ...line("戦力6000を先に削りきれ", { from: go + 44 })(frames),
    ],
  );
  for (const { role, hit, text } of LESSONS) clip(role, 8, hit, line(text), true);
  ROSTER.forEach(({ id }, order) => {
    const many = paceOf(id, order);
    clip(id, many, many > 2 ? 2 : many / 2, (until) => [
      { kind: "machine", id, order, from: 0, until },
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
    stick: false,
    signs: [{ kind: "card", from: 0, until: LINGER }],
  });
  return cuts;
}

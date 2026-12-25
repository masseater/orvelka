import { replot } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  isMelee,
  type MeleeDef,
  type MeleeStage,
  type MoveCard,
} from "#/tuning/index.ts";
import type { Block, Kind, Peg, Roll } from "../roll.ts";
import { sheet, times, type Knob, type Values } from "../sheet.ts";
import {
  DIALS,
  SPAN,
  STYLES,
  beatOf,
  fit,
  gapsOf,
  scoreOf,
  tune,
  type Bar,
  type Dial,
} from "./score.ts";

const NAMES: Record<string, string> = {
  "melee.n": "N格闘",
  "melee.f": "前格闘",
  "melee.s": "横格闘",
  "melee.b": "後格闘",
  "melee.d": "BD格闘",
};
const SAID: Record<Dial, string> = {
  start: "溜め",
  stop: "止まる",
  freeze: "相手だけ止まる",
  leave: "次へ移るまで",
  rest: "終わりの隙",
};
const HEAVIEST = 170;

export const STRINGS: readonly MoveCard[] = MACHINES.flatMap((m, machine) =>
  m.draft
    ? []
    : [...CARDS.values()].filter(
        (c) => c.machine === machine && isMelee(c.def) && c.weapon !== "super" && !c.fly,
      ),
);
export const nameOf = (c: MoveCard): string => NAMES[c.key] ?? c.def.label;
const defOf = (t: number): MeleeDef => STRINGS[t]!.def as MeleeDef;
const GAME = STRINGS.map((_, t) => structuredClone(defOf(t).stages));
const WAS = GAME.map((stages) => stages.map(beatOf));
const BEATS = structuredClone(WAS);
const every = { whole: 1 };

function lay(t: number): void {
  const def = defOf(t);
  def.stages.forEach((stage, i) => {
    const [was, b] = [WAS[t]![i]!, BEATS[t]![i]!];
    const long = (v: number): number => Math.round(v * every.whole);
    for (const key of Object.keys(stage) as (keyof MeleeStage)[]) delete stage[key];
    Object.assign(stage, structuredClone(GAME[t]![i]!));
    if (every.whole !== 1 || DIALS.some((d) => b[d] !== was[d]))
      tune(stage, { ...b, stop: long(b.stop), freeze: long(b.freeze) });
  });
  replot(def);
}

const idle = (i: number, dial: Dial, t: number): boolean => {
  const last = GAME[t]!.length - 1;
  return i > last || (dial === "leave" && i === last) || (dial === "rest" && i < last);
};
const dialOf = (i: number, dial: Dial): Knob => ({
  id: `${dial}${i}`,
  name: SAID[dial],
  unit: "コマ",
  help: "",
  min: SPAN[dial][0],
  max: SPAN[dial][1],
  step: 1,
  own: true,
  idle: (t) => idle(i, dial, t),
  to: (v) => v,
  from: (v, t) => {
    const stage = GAME[t]![i];
    return stage ? fit(stage, dial, v) : v;
  },
  get: (t) => BEATS[t]![i]?.[dial],
  set(v, t) {
    const beat = BEATS[t]![i];
    if (!beat || v === undefined) return;
    beat[dial] = v;
    lay(t);
  },
});

const styled =
  (style: (typeof STYLES)[number]) =>
  (t: number): Values =>
    Object.fromEntries(
      GAME[t]!.flatMap((_, i, all) =>
        Object.entries(style.beat(i, i === all.length - 1))
          .filter(([dial]) => !idle(i, dial as Dial, t))
          .map(([dial, v]) => [`${dial}${i}`, v]),
      ),
    );
const PRESETS = STYLES.map((s) => ({ name: s.name, at: styled(s) }));

export const SHEET = sheet(
  Array.from({ length: Math.max(...GAME.map((s) => s.length)) }, (_, i) => ({
    id: String(i),
    name: `${i + 1}段目`,
    knobs: DIALS.map((d) => dialOf(i, d)),
    presets: PRESETS,
  })),
  STRINGS.map((c) => c.id),
  {
    common: {
      name: "",
      knobs: [
        {
          id: "whole",
          name: "全機の止まる長さ",
          unit: "%",
          help: "",
          min: 50,
          max: 200,
          step: 5,
          ...times(100),
          get: () => every.whole,
          set(v) {
            every.whole = v!;
            STRINGS.forEach((_, t) => lay(t));
          },
        },
      ],
    },
  },
);

const blocksOf = ({ from, strikes, past, to }: Bar): Block[] => {
  const [first, last] = [strikes[0]!, strikes.at(-1)!];
  const out = last.at + last.stop;
  return [
    { kind: "wind", from, to: first.at },
    { kind: "wake", from: out, to: past },
    ...(to > past ? [{ kind: "tail", from: past, to } as const] : []),
    ...strikes.flatMap(({ at, stop, freeze, dmg }): Block[] => {
      const high = dmg / HEAVIEST;
      const held: Block = { kind: "hold", from: at + stop, to: at + stop + freeze, high };
      return [...(freeze ? [held] : []), { kind: "stop", from: at, to: at + stop, high }];
    }),
  ];
};
const pegsOf = ({ strikes, past, to }: Bar, i: number, last: boolean): Peg[] => {
  const s = strikes.at(-1)!;
  const peg = (dial: Dial, kind: Kind, at: number, per = 1): Peg => ({
    id: `${dial}${i}`,
    kind,
    at,
    per,
  });
  return [
    peg("start", "wind", strikes[0]!.at),
    peg("stop", "stop", s.at + s.stop, 1 / every.whole),
    ...(s.freeze ? [peg("freeze", "hold", s.at + s.stop + s.freeze, 1 / every.whole)] : []),
    last ? peg("rest", "tail", to) : peg("leave", "wake", past),
  ];
};
export const blocksIn = (t: number): Block[] => scoreOf(defOf(t).stages).bars.flatMap(blocksOf);
export function rollOf(t: number): Roll {
  const score = scoreOf(defOf(t).stages);
  const { bars, total } = score;
  return {
    total,
    blocks: bars.flatMap(blocksOf),
    parts: bars.map(({ from, to }, i) => ({ tab: String(i), from, to })),
    gaps: gapsOf(score).map((gap, i) => {
      const from = bars[i]!.strikes.at(-1)!.at;
      return { from, to: from + gap };
    }),
    pegs: bars.flatMap((b, i) => pegsOf(b, i, i === bars.length - 1)),
  };
}

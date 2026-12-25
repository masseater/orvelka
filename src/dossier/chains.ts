import { signPaths } from "#/lettering/index.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  derived,
  forksOf,
  isMelee,
  type MoveCard,
} from "#/tuning/index.ts";
import type { Beat, Combo, Follow } from "./combos.ts";
import { followsOf } from "./follows.ts";
import { SIZE, callOf, wide } from "./plan.ts";
import { cls, note, tagSvg } from "./routes.ts";

const LEAD = { step: "ステップ", dash: "ダッシュ" } as const;
const BRIEF = { step: "ステ", dash: LEAD.dash } as const;
const HEAD = 34;
const BAND = 22;
const LINE = 26;
const GAP = 10;
const AIR = 46;
const SWELL = 1.35;
const LEFT = 300;
const RATE = 8;
const SCORE = 72;
const PAD = 7;
const SNUG = 0.85;
const TIGHT = 0.8;
const REACH = 62;
const SHRINK = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7];

export interface Span {
  beat: Beat;
  since: number;
  text: string;
  x: number;
  w: number;
}
export interface Line {
  damage: number;
  reach: number;
  spans: readonly Span[];
  y: number;
  k: number;
}
export interface Lane {
  follow: Follow;
  card: MoveCard;
  press: string;
  form: string;
  top: number;
  tall: number;
  lines: readonly Line[];
}
export interface Score {
  x: number;
  rate: number;
  band: number;
  longest: number;
  lanes: readonly Lane[];
}

const startOf = ({ key }: MoveCard): string => callOf({ fork: null, key });
export function cueOf(
  beat: Beat,
  last?: Beat,
  lead: Record<"step" | "dash", string> = LEAD,
): string {
  const c = CARDS.get(beat.id)!;
  if (!last) return startOf(c);
  if (beat.by === "chain") return callOf({ fork: null, key: "melee.n" });
  const fork = beat.lead
    ? undefined
    : forksOf(c.machine, CARDS.get(last.id)!.key).find((q) => q.to.id === beat.id);
  return `${beat.lead && c.key !== "melee.d" ? lead[beat.lead] : ""}${callOf({ fork: fork ?? (derived(c) ? c.forks[0]! : null), key: c.key })}`;
}
function kindOf({ id }: Beat): string {
  const { def, weapon } = CARDS.get(id)!;
  return weapon === "super" ? "burst" : isMelee(def) || def.weapon === "melee" ? "slash" : "shot";
}
function formOf({ burst }: Follow, { machine, mode }: MoveCard): string {
  const { modes } = MACHINES[machine]!;
  return burst !== null
    ? `覚醒 ${BURSTS[burst]!.name}`
    : mode >= 0 && modes.length > 1
      ? modes[mode]!.name
      : "";
}
export const nameOf = ({ card, form }: Pick<Lane, "card" | "form">): number =>
  wide(card.def.label) * SIZE.name + (form ? wide(form) * SIZE.note + 24 : 0);

const combosOf = ({ quick, full }: Follow): Combo[] => (full ? [quick, full] : [quick]);

function lineOf(
  { beats, damage, frames, reach }: Combo,
  left: number,
  rate: number,
  y: number,
): Line {
  const said = (lead?: typeof BRIEF): string[] =>
    beats.map((b, i) => (i ? cueOf(b, beats[i - 1], lead) : ""));
  const since = (i: number): number => (i ? (beats[i]?.at ?? frames) : 0);
  const from = (i: number): number => left + since(i) * rate;
  const fit = (texts: readonly string[]): number =>
    Math.min(
      1,
      ...texts
        .slice(1, -1)
        .map((t, i) => (from(i + 2) - from(i + 1) - PAD - 4) / (wide(t) * SIZE.code)),
    );
  const plain = said();
  const texts = fit(plain) < SNUG ? said(BRIEF) : plain;
  const k = Math.max(TIGHT, fit(texts));
  const spans: Span[] = [];
  let free = left;
  for (const [i, beat] of beats.entries()) {
    const text = texts[i]!;
    const x = Math.max(free, from(i));
    free = Math.max(x + (text ? wide(text) * SIZE.code * k + PAD + 4 : 0), from(i + 1));
    spans.push({ beat, since: since(i), text, x, w: free - x - (i < beats.length - 1 ? 2 : 0) });
  }
  return { damage, reach, spans, y, k };
}

export const endOf = ({ spans }: Line): number => spans.at(-1)!.x + spans.at(-1)!.w;

export function scoreOf(machine: number): Score {
  const list = followsOf(machine).map((follow) => {
    const card = CARDS.get(follow.id)!;
    return {
      follow,
      card,
      press: startOf(card),
      form: formOf(follow, card),
      combos: combosOf(follow),
    };
  });
  const lines = list.reduce((n, l) => n + l.combos.length, 0);
  const longest = Math.max(...list.flatMap((l) => l.combos.map((c) => c.frames)));
  const room = SIZE.tall - HEAD;
  const k = Math.min(SWELL, room / (lines * LINE + list.length * GAP));
  const air = Math.min(AIR, (room - lines * LINE * k) / list.length);
  const x = Math.max(
    LEFT,
    SIZE.label +
      Math.max(...list.map((l) => nameOf(l) + (l.combos.some((c) => c.reach) ? REACH : 0))) +
      26,
  );
  const edge = SIZE.wide - SCORE;
  const ends = (rate: number): number[] =>
    list.flatMap((l) => l.combos.map((c) => endOf(lineOf(c, x, rate, 0))));
  const rates = SHRINK.map((s) => Math.min(RATE, (edge - x) / longest) * s);
  const rate = rates.find((r) => ends(r).every((e) => e <= edge + 1)) ?? rates.at(-1)!;
  let top = HEAD;
  const lanes = list.map(({ combos, ...l }): Lane => {
    const tall = combos.length * LINE * k + air;
    const at = top;
    top += tall;
    return {
      ...l,
      top: at,
      tall,
      lines: combos.map((c, i) => lineOf(c, x, rate, at + air / 2 + (i + 0.5) * LINE * k)),
    };
  });
  return { x, rate, band: BAND * k, longest, lanes };
}

const RIGHT = ' text-anchor="end"';
const box = (x: number, y: number, w: number, h: number): string =>
  `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`;

function lineSvg(line: Line, { x: axis, rate, band }: Score): string {
  const { damage, reach, spans, y, k } = line;
  const [top, foot] = [y - band / 2, y + band / 2];
  const bands = spans.map(({ beat, since, text, x: left, w }) => {
    const cuts = beat.hits
      .filter(Boolean)
      .map((h) => box(left + (h - since) * rate - 1, foot - 5, 2, 5))
      .join("");
    return `<g${cls("beat", kindOf(beat))}><path d="${box(left, top, w, band)}"/>${cuts ? `<path class="cuts" d="${cuts}"/>` : ""}${text ? `${beat.lead ? `<path class="leap" d="${box(left, top, 4, band)}"/>` : ""}<text x="${(left + PAD).toFixed(1)}" y="${(y + SIZE.code * k * 0.36).toFixed(1)}"${k < 1 ? ` style="font-size:${(SIZE.code * k).toFixed(1)}px"` : ""}>${text}</text>` : ""}</g>`;
  });
  return `${reach ? note(Math.round(axis) - 12, Math.round(y) + 6, `〜${reach}`, RIGHT) : ""}${bands.join("")}<text class="score" x="${(endOf(line) + 9).toFixed(1)}" y="${(y + 9.5).toFixed(1)}">${damage}</text>`;
}

function laneSvg(lane: Lane, i: number, at: number, score: Score): string {
  const { card, press, form, top, tall, lines } = lane;
  const own = at === i + 1;
  const y = top + tall / 2;
  return `<g${cls("arm", own && "on", at > 0 && !own && "off")} data-i="${i + 1}"><rect class="hit" x="-10" y="${top.toFixed(1)}" width="${SIZE.wide + 10}" height="${tall.toFixed(1)}"/>${own ? `<path class="pick" d="${box(-10, y - 24, score.x + 8, 48)}"/>` : ""}
<text class="press" x="0" y="${(y + 7).toFixed(1)}">${press}</text><g class="sign" transform="translate(${SIZE.sign + 15} ${y.toFixed(1)})">${signPaths(card.def)}</g><text class="name" x="${SIZE.label}" y="${(y + 7).toFixed(1)}">${card.def.label}</text>${form ? tagSvg(SIZE.label + wide(card.def.label) * SIZE.name + 12, y, form) : ""}
${lines.map((l) => lineSvg(l, score)).join("")}</g>`;
}

export function chainsFigure(machine: number, at: number): string {
  const score = scoreOf(machine);
  const { x, rate, longest, lanes } = score;
  const step = longest > 150 ? 60 : 30;
  const ticks = Array.from({ length: Math.floor(longest / step) }, (_, i) => (i + 1) * step);
  const tick = (t: number): string =>
    `<path class="tick" d="M${(x + t * rate).toFixed(1)} ${HEAD - 8}V${SIZE.tall}"/>${note(Math.round(x + t * rate), 16, `${t / 60}秒`, ' text-anchor="middle"')}`;
  return `<svg class="routes chains" viewBox="-10 0 ${SIZE.wide + 10} ${SIZE.tall}" role="img" aria-label="${MACHINES[machine]!.kana}のコンボ"><path class="axis" d="M${x.toFixed(1)} ${HEAD - 8}V${SIZE.tall}"/>${lanes.some((l) => l.lines.some((q) => q.reach)) ? note(Math.round(x) - 12, 16, "距離", RIGHT) : ""}${ticks.map(tick).join("")}${lanes.map((l, i) => laneSvg(l, i, at, score)).join("")}</svg>`;
}

export const startsOf = (machine: number): { id: string; label: string }[] =>
  followsOf(machine).map(({ id, burst }) => {
    const { key, mode, def } = CARDS.get(id)!;
    return { id: burst !== null ? "burst" : mode > 0 ? `${key}@${mode}` : key, label: def.label };
  });

export function chainPart(machine: number, at: number): string {
  const follow = followsOf(machine)[at - 1]!;
  return combosOf(follow)
    .map(({ beats, damage, frames }) => {
      const cells = beats.map(
        (b, n) =>
          `<li><span>${cueOf(b, beats[n - 1])}</span><b>${CARDS.get(b.id)!.def.label}</b><em>${b.damage}</em></li>`,
      );
      return `<section class="chain" style="--n:${Math.max(3, Math.ceil(beats.length / 2))}"><h2 class="draft">${damage}</h2><p>${(frames / 60).toFixed(1)}秒</p><ol>${cells.join("")}</ol></section>`;
    })
    .join("");
}

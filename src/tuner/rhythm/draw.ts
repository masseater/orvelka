import { clamp } from "#/math.ts";
import { gapsOf, type Bar, type Dial, type Score } from "./score.ts";

interface Lay {
  px: number;
  base: number;
  tall: number;
  down?: boolean;
}

const HEAVIEST = 170;
const LONGEST = 40;
const high = (dmg: number, tall: number): number =>
  tall * (0.28 + 0.72 * clamp(dmg / HEAVIEST, 0, 1));
const n = (v: number): string => v.toFixed(1);

export function glyph({ bars }: Score, { px, base, tall, down = false }: Lay): string {
  const up = (h: number): string => n(base + (down ? h : -h));
  const x = (at: number): string => n(at * px);
  return bars
    .map(({ from, strikes, past, to }) => {
      const [first, last] = [strikes[0]!, strikes.at(-1)!];
      const wind = tall * (0.1 + 0.5 * clamp((first.at - from) / LONGEST, 0, 1));
      const out = last.at + last.stop;
      const mid = from + (first.at - from) * 0.72;
      const rest = tall * 0.26;
      return [
        `<path class="wind" d="M${x(from)} ${up(0)}C${x(mid)} ${up(0)} ${x(first.at - 1)} ${up(wind * 0.35)} ${x(first.at)} ${up(wind)}V${up(0)}Z"/>`,
        `<path class="wake" d="M${x(out)} ${up(rest)}Q${x(out + (past - out) * 0.35)} ${up(rest * 0.2)} ${x(past)} ${up(0)}H${x(out)}Z"/>`,
        to > past ? `<path class="tail" d="M${x(past)} ${up(0)}H${x(to)}"/>` : "",
        ...strikes.map((s) => {
          const h = high(s.dmg, tall);
          const held = s.freeze
            ? `<path class="hold" d="M${x(s.at + s.stop)} ${up(0)}V${up(h * 0.6)}H${x(s.at + s.stop + s.freeze)}V${up(0)}Z"/>`
            : "";
          return `${held}<path class="stop" d="M${x(s.at)} ${up(0)}V${up(h)}H${x(s.at + Math.max(s.stop, 1.2))}V${up(0)}Z"/>`;
        }),
      ].join("");
    })
    .join("");
}

export interface Sheet {
  mine: Score;
  game: Score;
  px: number;
  picked: number;
  broken: number;
}
const BASE = 118;
const LANE = 134;
export const TALL = { mine: 84, game: 40, all: 196 };

const pegs = (b: Bar, i: number, last: boolean): [Dial, number][] => {
  const s = b.strikes.at(-1)!;
  return [
    ["start", b.strikes[0]!.at],
    ["stop", s.at + s.stop],
    ...(i >= 0 && s.freeze ? [["freeze", s.at + s.stop + s.freeze] as [Dial, number]] : []),
    [last ? "rest" : "leave", last ? b.to : b.past],
  ];
};

export function sheet({ mine, game, px, picked, broken }: Sheet): string {
  const long = Math.max(mine.total, game.total);
  const x = (at: number): string => n(at * px);
  const lines = Array.from({ length: Math.floor(long / 10) + 1 }, (_, i) => i * 10)
    .map(
      (at) =>
        `<path class="${at % 60 ? "tick" : "beat"}" d="M${x(at)} 14V${TALL.all - 14}"/>${at % 60 || !at ? "" : `<text class="time" x="${x(at)}" y="${TALL.all - 2}">${at / 60}秒</text>`}`,
    )
    .join("");
  const areas = mine.bars
    .map(
      ({ from, to }, i) =>
        `<rect class="area" data-stage="${i}" aria-current="${i === picked}" x="${x(from)}" y="14" width="${n((to - from) * px)}" height="${BASE - 14 + 1}"/>`,
    )
    .join("");
  const gaps = gapsOf(mine)
    .map((gap, i) => {
      const from = mine.bars[i]!.strikes.at(-1)!.at;
      const half = Math.max(0, (gap * px) / 2 - 14);
      return `<g class="gap${i + 1 === broken ? " cut" : ""}" transform="translate(${x(from + gap / 2)} 20)"><path d="M${n(-half - 11)} -4V4M${n(-half - 11)} 0H-13M13 0H${n(half + 11)}M${n(half + 11)} -4V4"/><text y="5">${gap}</text></g>`;
    })
    .join("");
  const stops = mine.bars
    .map(({ strikes }) => {
      const s = strikes.at(-1)!;
      return `<text class="held" x="${x(s.at + s.stop / 2)}" y="${n(BASE - high(s.dmg, TALL.mine) - 5)}">${s.stop}</text>`;
    })
    .join("");
  const grips = mine.bars
    .map((b, i) =>
      pegs(b, i, i === mine.bars.length - 1)
        .map(
          ([dial, at]) =>
            `<g class="peg ${dial}" data-stage="${i}" data-dial="${dial}" transform="translate(${x(at)} ${BASE})"><rect x="-9" y="-40" width="18" height="52"/><path d="M0 -8V8"/><circle r="4.5"/></g>`,
        )
        .join(""),
    )
    .join("");
  return `${lines}${areas}<g class="mine">${glyph(mine, { px, base: BASE, tall: TALL.mine })}</g><g class="game">${glyph(game, { px, base: LANE, tall: TALL.game, down: true })}</g>${gaps}${stops}${grips}<path id="now" d="M0 14V${TALL.all - 14}"/>`;
}

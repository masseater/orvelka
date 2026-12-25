import { signPaths } from "#/lettering/index.ts";
import type { Arm, Exit, Link } from "#/links.ts";
import { MACHINES, type ActionDef } from "#/tuning/index.ts";
import {
  GOALS,
  SIZE,
  TIP,
  callOf,
  planOf,
  timingsOn,
  wide,
  type Block,
  type Chip,
  type Track,
} from "./plan.ts";

const TITLE = 44;

interface Focus {
  arm: Arm | null;
  exit: Exit | null;
}
export const focusOn = (arms: readonly Arm[], at: number): Focus => ({
  arm: arms[at - 1] ?? null,
  exit: GOALS[at - 1 - arms.length]?.exit ?? null,
});
const leads = (l: Link, a: Arm): boolean => l.into.some((c) => c.key === a.key);

export const cls = (...names: (string | false | null)[]): string =>
  ` class="${names.filter(Boolean).join(" ")}"`;
export const note = (x: number, y: number, text: string, more = ""): string =>
  `<text class="note" x="${x}" y="${y}"${more}>${text}</text>`;

function shape(w: number, exit: Exit | null): string {
  const [half, mid] = [SIZE.chip / 2, w / 2];
  if (exit === "leave")
    return `M0 ${half}V${-half}H${mid - TIP}L${mid} ${-half - TIP}L${mid + TIP} ${-half}H${w}V${half}Z`;
  if (exit === "fall")
    return `M0 ${-half}V${half}H${mid - TIP}L${mid} ${half + TIP}L${mid + TIP} ${half}H${w}V${-half}Z`;
  return `M0 ${-half}V${half}H${w}${exit ? `L${w + TIP} 0L${w} ${-half}` : `V${-half}`}Z`;
}

function chipSvg(
  { link: { exit }, terms, text, x, y, w, k }: Chip,
  off: boolean,
  loose = false,
): string {
  return `<g${cls("chip", exit, terms && "if", off && "off")} transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${k < 1 ? ` scale(${k})` : ""}"><path d="${shape(w / k, loose ? null : exit)}"/><text x="${(w / k / 2).toFixed(1)}" y="${SIZE.code * 0.36}">${terms ? `<tspan class="terms">${terms}</tspan> ` : ""}${text}</text></g>`;
}

function lineSvg(c: Chip, exit: Exit, bend: number, port: number, off: boolean, k: number): string {
  const mid = (c.x + c.w / 2) * k;
  const y = c.y * k;
  const side = exit === "leave" ? -1 : exit === "fall" ? 1 : 0;
  const level = y + side * bend * k;
  const start = side
    ? `M${mid} ${y + side * (SIZE.chip / 2 + TIP) * c.k * k}Q${mid} ${level} ${mid + 12} ${level}`
    : `M${(c.x + c.w + TIP * c.k) * k} ${y}`;
  return `<path${cls(exit, c.terms && "if", off && "off")} d="${start}H${SIZE.edge}C${SIZE.edge + 40} ${level} ${SIZE.port - 44} ${port} ${SIZE.port - 10} ${port}"/>`;
}

export function tagSvg(x: number, y: number, text: string): string {
  const w = wide(text) * SIZE.note + 12;
  return `<g class="tag"><path d="M${x} ${y - 11}h${w}v22h${-w}Z"/>${note(x + 6, y + 6, text)}</g>`;
}

const timingSvg = (x: number, y: number, text: string, off: boolean): string =>
  `<g${cls("timing", off && "off")}><rect x="${(x - 3).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="${(wide(text) * SIZE.note + 6).toFixed(1)}" height="12"/>${note(Math.round(x), y, text)}</g>`;

function trackSvg(
  track: Track,
  i: number,
  above: number,
  fire: number,
  edge: number,
  focus: Focus,
): string {
  const { arm, top: ceiling, y, tall, from, to, chips, only, notes, name } = track;
  const def = arm.cards[0]!.def as ActionDef;
  const own = focus.arm === arm;
  const lit = (c: Chip): boolean =>
    own || (focus.arm ? leads(c.link, focus.arm) : focus.exit ? c.link.exit === focus.exit : true);
  const off = !own && !chips.some(lit) && !!(focus.arm ?? focus.exit);
  const top = y + 7 - notes.length * 12;
  const box = SIZE.label + 22 + Math.max(108, name, ...notes.map((t) => wide(t) * SIZE.note));
  const high = Math.min(tall, 56);
  const press = `${arm.fork ? `<path class="stem" d="M9 ${above + 16}V${y}H20"/>` : ""}<text class="press" x="${arm.fork ? 28 : 0}" y="${y + 7}">${callOf(arm)}</text>`;
  return `<g${cls("arm", own && "on", off && "off")} data-i="${i + 1}"><rect class="hit" x="-10" y="${ceiling}" width="${edge + 10}" height="${tall}"/>${own ? `<rect class="pick" x="-10" y="${y - high / 2}" width="${box}" height="${high}"/>` : ""}
${press}<g class="sign" transform="translate(${SIZE.sign + 15} ${y})">${signPaths(def)}</g><text class="name" x="${SIZE.label}" y="${top}">${def.label}</text>${only ? tagSvg(SIZE.label + wide(def.label) * SIZE.name + 12, top - 7, only) : ""}${notes.map((t, k) => note(SIZE.label, top + 22 + k * 20, t)).join("")}
<rect class="wind" x="${from}" y="${y - 5}" width="${fire - from}" height="10"/><rect${cls("rest", chips.some((c) => c.link.when !== "start") && "cut")} x="${fire}" y="${y - 5}" width="${to - fire}" height="10"/>${timingsOn(
    track,
    focus.exit,
    edge,
  )
    .map((q) => timingSvg(q.x, q.y, q.text, !off && !q.of.some(lit)))
    .join("")}${chips.map((c) => chipSvg(c, !lit(c) && !off)).join("")}</g>`;
}

function blockSvg(
  { exit, name, y, k, tall, words, chips }: Block,
  i: number,
  arms: readonly Arm[],
  focus: Focus,
): string {
  const own = focus.exit === exit;
  const reached = (a: Arm): boolean => a.links.some((l) => l.exit === exit);
  const lit = (c: Chip): boolean =>
    own || (focus.arm ? leads(c.link, focus.arm) : focus.exit ? c.link.exit === focus.exit : true);
  const off = !own && !chips.some(lit) && !!(focus.arm ? !reached(focus.arm) : focus.exit);
  const some = arms.some(reached);
  return `<g${cls("goal", exit, own && "on", off && "off", !some && "shut")} data-i="${i}" transform="translate(0 ${y.toFixed(1)})"><rect class="hit" x="${SIZE.port - 12}" y="${-SIZE.ceiling}" width="${SIZE.wide - SIZE.port + 12}" height="${tall + SIZE.ceiling}"/>${some ? `<path class="tip" d="M${SIZE.port - 13} -8L${SIZE.port - 2} 0L${SIZE.port - 13} 8Z"/>` : ""}${own ? `<rect class="pick" x="${SIZE.port + 2}" y="-23" width="${name.length * TITLE * 0.66 + 8}" height="44"/>` : ""}
<text class="exit" x="${SIZE.port + 5}" y="16">${name}</text><g transform="translate(${SIZE.port} ${SIZE.body})${k < 1 ? ` scale(${k})` : ""}">${words.map((t) => (t.big ? `<text class="name" x="${t.x}" y="${t.y}">${t.text}</text>` : note(t.x, t.y, t.text))).join("")}${chips.map((c) => chipSvg(c, !lit(c) && !off, true)).join("")}</g></g>`;
}

export function figure(machine: number, at: number): string {
  const { k, fire, tracks, blocks } = planOf(machine);
  const arms = tracks.map((t) => t.arm);
  const focus = focusOn(arms, at);
  const lines = tracks
    .flatMap((t) =>
      t.chips.flatMap((c) => {
        const { exit } = c.link;
        if (!exit) return [];
        const off = focus.arm ? focus.arm !== t.arm : focus.exit !== null && focus.exit !== exit;
        return [
          { off, svg: lineSvg(c, exit, t.bend, blocks.find((b) => b.exit === exit)!.y, off, k) },
        ];
      }),
    )
    .sort((a, b) => Number(b.off) - Number(a.off));
  const axis = fire * k;
  const rows = tracks
    .map((t, i) => trackSvg(t, i, tracks[i - 1]?.y ?? 0, fire, SIZE.edge / k, focus))
    .join("");
  return `<svg class="routes" viewBox="-10 0 ${SIZE.wide + 10} ${SIZE.tall}" role="img" aria-label="${MACHINES[machine]!.kana}の技のつながり">${note(axis - 10, 14, "出してすぐ", ' text-anchor="end"')}${note(axis + 10, 14, "撃ってから")}<path class="axis" d="M${axis} 0V${SIZE.tall}"/><g class="lines">${lines.map((l) => l.svg).join("")}</g>${k < 1 ? `<g transform="scale(${k})">${rows}</g>` : rows}${blocks.map((b, i) => blockSvg(b, arms.length + 1 + i, arms, focus)).join("")}</svg>`;
}

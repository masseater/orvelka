import type { Load, Side } from "#/frames/index.ts";
import { esc } from "#/html.ts";
import { ROSTER } from "#/mech/index.ts";
import { nameOf } from "#/names.ts";
import { words } from "#/words.ts";
import "./scores.css";
import type { Score } from "./series.ts";

const SPAN = 0.25;
const SAYS = words(
  {
    bouts: (n: string) => `${n}試合`,
    draws: (n: string) => `引き分け ${n}`,
    worst: (ms: string) => `下位1% ${ms}ms`,
    hitches: "カクツキ",
    each: "回/分",
  },
  {
    bouts: (n) => `${n} matches`,
    draws: (n) => `${n} draws`,
    worst: (ms) => `worst 1% ${ms}ms`,
    hitches: "Hitches",
    each: "/min",
  },
);

const count = (n: number): string => n.toLocaleString("en-US");
const share = (part: number, whole: number): string =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : "";

function loadHtml(load: Load): string {
  const row = (name: string, value: number, unit: string): string =>
    Number.isFinite(value)
      ? `<li><b class="flat">${name}</b><i class="fig flat">${value.toFixed(1)}</i><small class="flat">${unit}</small></li>`
      : "";
  const time = (name: string, side: Side): string =>
    row(name, load.within(side, 0.5), `ms　${SAYS.worst(load.within(side, 0.99).toFixed(1))}`);
  const rows = `${time("GPU", "gpu")}${time("CPU", "cpu")}${row(SAYS.hitches, load.hitches, SAYS.each)}`;
  return rows && `<ul class="load">${rows}</ul>`;
}

export function scoresHtml({ bouts, squads, flown }: Score, load: Load): string {
  const [one, two] = squads;
  const drawn = bouts - one - two;
  const side = (k: 0 | 1): string =>
    `<b class="${k ? "foe" : "own"}"><i class="fig flat">${count(squads[k])}</i><small class="flat">${share(squads[k], bouts)}</small></b>`;
  const machine = (i: number): string => {
    const got = flown.get(i);
    if (!got) return "";
    const lead = got.wins / got.bouts - 0.5;
    return `<li class="${lead < 0 ? "behind" : "ahead"}" style="--v:${(Math.min(1, Math.abs(lead) / SPAN) * 50).toFixed(1)}%"><b class="flat">${esc(nameOf(i))}</b><i class="fig flat">${count(got.bouts)}</i><s></s><i class="fig flat">${share(got.wins, got.bouts)}</i></li>`;
  };
  return `<section class="scores lean"><header><b class="flat">${SAYS.bouts(count(bouts))}</b>${drawn ? `<small class="flat">${SAYS.draws(count(drawn))}</small>` : ""}</header><p class="squads" style="--v:${one + two ? ((one / (one + two)) * 100).toFixed(1) : 50}%">${side(0)}${side(1)}</p><ol>${ROSTER.map(machine).join("")}</ol>${loadHtml(load)}</section>`;
}

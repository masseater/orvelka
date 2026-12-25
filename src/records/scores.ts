import type { Load, Side } from "#/frames/index.ts";
import { ROSTER } from "#/mech/index.ts";
import type { Panel } from "#/menu/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import "./scores.css";
import type { Score } from "./series.ts";

const SPAN = 0.25;

const count = (n: number): string => n.toLocaleString("ja-JP");
const share = (part: number, whole: number): string =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : "";

function pace(load: Load): string {
  const row = (name: string, value: number, unit: string): string =>
    Number.isFinite(value) ? `<dt>${name}</dt><dd>${value.toFixed(1)}</dd><dd>${unit}</dd>` : "";
  const time = (name: string, side: Side): string =>
    row(name, load.within(side, 0.5), `ms　下位1% ${load.within(side, 0.99).toFixed(1)}ms`);
  return `<dl class="pace">${time("GPU", "gpu")}${time("CPU", "cpu")}${row("カクツキ", load.hitches, "回/分")}</dl>`;
}

export function scorePanel(
  { bouts, squads, flown }: Score,
  load: Load,
  names: readonly [string, string],
): Panel {
  const [one, two] = squads;
  const drawn = bouts - one - two;
  const side = (k: 0 | 1): string =>
    `<div class="${k ? "foe" : "own"}"><b>${names[k]}</b><span>${count(squads[k])}</span><small>${share(squads[k], bouts)}</small></div>`;
  const machine = (i: number): string => {
    const got = flown.get(i);
    if (!got) return "";
    const lead = got.wins / got.bouts - 0.5;
    return `<li class="${lead < 0 ? "behind" : "ahead"}" style="--v:${(Math.min(1, Math.abs(lead) / SPAN) * 50).toFixed(1)}%"><b>${MACHINES[i]!.kana}</b><small>${count(got.bouts)}</small><i></i><span>${share(got.wins, got.bouts)}</span></li>`;
  };
  return {
    kind: "spec scores",
    html: `<header><b>${count(bouts)}試合</b></header>${pace(load)}<section style="--v:${one + two ? (one / (one + two)) * 100 : 50}%">${side(0)}${side(1)}</section>${drawn ? `<p>引き分け ${count(drawn)}</p>` : ""}<ul>${ROSTER.map(machine).join("")}</ul>`,
  };
}

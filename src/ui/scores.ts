import "./scores.css";
import { ROSTER } from "../app/form.ts";
import type { Panel } from "../app/menu.ts";
import type { Score } from "../app/series.ts";
import { MACHINES } from "../tuning.ts";

const SPAN = 0.25;

const count = (n: number): string => n.toLocaleString("ja-JP");
const share = (part: number, whole: number): string => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "");

export function scorePanel({ bouts, squads, flown }: Score, names: readonly [string, string]): Panel {
  const [one, two] = squads;
  const drawn = bouts - one - two;
  const side = (k: 0 | 1): string => `<div class="${k ? "foe" : "own"}"><b>${names[k]}</b><span>${count(squads[k])}</span><small>${share(squads[k], bouts)}</small></div>`;
  const machine = (i: number): string => {
    const got = flown.get(i);
    if (!got) return "";
    const lead = got.wins / got.bouts - 0.5;
    return `<li class="${lead < 0 ? "behind" : "ahead"}" style="--v:${(Math.min(1, Math.abs(lead) / SPAN) * 50).toFixed(1)}%"><b>${MACHINES[i]!.kana}</b><small>${count(got.bouts)}</small><i></i><span>${share(got.wins, got.bouts)}</span></li>`;
  };
  return {
    kind: "spec scores",
    html: `<header><b>${count(bouts)}試合</b></header><section style="--v:${one + two ? (one / (one + two)) * 100 : 50}%">${side(0)}${side(1)}</section>${drawn ? `<p>引き分け ${count(drawn)}</p>` : ""}<ul>${ROSTER.map(machine).join("")}</ul>`,
  };
}

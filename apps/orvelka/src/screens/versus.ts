import { browOf, tintOf, viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import type { MatchConfig } from "#/sortie/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { billing, type Billed } from "./billing.ts";
import { figure, machineName, stageName } from "./names.ts";
import "./versus.css";

const BAR = '<i class="bar"></i>';

function laneHtml({ machine, burst, chip, user }: Billed, foe: boolean): string {
  const [x, y] = browOf(machine) as [number, number];
  const look = `--tint:${tintOf(machine)};--x:${foe ? 1 - x : x};--y:${y}`;
  const mark = chip ? `<i class="chip fig"><span class="flat">${chip}</span></i>` : "";
  const name = `<b>${esc(machineName(machine))}</b>${user ? `<small>${esc(user)}</small>` : ""}`;
  return `<li data-machine="${machine}" style="${look}"><span class="cut">${figure(machine, foe)}</span><footer>${mark}<p class="flat">${name}</p><b class="burst b${burst}"><span class="flat">${BURSTS[burst]!.name}</span></b></footer></li>`;
}

export function versus(cfg: MatchConfig): string {
  const { stage } = cfg.setup;
  const sides = billing(cfg).map((crew, k) => {
    const lanes = crew.map((o) => laneHtml(o, k > 0)).join("");
    return `<div class="${k ? "foe" : "own"}"><i class="lean"></i><ol class="lean" style="--n:${crew.length}">${lanes}</ol></div>`;
  });
  return `${sides.join("")}<b class="against fig">VS</b><p class="site lean"><span class="cut"><img class="flat" src="${viewOf(stage)}" alt=""></span><b class="flat">${esc(stageName(stage))}</b></p>${BAR}`;
}

export const LOGO = `<h1 class="fig">ORVELKA</h1>${BAR}`;

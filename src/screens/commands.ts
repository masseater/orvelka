import type { Action } from "#/controls/index.ts";
import { arsenalOf, type Group, type Line } from "#/dossier/index.ts";
import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { signSvg } from "#/lettering/index.ts";
import { craftOf, formOf, nameOf } from "#/names.ts";
import { techOf } from "#/techniques.ts";
import { MACHINES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { labelHtml, portrait } from "./names.ts";
import { stickSvg } from "./stick.ts";
import "./commands.css";

export type CapOf = (a: Action) => string;

const DASH =
  '<svg class="lever" viewBox="-17 -17 34 34"><path d="M-15 -12L0 0L-15 12Z"/><path d="M1 -12L16 0L1 12Z"/></svg>';
const STEP = '<svg class="lever" viewBox="-17 -17 34 34"><path d="M-7 -12L8 0L-7 12Z"/></svg>';
const IN_BURST = words("覚醒中", "IN BURST");

const spanOf = (groups: readonly Group[]): number =>
  groups.reduce((n, { lines }) => n + lines.length, 0);
export const capHtml = (cap: string, held = false): string =>
  `<kbd${held ? ' class="held"' : ""}><b class="flat">${esc(cap)}</b></kbd>`;
export const wayHtml = (capOf: CapOf, { way, press, after }: Line): string =>
  `${after ? '<i class="turn into"></i>' : ""}${way === "dash" ? DASH : way ? stickSvg(way) : ""}${press ? capHtml(capOf(press)) : ""}`;
export const leadHtml = (lead: "step" | "dash" | null): string =>
  lead ? (lead === "dash" ? DASH : STEP) : "";
export const signOf = ({ card }: Line): string =>
  card ? signSvg(card.def) : '<i class="sign"></i>';
export const lineName = (machine: number, { card }: Line): string =>
  card ? techOf(card.def) : craftOf(machine);
export function formName(machine: number, line: Line): string {
  if (line.card?.weapon === "super") return IN_BURST;
  const form = line.form < 0 ? "" : formOf(machine, line.form);
  return lineName(machine, line).includes(form) ? "" : form;
}

export function commandsHtml(machine: number, capOf: CapOf): string {
  const { id, cost } = MACHINES[machine]!;
  const groups = arsenalOf(machine);
  const craft = groups.filter((g) => g.key === "jump");
  const right = groups.filter((g) => (g.key === "melee" && !g.held) || g.key === "burst");
  const left = groups.filter((g) => !craft.includes(g) && !right.includes(g));
  (spanOf(left) < spanOf(right) ? left : right).push(...craft);
  const lineHtml = (line: Line): string => {
    const def = line.card?.def;
    const form = formName(machine, line);
    const ammo = def && "ammo" in def && def.ammo ? `<i class="fig flat">${def.ammo.max}</i>` : "";
    return `<li><span>${wayHtml(capOf, line)}</span>${signOf(line)}${labelHtml(lineName(machine, line))}${form ? `<small>${labelHtml(form)}</small>` : ""}${ammo}</li>`;
  };
  const column = (list: readonly Group[]): string =>
    `<ol style="--lines:${spanOf(list)};--gaps:${list.length - 1}">${list
      .map(
        ({ key, held, lines }) =>
          `<li>${capHtml(capOf(key), held)}<ul>${lines.map(lineHtml).join("")}</ul></li>`,
      )
      .join("")}</ol>`;
  const deep = Math.max(...[left, right].map((list) => spanOf(list) + list.length * 0.2));
  return `<section class="commands lean" data-now="${id}" style="--tint:${tintOf(machine)};--deep:${deep.toFixed(1)}"><header><span class="cut">${portrait(machine)}</span><b class="flat">${esc(nameOf(machine))}</b><i class="fig flat">${cost}</i></header>${column(left)}${column(right)}</section>`;
}

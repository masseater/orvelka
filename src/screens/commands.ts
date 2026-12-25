import type { Action } from "#/controls/index.ts";
import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { lettered, signSvg } from "#/lettering/index.ts";
import { craftOf, formOf, nameOf } from "#/names.ts";
import { techOf } from "#/techniques.ts";
import {
  CARDS,
  MACHINES,
  forksOf,
  variantsOf,
  type ActionDef,
  type Button,
  type Fork,
  type MeleeDef,
  type MeleeKey,
  type MoveKey,
} from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { portrait } from "./names.ts";
import { stickSvg } from "./stick.ts";
import "./commands.css";

type Technique = ActionDef | MeleeDef;
export type CapOf = (a: Action) => string;

const KEY: Record<Button, Action> = {
  main: "shot",
  sub: "sub",
  spShot: "spShot",
  spMelee: "spMelee",
  melee: "melee",
};
const SHOTS = ["main", "sub", "spShot", "spMelee"] as const;
const BUTTONS = Object.keys(KEY) as Button[];
const DASH =
  '<svg class="lever" viewBox="-17 -17 34 34"><path d="M-15 -12L0 0L-15 12Z"/><path d="M1 -12L16 0L1 12Z"/></svg>';
const SWINGS: readonly (readonly [MeleeKey, string])[] = [
  ["n", ""],
  ["f", stickSvg("fore")],
  ["s", stickSvg("side")],
  ["b", stickSvg("back")],
  ["d", DASH],
];
const NEXT = '<i class="turn more"></i>';
const IN_BURST = words("覚醒中", "IN BURST");

interface Group {
  key: Action;
  held?: boolean;
  lines: string[];
}

const plain = (s: string): string =>
  `<b class="${lettered(s) === "fig" ? "fig flat" : "flat"}">${esc(s)}</b>`;

const spanOf = (groups: readonly Group[]): number =>
  groups.reduce((n, { lines }) => n + lines.length, 0);

export function commandsHtml(machine: number, capOf: CapOf): string {
  const { id, cost, actions, melee, morph, counterBack, counterShot } = MACHINES[machine]!;
  const shown = new Set<string>();
  const cap = (a: Action, held = false): string =>
    `<kbd${held ? ' class="held"' : ""}><b class="flat">${esc(capOf(a))}</b></kbd>`;
  const line = (way: string, d: Technique, form = "", press = ""): string[] => {
    if (shown.has(d.id)) return [];
    shown.add(d.id);
    const name = techOf(d);
    const ammo = "ammo" in d && d.ammo ? `<i class="fig flat">${d.ammo.max}</i>` : "";
    const when = name.includes(form) ? "" : `<small>${plain(form)}</small>`;
    return [`<li><span>${way}${press}</span>${signSvg(d)}${plain(name)}${when}${ammo}</li>`];
  };
  const after = (from: MoveKey, mode: number): string[] =>
    forksOf(machine, from)
      .filter((b) => mode < 0 || b.mode === undefined || b.mode === mode)
      .flatMap((b: Fork) =>
        line(
          NEXT,
          b.to,
          mode < 0 && b.mode !== undefined ? formOf(machine, b.mode) : "",
          `${b.lever ? stickSvg(b.lever) : ""}${cap(KEY[b.press])}`,
        ),
      );
  const next = (d: ActionDef): string[] => {
    const { key, mode } = CARDS.get(d.id)!;
    return after(key as MoveKey, mode);
  };
  const shots = SHOTS.map((button): Group => ({
    key: KEY[button],
    lines: actions[button].flatMap((d, n) => [
      ...line("", d, n ? formOf(machine, n) : ""),
      ...next(d),
      ...variantsOf(d).flatMap(([lever, v]) => [...line(stickSvg(lever), v), ...next(v)]),
    ]),
  }));
  shots.at(-1)!.lines.push(...[counterBack, counterShot].flatMap((d) => (d ? line(NEXT, d) : [])));
  const charges = (
    [
      ["shot", actions.chargeShot],
      ["melee", actions.chargeMelee],
    ] as const
  ).flatMap(([key, d]): Group[] => (d ? [{ key, held: true, lines: line("", d) }] : []));
  const swings: Group = {
    key: "melee",
    lines: [
      ...SWINGS.flatMap(([k, way]) => line(way, melee[k])),
      ...SWINGS.flatMap(([k]) => after(`melee.${k}`, -1)),
    ],
  };
  const finale: Group = { key: "burst", lines: line("", actions.super, IN_BURST) };
  const craft: Group[] = morph
    ? [
        {
          key: "jump",
          held: true,
          lines: [
            `<li><span></span><i class="sign"></i>${plain(craftOf(machine))}</li>`,
            ...BUTTONS.flatMap((b) => {
              const d = morph.arms[b];
              return d ? line(NEXT, d, "", cap(KEY[b])) : [];
            }),
          ],
        },
      ]
    : [];
  const left = [...shots, ...charges];
  const right = [swings, finale];
  (spanOf(left) < spanOf(right) ? left : right).push(...craft);
  const column = (groups: readonly Group[]): string =>
    `<ol style="--lines:${spanOf(groups)};--gaps:${groups.length - 1}">${groups
      .map(({ key, held, lines }) => `<li>${cap(key, held)}<ul>${lines.join("")}</ul></li>`)
      .join("")}</ol>`;
  return `<section class="commands lean" data-now="${id}" style="--tint:${tintOf(machine)};--deep:${Math.max(spanOf(left) + left.length * 0.2, spanOf(right) + right.length * 0.2).toFixed(1)}"><header><span class="cut">${portrait(machine, false)}</span><b class="flat">${esc(nameOf(machine))}</b><i class="fig flat">${cost}</i></header>${column(left)}${column(right)}</section>`;
}

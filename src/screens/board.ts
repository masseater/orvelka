import { tintOf, viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { COSTS, ROSTER } from "#/mech/index.ts";
import type { Row } from "#/menu/index.ts";
import { kindOf } from "#/names.ts";
import { ANY } from "#/net/index.ts";
import { BURSTS, MACHINES, STAGES, SYSTEM } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import type { CapOf } from "./commands.ts";
import { dossier } from "./dossier.ts";
import { grounds } from "./grounds.ts";
import { labelHtml, longStyle, machineName, portrait, stageName } from "./names.ts";
import "./setup.css";

const SAYS = words(
  {
    arms: "技",
    melee: "格闘",
    reload: "リロード",
    speed: "速度",
    guard: "耐久",
    shot: "射撃",
    step: "ステップ",
    escape: "半覚抜け",
  },
  {
    arms: "MOVES",
    melee: "MELEE",
    reload: "RELOAD",
    speed: "SPEED",
    guard: "DEFENSE",
    shot: "SHOT",
    step: "STEP",
    escape: "ESCAPE AT 50%",
  },
);

const BOARD = [...ROSTER, ANY];
const perk = (what: string, much: string): string =>
  `<span>${labelHtml(what)}${labelHtml(much)}</span>`;
const more = (n: number): string => `+${Math.round((n - 1) * 100)}%`;
const route = (...to: readonly string[]): string =>
  `<span>${labelHtml(SAYS.shot)}<i class="turn more"></i>${to.map(labelHtml).join(labelHtml("/"))}</span>`;
const PERKS = BURSTS.map(
  ({ melee, reload, speed, guard, shotToMelee, shotChain, shotStep, escapeAt }, i) => {
    const after = [
      ...(shotToMelee ? [SAYS.melee] : []),
      ...(shotChain ? [SAYS.shot] : []),
      ...(shotStep ? [SAYS.step] : []),
    ];
    return `${
      [
        perk(SAYS.melee, more(melee)),
        perk(SAYS.reload, `×${reload}`),
        perk(SAYS.speed, more(speed)),
        perk(SAYS.guard, more(1 / guard)),
      ][i]
    }${after.length ? route(...after) : ""}${escapeAt < 100 ? `<span>${labelHtml(SAYS.escape)}</span>` : ""}`;
  },
);

export const tint = (v: number): string => (v === ANY ? "" : `--tint:${tintOf(v)}`);
export const hovered = ({ menu }: App): number | null => {
  const [part, v] = (menu.row?.id ?? "").split(":");
  return part === "machine" ? Number(v) : null;
};

export interface Mark {
  text: string;
  side: "own" | "foe";
  at: number;
  live: boolean;
}

export interface Roster {
  rows: Row[];
  lines: readonly (readonly string[])[];
  html: (marks: readonly Mark[]) => string;
}

export function roster(
  app: App,
  { keys, take, pick }: { keys: CapOf; take: (v: number) => void; pick: (v: number) => void },
): Roster {
  const { menu, desk } = app;
  const cols = desk.slim ? 6 : 9;
  const lines = Array.from({ length: Math.ceil(BOARD.length / cols) }, (_, r) =>
    BOARD.slice(r * cols, (r + 1) * cols).map((v) => `machine:${v}`),
  );
  const spot = (v: number): string => {
    const k = BOARD.indexOf(v);
    return `--c:${k % cols};--r:${Math.floor(k / cols)}`;
  };
  const rows = BOARD.map((v): Row => ({
    id: `machine:${v}`,
    label: machineName(v),
    act: () => take(v),
    ...(v === ANY
      ? {}
      : {
          more: () => ({
            text: SAYS.arms,
            act: () => menu.open(dossier(app, { list: ROSTER, at: v, keys, pick })),
          }),
        }),
  }));
  return {
    rows,
    lines,
    html: (marks) =>
      `<ol class="roster lean" style="--cols:${cols};--rows:${lines.length}">${rows
        .map((r, k) => tileHtml(r, BOARD[k]!, k))
        .join("")}${COSTS.map((cost) => {
        const v = ROSTER.find((i) => MACHINES[i]!.cost === cost)!;
        return `<li class="cost${hovered(app) === v ? " up" : ""}" style="${spot(v)}"><b class="fig flat">${cost}</b></li>`;
      }).join("")}${marks
        .map(({ text, side, at, live }, i) => {
          const under = marks.slice(i + 1).filter((x) => x.at === at).length;
          return `<li class="chip ${side}${live ? " live" : ""}" style="${spot(at)};--n:${under}"><b class="fig flat">${text}</b></li>`;
        })
        .join("")}</ol>`,
  };
}

const tileHtml = (r: Row, v: number, i: number): string =>
  `<li class="tile" data-id="${r.id}" style="--i:${i};${tint(v)}"><span class="cut">${portrait(v)}</span>${v === ANY ? "" : `<b class="name"><span class="flat">${esc(r.label)}</span></b><span class="moves" data-on="more"><kbd data-key="more"></kbd><b>${SAYS.arms}</b></span>`}</li>`;

export const stagePick = (app: App, at: number, set: (v: number) => void): Row => ({
  id: "stage",
  label: stageName(at),
  pick: {
    at: () => (at === ANY ? STAGES.length : at),
    set: (v) => set(v === STAGES.length ? ANY : v),
    of: STAGES.length + 1,
  },
  act: () => app.menu.open(grounds(app, at, set)),
});

export const viewHtml = (v: number): string =>
  `<span class="view lean">${v === ANY ? '<i class="fig flat">?</i>' : `<img class="flat" src="${viewOf(v)}" alt="">`}</span>`;
export const siteHtml = (at: number): string =>
  `<div class="site" data-id="stage"><i class="turn less"></i><b>${esc(stageName(at))}</b>${viewHtml(at)}<i class="turn more"></i></div>`;
export const tabHtml = (text: string, on: boolean, more = ""): string =>
  `<b${on ? ' class="on"' : ""}${more}><span class="flat">${esc(text)}</span></b>`;
export const segmentHtml = (id: string, list: readonly string[], at: number): string =>
  `<div class="segment lean" data-id="${id}">${list
    .map((text, n) => tabHtml(text, n === at, ` data-pick="${n}"`))
    .join("")}</div>`;

export const burstRows = (seat: string, focus: () => void, take: (n: number) => void): Row[] =>
  BURSTS.map((b, n) => ({
    id: `burst:${seat}:${n}`,
    label: b.name,
    unfolds: true,
    focus,
    act: () => take(n),
  }));
export const burstsHtml = (seat: string, at: number): string =>
  `<div class="bursts"><ol>${BURSTS.map((b, k) => `<li class="b${k}" data-id="burst:${seat}:${k}">${labelHtml(b.name)}</li>`).join("")}</ol><p>${PERKS[at]}</p></div>`;
export const sealHtml = (n: number, seat = ""): string =>
  `<b class="burst b${n}"${seat ? ` data-id="burst:${seat}:${n}"` : ""}><span class="flat">${BURSTS[n]!.name}</span></b>`;
export function fallsOf(costs: readonly number[]): readonly { paid: number; whole: boolean }[] {
  const falls: { paid: number; whole: boolean }[] = [];
  for (let left = SYSTEM.teamGauge; left > 0;) {
    const cost = costs[falls.length % costs.length]!;
    falls.push({ paid: Math.min(cost, left), whole: cost <= left });
    left -= cost;
  }
  return falls;
}
const halfHtml = (side: "own" | "foe", machines: readonly number[]): string =>
  `<div class="half ${side} lean">${
    machines.includes(ANY)
      ? ""
      : `<p class="falls">${fallsOf(machines.map((v) => MACHINES[v]!.cost))
          .map(
            ({ paid, whole }) => `<i${whole ? "" : ' class="part"'} style="flex-grow:${paid}"></i>`,
          )
          .join("")}</p>`
  }</div>`;
export const halvesHtml = (crews: readonly (readonly number[])[]): string =>
  crews.map((machines, k) => halfHtml(k ? "foe" : "own", machines)).join("");
export const plateHtml = (v: number): string =>
  `<footer>${v === ANY ? "" : `<p><i class="fig flat">${MACHINES[v]!.cost}</i><small>${labelHtml(kindOf(v))}</small></p>`}<b class="flat"${longStyle(machineName(v))}>${esc(machineName(v))}</b></footer>`;

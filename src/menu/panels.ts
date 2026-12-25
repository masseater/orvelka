import { esc } from "#/html.ts";
import { MACHINES, type Button, type Lever, type MachineSpec } from "#/tuning/index.ts";
import { REACH, aheadOf, footworkSvg } from "./footwork.ts";
import type { Panel } from "./menu.ts";

export type Press = "shot" | "melee" | "jump" | "sub" | "spShot" | "spMelee" | "burst";
export type KeyOf = (a: Press) => string;

export const PUSH: Record<Button, string> = {
  main: "A",
  melee: "B",
  sub: "A+B",
  spShot: "A+C",
  spMelee: "B+C",
};
export const WAY: Record<Lever, string> = { fore: "↑", side: "←→", back: "↓" };

type Gauge = (m: MachineSpec, mode: number) => number;
const every = (gauge: Gauge): number[] =>
  MACHINES.flatMap((m) => m.modes.map((_, k) => gauge(m, k)));
const among = (gauge: Gauge, room = Infinity): Gauge => {
  const all = every(gauge);
  const [low, top] = [Math.max(0, Math.min(...all) - room), Math.max(...all)];
  return (m, k) => (gauge(m, k) - low) / (top - low);
};
const life = among((m) => m.hp);
const pace = among((m, k) => aheadOf(MACHINES.indexOf(m), k), 24);
const dashes = among((m, k) => m.modes[k]!.dashes);

export function meters(i: number): string {
  const m = MACHINES[i]!;
  const bar = (label: string, gauge: Gauge): string => {
    const [now, ...rest] = m.modes.map((_, k) => Math.round(gauge(m, k) * 100)) as [
      number,
      ...number[],
    ];
    return `<div class="bar" style="--v:${now}%;--w:${Math.max(now, ...rest)}%">${label}</div>`;
  };
  return `<div class="bars">${bar(`耐久 ${m.hp}`, life)}${bar("速度", pace)}${bar(`ダッシュ ${m.dashes}回`, dashes)}</div>`;
}

export function spacing(i: number): string {
  const { lock, character } = MACHINES[i]!;
  const [near, far] = character.range;
  const at = (v: number): string => `${((v / REACH) * 100).toFixed(1)}%`;
  return `<div class="spacing" style="--from:${at(near)};--to:${at(far)};--lock:${at(lock)}">${footworkSvg(i, "turn")}<small>旋回</small><strong>得意な距離 ${near}〜${far}</strong><i>赤ロック ${lock}</i>${footworkSvg(i, "leap")}</div>`;
}

export interface Chair {
  who: string;
  machine: string;
  cost: number | null;
  burst: string;
  mind: string;
}

export function lineupPanel(
  own: readonly Chair[],
  foes: readonly Chair[],
  place: string,
  [ours, theirs]: readonly [string, string] = ["自軍", "敵軍"],
): Panel {
  const side = (name: string, kind: string, list: readonly Chair[]): string =>
    `<section class="${kind}"><h2>${name}</h2>${list.map((s) => `<div><b>${esc(s.machine)}</b><span class="draft">${s.cost ?? "?"}</span><small>${esc([s.who, s.mind, s.burst].filter(Boolean).join("  "))}</small></div>`).join("")}</section>`;
  return {
    kind: "spec lineup",
    html: `${side(ours, "own", own)}${side(theirs, "foe", foes)}<p>${place}</p>`,
  };
}

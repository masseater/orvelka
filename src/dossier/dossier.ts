import { esc } from "#/html.ts";
import { armsOf, kinsOf, opensAt, type Arm } from "#/links.ts";
import { meters, spacing, type KeyOf, type Panel, type Press } from "#/menu/index.ts";
import { shotsOf } from "#/sim/index.ts";
import {
  KIND,
  MACHINES,
  REACTIONS,
  SYSTEM,
  machineIndex,
  trunk,
  type ActionDef,
  type ShotSpec,
} from "#/tuning/index.ts";
import { chainPart, chainsFigure, startsOf } from "./chains.ts";
import "./dossier.css";
import { GOALS, PRESS, callOf, pressOf, termsOf } from "./plan.ts";
import { figure, focusOn } from "./routes.ts";

export type View = "cancel" | "combo";

const KEYS: Record<string, Press> = {
  main: "shot",
  melee: "melee",
  sub: "sub",
  spShot: "spShot",
  spMelee: "spMelee",
  chargeShot: "shot",
  chargeMelee: "melee",
};

const say = (name: string, help = ""): string => `<b>${name}</b>${help}`;
const brief = (text = ""): string =>
  text.replace(/^(変形中|覚醒中の一度きり|[^。]{1,5}のとき)。/, "");
const section = (head: string, lines: readonly string[], more = ""): string =>
  `<section><h2 class="draft">${head}</h2><ul${lines.length > 3 ? ' class="two"' : ""}>${lines.map((t) => `<li>${t}</li>`).join("")}</ul>${more}</section>`;

function rivals(head: string, ids: readonly string[]): string {
  const known = ids.map((id) => MACHINES[machineIndex(id)]!).filter((m) => !m.draft);
  return known.length ? `<h3>${head}</h3><p>${known.map((m) => m.kana).join("、")}</p>` : "";
}

const fateOf = ({ down, hit }: Pick<ShotSpec, "down" | "hit">, times = 1): string =>
  REACTIONS[down * times < SYSTEM.damage.downLimit ? hit : "forced"].name;
const hitOf = (d: ActionDef): string => {
  const blow = d.blow ?? d.assist?.find((a) => a.blow)?.blow;
  const fates = blow
    ? [fateOf({ ...blow, ...blow.end })]
    : shotsOf(d).flatMap((s) =>
        s.dmg > 0 ? [fateOf(s, s.kind === "laser" ? s.life / s.every! : 1)] : [],
      );
  return fates.length
    ? `<dt>当たると</dt><dd class="word">${[...new Set(fates)].join("、")}</dd>`
    : "";
};

function movePart(machine: number, arm: Arm, tap?: KeyOf): string {
  const { cards, key, fork } = arm;
  const { modes } = MACHINES[machine]!;
  const def = cards[0]!.def as ActionDef;
  const form = (mode: number, label: string): string => {
    const { name } = modes[Math.max(0, mode)]!;
    return (mode > 0 || (mode === 0 && cards.length === 1)) && !label.startsWith(name)
      ? `${name} `
      : "";
  };
  const helps = cards.map((c) =>
    say(`${form(c.mode, c.def.label)}${c.def.label}`, brief(c.def.help)),
  );
  return `${section(`${callOf(arm)}${tap ? `<kbd>${esc(tap(KEYS[fork?.press ?? trunk(key)]!))}</kbd>` : ""}`, helps)}<dl class="pace"><dt>発生</dt><dd>${opensAt(def, "fire")}F</dd><dt>全体</dt><dd>${def.total}F</dd>${hitOf(def)}</dl>`;
}

function forksPart(machine: number, arms: readonly Arm[]): string {
  const all = [...arms, ...kinsOf(machine).kins.flatMap((k) => k.strings)].flatMap((a) =>
    a.links.flatMap((l): [string, string][] => {
      if (!l.fork || (l.exit !== "enter" && !a.key.startsWith("melee"))) return [];
      return [
        [l.fork.to.id, say(`${termsOf(machine, a, l)} ${pressOf(l)}`.trim(), l.fork.to.help)],
      ];
    }),
  );
  return section("ハセイ", [...new Map(all).values()]);
}

function partOf(machine: number, at: number, tap?: KeyOf): string {
  const {
    morph,
    character: { strong, weak, beats, fears },
  } = MACHINES[machine]!;
  const arms = armsOf(machine);
  const { arm, exit } = focusOn(arms, at);
  if (arm) return movePart(machine, arm, tap);
  if (exit === "leave" && morph)
    return section(
      "ヘンケイ",
      Object.entries(morph.arms).map(([k, d]) => say(`${PRESS[k]} ${d.label}`, brief(d.help))),
    );
  if (exit === "enter") return forksPart(machine, arms);
  return (
    section("ツヨミ", strong, rivals("有利", beats)) +
    section("ヨワミ", weak, rivals("不利", fears))
  );
}

export function entriesOf(machine: number, view: View = "cancel"): { id: string; label: string }[] {
  const arms =
    view === "combo"
      ? startsOf(machine)
      : [
          ...armsOf(machine).map((a) => ({ id: a.key, label: a.cards[0]!.def.label })),
          ...GOALS.map((g) => ({ id: g.exit, label: g.name })),
        ];
  return [{ id: "self", label: MACHINES[machine]!.kana }, ...arms];
}

const SLASH = /^(melee|burst|enter)/;
export function twinOf(machine: number, id: string, view: View): string {
  const [key] = id.split("@");
  const ids = entriesOf(machine, view).map((e) => e.id);
  return (
    ids.find((x) => x.split("@")[0] === key) ??
    (SLASH.test(id) ? ids.find((x) => SLASH.test(x)) : undefined) ??
    "self"
  );
}

export function dossierPanel(machine: number, at = 0, tap?: KeyOf, view: View = "cancel"): Panel {
  const m = MACHINES[machine]!;
  const { label, help } = m.actions.super;
  return {
    kind: `dossier ${view}`,
    html: `<header><div><h1 class="draft" style="--n:${m.name.length}"><span data-i="0">${m.name}<small>${m.cost}</small></span><i class="less" data-i="${at}"></i><i class="more" data-i="${at}"></i></h1><p>${m.character.plan}</p></div><div><b>${m.kana}　${KIND[m.kind].name}</b>${meters(machine)}<b class="burst"><small>覚醒中 A+B+C</small>${label}</b><p>${brief(help)}</p></div>${spacing(machine)}</header>${view === "combo" ? chainsFigure(machine, at) : figure(machine, at)}<div class="part">${at && view === "combo" ? chainPart(machine, at) : partOf(machine, at, tap)}</div>`,
  };
}

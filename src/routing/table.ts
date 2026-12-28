import { MACHINES } from "#/tuning/index.ts";
import { ruleOf } from "./change.ts";
import { cling } from "./cling.ts";
import { el } from "./dom.ts";
import { SIGNS, labelOf } from "./names.ts";
import { cardsOf, pairsOf } from "./pairs.ts";
import { PLANS, kept, type Card, type Plan } from "./plan.ts";
import { under } from "./play.ts";
import { descentsOf, frameOf } from "./scale.ts";

const nameOf = (machine: number): string => MACHINES[machine]!.name;
const round = (n: number): string => String(Math.round(n));

const changesOf = (p: Plan) => [...p.settled, ...p.cards.flatMap((c) => c.changes)];
const within = <T>(p: Plan, go: () => T): T =>
  under(p.machine, ruleOf(p.machine, changesOf(p)), go);
const falls = (machine: number): number =>
  descentsOf(machine).reduce((n, d) => n + (d.charge ? 0 : d.per), 0);

export function pairsView(plan: Plan, go: (card: Card) => void): HTMLElement {
  const { machine } = plan;
  const froms = cardsOf(machine);
  const keys = [...new Set(froms.map((c) => c.key as string))];
  const tos = [...keys.filter((k) => !k.startsWith("charge")), "melee.n"];
  const now = pairsOf(machine);
  const cell = (from: string, to: string): HTMLElement => {
    const gone = plan.settled.some((c) => c.do === "cut" && c.from === from && c.to === to);
    if (gone) return el("td", "cut", SIGNS.cut);
    const link = now.find(({ a, b }) => a.key === from && b.key === to);
    const card =
      plan.cards.find((c) => c.from === from && c.to === to) ?? (link && kept(machine, link));
    if (!card) return el("td");
    const { sort } = card;
    const b = el("button", "", SIGNS[sort]);
    b.type = "button";
    b.setAttribute("aria-label", `${labelOf(machine, from)}から${labelOf(machine, to)}`);
    b.onclick = () => go(card);
    return el("td", sort, b);
  };
  return el(
    "section",
    "pairs",
    el(
      "p",
      "sum",
      ...sums(plan).map(([name, was, will]) =>
        el("span", "", name, el("b", "", was), el("i", "", "→"), el("b", "", will)),
      ),
    ),
    el(
      "div",
      "wide",
      el(
        "table",
        "",
        el(
          "thead",
          "",
          el(
            "tr",
            "",
            el("td", "", "前の武装"),
            ...tos.map((k) => el("th", "", labelOf(machine, k))),
          ),
        ),
        el(
          "tbody",
          "",
          ...keys.map((from) =>
            el("tr", "", el("th", "", labelOf(machine, from)), ...tos.map((to) => cell(from, to))),
          ),
        ),
      ),
    ),
  );
}

function sums(plan: Plan): [string, string, string][] {
  const { machine } = plan;
  const per = (): string => round(falls(machine));
  const last = (): string => {
    const { best, idle } = cling(machine);
    return `${best.frames - idle}`;
  };
  const count = (): string => String(pairsOf(machine).length);
  return [
    ["ルートの数", count(), within(plan, count)],
    ["1分に降りられる回数", per(), within(plan, per)],
    ["ブースト切れから粘れるコマ", last(), within(plan, last)],
  ];
}

const HEADS = [
  ["", ""],
  ["耐久", "right"],
  ["赤ロック", "right"],
  ["降り", "right"],
  ["枠", "right"],
  ["降りを作る武装", ""],
  ["溜めから降りる武装", ""],
  ["粘り", "right"],
] as const;
const REACH = 48;
const at = (n: number): string => `${Math.min(100, (n / REACH) * 100)}%`;

function bar(machine: number, cls = ""): HTMLElement {
  const parts = descentsOf(machine)
    .filter((d) => !d.charge)
    .toSorted((a, b) => b.per - a.per)
    .map((d) => {
      const s = el("span", d.free ? "free" : "", d.from.join("、"));
      s.style.width = at(d.per);
      s.title = `${d.from.join("、")} ${d.free ? "弾数なし" : `1分に${d.per.toFixed(1)}回`}`;
      return s;
    });
  return el("div", `bar ${cls}`, ...parts);
}

export function scaleView(): HTMLElement {
  const costs = [...new Set(MACHINES.map((m) => m.cost))].toSorted((a, b) => b - a);
  const lasts: [HTMLElement, number][] = [];
  const row = (machine: number): HTMLElement => {
    const m = MACHINES[machine]!;
    const frame = frameOf(machine);
    const plan = PLANS.find((p) => p.machine === machine);
    const edge = el("i", "edge");
    edge.style.left = at(frame);
    const last = el("td", "num");
    lasts.push([last, machine]);
    const charge = descentsOf(machine).filter((d) => d.charge);
    return el(
      "tr",
      plan ? "planned" : "",
      el("th", "", nameOf(machine)),
      el("td", "num", String(m.hp)),
      el("td", "num", String(m.lock)),
      el("td", "num now", round(falls(machine))),
      el("td", "num", String(frame)),
      el("td", "bars", bar(machine), plan ? within(plan, () => bar(machine, "will")) : null, edge),
      el("td", "from", charge.flatMap((d) => d.from).join("、")),
      last,
    );
  };
  const table = el(
    "table",
    "scale",
    el("thead", "", el("tr", "", ...HEADS.map(([n, cls]) => el("th", cls, n)))),
    ...costs.map((cost) =>
      el(
        "tbody",
        "",
        el("tr", "cost", el("th", "", String(cost))),
        ...MACHINES.flatMap((m, i) => (m.cost === cost ? [row(i)] : [])),
      ),
    ),
  );
  const fill = (): void => {
    const next = lasts.shift();
    if (!next) return;
    const { best, idle } = cling(next[1]);
    next[0].textContent = String(best.frames - idle);
    setTimeout(fill);
  };
  setTimeout(fill);
  return el(
    "section",
    "scales",
    el(
      "p",
      "",
      "降りは、足の止まる武装から移動撃ちへつないで落ちられる、1分あたりの回数。白い線が枠で、下の細い帯が案。CPU 同士の試合では、1機が1分に約14回着地する。",
    ),
    el(
      "p",
      "",
      "枠は、コスト3000が14回、2500が11回、2000が8回、1500が6回。赤ロックが160以下なら3回、耐久が同じコストの平均より50以上低ければ3回足し、50以上高ければ3回引く。",
    ),
    el(
      "p",
      "",
      "粘りは、ブーストが切れて高さ40mにいる時に、ルートだけで着地を遅らせられるコマ数。",
    ),
    el("div", "wide", table),
  );
}

import { MACHINES } from "#/tuning/index.ts";
import { el } from "./dom.ts";
import { GAINS, type Gain, type Scores } from "./gains.ts";
import measured from "./gains.json";
import { SIGNS, labelOf } from "./names.ts";
import { cardsOf, pairsOf } from "./pairs.ts";
import { PLANS, kept, type Card, type Plan } from "./plan.ts";

const SCORES = measured as Record<string, { now: Scores; plan: Scores }>;
const HEADS: Record<Gain, readonly [name: string, what: string, unit: string]> = {
  fall: ["降りる", "その場で落ちられる", "回/分"],
  sure: ["確定する", "BD では入らない追撃", "ダメージ"],
  chase: ["追いつく", "赤ロックのまま逃げる敵へ", "ダメージ"],
  cover: ["守れる", "隙を消せる武装", "個"],
  cling: ["粘る", "ブースト切れから遅らせる着地", "コマ"],
};
const idOf = (machine: number): string => MACHINES[machine]!.id;

export function pairsView({ machine, cards }: Plan, go: (card: Card) => void): HTMLElement {
  const keys = [...new Set(cardsOf(machine).map((c) => c.key as string))];
  const tos = [...keys.filter((k) => !k.startsWith("charge")), "melee.n"];
  const now = pairsOf(machine);
  const cell = (from: string, to: string): HTMLElement => {
    const link = now.find(({ a, b }) => a.key === from && b.key === to);
    const card = cards.find((c) => c.from === from && c.to === to) ?? (link && kept(machine, link));
    if (!card) return el("td");
    const { sort } = card;
    const b = el("button", "", SIGNS[sort]);
    b.type = "button";
    b.setAttribute("aria-label", `${labelOf(machine, from)}から${labelOf(machine, to)}`);
    b.onclick = () => go(card);
    return el("td", sort, b);
  };
  const row = (from: string): HTMLElement =>
    el("tr", "", el("th", "", labelOf(machine, from)), ...tos.map((to) => cell(from, to)));
  const heads = tos.map((k) => el("th", "", labelOf(machine, k)));
  return el(
    "section",
    "pairs",
    el(
      "div",
      "wide",
      el(
        "table",
        "",
        el("thead", "", el("tr", "", el("td", "", "前の武装"), ...heads)),
        el("tbody", "", ...keys.map(row)),
      ),
    ),
  );
}

const mostOf = (gain: Gain, machines: readonly number[]): number =>
  Math.max(...machines.flatMap((i) => Object.values(SCORES[idOf(i)]!).map((s) => s[gain].n)));

export function gainsView(): HTMLElement {
  const costs = [...new Set(PLANS.map((p) => MACHINES[p.machine]!.cost))];
  const every = PLANS.map((p) => p.machine);
  const cell = (machine: number, gain: Gain, peers: readonly number[]): HTMLElement => {
    const { now, plan } = SCORES[idOf(machine)]!;
    const wide = (n: number): string => `${(n / mostOf(gain, every)) * 100}%`;
    const bar = (cls: string, n: number): HTMLElement => {
      const b = el("i", cls);
      b.style.width = wide(n);
      return b;
    };
    const [was, will] = [now[gain], plan[gain]];
    const top =
      will.n > 0 && will.n === Math.max(...peers.map((q) => SCORES[idOf(q)]!.plan[gain].n));
    return el(
      "td",
      top ? "top" : "",
      el("b", "", String(was.n)),
      will.n === was.n ? null : el("b", "will", `→${will.n}`),
      el("div", "bars", bar("", was.n), will.n === was.n ? null : bar("will", will.n)),
      gain === "cling" || gain === "cover" ? null : el("p", "", will.by || was.by),
    );
  };
  const rows = (cost: number): HTMLElement => {
    const peers = every.filter((i) => MACHINES[i]!.cost === cost);
    return el(
      "tbody",
      "",
      el("tr", "cost", el("th", "", String(cost))),
      ...peers.map((i) =>
        el("tr", "", el("th", "", MACHINES[i]!.name), ...GAINS.map((g) => cell(i, g, peers))),
      ),
    );
  };
  return el(
    "section",
    "gains",
    el("h2", "", "つなぐと、BD を挟むより10コマ早く、ブーストが BD 1回分残り、威力は0.8倍になる"),
    el(
      "p",
      "note",
      "それを超える得は、次の5つ。",
      el("i", "chip"),
      "今",
      el("i", "chip will"),
      "案を全部入れた後",
      el("i", "chip top"),
      "同じコストで一番",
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
            el("td"),
            ...GAINS.map((g) => {
              const [name, what, unit] = HEADS[g];
              return el("th", "", name, el("small", "", `${what}（${unit}）`));
            }),
          ),
        ),
        ...costs.map(rows),
      ),
    ),
  );
}

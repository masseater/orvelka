import { SYSTEM } from "#/tuning/index.ts";
import { $, el, key } from "./dom.ts";
import type { Films } from "./film.ts";
import { SORTS, TURNS, beatOf, labelOf } from "./names.ts";
import type { Card } from "./plan.ts";

export type Answer = "now" | "plan";
export interface Said {
  answer?: Answer;
  memo?: string;
  rate?: number;
}
const REACH = 90;
const TILT = 0.04;
const FLING = 160;
const RATES = [0.6, 0.7, 0.8, 0.9, 1];
const ANSWERS: readonly (readonly [Answer, string])[] = [
  ["now", "入れる前に戻す"],
  ["plan", "このまま"],
];

export class Deck {
  answered: (answer: Answer) => void = () => {};
  wrote: (memo: string) => void = () => {};
  rated: (rate: number) => void = () => {};
  private readonly face = el("article", "face");
  private readonly rates = el("div", "rates");
  private readonly memo = el("textarea", "memo");
  private readonly keys = ANSWERS.map(([id, name]) => key(name, false, () => this.throw(id), id));
  private readonly answers = el("div", "answers", ...this.keys);
  private from: number | null = null;

  constructor(box: HTMLElement) {
    this.memo.placeholder = "メモ";
    this.memo.setAttribute("aria-label", "メモ");
    this.memo.oninput = () => this.wrote(this.memo.value);
    this.rates.setAttribute("role", "group");
    this.rates.setAttribute("aria-label", "キャンセル補正");
    box.append(this.face, this.rates, this.memo, this.answers);
    this.face.onpointerdown = (e) => {
      if (this.answers.hidden) return;
      this.from = e.clientX;
      this.face.setPointerCapture(e.pointerId);
    };
    this.face.onpointermove = (e) => {
      if (this.from !== null) this.lean(e.clientX - this.from);
    };
    this.face.onpointerup = (e) => {
      const far = e.clientX - (this.from ?? e.clientX);
      this.from = null;
      if (Math.abs(far) > REACH) this.throw(far < 0 ? "now" : "plan");
      else this.lean(0);
    };
    this.face.onpointercancel = () => {
      this.from = null;
      this.lean(0);
    };
  }

  rate(now: number): void {
    this.rates.replaceChildren(
      el("span", "", "キャンセル補正"),
      ...RATES.map((r) => key(String(r), r === now, () => this.rated(r))),
    );
  }

  show(card: Card, said: Said | undefined, place: string): void {
    const { machine, beats } = card.scene;
    const row = (name: string, text: string | undefined): HTMLElement[] =>
      text ? [el("dt", "", name), el("dd", "", text)] : [];
    this.answers.hidden = card.sort === "keep";
    this.rates.hidden = card.sort === "cut";
    this.face.replaceChildren(
      el("p", "sort", el("span", "", SORTS[card.sort]), el("span", "place", place)),
      el("h2", "", labelOf(machine, card.from), el("i", "", "→"), labelOf(machine, card.to)),
      el(
        "dl",
        "",
        ...row("今", TURNS[card.sort]),
        ...row("入力", beats.map(beatOf).join(" → ")),
        ...row("使う場面", card.use),
        ...row("相手の対処", card.foe),
        ...row("理由", card.why),
      ),
    );
    this.lean(0);
    this.memo.value = said?.memo ?? "";
    this.mark(said?.answer);
  }

  mark(answer: Answer | undefined): void {
    this.keys.forEach((k, i) => k.setAttribute("aria-pressed", String(ANSWERS[i]![0] === answer)));
  }

  private lean(by: number): void {
    this.face.style.transform = by ? `translateX(${by}px) rotate(${by * TILT}deg)` : "";
    this.face.dataset["to"] = Math.abs(by) < REACH ? "" : by < 0 ? "now" : "plan";
  }

  private throw(answer: Answer): void {
    this.mark(answer);
    const way = answer === "now" ? -1 : 1;
    const { matches: calm } = matchMedia("(prefers-reduced-motion: reduce)");
    const done = (): void => this.answered(answer);
    if (calm) return done();
    const to = { transform: `translateX(${way * 60}%) rotate(${way * 8}deg)`, opacity: 0 };
    this.face.animate([to], { duration: FLING, easing: "ease-out" }).onfinish = done;
  }
}

const percent = (spent: number): number => Math.round((spent / SYSTEM.boostMax) * 100);

export function facts(films: Films): HTMLTableElement {
  const { now, dash, plan } = films;
  const all = dash ? [now, dash, plan] : [now, plan];
  const rows: [string, string, (f: (typeof all)[number]) => number][] = [
    ["与えたダメージ", "", (f) => f.dmg],
    ["つながったダメージ", "", (f) => f.best],
    ["動けるまで", "コマ", (f) => f.free],
    ["着地", "コマ", (f) => f.land],
    ["使ったブースト", "%", (f) => percent(f.spent)],
    ["受けたダメージ", "", (f) => f.took],
  ];
  return el(
    "table",
    "facts",
    el("thead", "", el("tr", "", el("td"), ...all.map((f) => el("th", "", f.name)))),
    el(
      "tbody",
      "",
      ...rows
        .filter(([, , of]) => all.some((f) => of(f)))
        .map(([name, unit, of]) => {
          const same = all.every((f) => of(f) === of(now));
          return el(
            "tr",
            same ? "same" : "",
            el("th", "", name),
            ...all.map((f) => {
              const n = of(f);
              return el("td", "", n ? String(n) : "—", n && unit ? el("small", "", unit) : null);
            }),
          );
        }),
    ),
  );
}

export const paintFacts = (films: Films): void => $("#facts").replaceChildren(facts(films));

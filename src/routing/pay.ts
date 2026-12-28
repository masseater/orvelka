import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import { ruleOf } from "./change.ts";
import { el } from "./dom.ts";
import { filmOf, lengthOf, type Film } from "./film.ts";
import { labelOf } from "./names.ts";
import { PLANS } from "./plan.ts";
import { Strip } from "./strip.ts";
import { descentsOf } from "./scale.ts";

const [FROM, TO] = ["spShot", "main"] as const;
const WEAK = 0.8;
const LONGER = 2;

interface Way {
  name: string;
  film: Film;
  dmg: number;
  per: number;
  spent: number;
  feel: string;
  used: string;
}

function ways(): Way[] {
  const { machine, cards } = PLANS[0]!;
  const { scene } = cards.find((c) => c.from === FROM && c.to === TO)!;
  const label = labelOf(machine, FROM);
  const per = descentsOf(machine).find((d) => d.from.includes(label))!.per;
  const now = filmOf("今", scene, null);
  const film = (name: string, change: "cut" | "stay"): Film =>
    filmOf(name, scene, ruleOf(machine, [{ do: change, from: FROM, to: TO }]), now.words);
  const second = now.marks[1]!.at;
  const weak = now.hits.reduce((n, h) => n + (h.at > second ? Math.floor(h.dmg * WEAK) : h.dmg), 0);
  const base = { film: now, dmg: now.dmg, per, spent: now.spent };
  const dash = SYSTEM.boostMax / MACHINES[machine]!.dashes;
  const [cut, stay] = [film("つなげない", "cut"), film("落ちない", "stay")];
  const of = (f: Film): Pick<Way, "film" | "dmg" | "spent"> => ({
    film: f,
    dmg: f.dmg,
    spent: f.spent,
  });
  return [
    { name: "今", ...base, feel: "つながる。撃った後の着地に隙がない", used: "" },
    {
      name: "つなげない",
      ...of(cut),
      per: 0,
      feel: "押しても出ない。つながるはずの組では、操作が無視されたように感じる",
      used: "不自然な組だけ",
    },
    {
      name: "つなげたまま、落ちない",
      ...of(stay),
      per: 0,
      feel: "同じ弾が同じ威力で出る。空中に止まるので、撃ち終わりを狙われる",
      used: "枠を超える降り",
    },
    {
      name: "リロードを倍にする",
      ...base,
      per: per / LONGER,
      feel: "動きは今と同じ。使える回数が減り、ルートを使わない時まで弾が足りなくなる",
      used: "弾数がない武装だけ",
    },
    {
      name: "ブーストを BD 1回分払う",
      ...base,
      spent: now.spent + dash,
      feel: "動きは今と同じ。ブーストが切れている時の降りだけが出なくなる",
      used: "",
    },
    {
      name: "つないだ弾を0.8倍にする",
      ...base,
      dmg: weak,
      feel: "動きは今と同じ。当たりが軽くなり、降りの強さは変わらない",
      used: "",
    },
  ];
}

export function payView(): HTMLElement {
  const all = ways();
  const long = lengthOf(all.map((w) => w.film));
  const { machine } = PLANS[0]!;
  const seen = new Set<Film>();
  return el(
    "section",
    "pays",
    el(
      "p",
      "",
      `${MACHINES[machine]!.name}が高さ40mで${labelOf(machine, FROM)}を撃ち、${labelOf(machine, TO)}へつないで降りる場面を、払わせ方だけ変えて並べた。`,
    ),
    ...all.map((w) => {
      const strip = new Strip();
      if (!seen.has(w.film)) strip.show([{ ...w.film, name: "" }], long);
      const fresh = !seen.has(w.film);
      seen.add(w.film);
      const fact = (name: string, n: number, unit = ""): HTMLElement =>
        el("span", "", name, el("b", "", String(Math.round(n * 10) / 10)), unit);
      return el(
        "article",
        "way",
        el("h2", "", w.name),
        el("p", "feel", w.feel),
        fresh ? strip.box : null,
        el(
          "p",
          "nums",
          fact("1分に降りられる回数", w.per),
          fact("ダメージ", w.dmg),
          fact("動けるまで", w.film.free, "コマ"),
          fact("ブースト", Math.round((w.spent / SYSTEM.boostMax) * 100), "%"),
        ),
        w.used ? el("p", "used", "案で使う所", el("b", "", w.used)) : null,
      );
    }),
  );
}

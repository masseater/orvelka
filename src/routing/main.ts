import { Keep, storeOf, unpack, type Store } from "#/host.ts";
import { MACHINES, SYSTEM, namesOf } from "#/tuning/index.ts";
import { Deck, paintFacts, type Said } from "./deck.ts";
import { $, el, key } from "./dom.ts";
import { Duel, type Eye } from "./duel.ts";
import { filmsOf, lengthOf, type Film, type Films } from "./film.ts";
import { DODGES } from "./names.ts";
import { PLANS, type Card, type Plan } from "./plan.ts";
import type { Dodge } from "./play.ts";
import { ruleView } from "./rule.ts";
import { Strip, legend } from "./strip.ts";
import { gainsView, pairsView } from "./table.ts";

type Tab = "route" | "pairs" | "gains" | "rule";
interface State {
  card: string;
  tab: Tab;
  said: Record<string, Said>;
}
const TABS: Record<Tab, string> = {
  route: "ルート",
  pairs: "全部の組",
  gains: "強さ",
  rule: "基準",
};
const EYES: readonly (readonly [Eye, string])[] = [
  ["side", "横から"],
  ["hand", "手元"],
  ["game", "ゲーム中"],
];
const PACES = [
  [1, "等速"],
  [0.5, "2分の1"],
  [0.2, "5分の1"],
] as const;
const WIDEST = 110;
const SHELF = "routes";
const WAIT = 700;

unpack();
const cards = PLANS.flatMap((p) => p.cards);
let card: Card = cards[0]!;
let tab: Tab = "route";
let dodge: Dodge | undefined;
let bridged = false;
let machine = card.scene.machine;
let films: Films;
let duel: Duel | null = null;
let store: Store | null = null;
let said: Record<string, Said> = {};
let saving = 0;
let picked = false;

const keep = new Keep<State>("routes", () => ({ card: card.id, tab, said }));
const strip = new Strip();
const deck = new Deck($("#deck"));
const plan = (): Plan => PLANS.find((p) => p.machine === machine)!;
const left = (): number => cards.filter((c) => !said[c.id]?.answer).length;
const rateOf = ({ id, from, to, scene }: Card): number =>
  said[id]?.rate ??
  MACHINES[scene.machine]!.rates?.find(
    ([a, b]) => namesOf(from).includes(a) && namesOf(to).includes(b),
  )?.[2] ??
  SYSTEM.damage.cancelRate;
const pair = (): [Film, Film] => [(bridged && films.dash) || films.now, films.plan];

function save(more: Said, wait: number): void {
  const { id } = card;
  said = { ...said, [id]: { ...said[id], ...more } };
  keep.remember();
  clearTimeout(saving);
  const put = async (): Promise<void> => {
    if (!store) return void ($("#kept").textContent = "");
    try {
      await store.doc(`${SHELF}/${id}`).set({ ...said[id], at: new Date().toISOString() });
      $("#kept").textContent = "保存した";
    } catch {
      $("#kept").textContent = "保存できなかった。もう一度押す";
    }
  };
  if (wait) saving = window.setTimeout(() => void put(), wait);
  else void put();
}

function tools(): void {
  const again = (go: () => void) => (): void => {
    go();
    tools();
  };
  $("#tools").replaceChildren(
    key(
      duel?.still ? "再生" : "止める",
      null,
      again(() => duel && (duel.still = !duel.still)),
    ),
    ...PACES.map(([pace, name]) =>
      key(
        name,
        duel?.pace === pace,
        again(() => duel && Object.assign(duel, { pace, still: false })),
      ),
    ),
    ...EYES.map(([eye, name], i) =>
      key(
        name,
        (duel?.eye ?? "side") === eye,
        again(() => {
          picked = true;
          duel?.look(eye);
        }),
        i ? "" : "apart",
      ),
    ),
  );
  $("#dodges").replaceChildren(
    ...(Object.entries(DODGES) as [Dodge, string][]).map(([id, name]) =>
      key(
        name,
        (dodge ?? card.scene.dodge ?? "stand") === id,
        again(() => {
          dodge = id;
          shoot();
        }),
      ),
    ),
  );
  const { dash } = films;
  $("#left").replaceChildren(
    ...(dash
      ? [
          key(
            "同じ入力",
            !bridged,
            again(() => bridge(false)),
          ),
          key(
            "BD を挟む",
            bridged,
            again(() => bridge(true)),
          ),
        ]
      : []),
  );
}

function bridge(on: boolean): void {
  bridged = on;
  duel?.swap(pair(), long());
}

const all = (): Film[] => [films.now, films.dash, films.plan].filter((f): f is Film => !!f);
const long = (): number => lengthOf(all());

function shoot(): void {
  films = filmsOf(card, dodge, said[card.id]?.rate);
  deck.rate(rateOf(card));
  strip.show(all(), long());
  paintFacts(films);
  duel?.swap(pair(), long());
}

async function open(next: Card): Promise<void> {
  card = next;
  dodge = undefined;
  bridged = false;
  $("#kept").textContent = "";
  machine = card.scene.machine;
  const place = card.sort === "keep" ? "" : `残り ${left()}枚`;
  deck.show(card, said[card.id], `${MACHINES[machine]!.name}　${place}`);
  deck.rate(rateOf(card));
  films = filmsOf(card, dodge, said[card.id]?.rate);
  strip.show(all(), long());
  paintFacts(films);
  tools();
  heads();
  keep.remember();
  await play();
}

async function play(): Promise<void> {
  if (!duel) return;
  if (!picked) duel.eye = card.scene.far > WIDEST ? "game" : "side";
  const load = $("#load");
  await duel.show(pair(), long(), (part) => {
    $("#boot").hidden = part === 1;
    load.textContent = `${Math.round(part * 100)}%`;
  });
  tools();
}

const step = (by: number): void => {
  const at = Math.max(0, cards.indexOf(card)) + by;
  void open(cards[(at + cards.length) % cards.length]!);
};

function heads(): void {
  const costs = [...new Set(PLANS.map((p) => MACHINES[p.machine]!.cost))];
  const option = (p: Plan): HTMLElement => {
    const open = p.cards.filter((c) => !said[c.id]?.answer).length;
    const o = el("option", "", `${MACHINES[p.machine]!.name}${open ? `　残り ${open}枚` : ""}`);
    o.value = String(p.machine);
    o.selected = p.machine === machine;
    return o;
  };
  $("#machines").replaceChildren(
    ...costs.map((cost) => {
      const g = el(
        "optgroup",
        "",
        ...PLANS.filter((p) => MACHINES[p.machine]!.cost === cost).map(option),
      );
      g.label = String(cost);
      return g;
    }),
  );
  $("#tabs").replaceChildren(
    ...(Object.entries(TABS) as [Tab, string][]).map(([id, name]) =>
      key(name, tab === id, () => turn(id)),
    ),
  );
}

function turn(to: Tab): void {
  tab = to;
  if (location.hash !== `#${to}`) history.replaceState(null, "", `#${to}`);
  if (to === "route" && machine !== card.scene.machine) machine = card.scene.machine;
  $("#stage").hidden = to !== "route";
  $("#page").hidden = to === "route";
  $("#pick").hidden = to !== "route" && to !== "pairs";
  const views: Record<Exclude<Tab, "route">, () => HTMLElement> = {
    pairs: () =>
      pairsView(plan(), (c) => {
        turn("route");
        void open(c);
      }),
    gains: gainsView,
    rule: ruleView,
  };
  if (to !== "route") {
    $("#page").replaceChildren(views[to]());
    $("#page").scrollTop = 0;
  }
  heads();
  keep.remember();
}

deck.answered = (answer) => {
  save({ answer }, 0);
  step(1);
};
deck.wrote = (memo) => save({ memo }, WAIT);
deck.rated = (rate) => {
  save({ rate }, 0);
  shoot();
};
$<HTMLSelectElement>("#machines").onchange = (e) => {
  machine = Number((e.target as HTMLSelectElement).value);
  const { cards: mine } = plan();
  const next = mine.find((c) => !said[c.id]?.answer) ?? mine[0];
  if (next) void open(next);
  turn(next && tab !== "pairs" ? "route" : "pairs");
};
strip.scrub = (at) => {
  if (!duel) return;
  duel.still = true;
  duel.seek(at);
  tools();
};
$("#prev").onclick = () => step(-1);
$("#next").onclick = () => step(1);
$("#reel").append(strip.box, legend());

async function share(): Promise<void> {
  store = await storeOf();
  store?.collection(SHELF).onSnapshot(
    ({ docs }) => {
      const had = Object.fromEntries(docs.map((d) => [d.id, d.data() as Said]));
      said = { ...said, ...had };
      if (had[card.id] && document.activeElement?.tagName !== "TEXTAREA")
        deck.mark(had[card.id]!.answer);
      heads();
    },
    () => ($("#kept").textContent = "前の判定を読めなかった"),
  );
}

keep.boot((had) => {
  said = had?.said ?? {};
  card = cards.find((c) => c.id === had?.card) ?? cards.find((c) => !said[c.id]?.answer) ?? card;
  const asked = location.hash.slice(1) as Tab;
  tab = asked in TABS ? asked : had && had.tab in TABS ? had.tab : "route";
  films = filmsOf(card);
  machine = card.scene.machine;
  turn(tab);
  void open(card);
  void share();
  Duel.raise([$("#now"), $("#plan")]).then(
    (raised) => {
      duel = raised;
      duel.moved = (at) => strip.point(at);
      return play();
    },
    (e: unknown) =>
      ($("#boot").textContent = `読み込めなかった: ${e instanceof Error ? e.message : String(e)}`),
  );
});

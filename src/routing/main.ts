import { Keep, storeOf, unpack, type Store } from "#/host.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Deck, paintFacts, type Said } from "./deck.ts";
import { $, key } from "./dom.ts";
import { Duel, type Eye } from "./duel.ts";
import { filmsOf, lengthOf, type Film, type Films } from "./film.ts";
import { DODGES } from "./names.ts";
import { payView } from "./pay.ts";
import { PLANS, type Card, type Plan } from "./plan.ts";
import type { Dodge } from "./play.ts";
import { ruleView } from "./rule.ts";
import { Strip, legend } from "./strip.ts";
import { pairsView, scaleView } from "./table.ts";

type Tab = "route" | "pairs" | "scale" | "pay" | "rule";
interface State {
  card: string;
  tab: Tab;
  said: Record<string, Said>;
}
const TABS: Record<Tab, string> = {
  route: "ルート",
  pairs: "全部の組",
  scale: "物差し",
  pay: "払わせ方",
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
const SHELF = "routes";
const WAIT = 700;

unpack();
const cards = PLANS.flatMap((p) => p.cards);
let card: Card = cards[0]!;
let tab: Tab = "route";
let dodge: Dodge | undefined;
let bridged = false;
let films: Films;
let duel: Duel | null = null;
let store: Store | null = null;
let said: Record<string, Said> = {};
let saving = 0;

const keep = new Keep<State>("routes", () => ({ card: card.id, tab, said }));
const strip = new Strip();
const deck = new Deck($("#deck"));
const planOf = (c: Card): Plan => PLANS.find((p) => p.machine === c.scene.machine)!;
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
        again(() => duel?.look(eye)),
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
  films = filmsOf(card, dodge);
  strip.show(all(), long());
  paintFacts(films);
  duel?.swap(pair(), long());
}

async function open(next: Card): Promise<void> {
  card = next;
  dodge = undefined;
  bridged = false;
  $("#kept").textContent = "";
  const { cards: mine } = planOf(card);
  const done = mine.filter((c) => said[c.id]?.answer).length;
  const place =
    card.sort === "keep" ? "" : `${mine.indexOf(card) + 1}/${mine.length}　判定 ${done}`;
  deck.show(card, said[card.id], place);
  films = filmsOf(card, dodge);
  strip.show(all(), long());
  paintFacts(films);
  tools();
  heads();
  keep.remember();
  if (!duel) return;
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
  $("#machines").replaceChildren(
    ...PLANS.map((p) =>
      key(MACHINES[p.machine]!.name, p === planOf(card), () => {
        void open(p.cards.find((c) => !said[c.id]?.answer) ?? p.cards[0]!);
        turn(tab === "pairs" ? "pairs" : "route");
      }),
    ),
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
  $("#route").hidden = to !== "route";
  $("#page").hidden = to === "route";
  $("#machines").hidden = to !== "route" && to !== "pairs";
  const views: Record<Exclude<Tab, "route">, () => HTMLElement> = {
    pairs: () =>
      pairsView(planOf(card), (c) => {
        turn("route");
        void open(c);
      }),
    scale: scaleView,
    pay: payView,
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
    },
    () => ($("#kept").textContent = "前の判定を読めなかった"),
  );
}

keep.boot((had) => {
  said = had?.said ?? {};
  card = cards.find((c) => c.id === had?.card) ?? card;
  const asked = location.hash.slice(1) as Tab;
  tab = asked in TABS ? asked : (had?.tab ?? "route");
  films = filmsOf(card, dodge);
  turn(tab);
  void open(card);
  void share();
  Duel.raise([$("#now"), $("#plan")]).then(
    (raised) => {
      duel = raised;
      duel.moved = (at) => strip.point(at);
      return open(card);
    },
    (e: unknown) =>
      ($("#boot").textContent = `読み込めなかった: ${e instanceof Error ? e.message : String(e)}`),
  );
});

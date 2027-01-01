import {
  Reel,
  arsenalOf,
  cancelsOf,
  followsOf,
  playOf,
  powersOf,
  takeOf,
  type Clip,
  type Combo,
  type Follow,
  type Group,
  type Line,
} from "#/dossier/index.ts";
import { esc } from "#/html.ts";
import { signSvg } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { nameOf } from "#/names.ts";
import { CARDS, MACHINES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { capHtml, formName, leadHtml, lineName, signOf, wayHtml, type CapOf } from "./commands.ts";
import { comboHtml, moveHtml, profileHtml, seconds, termHtml } from "./facts.ts";
import { figure, labelHtml } from "./names.ts";
import "./dossier.css";

interface Tour {
  list: readonly number[];
  at: number;
  keys: CapOf;
  pick?: (machine: number) => void;
}

interface Shelf {
  key: Group["key"];
  held: boolean;
  ids: readonly string[];
}

interface Side {
  shelves: readonly Shelf[];
  clips: (id: string) => readonly Clip[];
  item: (id: string, at: string, now: string | undefined) => string;
  strip: (id: string, lit: number) => string;
  twin: (id: string) => string;
}

const SAYS = words(
  { moves: "技", combos: "コンボ", pick: "選ぶ" },
  { moves: "MOVES", combos: "COMBOS", pick: "SELECT" },
);
const SELF = "self";
const ROUSED = "*";
const CLOSER = { zoom: 1.3 };

const itemHtml = (id: string, state: string, body: string, power: number): string =>
  `<li data-id="${id}" class="${state}">${body}<i class="fig flat">${power || ""}</i></li>`;

function moves(machine: number, keys: CapOf): Side {
  const groups = arsenalOf(machine);
  const lines = new Map(groups.flatMap((g) => g.lines.map((l) => [l.id, l] as const)));
  const powers = powersOf(machine);
  const powerOf = ({ card }: Line): number => (card ? Math.round(powers[card.id]!) : 0);
  const clips = [...lines.values()].flatMap(({ id, card }) =>
    card ? [{ id, take: () => takeOf(card), fly: card.fly }] : [],
  );
  const shownBy = (id: string): Clip[] => {
    const line = lines.get(id);
    return clips.filter((c) => !line || (line.card ? c.id === id : c.fly));
  };
  return {
    shelves: groups.map(({ key, held, lines: own }) => ({ key, held, ids: own.map((l) => l.id) })),
    clips: shownBy,
    item: (id, at, now) => {
      const line = lines.get(id)!;
      const from = lines.get(at)?.card;
      const cancel = from && line.card && cancelsOf(from).into.get(line.card.id);
      const form = formName(machine, line);
      return itemHtml(
        id,
        from ? (cancel ? "into" : "shut") : id === now ? "now" : "",
        `<span>${wayHtml(keys, line)}</span>${signOf(line)}${labelHtml(lineName(machine, line))}${form ? `<small>${labelHtml(form)}</small>` : ""}${cancel ? `<em>${termHtml(machine, cancel)}</em>` : ""}`,
        powerOf(line),
      );
    },
    strip: (id, lit) => {
      const line = lines.get(id);
      if (!line) return profileHtml(machine);
      const { strokes } = shownBy(id)[0]!.take()!;
      return moveHtml(machine, line, keys, powerOf(line), strokes, lit);
    },
    twin: (id) => id.replace("+", ""),
  };
}

interface Chain {
  id: string;
  line: Line;
  key: Group["key"];
  held: boolean;
  follow: Follow;
  combo: Combo;
}

function combos(machine: number, keys: CapOf): Side {
  const groups = arsenalOf(machine);
  const chains = new Map(
    followsOf(machine).flatMap((follow) => {
      const { key, held, lines } = groups.find((g) =>
        g.lines.some((l) => l.card?.id === follow.id),
      )!;
      const line = lines.find((l) => l.card?.id === follow.id)!;
      const roused = follow.burst !== null;
      const id = roused ? ROUSED : line.id;
      const from = roused
        ? { key: "burst" as const, held: false, line: { ...line, press: key, after: true } }
        : { key, held, line };
      return [
        [id, { ...from, id, follow, combo: follow.quick }] as [string, Chain],
        ...(follow.full
          ? [[`${id}+`, { ...from, id: `${id}+`, follow, combo: follow.full }] as [string, Chain]]
          : []),
      ];
    }),
  );
  const shelves = new Map<string, Shelf & { ids: string[] }>();
  for (const { id, key, held } of chains.values()) {
    const shelf = shelves.get(`${key} ${held}`) ?? { key, held, ids: [] };
    shelf.ids.push(id);
    shelves.set(`${key} ${held}`, shelf);
  }
  return {
    shelves: [...shelves.values()],
    clips: (id) =>
      [...chains.values()]
        .filter((c) => c.id === id || !chains.has(id))
        .map((c) => ({ id: c.id, take: () => playOf(c.follow, c.combo) })),
    item: (id, _, now) => {
      const { line, combo } = chains.get(id)!;
      const signs = combo.beats.map((b) => leadHtml(b.lead) + signSvg(CARDS.get(b.id)!.def));
      return itemHtml(
        id,
        id === now ? "now" : "",
        `<span>${wayHtml(keys, line)}</span><p>${signs.join("")}</p><small class="flat">${seconds(combo.frames)}</small>`,
        combo.damage,
      );
    },
    strip: (id, lit) => {
      const chain = chains.get(id);
      return chain
        ? comboHtml(chain.combo, playOf(chain.follow, chain.combo).strokes, keys, lit)
        : profileHtml(machine);
    },
    twin: (id) => id,
  };
}

const SIDES = { moves, combos };
type View = keyof typeof SIDES;
const VIEWS = Object.keys(SIDES) as View[];

function near(id: string, was: Side, now: Side): string {
  if (now.shelves.some((s) => s.ids.includes(id))) return id;
  const from = was.shelves.find((s) => s.ids.includes(id));
  return now.shelves.find((s) => s.key === from?.key && s.held === from.held)?.ids[0] ?? SELF;
}

export function dossier(app: App, { list, at, keys, pick }: Tour): Page {
  const { menu, devices } = app;
  const still = menu.path.includes("pause");
  let shown = at;
  let view: View = "moves";
  let side = moves(shown, keys);
  let reel: Reel | null = null;
  let played = "";

  const perform = (id: string): void => {
    const now = `${shown} ${view} ${id}`;
    if (still || now === played) return;
    played = now;
    reel = new Reel(side.clips(id));
    app.perform(Object.assign(reel, CLOSER));
  };
  const turn = (): void => {
    const id = menu.row!.id;
    view = view === "moves" ? "combos" : "moves";
    side = SIDES[view](shown, keys);
    const twin = side.twin(id);
    menu.refresh(side.shelves.some((s) => s.ids.includes(twin)) ? twin : SELF);
  };
  const pass = (d: 1 | -1): void => {
    const was = side;
    shown = list[(list.indexOf(shown) + d + list.length) % list.length]!;
    side = SIDES[view](shown, keys);
    menu.refresh(near(menu.row!.id, was, side));
  };

  return {
    id: "dossier",
    make: () => {
      const { shelves } = side;
      const rows = [SELF, ...shelves.flatMap((s) => s.ids)].map((id): Row => ({
        id,
        label: id,
        looks: true,
        focus: () => perform(id),
        ...(list.length > 1 ? { change: pass } : {}),
        ...(pick ? { act: () => pick(shown) } : {}),
      }));
      return {
        title: nameOf(shown),
        rows,
        first: SELF,
        lines: () => rows.map((r) => [r.id]),
        more: () => ({ text: SAYS[VIEWS.find((k) => k !== view)!], act: turn }),
        enter: () => {
          app.pose("dossier");
          if (!still) app.stand(0);
        },
        live: () => `${devices.last()} ${reel?.now} ${reel?.lit}`,
        view: {
          name: "dossier",
          html: () => {
            const { id } = menu.row!;
            const deep = shelves.reduce((n, s) => n + s.ids.length + 0.25, 0);
            const arrow = (way: "less" | "more", face: string): string =>
              list.length > 1
                ? `<b class="${way}" data-id="${id}"><i class="turn ${face}"></i></b>`
                : "";
            const back = still
              ? `<i class="stopped"></i><div class="stands lean">${figure(shown)}</div>`
              : "";
            const tabs = VIEWS.map(
              (k) =>
                `<li${k === view ? ' class="on"' : ' data-on="more"'}>${labelHtml(SAYS[k])}</li>`,
            ).join("");
            const take = pick
              ? `<p class="take" data-on="ok"><kbd data-key="ok"></kbd>${labelHtml(SAYS.pick)}</p>`
              : "";
            const arms = shelves
              .map(
                ({ key, held, ids }) =>
                  `<li>${capHtml(keys(key), held)}<ul>${ids.map((x) => side.item(x, id, reel?.now)).join("")}</ul></li>`,
              )
              .join("");
            return `${back}<div class="slope lean"><i class="wall" data-edge></i><header data-id="${SELF}"><b class="flat">${esc(nameOf(shown))}</b><i class="fig flat">${MACHINES[shown]!.cost}</i></header><div class="sides"><ol class="tabs">${tabs}</ol><kbd data-on="more" data-key="more"></kbd>${take}</div><ol class="arms ${view}" style="--deep:${deep.toFixed(2)}">${arms}</ol>${arrow("less", "")}${arrow("more", "into")}</div><kbd data-on="back" data-key="back"></kbd><section class="strip" data-edge>${side.strip(id, reel?.lit ?? 0)}</section>`;
          },
        },
      };
    },
  };
}

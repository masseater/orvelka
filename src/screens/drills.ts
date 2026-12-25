import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { EVERY, type MatchConfig } from "#/sortie/index.ts";
import { DRILLS, HOW, Showing, type Beat } from "#/training/index.ts";
import type { BurstId } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { keyOf, type App } from "./app.ts";
import { closing } from "./closing.ts";
import { titleHtml } from "./names.ts";
import { stickHtml } from "./stick.ts";
import "./drills.css";

const SAYS = words(
  {
    title: "レッスン",
    list: "一覧へ",
    next: "次へ",
    again: "もう一度",
  },
  {
    title: "LESSONS",
    list: "List",
    next: "Next",
    again: "Again",
  },
);

export const practice = (id: string): MatchConfig => {
  const d = DRILLS.find((x) => x.id === id)!;
  return {
    setup: {
      stage: 0,
      seed: 11,
      slots: d.slots.map((m, i) => (m === null ? null : { machine: m, burst: (i % 2) as BurstId })),
      training: true,
    },
    humans: [{ slot: 0, devices: EVERY }],
    levels: [],
    mode: "training",
    drill: id,
  };
};

const beatHtml = (
  name: (a: NonNullable<Beat["keys"]>[number]) => string,
  b: Beat,
  lit = false,
): string =>
  `<li${lit ? ' class="on"' : ""}>${b.when ? `<b class="flat">${esc(b.when)}</b>` : ""}${[
    ...(b.stick ? [stickHtml(b.stick)] : []),
    ...(b.keys ?? []).map((a) => `<kbd>${esc(name(a))}</kbd>`),
  ].join('<i class="fig">+</i>')}${
    b.how ? `<b class="${b.how === "twice" ? "fig" : ""} flat">${HOW[b.how]}</b>` : ""
  }${b.hold ? '<i class="held"></i>' : ""}</li>`;

export const nextDrill = (app: App): string =>
  (DRILLS.find((d) => !app.save.lessons[d.id]) ?? DRILLS[0]!).id;

const DEEP = Math.ceil(DRILLS.length / 2);

export const drills = (app: App): Page => {
  let shown = "";
  let showing: Showing | null = null;
  const perform = (id: string): void => {
    if (id === shown) return;
    shown = id;
    showing = new Showing(id);
    app.perform(showing);
  };
  return {
    id: "drills",
    make: () => {
      const { lessons } = app.save;
      return {
        title: SAYS.title,
        rows: DRILLS.map((d) => ({
          id: d.id,
          label: d.name,
          act: () => app.play(practice(d.id)),
          focus: () => perform(d.id),
        })),
        first: nextDrill(app),
        lines: () =>
          Array.from({ length: DEEP }, (_, i) =>
            DRILLS.filter((_d, k) => k % DEEP === i).map((d) => d.id),
          ),
        enter: () => {
          shown = "";
          app.pose("home");
          app.stand(practice(DRILLS[0]!.id).setup.stage);
        },
        live: () => `${app.devices.last() ?? ""}${showing?.lit ?? 0}`,
        view: {
          name: "practice",
          html: () => {
            const at = DRILLS.find((d) => d.id === app.menu.row?.id);
            return `<div class="slope lean"><i class="wall" data-edge></i>
<ul style="--deep:${DEEP}">${DRILLS.map(
              (d) =>
                `<li data-id="${d.id}"><b class="flat">${esc(d.name)}</b>${lessons[d.id] ? icon("done") : ""}</li>`,
            ).join("")}</ul>${
              at
                ? `<ol data-now="${at.id}">${at.goal.map((b, i) => beatHtml(keyOf(app), b, i < (showing?.lit ?? 0))).join("")}</ol>`
                : ""
            }</div>${titleHtml(SAYS.title)}<p class="fig score">${DRILLS.filter((d) => lessons[d.id]).length}/${DRILLS.length}</p>`;
          },
        },
      };
    },
  };
};

export function drilled(app: App, id: string): Page {
  const at = DRILLS.findIndex((d) => d.id === id);
  const left = DRILLS.filter((d) => !app.save.lessons[d.id]);
  const to = left.find((d) => DRILLS.indexOf(d) > at) ?? left[0];
  const back = (): void => app.leave("drills", id);
  const again: Row = { id: "again", label: SAYS.again, act: () => app.play(practice(id)) };
  const list: Row = { id: "list", label: SAYS.list, act: back };
  return {
    id: "drilled",
    make: () => ({
      ...closing(app, {
        name: "drilled",
        word: "CLEAR",
        tone: "done",
        body: `<div class="learnt"><b class="flat">${esc(DRILLS[at]!.name)}</b><ol>${DRILLS.map((x) => `<li${app.save.lessons[x.id] ? ' class="on"' : ""}></li>`).join("")}</ol><i class="fig flat">${DRILLS.length - left.length}/${DRILLS.length}</i></div>`,
        rows: to
          ? [
              {
                id: "next",
                label: SAYS.next,
                value: () => to.name,
                act: () => app.play(practice(to.id)),
              },
              again,
              list,
            ]
          : [list, again],
      }),
      back,
    }),
  };
}

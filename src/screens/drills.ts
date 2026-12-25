import { esc } from "#/html.ts";
import { icon, lettered } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { EVERY, type MatchConfig } from "#/sortie/index.ts";
import { DRILLS, HOW, arrowsOf, type Beat, type Stick } from "#/training/index.ts";
import type { BurstId } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { keyOf, type App } from "./app.ts";
import { portrait } from "./names.ts";
import { setup } from "./setup.ts";
import "./drills.css";

const SAYS = words(
  {
    title: "練習",
    free: "自由に練習",
    list: "一覧へ",
    next: "次へ",
    again: "もう一度",
  },
  {
    title: "TRAINING",
    free: "Free training",
    list: "Back to list",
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

const stickHtml = (stick: Stick): string =>
  stick === "off"
    ? `<kbd>${HOW.off}</kbd>`
    : `<kbd class="stick"><svg viewBox="-2.3 -2.3 4.6 4.6">${arrowsOf(stick)
        .map((points) => `<path d="M${points.map((p) => p.join(" ")).join("L")}Z"/>`)
        .join("")}</svg></kbd>`;

const beatHtml = (name: (a: NonNullable<Beat["keys"]>[number]) => string, b: Beat): string =>
  `<li>${b.when ? `<b class="flat">${esc(b.when)}</b>` : ""}${[
    ...(b.stick ? [stickHtml(b.stick)] : []),
    ...(b.keys ?? []).map((a) => `<kbd>${esc(name(a))}</kbd>`),
  ].join('<i class="fig">+</i>')}${
    b.how ? `<b class="${b.how === "twice" ? "fig" : ""} flat">${HOW[b.how]}</b>` : ""
  }${b.hold ? '<i class="held"></i>' : ""}</li>`;

export const nextDrill = (app: App): string =>
  (DRILLS.find((d) => !app.save.lessons[d.id]) ?? DRILLS[0]!).id;

const DEEP = Math.ceil(DRILLS.length / 2);

export const drills = (app: App): Page => ({
  id: "drills",
  make: () => {
    const { lessons } = app.save;
    const rows: Row[] = [
      {
        id: "free",
        label: SAYS.free,
        act: () => app.menu.open(setup(app, "training")),
        focus: () => app.show(app.form.me),
      },
      ...DRILLS.map((d): Row => ({
        id: d.id,
        label: d.name,
        act: () => app.play(practice(d.id)),
        focus: () => app.show(d.slots[0]!),
      })),
    ];
    return {
      title: SAYS.title,
      rows,
      first: "free",
      lines: () => [
        ["free"],
        ...Array.from({ length: DEEP }, (_, i) =>
          DRILLS.filter((_d, k) => k % DEEP === i).map((d) => d.id),
        ),
      ],
      enter: () => {
        app.pose("home");
        app.stand(practice(DRILLS[0]!.id).setup.stage);
      },
      live: () => app.devices.last() ?? "",
      view: {
        name: "practice",
        html: () => {
          const at = DRILLS.find((d) => d.id === app.menu.row?.id);
          return `<div class="slope lean"><i class="wall" data-edge></i>
<div class="free" data-id="free"><span class="cut">${portrait(app.form.me, false)}</span><b class="flat">${SAYS.free}</b></div>
<ul style="--deep:${DEEP}">${DRILLS.map(
            (d) =>
              `<li data-id="${d.id}"><b class="flat">${esc(d.name)}</b>${lessons[d.id] ? icon("done") : ""}</li>`,
          ).join("")}</ul>${
            at
              ? `<ol data-now="${at.id}">${at.goal.map((b) => beatHtml(keyOf(app), b)).join("")}</ol>`
              : ""
          }</div><kbd data-on="back" data-key="back"></kbd><h1 class="${lettered(SAYS.title)}">${SAYS.title}</h1><p class="fig score">${DRILLS.filter((d) => lessons[d.id]).length}/${DRILLS.length}</p>`;
        },
      },
    };
  },
});

export function drilled(app: App, id: string): Page {
  const at = DRILLS.findIndex((d) => d.id === id);
  const to =
    DRILLS.find((d, i) => i > at && !app.save.lessons[d.id]) ??
    DRILLS.find((d) => !app.save.lessons[d.id]);
  return {
    id: "drilled",
    make: () => ({
      title: "CLEAR",
      top: `<h1 class="draft verdict win">CLEAR</h1>`,
      kind: "result",
      fine: true,
      ...(to
        ? {}
        : { body: `<p class="fact">${icon("done")}${DRILLS.length} / ${DRILLS.length}</p>` }),
      back: () => app.leave("drills", id),
      backLabel: SAYS.list,
      rows: [
        ...(to
          ? [
              {
                id: "next",
                label: `${SAYS.next}　${to.name}`,
                act: () => app.play(practice(to.id)),
              },
            ]
          : []),
        { id: "again", label: SAYS.again, act: () => app.play(practice(id)) },
        { id: "list", label: SAYS.list, act: () => app.leave("drills", id) },
      ],
    }),
  };
}

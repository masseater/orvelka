import { icon } from "#/lettering/index.ts";
import type { Page, Panel, Row } from "#/menu/index.ts";
import { EVERY, type MatchConfig } from "#/sortie/index.ts";
import { DRILLS, type DrillSpec } from "#/training/index.ts";
import { MACHINES, type BurstId } from "#/tuning/index.ts";
import { keyOf, type App } from "./app.ts";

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

function goal(app: App, d: DrillSpec): Panel {
  return {
    kind: "spec goal",
    html: `<header><b>${d.name}</b><small>${MACHINES[d.slots[0]!]!.kana}<i></i>${d.need}回</small></header><p>${d.goal((a) => `<kbd>${keyOf(app)(a)}</kbd>`)}</p><p class="gain">${d.why}</p>`,
  };
}

export const nextDrill = (app: App): string =>
  (DRILLS.find((d) => !app.save.lessons[d.id]) ?? DRILLS[0]!).id;

export const drills = (app: App): Page => ({
  id: "drills",
  make: () => ({
    title: "ケイコ",
    top: `<h1 class="draft">ケイコ<small>${DRILLS.filter((d) => app.save.lessons[d.id]).length} / ${DRILLS.length}</small></h1>`,
    fine: true,
    enter: () => {
      app.pose("setup");
      app.stand(practice(DRILLS[0]!.id).setup.stage);
    },
    live: () => app.devices.last() ?? "",
    rows: DRILLS.map((d): Row => ({
      id: d.id,
      label: d.name,
      value: () => (app.save.lessons[d.id] ? "できた" : ""),
      act: () => app.play(practice(d.id)),
      panel: () => goal(app, d),
      focus: () => app.show(d.slots[0]!),
    })),
  }),
});

export function drilled(app: App, id: string): Page {
  const at = DRILLS.findIndex((d) => d.id === id);
  const to =
    DRILLS.find((d, i) => i > at && !app.save.lessons[d.id]) ??
    DRILLS.find((d) => !app.save.lessons[d.id]);
  return {
    id: "drilled",
    make: () => ({
      title: "デキタ",
      top: `<h1 class="draft verdict win">デキタ</h1>`,
      kind: "result",
      fine: true,
      ...(to
        ? {}
        : { body: `<p class="fact">${icon("done")}${DRILLS.length} / ${DRILLS.length}</p>` }),
      back: () => app.leave("drills", id),
      backLabel: "一覧へ",
      rows: [
        ...(to
          ? [{ id: "next", label: `次へ　${to.name}`, act: () => app.play(practice(to.id)) }]
          : []),
        { id: "again", label: "もう一度", act: () => app.play(practice(id)) },
        { id: "list", label: "一覧へ", act: () => app.leave("drills", id) },
      ],
    }),
  };
}

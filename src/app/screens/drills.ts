import type { BurstId } from "../../tuning.ts";
import { MACHINES } from "../../tuning.ts";
import { DRILLS, type DrillSpec } from "../drill.ts";
import { EVERY } from "../form.ts";
import type { MatchConfig } from "../match.ts";
import type { Page, Panel, Row } from "../menu.ts";
import { type App, keyOf } from "./app.ts";

export const practice = (id: string): MatchConfig => {
  const d = DRILLS.find((x) => x.id === id)!;
  return { setup: { stage: 0, seed: 11, slots: d.slots.map((m, i) => (m === null ? null : { machine: m, burst: (i % 2) as BurstId })), training: true }, humans: [{ slot: 0, devices: EVERY }], levels: [], mode: "training", drill: id };
};

function goal(app: App, d: DrillSpec): Panel {
  return { kind: "spec goal", html: `<header><b>${d.name}</b></header><p>${d.why}</p><dl><dt>すること</dt><dd>${d.goal((a) => `<kbd>${keyOf(app)(a)}</kbd>`)}</dd><dt>回数</dt><dd>${d.need}回</dd><dt>自分の機体</dt><dd>${MACHINES[d.slots[0]!]!.kana}</dd></dl>` };
}

export const nextDrill = (app: App): string => (DRILLS.find((d) => !app.save.lessons[d.id]) ?? DRILLS[0]!).id;

export const drills = (app: App): Page => ({
  id: "drills", make: () => ({
    title: "ケイコ", fine: true, lead: `${DRILLS.filter((d) => app.save.lessons[d.id]).length} / ${DRILLS.length} できた`, enter: () => {
      app.pose("setup");
      app.stand(practice(DRILLS[0]!.id).setup.stage);
    }, live: () => app.devices.last() ?? "",
    rows: DRILLS.map((d): Row => ({
      id: d.id, label: d.name, value: () => (app.save.lessons[d.id] ? "できた" : ""), act: () => app.play(practice(d.id)), panel: () => goal(app, d), focus: () => app.show(d.slots[0]!),
    })),
  }),
});

export function drilled(app: App, id: string): Page {
  const at = DRILLS.findIndex((d) => d.id === id);
  const to = DRILLS.find((d, i) => i > at && !app.save.lessons[d.id]) ?? DRILLS.find((d) => !app.save.lessons[d.id]);
  return {
    id: "drilled", make: () => ({
      title: "デキタ", top: `<h1 class="draft verdict win">デキタ</h1>`, kind: "result", fine: true, lead: to ? "" : "全てのケイコを終えた", back: () => app.leave("drills", id), backLabel: "一覧へ",
      rows: [
        ...(to ? [{ id: "next", label: `次へ: ${to.name}`, lead: to.why, act: () => app.play(practice(to.id)) }] : []),
        { id: "again", label: "もう一度", lead: DRILLS[at]!.why, act: () => app.play(practice(id)) }, { id: "list", label: "一覧へ", act: () => app.leave("drills", id) },
      ],
    }),
  };
}

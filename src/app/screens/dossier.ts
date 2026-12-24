import { MACHINES } from "../../tuning.ts";
import { dossierPanel, entriesOf } from "../../ui/dossier.ts";
import type { KeyOf } from "../../ui/panels.ts";
import type { Page, Row } from "../menu.ts";
import type { App } from "./app.ts";

interface Tour {
  list: readonly number[];
  at: number;
  keys?: KeyOf | undefined;
  pick?: (machine: number) => void;
}

export function dossier(app: App, { list, at, keys, pick }: Tour): Page {
  let shown = at;
  return {
    id: "dossier", make: () => ({
      title: MACHINES[shown]!.name, kind: "wide", all: "技と機体", more: () => ({ text: "", act: () => app.menu.pop() }), enter: () => app.pose("dossier"),
      rows: entriesOf(shown).map(({ id, label }, i): Row => ({
        id, label, panel: () => dossierPanel(shown, i, keys), focus: () => app.show(shown),
        change: (d) => {
          shown = list[(list.indexOf(shown) + d + list.length) % list.length]!;
        },
        ...(pick ? { act: () => {
          pick(shown);
          app.menu.pop(true);
        } } : {}),
      })),
    }),
  };
}

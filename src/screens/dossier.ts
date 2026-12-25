import { dossierPanel, entriesOf, twinOf, type View } from "#/dossier/index.ts";
import type { KeyOf, More, Page, Row } from "#/menu/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import type { App } from "./app.ts";

interface Tour {
  list: readonly number[];
  at: number;
  keys?: KeyOf | undefined;
  pick?: (machine: number) => void;
}

const NAMES: Record<View, string> = { cancel: "キャンセル", combo: "コンボ" };

export function dossier(app: App, { list, at, keys, pick }: Tour): Page {
  let shown = at;
  let view: View = "cancel";
  const flip = (): More => {
    const next = view === "cancel" ? "combo" : "cancel";
    return {
      now: NAMES[view],
      text: NAMES[next],
      act: () => {
        view = next;
        app.menu.refresh(twinOf(shown, app.menu.row!.id, next));
      },
    };
  };
  return {
    id: "dossier",
    make: () => ({
      title: MACHINES[shown]!.name,
      kind: "wide",
      all: "技と機体",
      more: flip,
      enter: () => app.pose("dossier"),
      rows: entriesOf(shown, view).map(({ id, label }, i): Row => ({
        id,
        label,
        panel: () => dossierPanel(shown, i, keys, view),
        focus: () => app.show(shown),
        change: (d) => {
          shown = list[(list.indexOf(shown) + d + list.length) % list.length]!;
        },
        ...(pick
          ? {
              act: () => {
                pick(shown);
                app.menu.pop(true);
              },
            }
          : {}),
      })),
    }),
  };
}

import { viewOf } from "#/faces/index.ts";
import type { Page } from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { labelHtml, longStyle, stageName, strips } from "./names.ts";

const TITLE = words("ステージ", "STAGE");

export function grounds(app: App, now: number, set: (stage: number) => void): Page {
  const list = [...STAGES.keys(), ANY];
  return {
    id: "grounds",
    make: () => ({
      title: TITLE,
      rows: list.map((v) => ({
        id: `ground:${v}`,
        label: stageName(v),
        act: () => {
          set(v);
          app.menu.pop(true);
        },
      })),
      first: `ground:${now}`,
      lines: () =>
        strips(
          app,
          list.map((v) => `ground:${v}`),
        ),
      view: {
        name: "strips",
        solid: true,
        html: () =>
          `<ol class="lean">${list
            .map((v) =>
              v === ANY
                ? `<li class="wild" data-id="ground:${v}"><i class="fig flat">?</i></li>`
                : `<li data-id="ground:${v}"><span class="cut"><img class="flat view" src="${viewOf(v)}" alt="" decoding="sync"></span><b${longStyle(stageName(v), 4)}>${labelHtml(stageName(v))}</b></li>`,
            )
            .join("")}</ol><kbd data-on="back" data-key="back"></kbd>`,
      },
    }),
  };
}

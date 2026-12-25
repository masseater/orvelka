import type { Pane } from "#/camera/index.ts";
import { esc } from "#/html.ts";
import type { Row, Spec } from "#/menu/index.ts";
import type { App } from "./app.ts";
import "./closing.css";

export interface Closing {
  name: string;
  lead?: string;
  word: string;
  tone: "own" | "foe" | "even" | "done";
  body: string;
  ahead?: string;
  rows: readonly [Row, ...Row[]];
}

export const clearing = (aspect: number): Pane =>
  aspect > 1
    ? { left: Math.min(0.7, 1.04 / aspect), right: 0.98, top: 0.06, bottom: 0.82 }
    : { left: 0.04, right: 0.96, top: 0.03, bottom: 0.43 };

const off = (r: Row): string => (r.off ? ' aria-disabled="true"' : "");
const bound = (r: Row, to = ""): Row => (to ? { ...r, ways: { up: to, down: to } } : r);

export function closing(
  { menu }: App,
  { name, lead = "", word, tone, body, ahead = "", rows }: Closing,
): Pick<Spec, "title" | "rows" | "lines" | "view"> {
  const [go, ...rest] = rows;
  const told = go.off ?? go.value?.() ?? "";
  const others = rest.toReversed();
  return {
    title: `${lead} ${word}`.trim(),
    rows: [bound(go, rest[0]?.id), ...rest.map((r) => bound(r, go.id))],
    lines: () => [[...others, go].map((r) => r.id)],
    view: {
      name: `closing ${name}`,
      html: () => {
        const says = (r: Row): string =>
          esc(r.sure && menu.armed && menu.row?.id === r.id ? r.sure : r.label);
        return `<i class="wall lean"></i><div class="sum lean"><h1 class="${tone}"><span class="fig flat">${lead ? `<small>${lead}</small>` : ""}${word}</span></h1>${body}<nav>${others
          .map(
            (r) =>
              `<b data-id="${r.id}"${off(r)}><span class="flat">${says(r)}${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span></b>`,
          )
          .join(
            "",
          )}</nav></div><div class="onward lean">${told ? `<p class="told"><b class="flat">${esc(told)}</b></p>` : ""}${ahead}<div class="go" data-id="${go.id}"${off(go)}><b class="flat">${says(go)}</b></div></div>`;
      },
    },
  };
}

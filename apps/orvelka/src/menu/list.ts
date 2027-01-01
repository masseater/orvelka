import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { turns, type Menu, type Row } from "./menu.ts";

const flat = (text: string): string => (text ? `<b class="flat">${esc(text)}</b>` : "");

function controlHtml(r: Row): string {
  if (r.pick?.faces) {
    const { faces, at } = r.pick;
    const now = at();
    return `<ol class="seg" style="--n:${faces.length}">${faces
      .map((face, n) => `<li data-pick="${n}"${n === now ? ' class="on"' : ""}>${face}</li>`)
      .join("")}</ol>`;
  }
  if (r.gauge) {
    const { at, steps } = r.gauge;
    const lit = Math.round(at() * steps);
    return `<span class="bars" data-gauge>${Array.from({ length: steps }, (_, i) => `<i${i < lit ? ' class="on"' : ""}></i>`).join("")}</span><b class="fig flat">${Math.round(at() * 100)}</b>`;
  }
  const said = flat(r.value?.() ?? r.sub ?? "");
  if (turns(r)) return `<i class="turn less"></i>${said}<i class="turn more"></i>`;
  return r.act && !r.sure ? `${said}<i class="turn into"></i>` : said;
}

export function rowHtml(r: Row, menu: Menu): string {
  const armed = !!r.sure && menu.armed && menu.row?.id === r.id;
  const body = armed
    ? `<b class="flat">${icon("warn")}${esc(r.sure!)}</b><span class="control"><kbd data-key="ok"></kbd></span>`
    : `${flat(r.label)}<span class="control">${controlHtml(r)}</span>`;
  return `<li data-id="${r.id}"${r.off ? ' aria-disabled="true"' : ""}>${body}</li>`;
}

export const listHtml = (rows: readonly Row[], menu: Menu): string =>
  `<ul class="list lean">${rows.map((r) => rowHtml(r, menu)).join("")}</ul>`;

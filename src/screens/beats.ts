import { esc } from "#/html.ts";
import { HOW, type Beat } from "#/training/index.ts";
import { stickHtml } from "./stick.ts";
import "./beats.css";

type Name = (a: NonNullable<Beat["keys"]>[number]) => string;

const beatHtml = (name: Name, b: Beat, lit: boolean): string =>
  `<li${lit ? ' class="on"' : ""}>${b.when ? `<b class="flat">${esc(b.when)}</b>` : ""}${[
    ...(b.stick ? [stickHtml(b.stick)] : []),
    ...(b.keys ?? []).map((a) => `<kbd>${esc(name(a))}</kbd>`),
  ].join('<i class="fig">+</i>')}${
    b.how ? `<b class="${b.how === "twice" ? "fig" : ""} flat">${HOW[b.how]}</b>` : ""
  }${b.hold ? '<i class="held"></i>' : ""}</li>`;

export const beatsHtml = (name: Name, goal: readonly Beat[], lit = 0, now = ""): string =>
  `<ol class="beats"${now && ` data-now="${now}"`}>${goal.map((b, i) => beatHtml(name, b, i < lit)).join("")}</ol>`;

import { esc } from "#/html.ts";
import { cameo } from "./names.ts";
import "./card.css";

const CREWS = [
  [1, 0],
  [7, 4],
];

export const cardHtml = (lines: readonly string[]): string =>
  `<div class="screen title card">${CREWS.map(
    (crew, k) =>
      `<div class="cut ${k ? "foe" : "own"} lean">${crew.map((m) => cameo(m, k > 0)).join("")}</div>`,
  ).join("")}<header class="lean"><h1 class="fig"><span class="flat">ORVELKA</span></h1>${lines
    .map((line) => `<p><b class="flat">${esc(line)}</b></p>`)
    .join("")}</header></div>`;

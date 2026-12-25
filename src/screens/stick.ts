import { HOW, arrowsOf, type Stick } from "#/training/index.ts";

export const stickSvg = (stick: Stick): string =>
  `<svg class="lever" viewBox="-2.3 -2.3 4.6 4.6">${arrowsOf(stick)
    .map((points) => `<path d="M${points.map((p) => p.join(" ")).join("L")}Z"/>`)
    .join("")}</svg>`;

export const stickHtml = (stick: Stick): string =>
  stick === "off" ? `<kbd>${HOW.off}</kbd>` : `<kbd class="stick">${stickSvg(stick)}</kbd>`;

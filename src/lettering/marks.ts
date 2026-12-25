export type Mark = "shot" | "laser" | "missile" | "melee" | "mine";

export interface Stroke {
  d: string;
  line: number;
  fill?: true;
}

const spokes = Array.from(
  { length: 6 },
  (_, i) => [Math.cos((i / 6) * 2 * Math.PI), Math.sin((i / 6) * 2 * Math.PI)] as const,
);

export const MARKS: Record<Mark, readonly Stroke[]> = {
  shot: [{ d: "M-9 -1L9 -13M-9 13L9 1", line: 5 }],
  laser: [
    { d: "M-14 9L14 -9", line: 9 },
    { d: "M-14 -3L5 -15M-5 15L14 3", line: 2.5 },
  ],
  missile: [{ d: "M0 -15L6 -4V7L13 14H-13L-6 7V-4Z", line: 0, fill: true }],
  melee: [{ d: "M-14 13Q13 9 12 -15Q4 2 -14 13", line: 5, fill: true }],
  mine: [
    { d: "M8 0A8 8 0 1 1 -8 0A8 8 0 1 1 8 0", line: 0, fill: true },
    {
      d: spokes
        .map(
          ([x, y]) =>
            `M${(x * 9).toFixed(1)} ${(y * 9).toFixed(1)}L${(x * 15).toFixed(1)} ${(y * 15).toFixed(1)}`,
        )
        .join(""),
      line: 4,
    },
  ],
};
export const LOCK = "M16 -26L28 0L16 26";

export const pathsOf = (list: readonly Stroke[]): string =>
  list
    .map(
      (s) =>
        `<path d="${s.d}" stroke-width="${s.line}" ${s.line ? "" : 'stroke="none"'} ${s.fill ? "" : 'fill="none"'} />`,
    )
    .join("");
export const strokesSvg = (kind: string, list: readonly Stroke[]): string =>
  `<svg class="${kind}" viewBox="-19 -19 38 38" aria-hidden="true">${pathsOf(list)}</svg>`;

export const markSvg = (m: Mark | "lock"): string =>
  m === "lock"
    ? `<svg class="mark aim" viewBox="1 -31 40 62"><path d="${LOCK}" fill="none" stroke-width="5" /></svg>`
    : strokesSvg("mark", MARKS[m]);

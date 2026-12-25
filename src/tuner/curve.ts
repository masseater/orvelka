import { clearest, wide, type Box } from "./labels.ts";

type Point = readonly [x: number, y: number];
type Way = "x" | "y";
export interface Grip {
  id: string;
  name: string;
  at: Point;
  way: Way;
  tag: readonly [x: number, y: number, anchor: "start" | "middle" | "end"];
  pull: (to: number) => number;
}
interface Line {
  kind: "main" | "main dash" | "drift" | "back" | "was" | "was dash" | "mark";
  points: readonly Point[];
  fill?: true;
  name?: { text: string; at: number; tag: Grip["tag"] };
}
export interface Plot {
  span: number;
  top: number;
  xs: readonly (readonly [at: number, name: string])[];
  ys: readonly number[];
  note: string;
  lines: readonly Line[];
  grips: readonly Grip[];
}

const PAD = { l: 36, r: 14, t: 14, b: 24 };
const SIZE = 13;
const ALONG = [1, 0.8, 0.6, 0.42, 1.2, 1.45, 1.8];
export class Curve {
  private readonly svg: SVGSVGElement;
  private readonly move: (id: string, v: number) => void;
  private shown: Plot | null = null;
  private w = 0;
  private h = 0;
  private held: string | null = null;

  constructor(svg: SVGSVGElement, move: (id: string, v: number) => void) {
    this.svg = svg;
    this.move = move;
    svg.addEventListener("pointerdown", (e) => {
      const [x, y] = this.at(e);
      const far = (g: Grip): number => Math.hypot(this.x(g.at[0]) - x, this.y(g.at[1]) - y);
      const g = this.shown?.grips.toSorted((a, b) => far(a) - far(b))[0];
      if (!g || far(g) > 34) return;
      e.preventDefault();
      this.held = g.id;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      const g = this.shown?.grips.find((q) => q.id === this.held);
      if (!g) return;
      const [x, y] = this.at(e);
      const { span, top } = this.shown!;
      this.move(
        g.id,
        g.pull(
          g.way === "x"
            ? Math.max(0, ((x - PAD.l) / (this.w - PAD.l - PAD.r)) * span)
            : Math.max(0, ((this.h - PAD.b - y) / (this.h - PAD.t - PAD.b)) * top),
        ),
      );
    });
    for (const t of ["pointerup", "pointercancel"] as const)
      svg.addEventListener(t, () => (this.held = null));
    new ResizeObserver(() => this.shown && this.draw(this.shown)).observe(svg);
  }

  private at(e: PointerEvent): Point {
    const r = this.svg.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private x(v: number): number {
    return PAD.l + (Math.min(this.shown!.span, v) / this.shown!.span) * (this.w - PAD.l - PAD.r);
  }

  private y(v: number): number {
    return (
      this.h - PAD.b - (Math.min(this.shown!.top, v) / this.shown!.top) * (this.h - PAD.t - PAD.b)
    );
  }

  draw(p: Plot): void {
    this.shown = p;
    this.w = this.svg.clientWidth;
    this.h = this.svg.clientHeight;
    if (!this.w) return;
    const path = (points: readonly Point[]): string =>
      points
        .filter((q) => q[0] <= p.span)
        .map((q, i) => `${i ? "L" : "M"}${this.x(q[0]).toFixed(1)} ${this.y(q[1]).toFixed(1)}`)
        .join("");
    const floor = this.y(0);
    const grid = `${p.xs.map(([at, name]) => `<path class="grid" d="M${this.x(at)} ${PAD.t}V${floor}"/><text x="${this.x(at)}" y="${this.h - 7}" text-anchor="middle">${name}</text>`).join("")}${p.ys.map((v) => `<path class="grid" d="M${PAD.l} ${this.y(v)}H${this.w - PAD.r}"/><text x="${PAD.l - 6}" y="${this.y(v) + 4}" text-anchor="end">${v}</text>`).join("")}`;
    const box = (q: Point, text: string, [dx, dy, anchor]: Grip["tag"]): Box => {
      const w = wide(text, SIZE);
      return [
        this.x(q[0]) + dx - w * { start: 0, middle: 0.5, end: 1 }[anchor],
        this.y(q[1]) + dy - SIZE * 0.86,
        w,
        SIZE,
      ];
    };
    const taken = p.grips.flatMap((g): Box[] => [
      box(g.at, g.name, g.tag),
      [this.x(g.at[0]) - 9, this.y(g.at[1]) - 9, 18, 18],
    ]);
    const tag = (
      points: readonly Point[],
      { text, at, tag: spot }: NonNullable<Line["name"]>,
    ): string => {
      const best = clearest(
        ALONG.map((k) => box(points[Math.min(points.length - 1, Math.round(at * k))]!, text, spot)),
        taken,
        [this.w, this.h],
      );
      taken.push(best);
      return `<text class="mark" x="${best[0].toFixed(1)}" y="${(best[1] + SIZE * 0.86).toFixed(1)}">${text}</text>`;
    };
    const lines = p.lines.map(({ kind, points, fill, name }) => {
      const [first, last] = [points[0], points.findLast((q) => q[0] <= p.span)];
      if (!first || !last) return "";
      const area = fill
        ? `<path class="fill ${kind}" d="${path(points)}L${this.x(last[0]).toFixed(1)} ${floor}L${this.x(first[0]).toFixed(1)} ${floor}Z"/>`
        : "";
      return `${area}<path class="line ${kind}" d="${path(points)}"/>${name ? tag(points, name) : ""}`;
    });
    const grips = p.grips.map((g) => {
      const [x, y] = [this.x(g.at[0]), this.y(g.at[1])];
      return `<g class="grip ${g.way}${this.held === g.id ? " held" : ""}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/><text x="${(x + g.tag[0]).toFixed(1)}" y="${(y + g.tag[1]).toFixed(1)}" text-anchor="${g.tag[2]}">${g.name}</text></g>`;
    });
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
    this.svg.innerHTML = `${grid}${lines.join("")}${grips.join("")}`;
  }
}

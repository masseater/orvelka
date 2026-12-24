import type { Lift } from "../../src/tuning.ts";

export interface Dot extends Lift {
  id: number;
  name: string;
}
export interface Spread {
  dots: readonly Dot[];
  marks: readonly (Lift & { name: string })[];
  mine: number;
  was: Lift;
}
type Box = readonly [x: number, y: number, w: number, h: number];

const PAD = { l: 14, r: 14, t: 14, b: 26 };
const NEAR = 26;
const wide = (text: string, size: number): number => [...text].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? size : size * 0.74), 0);
const overlap = ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box): number =>
  Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx)) * Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));

export class Field {
  private shown: Spread | null = null;
  private w = 0;
  private h = 0;
  private held = false;

  constructor(private readonly svg: SVGSVGElement, move: (to: Lift) => void, choose: (id: number) => void) {
    svg.addEventListener("pointerdown", (e) => {
      const s = this.shown;
      if (!s) return;
      const [x, y] = this.at(e);
      const far = (q: Lift): number => Math.hypot(this.x(q.light) - x, this.y(q.float) - y);
      const me = s.dots.find((q) => q.id === s.mine)!;
      const other = s.dots.filter((q) => q !== me).toSorted((a, b) => far(a) - far(b))[0];
      if (other && far(other) < Math.min(14, far(me))) return choose(other.id);
      if (far(me) > NEAR) return;
      e.preventDefault();
      this.held = true;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!this.held) return;
      const [x, y] = this.at(e);
      const part = (v: number): number => Math.min(1, Math.max(0, v));
      move({ light: part((x - PAD.l) / (this.w - PAD.l - PAD.r)), float: part((this.h - PAD.b - y) / (this.h - PAD.t - PAD.b)) });
    });
    for (const t of ["pointerup", "pointercancel"] as const) svg.addEventListener(t, () => (this.held = false));
    new ResizeObserver(() => this.shown && this.draw(this.shown)).observe(svg);
  }

  private at(e: PointerEvent): [number, number] {
    const r = this.svg.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private x(light: number): number {
    return PAD.l + light * (this.w - PAD.l - PAD.r);
  }

  private y(float: number): number {
    return this.h - PAD.b - float * (this.h - PAD.t - PAD.b);
  }

  draw(s: Spread): void {
    this.shown = s;
    this.w = this.svg.clientWidth;
    this.h = this.svg.clientHeight;
    if (!this.w) return;
    const [mid, floor, end] = [(PAD.t + this.h - PAD.b) / 2, this.h - PAD.b, this.w - PAD.r];
    const taken: Box[] = [...s.dots, ...s.marks].map((q) => [this.x(q.light) - 6, this.y(q.float) - 6, 12, 12]);
    taken.push([PAD.l, floor - 20, 74, 20], [PAD.l, PAD.t, 146, 20]);
    const label = (q: Lift & { name: string }, size: number, cls: string): string => {
      const [x, y, w] = [this.x(q.light), this.y(q.float), wide(q.name, size)];
      const spots: [number, number][] = [[x + 9, y - size / 2], [x - 9 - w, y - size / 2], [x - w / 2, y - 9 - size], [x - w / 2, y + 8], [x + 7, y - 8 - size], [x + 7, y + 6], [x - 7 - w, y - 8 - size], [x - 7 - w, y + 6]];
      const cost = ([bx, by]: [number, number]): number =>
        taken.reduce((n, t) => n + overlap([bx, by, w, size], t), 0) + (bx < 2 || bx + w > this.w - 2 || by < 2 || by + size > this.h - 2 ? 900 : 0);
      const best = spots.map((p, i) => [p, cost(p) + i * 0.01] as const).toSorted((a, b) => a[1] - b[1])[0]![0];
      taken.push([best[0], best[1], w, size]);
      return `<text class="${cls}" x="${best[0].toFixed(1)}" y="${(best[1] + size * 0.86).toFixed(1)}" style="font-size:${size}px">${q.name}</text>`;
    };
    const me = s.dots.find((q) => q.id === s.mine)!;
    const rest = s.dots.filter((q) => q !== me);
    const words = [label(me, 14, "me"), ...s.marks.map((q) => label(q, 14, "mark")), ...rest.map((q) => label(q, 11, "name"))];
    const [mx, my, wx, wy] = [this.x(me.light), this.y(me.float), this.x(s.was.light), this.y(s.was.float)];
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
    this.svg.innerHTML = [
      `<path class="grid" d="M${PAD.l} ${mid}H${end}M${this.w / 2} ${PAD.t}V${floor}M${PAD.l} ${PAD.t}H${end}V${floor}H${PAD.l}Z"/>`,
      `<text class="axis" x="${PAD.l}" y="${this.h - 8}">重い（ゆっくり上がる）</text><text class="axis" x="${end}" y="${this.h - 8}" text-anchor="end">軽い（速く上がる）</text>`,
      `<text class="axis" x="${PAD.l + 6}" y="${PAD.t + 16}">浮く（ゆっくり落ちる）</text><text class="axis" x="${PAD.l + 6}" y="${floor - 7}">すぐ落ちる</text>`,
      ...s.marks.map((q) => `<path class="mark" d="M${this.x(q.light)} ${this.y(q.float) - 7}l7 7l-7 7l-7 -7Z"/>`),
      ...rest.map((q) => `<circle class="dot" cx="${this.x(q.light).toFixed(1)}" cy="${this.y(q.float).toFixed(1)}" r="4.5"/>`),
      `<path class="was" d="M${wx} ${wy}L${mx} ${my}"/><circle class="was" cx="${wx}" cy="${wy}" r="5"/>`,
      ...words,
      `<circle class="me" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="9"/>`,
    ].join("");
  }
}

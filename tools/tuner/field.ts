import type { Lift } from "../../src/tuning.ts";
import { type Box, clearest, wide } from "./labels.ts";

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

const PAD = { l: 14, r: 14, t: 26, b: 26 };
const NEAR = 26;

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
    const [low, high] = [this.h - 8, 17];
    const captions = ([["重い（ゆっくり上がる）", PAD.l, low, 0], ["すぐ落ちる", this.w / 2, low, 0.5], ["軽い（速く上がる）", end, low, 1], ["浮く（ゆっくり落ちる）", this.w / 2, high, 0.5]] as const).map(([text, x, y, k]) => {
      const w = wide(text, 12);
      taken.push([x - w * k, y - 12, w, 15]);
      return `<text class="axis" x="${x}" y="${y}" text-anchor="${["start", "middle", "end"][k * 2]!}">${text}</text>`;
    });
    const label = (q: Lift & { name: string }, size: number, cls: string): string => {
      const [x, y, w] = [this.x(q.light), this.y(q.float), wide(q.name, size)];
      const spots: [number, number][] = [[x + 9, y - size / 2], [x - 9 - w, y - size / 2], [x - w / 2, y - 9 - size], [x - w / 2, y + 8], [x + 7, y - 8 - size], [x + 7, y + 6], [x - 7 - w, y - 8 - size], [x - 7 - w, y + 6]];
      const best = clearest(spots.map(([bx, by]) => [bx, by, w, size]), taken, [this.w, this.h]);
      taken.push(best);
      return `<text class="${cls}" x="${best[0].toFixed(1)}" y="${(best[1] + size * 0.86).toFixed(1)}" style="font-size:${size}px">${q.name}</text>`;
    };
    const me = s.dots.find((q) => q.id === s.mine)!;
    const rest = s.dots.filter((q) => q !== me);
    const words = [label(me, 14, "me"), ...s.marks.map((q) => label(q, 14, "mark")), ...rest.map((q) => label(q, 11, "name"))];
    const [mx, my, wx, wy] = [this.x(me.light), this.y(me.float), this.x(s.was.light), this.y(s.was.float)];
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
    this.svg.innerHTML = [
      `<path class="grid" d="M${PAD.l} ${mid}H${end}M${this.w / 2} ${PAD.t}V${floor}M${PAD.l} ${PAD.t}H${end}V${floor}H${PAD.l}Z"/>`,
      ...captions,
      ...s.marks.map((q) => `<path class="mark" d="M${this.x(q.light)} ${this.y(q.float) - 7}l7 7l-7 7l-7 -7Z"/>`),
      ...rest.map((q) => `<circle class="dot" cx="${this.x(q.light).toFixed(1)}" cy="${this.y(q.float).toFixed(1)}" r="4.5"/>`),
      `<path class="was" d="M${wx} ${wy}L${mx} ${my}"/><circle class="was" cx="${wx}" cy="${wy}" r="5"/>`,
      ...words,
      `<circle class="me" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="9"/>`,
    ].join("");
  }
}

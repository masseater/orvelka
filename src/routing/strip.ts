import { PHASES, TINTS, type Phase } from "#/training/index.meter.ts";
import { el, shape } from "./dom.ts";
import type { Film } from "./film.ts";

const [TOP, BAR, UNDER, FOOT] = [33, 20, 21, 4];
const UPPER = 14;
const HALF = 9;
const ROW = TOP + BAR + UNDER + FOOT;
const HEAD = 100;
const TICK = 30;
const LETTER = 13.5;
const EDGE = 60;
const FREE = "動ける";

const runs = <T>(row: readonly T[]): [value: T, from: number, to: number][] => {
  const out: [T, number, number][] = [];
  row.forEach((v, i) => {
    const last = out.at(-1);
    if (last && last[0] === v) last[2] = i + 1;
    else out.push([v, i, i + 1]);
  });
  return out;
};

export class Strip {
  readonly box = el("div", "strip");
  scrub: ((at: number) => void) | null = null;
  private films: readonly Film[] = [];
  private long = 1;
  private at = 0;
  private hand: SVGElement | null = null;
  private wide = 0;

  constructor() {
    const go = (e: PointerEvent): void => {
      const { left } = this.box.getBoundingClientRect();
      this.scrub?.(((e.clientX - left - this.head) / (this.wide - this.head)) * this.long);
    };
    this.box.onpointerdown = (e) => {
      this.box.setPointerCapture(e.pointerId);
      go(e);
    };
    this.box.onpointermove = (e) => {
      if (this.box.hasPointerCapture(e.pointerId)) go(e);
    };
    new ResizeObserver(() => this.paint()).observe(this.box);
  }

  private get head(): number {
    return this.wide < 480 ? 0 : HEAD;
  }

  show(films: readonly Film[], long: number): void {
    this.films = films;
    this.long = long;
    this.paint();
  }

  point(at: number): void {
    this.at = at;
    const x = this.x(at);
    this.hand?.setAttribute("transform", `translate(${x} 0)`);
  }

  private x(at: number): number {
    return this.head + (at / this.long) * (this.wide - this.head);
  }

  private paint(): void {
    this.wide = this.box.clientWidth;
    if (!this.wide || !this.films.length) return;
    const lift = this.head ? 0 : 18;
    const tall = this.films.length * (ROW + lift);
    const svg = shape("svg", { width: this.wide, height: tall, role: "img" });
    svg.setAttribute("aria-label", "時間の帯");
    for (let f = TICK; f < this.long; f += TICK)
      svg.append(shape("line", { x1: this.x(f), x2: this.x(f), y1: 0, y2: tall, class: "tick" }));
    this.films.forEach((film, i) => svg.append(this.row(film, i * (ROW + lift) + lift)));
    this.hand = shape("g", { class: "hand" }, shape("line", { x1: 0, x2: 0, y1: 0, y2: tall }));
    if (this.scrub) svg.append(this.hand);
    this.box.replaceChildren(svg);
    this.point(this.at);
  }

  private row(film: Film, y: number): SVGElement {
    const g = shape("g", {});
    const top = y + TOP;
    const text = (x: number, at: number, cls: string, said: string, anchor = "start"): void =>
      void g.append(shape("text", { x, y: at, class: cls, "text-anchor": anchor }, said));
    if (this.head) text(0, top + 15, "name", film.name);
    else text(0, y - 4, "name", film.name);
    const lay = (row: readonly Phase[], under: boolean): void => {
      for (const [p, from, to] of runs<Phase>(row.slice(0, this.long)))
        if (!under || p !== "free")
          g.append(
            shape("rect", {
              x: this.x(from),
              y: under ? top + BAR - HALF : top,
              width: Math.max(1, this.x(to) - this.x(from) - 1),
              height: under ? HALF : BAR,
              fill: TINTS[p],
            }),
          );
    };
    lay(film.phases, false);
    lay(film.light, true);
    for (const [held, from, to] of runs(film.shaken.slice(0, this.long)))
      if (held)
        g.append(
          shape("rect", {
            x: this.x(from),
            y: top + BAR + 2,
            width: this.x(to) - this.x(from),
            height: 3,
            class: "shaken",
          }),
        );
    const ends = [-1, -1];
    const marks = [
      ...film.marks.map((m) => ({ ...m, cls: "what" })),
      ...film.missed.map((m) => ({ at: m.at, what: `${m.what} 出ない`, cls: "missed" })),
    ].toSorted((a, b) => a.at - b.at);
    for (const { at, what, cls } of marks) {
      if (at > this.long) continue;
      const x = this.x(at);
      const line = ends.findIndex((end) => end < x);
      const lift = Math.max(0, line) * UPPER;
      g.append(
        shape("line", {
          x1: x,
          x2: x,
          y1: top - 5 - lift,
          y2: top + BAR,
          class: cls === "what" ? "mark" : "gap",
        }),
      );
      if (line < 0) continue;
      text(x + (line ? 4 : 0), top - 7 - lift + (line ? 4 : 0), cls, what);
      ends[line] = x + what.length * LETTER;
    }
    let edge = -EDGE;
    for (const { at, dmg } of film.hits) {
      const x = this.x(at);
      if (x - edge < 24) continue;
      text(x, top + BAR + 19, "hit", String(dmg));
      edge = x;
    }
    if (film.free && film.free <= this.long) {
      const x = this.x(film.free);
      const late = x > this.wide - EDGE;
      g.append(shape("line", { x1: x, x2: x, y1: top - 5, y2: top + BAR, class: "freed" }));
      text(late ? x - 5 : x + 5, top - 5, "free", FREE, late ? "end" : "start");
    }
    return g;
  }
}

export const legend = (): HTMLElement =>
  el(
    "p",
    "legend",
    ...(Object.entries(PHASES) as [Phase, string][])
      .filter(([p]) => p !== "safe")
      .map(([p, name]) => {
        const chip = el("i");
        chip.style.background = TINTS[p];
        return el("span", "", chip, name);
      }),
    el("span", "", el("i", "thin"), "敵のよろけ"),
  );

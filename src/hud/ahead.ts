import { GOLD, INK, SALT, alpha, badge, type Brush, type Mark } from "#/lettering/index.ts";
import { beatOf, hueOf, worst, type Threat } from "#/threats/index.ts";

const HOLD = 5;
const POP = 6;
const FADE = 5;

export class Ahead {
  private readonly b: Brush;
  private marks: Mark[] = [];
  private near = 0;
  private beat = 0;
  private hue = "";
  private age = 0;
  private left = 0;
  private aimed = 0;
  private last = 0;

  constructor(b: Brush) {
    this.b = b;
  }

  draw(list: readonly Threat[], now: number, mid: number, room: number): void {
    const gone = now - this.last;
    this.last = now;
    this.age += gone;
    this.left = Math.max(0, this.left - gone);
    this.aimed = Math.max(0, this.aimed - gone);
    const hits = worst(list.filter((t) => t.kind !== "lock"));
    if (list.length) this.aimed = HOLD;
    if (hits[0]) {
      const hue = hueOf(hits[0]);
      if (!this.left || hue !== this.hue) this.age = 0;
      this.hue = hue;
      this.left = HOLD;
      this.near = Math.max(...hits.map((t) => t.near));
      this.beat = Math.max(...hits.map(beatOf));
      this.marks = [
        ...new Set(hits.filter((t) => hueOf(t) === hue).map((t) => t.kind as Mark)),
      ].slice(0, 2);
    }
    if (this.left) this.strike(mid, room);
    else if (this.aimed) this.watch(mid);
  }

  private watch(mid: number): void {
    const { g } = this.b;
    g.save();
    g.globalAlpha = Math.min(1, this.aimed / FADE);
    g.translate(mid, 0);
    for (const [w, c] of [
      [14, alpha(INK, 0.85)],
      [7, GOLD],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(s * 94, 78);
        g.lineTo(s * 186, 111);
      }
      g.stroke();
    }
    g.restore();
  }

  private strike(mid: number, room: number): void {
    const { b, beat, near } = this;
    const { g } = b;
    const pop = Math.max(0, 1 - this.age / POP);
    const far = Math.min(room, 212 + near * 48 + beat * 10 + pop * 26);
    const sink = 128 + near * 14 + pop * 4;
    const tint = pop > 0.4 ? SALT : this.hue;
    g.save();
    g.globalAlpha = Math.min(1, this.left / FADE);
    g.translate(mid, 0);
    for (const s of [-1, 1]) {
      b.shape([
        [s * 92, 70],
        [s * far, sink + 8],
        [s * far * 0.66, sink - 4],
        [s * 86, 110 + near * 8],
      ]);
      g.lineWidth = 10;
      g.lineJoin = "round";
      g.strokeStyle = alpha(INK, 0.9);
      g.stroke();
      g.lineJoin = "miter";
      g.fillStyle = tint;
      g.fill();
    }
    const n = this.marks.length;
    this.marks.forEach((m, i) =>
      badge(b, m, (i - (n - 1) / 2) * 68, 122, 1.14 + near * 0.12 + pop * 0.2, tint),
    );
    g.restore();
  }
}

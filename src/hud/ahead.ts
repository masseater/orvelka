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
  private eyes = 1;
  private last = 0;

  constructor(b: Brush) {
    this.b = b;
  }

  get sign(): { sink: number; coming: boolean; color: string } | null {
    return this.left
      ? { sink: 192, coming: true, color: this.hue }
      : this.aimed
        ? { sink: 101, coming: false, color: GOLD }
        : null;
  }

  draw(
    list: readonly Threat[],
    now: number,
    mid: number,
    { half, drop }: { half: number; drop: number },
  ): void {
    const gone = now - this.last;
    this.last = now;
    this.age += gone;
    this.left = Math.max(0, this.left - gone);
    this.aimed = Math.max(0, this.aimed - gone);
    const hits = worst(list.filter((t) => t.kind !== "lock"));
    if (list.length) {
      this.aimed = HOLD;
      this.eyes = Math.min(2, new Set(list.map((t) => t.by)).size);
    }
    if (hits[0]) {
      const hue = hueOf(hits[0]);
      if (!this.left || hue !== this.hue) this.age = 0;
      this.hue = hue;
      this.left = HOLD;
      this.near = Math.max(...hits.map((t) => t.near));
      this.beat = Math.max(...hits.map(beatOf));
      this.marks = [...new Set(hits.filter((t) => hueOf(t) === hue).map((t) => t.kind))].slice(
        0,
        2,
      );
    }
    const { g } = this.b;
    g.save();
    g.translate(mid, drop);
    if (this.left) this.strike(half);
    else if (this.aimed) this.watch();
    g.restore();
  }

  private watch(): void {
    const { g } = this.b;
    g.globalAlpha = Math.min(1, this.aimed / FADE);
    for (const [wide, color] of [
      [15, alpha(INK, 0.85)],
      [8, GOLD],
    ] as const) {
      g.lineWidth = wide;
      g.strokeStyle = color;
      g.beginPath();
      for (const s of [-1, 1])
        for (let n = 0; n < this.eyes; n++) {
          g.moveTo(s * 112, 84 + n * 24);
          g.lineTo(s * 206, 118 + n * 24);
        }
      g.stroke();
    }
  }

  private strike(room: number): void {
    const { b, beat, near } = this;
    const { g } = b;
    const pop = Math.max(0, 1 - this.age / POP);
    const far = Math.min(room, 226 + near * 48 + beat * 10 + pop * 26);
    const sink = 132 + near * 14 + pop * 4;
    const tint = pop > 0.4 ? SALT : this.hue;
    g.globalAlpha = Math.min(1, this.left / FADE);
    for (const s of [-1, 1]) {
      b.shape([
        [s * 108, 74],
        [s * far, sink + 8],
        [s * far * 0.66, sink - 4],
        [s * 100, 116 + near * 8],
      ]);
      g.lineWidth = 10;
      g.strokeStyle = alpha(INK, 0.9);
      g.stroke();
      g.fillStyle = tint;
      g.fill();
    }
    const n = this.marks.length;
    this.marks.forEach((m, i) =>
      badge(b, m, (i - (n - 1) / 2) * 68, 130, 1.14 + near * 0.12 + pop * 0.2, tint),
    );
  }
}

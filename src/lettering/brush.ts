import { BODY, INK, SALT, alpha } from "./palette.ts";

export interface Pen {
  readonly g: CanvasRenderingContext2D;
  text(
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align?: CanvasTextAlign,
    weight?: number,
    family?: string,
  ): void;
  plate(x: number, y: number, w: number, h: number, color: string, skew?: number): void;
}

export class Brush implements Pen {
  g: CanvasRenderingContext2D;
  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }

  onto(g: CanvasRenderingContext2D, run: () => void): void {
    const kept = this.g;
    this.g = g;
    run();
    this.g = kept;
  }

  text(
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = "left",
    weight = 700,
    family = "Orvelka",
  ): void {
    const { g } = this;
    g.font = `${weight} ${size}px ${family}`;
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(s, x, y);
  }

  wide(s: string, size: number, family = "Orvelka", weight = 700): number {
    this.g.font = `${weight} ${size}px ${family}`;
    return this.g.measureText(s).width;
  }

  fit(
    s: string,
    x: number,
    y: number,
    size: number,
    room: number,
    color: string,
    align: CanvasTextAlign = "left",
    family = BODY,
  ): number {
    const { g } = this;
    const w = this.wide(s, size, family);
    const k = Math.min(1, room / w);
    g.textAlign = align;
    g.fillStyle = color;
    if (k > 0.995) g.fillText(s, x, y);
    else {
      g.save();
      g.translate(x, y);
      g.scale(k, 1);
      g.fillText(s, 0, 0);
      g.restore();
    }
    return w * k;
  }

  rim(
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = "left",
    thick = size * 0.2,
    family = "Orvelka",
  ): void {
    const { g } = this;
    g.font = `700 ${size}px ${family}`;
    g.textAlign = align;
    g.lineJoin = "round";
    g.lineWidth = thick;
    g.strokeStyle = alpha(INK, 0.9);
    g.strokeText(s, x, y);
    g.lineJoin = "miter";
    g.fillStyle = color;
    g.fillText(s, x, y);
  }

  plate(x: number, y: number, w: number, h: number, color: string, skew = 0.22): void {
    const { g } = this;
    const k = h * skew;
    g.beginPath();
    g.moveTo(x + k, y);
    g.lineTo(x + w + k, y);
    g.lineTo(x + w - k, y + h);
    g.lineTo(x - k, y + h);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  shape(points: readonly (readonly [number, number])[]): void {
    const { g } = this;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }

  area(points: readonly (readonly [number, number])[], color: string): void {
    this.shape(points);
    this.g.fillStyle = color;
    this.g.fill();
  }

  bolts(at: readonly (readonly [number, number])[], color = alpha(SALT, 0.4), r = 2.6): void {
    const { g } = this;
    g.fillStyle = color;
    for (const [x, y] of at) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  }

  part(x: number, y: number, w: number, h: number, run: () => void): void {
    const { g } = this;
    if (w <= 0 || h <= 0) return;
    const m = g.getTransform();
    const [left, right] = [x, x + w].map((v) => Math.round(m.a * v + m.e)) as [number, number];
    const [top, foot] = [y, y + h].map((v) => Math.round(m.d * v + m.f)) as [number, number];
    if (right <= left || foot <= top) return;
    g.save();
    g.resetTransform();
    g.beginPath();
    g.rect(left, top, right - left, foot - top);
    g.clip();
    g.setTransform(m);
    run();
    g.restore();
  }
}

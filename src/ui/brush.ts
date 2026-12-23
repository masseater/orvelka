import { BODY, INK, SALT, alpha } from "./palette.ts";
import type { Pen } from "./titles.ts";

export const LEAN = 0.24;

export class Brush implements Pen {
  constructor(readonly g: CanvasRenderingContext2D) {}

  text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", weight = 700, family = "Orvelka"): void {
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

  fit(s: string, x: number, y: number, size: number, room: number, color: string, align: CanvasTextAlign = "left", family = BODY): number {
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

  rim(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", thick = size * 0.2, family = "Orvelka"): void {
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

  slab(x: number, y: number, w: number, h: number, color: string, dir = 1): void {
    const k = h * LEAN * dir;
    this.area([[x + Math.max(0, k), y], [x + w + Math.min(0, k) + Math.max(0, k), y], [x + w, y + h], [x, y + h]], color);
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
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    run();
    g.restore();
  }
}

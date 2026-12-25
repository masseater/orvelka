import { BODY, FIGURE, INK, alpha } from "./palette.ts";
import { LATIN, LEAN, TILT, type Figure, type Text } from "./scale.ts";
import { taste } from "./taste.ts";

const LATIN_SIZE = 1.3;

const figureFont = (size: number): string => `italic 900 ${size}px ${FIGURE}`;
const wordFont = (s: string, size: number): string =>
  LATIN.test(s) ? figureFont(size * LATIN_SIZE) : `800 ${size}px ${BODY}`;

export interface Hand {
  align?: CanvasTextAlign;
  room?: number;
  grow?: number;
  bare?: boolean;
  lean?: boolean;
}

export class Brush {
  g: CanvasRenderingContext2D;
  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }

  spread(width: number, height: number): { s: number; vw: number; vh: number } {
    const s = Math.min(height / 1080, width / 1380) * taste.size;
    this.g.setTransform(s, 0, 0, s, 0, 0);
    return { s, vw: width / s, vh: height / s };
  }

  onto(g: CanvasRenderingContext2D, run: () => void): void {
    const kept = this.g;
    this.g = g;
    run();
    this.g = kept;
  }

  private write(
    font: string,
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    { align = "left", room = Infinity, grow = 1, bare, lean }: Hand,
  ): number {
    const { g } = this;
    g.font = font;
    const own = g.measureText(s).width;
    const k = Math.min(1, room / own);
    const tilt = lean && !LATIN.test(s) ? TILT : 0;
    const plain = k === 1 && grow === 1 && !tilt;
    const [u, v] = plain ? [x, y] : [0, 0];
    if (!plain) {
      g.save();
      g.translate(x, y);
      g.transform(k * grow, 0, -tilt * grow, grow, 0, 0);
    }
    g.textAlign = align;
    if (bare) {
      g.lineJoin = "round";
      g.lineWidth = 5 + size * 0.05;
      g.strokeStyle = alpha(INK, 0.86);
      g.strokeText(s, u, v);
      g.lineJoin = "miter";
    }
    g.fillStyle = color;
    g.fillText(s, u, v);
    if (!plain) g.restore();
    return own * k;
  }

  figure(s: string, x: number, y: number, size: Figure, color: string, hand: Hand = {}): number {
    return this.write(figureFont(size), s, x, y, size, color, hand);
  }

  say(s: string, x: number, y: number, size: Text, color: string, hand: Hand = {}): number {
    return this.write(wordFont(s, size), s, x, y, size, color, hand);
  }

  seal(s: string, x: number, y: number, tall: number, color: string): void {
    const { g } = this;
    g.font = `900 ${tall}px ${BODY}`;
    g.textAlign = "center";
    g.fillStyle = color;
    g.fillText(s, x, y);
  }

  figureLong(s: string, size: Figure): number {
    this.g.font = figureFont(size);
    return this.g.measureText(s).width;
  }

  sayLong(s: string, size: Text): number {
    this.g.font = wordFont(s, size);
    return this.g.measureText(s).width;
  }

  slabPath(x: number, y: number, w: number, h: number): void {
    const top = h * LEAN;
    this.shape([
      [x + top, y],
      [x + w + top, y],
      [x + w, y + h],
      [x, y + h],
    ]);
  }

  slab(x: number, y: number, w: number, h: number, color: string): void {
    if (w <= 0 || h <= 0) return;
    this.slabPath(x, y, w, h);
    this.g.fillStyle = color;
    this.g.fill();
  }

  within(x: number, y: number, w: number, h: number, run: () => void): void {
    if (w <= 0 || h <= 0) return;
    const { g } = this;
    g.save();
    this.slabPath(x, y, w, h);
    g.clip();
    run();
    g.restore();
  }

  pour(
    x: number,
    y: number,
    w: number,
    h: number,
    part: number,
    color: string,
    over?: () => void,
  ): void {
    const { g } = this;
    const cut = y + h * (1 - part);
    this.within(x, y, w, h, () => {
      g.beginPath();
      g.rect(x, cut, w + h * LEAN, y + h - cut);
      g.clip();
      g.fillStyle = color;
      g.fill();
      over?.();
    });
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
}

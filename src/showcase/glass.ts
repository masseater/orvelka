import { Brush } from "#/lettering/index.ts";
import { drawMeter, meterTall, type Phase } from "#/training/index.meter.ts";

const LONG = 880;
const SIDE = 40;
const FOOT = 18;
const LEAST = 0.62;

export class Glass {
  readonly canvas = document.createElement("canvas");
  private readonly brush = new Brush(this.canvas.getContext("2d")!);

  constructor(under: HTMLCanvasElement) {
    this.canvas.style.pointerEvents = "none";
    under.after(this.canvas);
  }

  draw(
    { width, height }: { width: number; height: number },
    ratio: number,
    rows: readonly (readonly Phase[])[],
    at: number,
  ): number {
    const { canvas, brush } = this;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    brush.g.setTransform(1, 0, 0, 1, 0, 0);
    brush.g.clearRect(0, 0, width, height);
    if (!rows.some((row) => row.some((p) => p !== "free"))) return 0;
    const s = Math.max(Math.min(height / 1080, width / 1380), LEAST * ratio);
    brush.g.setTransform(s, 0, 0, s, 0, 0);
    const long = Math.min(width / s - SIDE * 2, LONG);
    const tall = meterTall(rows.length) + FOOT;
    const cells = rows[0]!.length;
    drawMeter(brush, rows, {
      x: (width / s - long) / 2 - 5,
      y: height / s - tall + 10,
      cells,
      wide: long / cells,
      at,
    });
    return (tall * s) / ratio;
  }
}

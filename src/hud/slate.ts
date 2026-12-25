import type { Brush } from "#/lettering/index.ts";

export type Box = readonly [left: number, top: number, right: number, foot: number];

export class Slate {
  private readonly sheet = document.createElement("canvas");
  private readonly pen = this.sheet.getContext("2d")!;
  private cut = "";

  wipe(): void {
    this.cut = "";
  }

  draw(b: Brush, scale: number, boxes: readonly Box[], due: boolean, paint: () => void): void {
    const { sheet, pen } = this;
    const { g } = b;
    const cuts = boxes.map((q) => q.map((v) => Math.round(v * scale)) as unknown as Box);
    const [left, top, right, foot] = [0, 1, 2, 3].map((i) =>
      (i < 2 ? Math.min : Math.max)(...cuts.map((q) => q[i]!)),
    ) as unknown as Box;
    const cut = `${scale} ${cuts.join(" ")}`;
    if (cut !== this.cut) [sheet.width, sheet.height] = [right - left, foot - top];
    if (due || cut !== this.cut) {
      pen.resetTransform();
      pen.clearRect(0, 0, sheet.width, sheet.height);
      pen.setTransform(scale, 0, 0, scale, -left, -top);
      b.onto(pen, paint);
      this.cut = cut;
    }
    g.save();
    g.resetTransform();
    for (const [x, y, z, w] of cuts)
      g.drawImage(sheet, x - left, y - top, z - x, w - y, x, y, z - x, w - y);
    g.restore();
  }
}

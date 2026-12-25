import { TALL, WIDE } from "./plates.ts";

const COLS = 6;
const SMALL = { w: 480, h: (480 * TALL) / WIDE } as const;

export class Sheet {
  private readonly board: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private count = 0;

  constructor(many: number) {
    this.board = Object.assign(document.createElement("canvas"), {
      width: COLS * SMALL.w,
      height: Math.ceil(many / COLS) * SMALL.h,
    });
    this.pen = this.board.getContext("2d", { alpha: false })!;
    this.pen.font = "700 20px monospace";
  }

  add(picture: HTMLCanvasElement, note: string): void {
    const { pen, count } = this;
    const [x, y] = [(count % COLS) * SMALL.w, Math.floor(count / COLS) * SMALL.h];
    pen.drawImage(picture, x, y, SMALL.w, SMALL.h);
    pen.fillStyle = "#000";
    pen.fillText(note, x + 7, y + 21);
    pen.fillStyle = "#fff";
    pen.fillText(note, x + 6, y + 20);
    this.count++;
  }

  print(): Promise<Blob> {
    return new Promise((done) => this.board.toBlob((b) => done(b!), "image/jpeg", 0.86));
  }
}
